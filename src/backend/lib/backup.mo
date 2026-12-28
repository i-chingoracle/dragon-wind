import Char "mo:core/Char";
import List "mo:core/List";
import Nat "mo:core/Nat";
import Nat32 "mo:core/Nat32";
import Principal "mo:core/Principal";
import Result "mo:core/Result";
import Set "mo:core/Set";
import Text "mo:core/Text";
import Json "mo:json";
import Types "../types/backup";

module {
  /// Maximum accepted size of an assembled restore payload, in bytes.
  public let maxRestoreBytes : Nat = 4_000_000;

  /// Number of records parsed or applied per bounded commit step. Keeps every
  /// single message well under the 40,000,000,000-instruction limit even for a
  /// multi-megabyte snapshot: each step parses at most this many records, and
  /// each record is parsed on its own so no step ever parses the whole blob.
  public let batchSize : Nat = 100;

  /// The only backup format version this build can restore.
  let supportedVersion : Int = 1;

  /// Number of top-level sections a restore walks: four blog lists, the ticker,
  /// and contributors.
  public let sectionCount : Nat = 6;

  /// Resolve repeated record ids deterministically across `sections`.
  ///
  /// Every record is kept. The first time an id appears it is preserved; each
  /// later repeat is assigned a fresh id above the current maximum. Records are
  /// processed in file order, so the same input always yields the same ids.
  /// Returns one renumbered list per input section, in the same order.
  public func resolveRepeatedIds<T>(
    sections : [List.List<T>],
    idOf : T -> Nat,
    withId : (T, Nat) -> T,
  ) : [List.List<T>] {
    var maxId = 0;
    for (section in sections.values()) {
      for (item in section.values()) {
        let id = idOf(item);
        if (id > maxId) { maxId := id };
      };
    };
    var nextNew = maxId + 1;
    let claimed = Set.empty<Nat>();
    let out = List.empty<List.List<T>>();
    for (section in sections.values()) {
      let resolved = List.empty<T>();
      for (item in section.values()) {
        let id = idOf(item);
        if (claimed.contains(id)) {
          resolved.add(withId(item, nextNew));
          nextNew += 1;
        } else {
          claimed.add(id);
          resolved.add(item);
        };
      };
      out.add(resolved);
    };
    out.toArray();
  };

  // ── Export ──────────────────────────────────────────────────────────────

  func blogEntryJson(e : Types.BlogEntry) : Json.Json {
    Json.obj([
      ("id", Json.int(e.id.toInt())),
      ("title", Json.str(e.title)),
      ("content", Json.str(e.content)),
      ("date", Json.str(e.date)),
      ("createdAt", Json.int(e.createdAt)),
      ("authorPrincipal", Json.str(e.authorPrincipal.toText())),
      ("draft", Json.bool(e.draft)),
    ]);
  };

  func blogListJson(entries : List.List<Types.BlogEntry>) : Json.Json {
    Json.arr(entries.toArray().map(func(e) = blogEntryJson(e)));
  };

  func pageJson(page : ?Types.PageRecord) : Json.Json {
    switch (page) {
      case (?p) {
        Json.obj([
          ("content", Json.str(p.content)),
          ("updatedAt", Json.int(p.updatedAt)),
        ]);
      };
      case null { Json.nullable() };
    };
  };

  func tickerJson(entries : List.List<Types.TickerEntry>) : Json.Json {
    Json.arr(
      entries.toArray().map(func(t) = Json.obj([
        ("id", Json.int(t.id.toInt())),
        ("content", Json.str(t.content)),
        ("order", Json.int(t.order.toInt())),
      ]))
    );
  };

  func contributorJson(c : Types.Contributor) : Json.Json {
    Json.obj([
      ("principal", Json.str(c.principal.toText())),
      ("displayName", Json.str(c.displayName)),
      ("addedAt", Json.int(c.addedAt)),
    ]);
  };

  /// Serialize every content area (the four blog lists with every entry
  /// including draft status, base rules, support page, about page, ticker,
  /// and contributors) into a single downloadable text blob.
  public func exportAll(
    warThreads : List.List<Types.BlogEntry>,
    zteFrank : List.List<Types.BlogEntry>,
    healingForums : List.List<Types.BlogEntry>,
    dragonWind : List.List<Types.BlogEntry>,
    contentState : {
      var baseRules : ?Types.PageRecord;
      var supportPage : ?Types.PageRecord;
      var aboutPage : ?Types.PageRecord;
    },
    ticker : List.List<Types.TickerEntry>,
    contributors : List.List<Types.Contributor>,
  ) : Types.BackupBlob {
    // Emit unique record ids: a freshly exported file never contains repeated
    // ids. Ids that are already unique are preserved unchanged.
    let blog = resolveRepeatedIds(
      [warThreads, zteFrank, healingForums, dragonWind],
      func(e) = e.id,
      func(e, newId) = { e with id = newId },
    );
    let tick = resolveRepeatedIds(
      [ticker],
      func(t) = t.id,
      func(t, newId) = { t with id = newId },
    );
    let json = Json.obj([
      ("version", Json.int(supportedVersion)),
      ("warThreads", blogListJson(blog[0])),
      ("zteFrank", blogListJson(blog[1])),
      ("healingForums", blogListJson(blog[2])),
      ("dragonWind", blogListJson(blog[3])),
      ("baseRules", pageJson(contentState.baseRules)),
      ("supportPage", pageJson(contentState.supportPage)),
      ("aboutPage", pageJson(contentState.aboutPage)),
      ("ticker", tickerJson(tick[0])),
      ("contributors", Json.arr(contributors.toArray().map(func(c) = contributorJson(c)))),
    ]);
    Json.stringify(json, null);
  };

  // ── Bounded export ──────────────────────────────────────────────────────
  //
  // A large snapshot cannot be serialized into one Text in a single message:
  // `Json.stringify` builds a deep Text rope (and the reply would carry the
  // whole document). The export is therefore a deterministic, resumable
  // generator: each `exportStep` renders the NEXT bounded piece from the stable
  // data and returns it to the caller. The session keeps only its cursor/phase/
  // section/pending state (a few hundred bytes) — never the whole document — so
  // peak Wasm memory stays bounded regardless of snapshot size. Concatenating
  // the pieces in order yields exactly the document `exportAll` produces, so a
  // file from this path restores through the existing restore flow.
  //
  // Crucially, no record is ever serialized with `Json.stringify`. That helper
  // builds each string with `Buffer.foldLeft(acc # part)`, a right-nested Text
  // rope whose depth is O(chars); a multi-hundred-KB blog/page content field
  // overflows the canister stack the moment the rope is touched. Instead every
  // record is rendered directly into the piece's flat `[Char]` buffer (a plain
  // array, no rope), and the piece is cut at a byte boundary. A record larger
  // than the cap is emitted across several pieces by resuming at a character
  // offset into its rendered buffer, so the record is rendered exactly once and
  // never re-walked.

  /// Maximum size, in bytes, of the text a single bounded export step emits.
  /// A step accumulates record text into the current piece and flushes
  /// (returns) the piece as soon as it reaches this cap, even mid-batch, so no
  /// single reply carries a large record set. A record whose own serialized
  /// text exceeds the cap is split across several pieces instead.
  public let exportPieceBytes : Nat = 262_144;

  /// Number of export sections: four blog lists, the three static pages, the
  /// ticker, and contributors.
  public let exportSectionCount : Nat = 9;

  /// Whether export section `section` is a JSON array (blog lists 0..3, ticker
  /// 7, contributors 8) rather than a plain object value (static pages 4..6).
  /// Array sections open with `[` and close with `]`; page sections are emitted
  /// as a bare object value with no brackets.
  func isArraySection(section : Nat) : Bool {
    switch (section) {
      case 4 or 5 or 6 { false };
      case _ { true };
    };
  };

  /// The top-level key naming export section `section` (0..8).
  func exportSectionKey(section : Nat) : Text {
    switch (section) {
      case 0 { "warThreads" };
      case 1 { "zteFrank" };
      case 2 { "healingForums" };
      case 3 { "dragonWind" };
      case 4 { "baseRules" };
      case 5 { "supportPage" };
      case 6 { "aboutPage" };
      case 7 { "ticker" };
      case _ { "contributors" };
    };
  };

  /// A human-readable name for export section `section`, used in a specific
  /// failure reason so the admin learns which content area failed.
  public func exportSectionLabel(section : Nat) : Text {
    switch (section) {
      case 0 { "War Threads" };
      case 1 { "ZTE Frank" };
      case 2 { "Healing Forums" };
      case 3 { "Dragon Wind" };
      case 4 { "Base Rules page" };
      case 5 { "Support page" };
      case 6 { "About page" };
      case 7 { "Ticker" };
      case _ { "Contributors" };
    };
  };

  /// The fragment that opens export section `section`: a comma, the quoted key,
  /// a colon, and `[` for an array section (nothing for a page section).
  func exportSectionOpen(section : Nat) : Text {
    ",\"" # exportSectionKey(section) # "\":" # (if (isArraySection(section)) { "[" } else { "" });
  };

  /// The number of records in export section `section` (0 for page sections).
  func exportSectionSize(
    warThreads : List.List<Types.BlogEntry>,
    zteFrank : List.List<Types.BlogEntry>,
    healingForums : List.List<Types.BlogEntry>,
    dragonWind : List.List<Types.BlogEntry>,
    ticker : List.List<Types.TickerEntry>,
    contributors : List.List<Types.Contributor>,
    section : Nat,
  ) : Nat {
    switch (section) {
      case 0 { warThreads.size() };
      case 1 { zteFrank.size() };
      case 2 { healingForums.size() };
      case 3 { dragonWind.size() };
      case 7 { ticker.size() };
      case 8 { contributors.size() };
      case _ { 0 };
    };
  };

  /// The opening fragment of the document: the version field and the opening
  /// brace of the first (blog) section's array.
  public func exportHeader() : Text {
    "{\"version\":" # supportedVersion.toText() # ",\"warThreads\":[";
  };

  /// The closing fragment of the document: the closing brace of the last
  /// (contributors) section's array and the document's closing brace.
  public func exportFooter() : Text {
    "]}";
  };

  // ── Flat JSON rendering ─────────────────────────────────────────────────
  //
  // Records are rendered into a flat `[Char]` buffer rather than a Text rope.
  // The buffer is a plain array, so appending and slicing never recurse; the
  // only Text built from it is one bounded piece, assembled with `buildText`.

  /// The four lowercase hex digits of a 16-bit code point, for a `\uXXXX`
  /// escape of a control character.
  func hex4Chars(code : Nat32) : Text {
    let arr = "0123456789abcdef".toArray();
    var out = "";
    var shift : Nat32 = 12;
    var k = 0;
    while (k < 4) {
      let nibble = Nat32.toNat((code >> shift) & 0xF);
      out := out # arr[nibble].toText();
      shift := shift >> 4;
      k += 1;
    };
    out;
  };

  /// Append the JSON encoding of `s` (with surrounding quotes) to `buf`.
  func pushJsonString(buf : List.List<Char>, s : Text) {
    buf.add('\"');
    for (c in s.chars()) {
      switch (c) {
        case ('\"') { buf.add('\\'); buf.add('\"') };
        case ('\\') { buf.add('\\'); buf.add('\\') };
        case ('\n') { buf.add('\\'); buf.add('n') };
        case ('\r') { buf.add('\\'); buf.add('r') };
        case ('\t') { buf.add('\\'); buf.add('t') };
        case _ {
          let code = c.toNat32();
          if (code == 0x8) { buf.add('\\'); buf.add('b') }
          else if (code == 0xC) { buf.add('\\'); buf.add('f') }
          else if (code < 32) {
            buf.add('\\');
            buf.add('u');
            for (h in hex4Chars(code).chars()) { buf.add(h) };
          } else { buf.add(c) };
        };
      };
    };
    buf.add('\"');
  };

  /// Append the decimal text of a non-negative integer to `buf`.
  func pushNat(buf : List.List<Char>, n : Nat) {
    for (c in n.toText().chars()) { buf.add(c) };
  };

  /// Append the decimal text of a signed integer to `buf`.
  func pushInt(buf : List.List<Char>, n : Int) {
    for (c in n.toText().chars()) { buf.add(c) };
  };

  /// Append a JSON boolean to `buf`.
  func pushBool(buf : List.List<Char>, b : Bool) {
    for (c in (if (b) { "true" } else { "false" }).chars()) { buf.add(c) };
  };

  /// Append a `"key":` member prefix to `buf`.
  func pushKey(buf : List.List<Char>, key : Text) {
    pushJsonString(buf, key);
    buf.add(':');
  };

  /// Append the JSON object for one blog entry to `buf`.
  func pushBlogEntry(buf : List.List<Char>, e : Types.BlogEntry) {
    buf.add('{');
    pushKey(buf, "id"); pushNat(buf, e.id); buf.add(',');
    pushKey(buf, "title"); pushJsonString(buf, e.title); buf.add(',');
    pushKey(buf, "content"); pushJsonString(buf, e.content); buf.add(',');
    pushKey(buf, "date"); pushJsonString(buf, e.date); buf.add(',');
    pushKey(buf, "createdAt"); pushInt(buf, e.createdAt); buf.add(',');
    pushKey(buf, "authorPrincipal"); pushJsonString(buf, e.authorPrincipal.toText()); buf.add(',');
    pushKey(buf, "draft"); pushBool(buf, e.draft);
    buf.add('}');
  };

  /// Append the JSON object for one ticker entry to `buf`.
  func pushTickerEntry(buf : List.List<Char>, t : Types.TickerEntry) {
    buf.add('{');
    pushKey(buf, "id"); pushNat(buf, t.id); buf.add(',');
    pushKey(buf, "content"); pushJsonString(buf, t.content); buf.add(',');
    pushKey(buf, "order"); pushNat(buf, t.order);
    buf.add('}');
  };

  /// Append the JSON object for one contributor to `buf`.
  func pushContributor(buf : List.List<Char>, c : Types.Contributor) {
    buf.add('{');
    pushKey(buf, "principal"); pushJsonString(buf, c.principal.toText()); buf.add(',');
    pushKey(buf, "displayName"); pushJsonString(buf, c.displayName); buf.add(',');
    pushKey(buf, "addedAt"); pushInt(buf, c.addedAt);
    buf.add('}');
  };

  /// Append the JSON value for a static page (object or `null`) to `buf`.
  func pushPage(buf : List.List<Char>, page : ?Types.PageRecord) {
    switch (page) {
      case (?p) {
        buf.add('{');
        pushKey(buf, "content"); pushJsonString(buf, p.content); buf.add(',');
        pushKey(buf, "updatedAt"); pushInt(buf, p.updatedAt);
        buf.add('}');
      };
      case null {
        for (c in "null".chars()) { buf.add(c) };
      };
    };
  };

  /// Append the record at `index` of export section `section` directly into
  /// `buf`. Each section holds a different record type, so the record is
  /// resolved per section rather than through one shared binding (which would
  /// collapse to the lists' common supertype). Rendering straight into the
  /// piece buffer means a record is never materialized as a separate `[Char]`
  /// copy, so a very large record does not transiently triple memory.
  func pushRecord(
    buf : List.List<Char>,
    warThreads : List.List<Types.BlogEntry>,
    zteFrank : List.List<Types.BlogEntry>,
    healingForums : List.List<Types.BlogEntry>,
    dragonWind : List.List<Types.BlogEntry>,
    ticker : List.List<Types.TickerEntry>,
    contributors : List.List<Types.Contributor>,
    section : Nat,
    index : Nat,
  ) {
    switch (section) {
      case 0 { pushBlogEntry(buf, warThreads.at(index)) };
      case 1 { pushBlogEntry(buf, zteFrank.at(index)) };
      case 2 { pushBlogEntry(buf, healingForums.at(index)) };
      case 3 { pushBlogEntry(buf, dragonWind.at(index)) };
      case 7 { pushTickerEntry(buf, ticker.at(index)) };
      case _ { pushContributor(buf, contributors.at(index)) };
    };
  };

  /// Append the static page in export section `section` (4..6) into `buf`.
  func pushPageSection(
    buf : List.List<Char>,
    contentState : {
      var baseRules : ?Types.PageRecord;
      var supportPage : ?Types.PageRecord;
      var aboutPage : ?Types.PageRecord;
    },
    section : Nat,
  ) {
    let page = switch (section) {
      case 4 { contentState.baseRules };
      case 5 { contentState.supportPage };
      case _ { contentState.aboutPage };
    };
    pushPage(buf, page);
  };

  /// The largest character index `end` (with `start < end <= chars.size()`) such
  /// that the UTF-8 byte length of `chars[start..end)` does not exceed `maxBytes`.
  /// A single character wider than `maxBytes` is still emitted alone so the
  /// caller always makes progress.
  func byteBoundEnd(chars : [Char], start : Nat, maxBytes : Nat) : Nat {
    let size = chars.size();
    var i = start;
    var bytes = 0;
    while (i < size) {
      let w = chars[i].toNat32();
      let len = if (w < 0x80) { 1 } else if (w < 0x800) { 2 } else if (w < 0x10000) { 3 } else { 4 };
      if (bytes + len > maxBytes) { break };
      bytes += len;
      i += 1;
    };
    if (i == start and start < size) { start + 1 } else { i };
  };

  /// Emit the next bounded piece of the export document.
  ///
  /// `section` / `cursor` locate the next record to serialize (`cursor` is a
  /// record index into the current section). `pending` / `pendingOffset` carry
  /// the remainder of a single record whose serialized text is larger than the
  /// byte cap, so it is split across several pieces instead of being emitted in
  /// one oversized reply. Returns the emitted piece, the advanced
  /// (`section`, `cursor`, `pending`, `pendingOffset`), and whether the export
  /// is finished. The caller returns the piece to the client and repeats until
  /// `done = true`; the session never retains the emitted pieces.
  ///
  /// The piece is bounded by BYTES, not by record count: records are
  /// accumulated into the current piece and the piece is flushed as soon as it
  /// reaches `exportPieceBytes`, even mid-batch. The header already opens the
  /// first (blog) array. Each array section emits its records comma-separated,
  /// then closes its array and opens the next section's key + array. The
  /// static-page sections (4..6) each emit their whole value in one piece (a
  /// page is a single small record). The final step closes the last array and
  /// the document. Concatenating every piece in order yields exactly the
  /// document `exportAll` produces.
  public func exportStep(
    warThreads : List.List<Types.BlogEntry>,
    zteFrank : List.List<Types.BlogEntry>,
    healingForums : List.List<Types.BlogEntry>,
    dragonWind : List.List<Types.BlogEntry>,
    contentState : {
      var baseRules : ?Types.PageRecord;
      var supportPage : ?Types.PageRecord;
      var aboutPage : ?Types.PageRecord;
    },
    ticker : List.List<Types.TickerEntry>,
    contributors : List.List<Types.Contributor>,
    section : Nat,
    cursor : Nat,
    pending : Text,
    pendingOffset : Nat,
  ) : Result.Result<(Text, Nat, Nat, Text, Nat, Bool), Types.ExportError> {
    var sec = section;
    var cur = cursor;
    var pend = pending;
    var off = pendingOffset;
    let out = List.empty<Char>();
    var size = 0;
    // The very first step (nothing emitted yet) opens the document with the
    // header, which also opens the first (blog) section's array. `headerOnly`
    // records that the current piece holds only the header so far, so the step
    // never flushes before at least one record byte is added (which would make
    // the next call re-emit the header).
    var headerOnly = false;
    if (sec == 0 and cur == 0 and pend.size() == 0 and off == 0) {
      let header = exportHeader();
      for (c in header.chars()) { out.add(c) };
      size += header.encodeUtf8().size();
      headerOnly := true;
    };
    // The loop inlines the flush logic so it can `return` the piece as soon as
    // it reaches the byte cap.
    label step loop {
      if (sec >= exportSectionCount) { break step };
      // Resume an oversized record that was split across pieces. `pend` is the
      // record's full rendered text; `off` is the character offset to resume at.
      if (pend.size() > 0) {
        let pendChars = pend.toArray();
        let pendSize = pendChars.size();
        if (off < pendSize) {
          let end = byteBoundEnd(pendChars, off, exportPieceBytes);
          var k = off;
          while (k < end) { out.add(pendChars[k]); k += 1 };
          if (end < pendSize) {
            return #ok((buildText(out.toArray(), 0, out.size()), sec, cur, pend, end, false));
          };
          size += buildText(pendChars, off, end).encodeUtf8().size();
        };
        pend := "";
        off := 0;
        cur += 1;
        if (size >= exportPieceBytes) {
          return #ok((buildText(out.toArray(), 0, out.size()), sec, cur, pend, off, false));
        };
      };
      switch (sec) {
        case 4 or 5 or 6 {
          // Static page: one small value, emitted whole, then advance.
          let pageBuf = List.empty<Char>();
          pushPageSection(pageBuf, contentState, sec);
          let pageChars = pageBuf.toArray();
          let pageBytes = buildText(pageChars, 0, pageChars.size()).encodeUtf8().size();
          if (size > 0 and size + pageBytes > exportPieceBytes) {
            return #ok((buildText(out.toArray(), 0, out.size()), sec, cur, pend, off, false));
          };
          for (c in pageChars.values()) { out.add(c) };
          size += pageBytes;
          sec += 1;
          cur := 0;
          if (sec < exportSectionCount) {
            let open = exportSectionOpen(sec);
            for (c in open.chars()) { out.add(c) };
            size += open.encodeUtf8().size();
          };
          if (size >= exportPieceBytes) {
            return #ok((buildText(out.toArray(), 0, out.size()), sec, cur, pend, off, false));
          };
        };
        case _ {
          // Each section holds a different record type, so the list and its
          // size are resolved per section rather than through one shared
          // binding (which would collapse to the lists' common supertype).
          let sectionSize = exportSectionSize(warThreads, zteFrank, healingForums, dragonWind, ticker, contributors, sec);
          if (cur >= sectionSize) {
            // Section exhausted. Close its array only when another section
            // follows: the final array section's closing `]` is emitted by
            // `exportFooter` (`]}`), so emitting it here too would produce a
            // malformed `]]}` tail. When a next section exists, close this
            // array and open the next section's key + array.
            sec += 1;
            cur := 0;
            if (sec < exportSectionCount) {
              out.add(']');
              size += 1;
              let open = exportSectionOpen(sec);
              for (c in open.chars()) { out.add(c) };
              size += open.encodeUtf8().size();
            };
            if (size >= exportPieceBytes) {
              return #ok((buildText(out.toArray(), 0, out.size()), sec, cur, pend, off, false));
            };
          } else {
            // Render the record (with its leading comma when it is not the
            // first in its section) into a scratch buffer, then decide whether
            // it fits in the current piece.
            let recBuf = List.empty<Char>();
            if (cur != 0) { recBuf.add(',') };
            pushRecord(recBuf, warThreads, zteFrank, healingForums, dragonWind, ticker, contributors, sec, cur);
            let recChars = recBuf.toArray();
            let recBytes = buildText(recChars, 0, recChars.size()).encodeUtf8().size();
            if (recBytes > exportPieceBytes) {
              // A single record larger than the cap: split it across pieces.
              // Flush whatever is already accumulated first (unless it is only
              // the header), then emit the record's leading chunk and store the
              // remainder for the next call. `cur` advances only once the whole
              // record is emitted.
              if (size > 0 and not headerOnly) {
                return #ok((buildText(out.toArray(), 0, out.size()), sec, cur, pend, off, false));
              };
              let end = byteBoundEnd(recChars, 0, exportPieceBytes);
              var k = 0;
              while (k < end) { out.add(recChars[k]); k += 1 };
              headerOnly := false;
              return #ok((buildText(out.toArray(), 0, out.size()), sec, cur, buildText(recChars, 0, recChars.size()), end, false));
            };
            if (size > 0 and not headerOnly and size + recBytes > exportPieceBytes) {
              // Flush the current piece; this record starts the next one.
              return #ok((buildText(out.toArray(), 0, out.size()), sec, cur, pend, off, false));
            };
            for (c in recChars.values()) { out.add(c) };
            size += recBytes;
            headerOnly := false;
            cur += 1;
            if (size >= exportPieceBytes) {
              return #ok((buildText(out.toArray(), 0, out.size()), sec, cur, pend, off, false));
            };
          };
        };
      };
    };
    let done = sec >= exportSectionCount;
    if (done) { for (c in exportFooter().chars()) { out.add(c) } };
    #ok((buildText(out.toArray(), 0, out.size()), sec, cur, pend, off, done));
  };




  // ── Safe Text construction ──────────────────────────────────────────────
  //
  // Motoko `Text` is a rope: `Text.fromIter` (and any repeated `#`) builds a
  // concatenation tree whose depth grows with the number of pieces, and every
  // traversal of that tree (`.size()`, `.toArray()`, a further `#`) recurses
  // over that depth. A Text assembled from more than ~150,000 single-character
  // pieces therefore overflows the canister stack the moment it is touched —
  // which is exactly what a multi-megabyte backup record does.
  //
  // `buildText` avoids that by assembling the value from fixed-size blocks and
  // joining the (shallow) block Texts, so the rope depth is O(n / blockSize)
  // instead of O(n). Every Text this module builds from raw characters goes
  // through it.

  /// Characters per block when assembling a Text from a character array. Small
  /// enough that a block's own rope stays far below the stack limit, large
  /// enough that the number of blocks (and so the joined rope's depth) stays
  /// small even for a multi-megabyte value.
  let textBlockSize : Nat = 4096;

  /// Build a Text from `chars[start..end)` without ever creating a deep rope.
  func buildText(chars : [Char], start : Nat, end : Nat) : Text {
    if (end <= start) { return "" };
    let blocks = List.empty<Text>();
    var i = start;
    while (i < end) {
      let stop = if (i + textBlockSize < end) { i + textBlockSize } else { end };
      let buf = List.empty<Char>();
      var j = i;
      while (j < stop) {
        buf.add(chars[j]);
        j += 1;
      };
      blocks.add(Text.fromIter(buf.values()));
      i := stop;
    };
    blocks.values().join("");
  };

  // ── Raw-text JSON scanning ──────────────────────────────────────────────
  //
  // The restore path never hands a whole record to `Json.parse`: the json
  // package's lexer rebuilds every string with `Text.fromIter`, so parsing a
  // record that carries a multi-megabyte field would overflow the stack. These
  // helpers instead walk the payload as characters and return index spans, and
  // decode each field directly. Their cost is linear in the characters they
  // actually visit.

  func isWs(c : Char) : Bool {
    c == ' ' or c == '\t' or c == '\n' or c == '\r';
  };

  /// Index of the first non-whitespace character at or after `i`.
  func skipWs(chars : [Char], i : Nat) : Nat {
    var j = i;
    while (j < chars.size() and isWs(chars[j])) { j += 1 };
    j;
  };

  /// Given `i` at an opening `"`, return the index just past the closing `"`,
  /// honouring backslash escapes.
  func skipString(chars : [Char], i : Nat) : Nat {
    var j = i + 1;
    while (j < chars.size()) {
      let c = chars[j];
      if (c == '\\') { j += 2 } else if (c == '\"') { return j + 1 } else { j += 1 };
    };
    j;
  };

  /// Given `i` at the first character of a JSON value, return the index just
  /// past that value. Strings, objects and arrays are skipped structurally;
  /// scalars run to the next delimiter.
  func skipValue(chars : [Char], i : Nat) : Nat {
    let start = skipWs(chars, i);
    if (start >= chars.size()) { return start };
    let c = chars[start];
    if (c == '\"') { return skipString(chars, start) };
    if (c == '{' or c == '[') {
      let close = if (c == '{') { '}' } else { ']' };
      var depth = 0;
      var j = start;
      while (j < chars.size()) {
        let d = chars[j];
        if (d == '\"') {
          j := skipString(chars, j);
        } else {
          if (d == c) { depth += 1 } else if (d == close) {
            depth -= 1;
            if (depth == 0) { return j + 1 };
          };
          j += 1;
        };
      };
      return j;
    };
    // Scalar: number, true, false, null.
    var j = start;
    while (j < chars.size()) {
      let d = chars[j];
      if (d == ',' or d == '}' or d == ']' or isWs(d)) { return j };
      j += 1;
    };
    j;
  };

  /// Find the span `(start, end)` of the value for top-level key `key`, where
  /// `start` is the first character of the value and `end` is one past its last
  /// character. Returns null when the key is absent.
  func findFieldSpan(chars : [Char], key : Text) : ?(Nat, Nat) {
    var i = skipWs(chars, 0);
    if (i >= chars.size() or chars[i] != '{') { return null };
    i += 1;
    loop {
      i := skipWs(chars, i);
      if (i >= chars.size() or chars[i] == '}') { return null };
      if (chars[i] != '\"') { return null };
      let keyEnd = skipString(chars, i);
      let name = decodeString(chars, i, keyEnd);
      i := skipWs(chars, keyEnd);
      if (i >= chars.size() or chars[i] != ':') { return null };
      let valueStart = skipWs(chars, i + 1);
      let valueEnd = skipValue(chars, valueStart);
      if (name == key) { return ?(valueStart, valueEnd) };
      i := skipWs(chars, valueEnd);
      if (i < chars.size() and chars[i] == ',') { i += 1 } else { return null };
    };
  };

  /// The span of section `section`'s array, or null when the field is absent or
  /// JSON null.
  func sectionArraySpan(chars : [Char], section : Nat) : ?(Nat, Nat) {
    switch (findFieldSpan(chars, sectionKey(section))) {
      case (?(s, e)) {
        if (s < chars.size() and chars[s] == '[') { ?(s, e) } else { null };
      };
      case null { null };
    };
  };

  /// Given `from` inside an array whose closing bracket is at `arrayEnd`, return
  /// the span of the next element, or null when the array is exhausted.
  func nextElementSpan(chars : [Char], from : Nat, arrayEnd : Nat) : ?(Nat, Nat) {
    var i = skipWs(chars, from);
    if (i >= arrayEnd) { return null };
    if (chars[i] == ']') { return null };
    if (chars[i] == ',') {
      i := skipWs(chars, i + 1);
      if (i >= arrayEnd or chars[i] == ']') { return null };
    };
    let end = skipValue(chars, i);
    ?(i, end);
  };

  // ── Field decoding ──────────────────────────────────────────────────────

  func invalidField(path : Text, detail : Text) : Types.RestoreError {
    #invalidField({ path; detail });
  };

  /// Decode a JSON string value spanning `chars[start..end)`, where `start` is
  /// the opening quote and `end` is one past the closing quote. The common
  /// escape-free case is built straight from the raw characters; escaped values
  /// are decoded into a character list first. Either way the result is built
  /// with `buildText`, so a multi-megabyte field never creates a deep rope.
  func decodeString(chars : [Char], start : Nat, end : Nat) : Text {
    let innerStart = start + 1;
    let innerEnd = if (end > innerStart) { Nat.sub(end, 1) } else { innerStart };
    var hasEscape = false;
    var i = innerStart;
    while (i < innerEnd) {
      if (chars[i] == '\\') { hasEscape := true; break };
      i += 1;
    };
    if (not hasEscape) { return buildText(chars, innerStart, innerEnd) };
    let out = List.empty<Char>();
    var j = innerStart;
    while (j < innerEnd) {
      let c = chars[j];
      if (c == '\\' and j + 1 < innerEnd) {
        let e = chars[j + 1];
        switch (e) {
          case '\"' { out.add('\"') };
          case '\\' { out.add('\\') };
          case '/' { out.add('/') };
          case 'b' { out.add('\u{08}') };
          case 'f' { out.add('\u{0C}') };
          case 'n' { out.add('\n') };
          case 'r' { out.add('\r') };
          case 't' { out.add('\t') };
          case 'u' {
            if (j + 5 < innerEnd) {
              switch (hex4(chars, j + 2)) {
                case (?cp) { out.add(cp.toChar()) };
                case null {};
              };
              j += 4;
            };
          };
          case _ { out.add(e) };
        };
        j += 2;
      } else {
        out.add(c);
        j += 1;
      };
    };
    let arr = out.toArray();
    buildText(arr, 0, arr.size());
  };

  /// Read four hex digits starting at `i` as a Unicode code point.
  func hex4(chars : [Char], i : Nat) : ?Nat32 {
    var value : Nat32 = 0;
    var k = 0;
    while (k < 4) {
      let idx = i + k;
      if (idx >= chars.size()) { return null };
      let d = hexDigit(chars[idx]);
      switch (d) {
        case (?v) { value := value * 16 + v };
        case null { return null };
      };
      k += 1;
    };
    ?value;
  };

  func hexDigit(c : Char) : ?Nat32 {
    let code = c.toNat32();
    if (code >= 0x30 and code <= 0x39) { ?(code - 0x30) }
    else if (code >= 0x41 and code <= 0x46) { ?(code - 0x41 + 10) }
    else if (code >= 0x61 and code <= 0x66) { ?(code - 0x61 + 10) }
    else { null };
  };

  /// Decode a required string field of the object spanning `chars[objStart..objEnd)`.
  func reqText(chars : [Char], objStart : Nat, objEnd : Nat, key : Text) : Result.Result<Text, Types.RestoreError> {
    switch (memberSpan(chars, objStart, objEnd, key)) {
      case (?(s, e)) {
        if (s < chars.size() and chars[s] == '\"') { #ok(decodeString(chars, s, e)) }
        else { #err(invalidField(key, "expected text")) };
      };
      case null { #err(invalidField(key, "missing required field")) };
    };
  };

  /// Decode a required non-negative integer field.
  func reqNat(chars : [Char], objStart : Nat, objEnd : Nat, key : Text) : Result.Result<Nat, Types.RestoreError> {
    switch (memberSpan(chars, objStart, objEnd, key)) {
      case (?(s, e)) {
        var i = skipWs(chars, s);
        var n : Nat = 0;
        var any = false;
        while (i < e and chars[i] >= '0' and chars[i] <= '9') {
          n := n * 10 + Nat32.toNat(chars[i].toNat32() - 0x30);
          any := true;
          i += 1;
        };
        if (not any) { #err(invalidField(key, "expected integer")) } else { #ok(n) };
      };
      case null { #err(invalidField(key, "missing required field")) };
    };
  };

  /// Decode a required signed integer field.
  func reqInt(chars : [Char], objStart : Nat, objEnd : Nat, key : Text) : Result.Result<Int, Types.RestoreError> {
    switch (memberSpan(chars, objStart, objEnd, key)) {
      case (?(s, e)) {
        var i = skipWs(chars, s);
        var negative = false;
        if (i < e and chars[i] == '-') { negative := true; i += 1 };
        var n : Nat = 0;
        var any = false;
        while (i < e and chars[i] >= '0' and chars[i] <= '9') {
          n := n * 10 + Nat32.toNat(chars[i].toNat32() - 0x30);
          any := true;
          i += 1;
        };
        if (not any) { #err(invalidField(key, "expected integer")) }
        else if (negative) { #ok(-n.toInt()) }
        else { #ok(n.toInt()) };
      };
      case null { #err(invalidField(key, "missing required field")) };
    };
  };

  /// Decode a required boolean field.
  func reqBool(chars : [Char], objStart : Nat, objEnd : Nat, key : Text) : Result.Result<Bool, Types.RestoreError> {
    switch (memberSpan(chars, objStart, objEnd, key)) {
      case (?(s, e)) {
        let text = buildText(chars, s, e);
        if (text == "true") { #ok(true) }
        else if (text == "false") { #ok(false) }
        else { #err(invalidField(key, "expected boolean")) };
      };
      case null { #err(invalidField(key, "missing required field")) };
    };
  };

  /// Decode a required principal field. A clearly malformed principal string is
  /// reported as an invalid field rather than trapping.
  func reqPrincipal(chars : [Char], objStart : Nat, objEnd : Nat, key : Text) : Result.Result<Principal, Types.RestoreError> {
    switch (reqText(chars, objStart, objEnd, key)) {
      case (#err(e)) { #err(e) };
      case (#ok(s)) {
        if (not isPrincipalText(s)) {
          #err(invalidField(key, "invalid principal"));
        } else {
          #ok(Principal.fromText(s));
        };
      };
    };
  };

  /// Lightweight principal-text shape check: lowercase base32 (a-z, 2-7) with
  /// optional `-` separators, 7 to 63 characters. Guards `Principal.fromText`,
  /// which traps on malformed input.
  func isPrincipalText(s : Text) : Bool {
    let size = s.size();
    if (size < 7 or size > 63) { return false };
    for (c in s.chars()) {
      let ok = (c >= 'a' and c <= 'z') or (c >= '2' and c <= '7') or c == '-';
      if (not ok) { return false };
    };
    true;
  };

  /// Find the span of the value for `key` inside the object spanning
  /// `chars[objStart..objEnd)`, where `objStart` is at `{` and `objEnd` is one
  /// past `}`. Returns null when the key is absent.
  func memberSpan(chars : [Char], objStart : Nat, objEnd : Nat, key : Text) : ?(Nat, Nat) {
    var i = skipWs(chars, objStart + 1);
    loop {
      if (i >= objEnd or chars[i] == '}') { return null };
      if (chars[i] != '\"') { return null };
      let keyEnd = skipString(chars, i);
      let name = decodeString(chars, i, keyEnd);
      i := skipWs(chars, keyEnd);
      if (i >= objEnd or chars[i] != ':') { return null };
      let valueStart = skipWs(chars, i + 1);
      let valueEnd = skipValue(chars, valueStart);
      if (name == key) { return ?(valueStart, valueEnd) };
      i := skipWs(chars, valueEnd);
      if (i < objEnd and chars[i] == ',') { i += 1 } else { return null };
    };
  };

  // ── Record parsing (from raw character spans) ───────────────────────────

  func parseBlogEntry(chars : [Char], start : Nat, end : Nat) : Result.Result<Types.BlogEntry, Types.RestoreError> {
    if (start >= chars.size() or chars[start] != '{') {
      return #err(invalidField("blogEntry", "expected object"));
    };
    let id = reqNat(chars, start, end, "id");
    let title = reqText(chars, start, end, "title");
    let content = reqText(chars, start, end, "content");
    let date = reqText(chars, start, end, "date");
    let createdAt = reqInt(chars, start, end, "createdAt");
    let authorPrincipal = reqPrincipal(chars, start, end, "authorPrincipal");
    let draft = reqBool(chars, start, end, "draft");
    switch (id, title, content, date, createdAt, authorPrincipal, draft) {
      case (#ok(id), #ok(title), #ok(content), #ok(date), #ok(createdAt), #ok(authorPrincipal), #ok(draft)) {
        #ok({ id; title; content; date; createdAt; authorPrincipal; draft });
      };
      case (#err(e), _, _, _, _, _, _) { #err(e) };
      case (_, #err(e), _, _, _, _, _) { #err(e) };
      case (_, _, #err(e), _, _, _, _) { #err(e) };
      case (_, _, _, #err(e), _, _, _) { #err(e) };
      case (_, _, _, _, #err(e), _, _) { #err(e) };
      case (_, _, _, _, _, #err(e), _) { #err(e) };
      case (_, _, _, _, _, _, #err(e)) { #err(e) };
    };
  };

  func parseTickerEntry(chars : [Char], start : Nat, end : Nat) : Result.Result<Types.TickerEntry, Types.RestoreError> {
    if (start >= chars.size() or chars[start] != '{') {
      return #err(invalidField("tickerEntry", "expected object"));
    };
    switch (reqNat(chars, start, end, "id"), reqText(chars, start, end, "content"), reqNat(chars, start, end, "order")) {
      case (#ok(id), #ok(content), #ok(order)) { #ok({ id; content; order }) };
      case (#err(e), _, _) { #err(e) };
      case (_, #err(e), _) { #err(e) };
      case (_, _, #err(e)) { #err(e) };
    };
  };

  func parseContributor(chars : [Char], start : Nat, end : Nat) : Result.Result<Types.Contributor, Types.RestoreError> {
    if (start >= chars.size() or chars[start] != '{') {
      return #err(invalidField("contributor", "expected object"));
    };
    switch (reqPrincipal(chars, start, end, "principal"), reqText(chars, start, end, "displayName"), reqInt(chars, start, end, "addedAt")) {
      case (#ok(principal), #ok(displayName), #ok(addedAt)) { #ok({ principal; displayName; addedAt }) };
      case (#err(e), _, _) { #err(e) };
      case (_, #err(e), _) { #err(e) };
      case (_, _, #err(e)) { #err(e) };
    };
  };

  /// Parse the `version` field of the payload without parsing the whole
  /// document. Returns an error when absent or not the supported integer.
  public func parseVersion(chars : [Char]) : Result.Result<(), Types.RestoreError> {
    switch (findFieldSpan(chars, "version")) {
      case (?(s, e)) {
        var i = skipWs(chars, s);
        var negative = false;
        if (i < e and chars[i] == '-') { negative := true; i += 1 };
        var n : Nat = 0;
        var any = false;
        while (i < e and chars[i] >= '0' and chars[i] <= '9') {
          n := n * 10 + Nat32.toNat(chars[i].toNat32() - 0x30);
          any := true;
          i += 1;
        };
        if (not any) {
          #err(#unsupportedVersion({ found = ?buildText(chars, s, e) }));
        } else if (negative or n != supportedVersion.toNat()) {
          #err(#unsupportedVersion({ found = ?buildText(chars, s, e) }));
        } else {
          #ok(());
        };
      };
      case null { #err(#unsupportedVersion({ found = null })) };
    };
  };

  /// Parse the three optional static pages from the payload without parsing the
  /// whole document. Nothing is mutated.
  public func parsePages(chars : [Char]) : Result.Result<{
    baseRules : ?Types.PageRecord;
    supportPage : ?Types.PageRecord;
    aboutPage : ?Types.PageRecord;
  }, Types.RestoreError> {
    let baseRules = switch (parsePageField(chars, "baseRules")) {
      case (#ok(p)) { p };
      case (#err(e)) { return #err(e) };
    };
    let supportPage = switch (parsePageField(chars, "supportPage")) {
      case (#ok(p)) { p };
      case (#err(e)) { return #err(e) };
    };
    let aboutPage = switch (parsePageField(chars, "aboutPage")) {
      case (#ok(p)) { p };
      case (#err(e)) { return #err(e) };
    };
    #ok({ baseRules; supportPage; aboutPage });
  };

  func parsePageField(chars : [Char], key : Text) : Result.Result<?Types.PageRecord, Types.RestoreError> {
    switch (findFieldSpan(chars, key)) {
      case (?(s, e)) {
        if (s >= chars.size()) { return #ok(null) };
        if (chars[s] == 'n') { return #ok(null) };
        if (chars[s] != '{') { return #err(invalidField(key, "expected object or null")) };
        switch (reqText(chars, s, e, "content"), reqInt(chars, s, e, "updatedAt")) {
          case (#ok(content), #ok(updatedAt)) { #ok(?{ content; updatedAt }) };
          case (#err(err), _) { #err(err) };
          case (_, #err(err)) { #err(err) };
        };
      };
      case null { #ok(null) };
    };
  };

  /// Parse an assembled backup blob and repopulate every content area,
  /// overwriting the current data (destructive). Tolerates extra/unknown
  /// top-level fields and missing optional fields. Returns a machine-readable
  /// error instead of trapping; on error no state is modified.
  public func restoreAll(
    blob : Types.BackupBlob,
    warThreads : List.List<Types.BlogEntry>,
    zteFrank : List.List<Types.BlogEntry>,
    healingForums : List.List<Types.BlogEntry>,
    dragonWind : List.List<Types.BlogEntry>,
    blogState : { var nextId : Nat },
    contentState : {
      var baseRules : ?Types.PageRecord;
      var supportPage : ?Types.PageRecord;
      var aboutPage : ?Types.PageRecord;
    },
    ticker : List.List<Types.TickerEntry>,
    tickerState : { var nextId : Nat },
    contributors : List.List<Types.Contributor>,
  ) : Result.Result<Types.RestoreSummary, Types.RestoreError> {
    // 1. Scan the payload as raw characters. Nothing is mutated until every
    // field is validated. The whole document is never handed to `Json.parse`,
    // so a large record cannot overflow the stack.
    let chars = blob.toArray();
    if (skipWs(chars, 0) >= chars.size() or chars[skipWs(chars, 0)] != '{') {
      return #err(#invalidJson({ detail = "top-level value is not an object" }));
    };

    // 2. Version must be present and supported.
    switch (parseVersion(chars)) {
      case (#ok()) {};
      case (#err(e)) { return #err(e) };
    };

    // 3. Optional static pages (absent or null tolerated as unset).
    let pages = switch (parsePages(chars)) {
      case (#ok(p)) { p };
      case (#err(e)) { return #err(e) };
    };

    // 4. Parse every record before touching live state. `parseSection` returns
    // section-tagged items; unwrap each section to its concrete record type so
    // the single-shot path can reuse the same id-remapping helpers as the
    // bounded path.
    let newWarThreads = switch (parseSection(chars, 0)) {
      case (#ok(l)) { unwrapBlogs(l) };
      case (#err(e)) { return #err(e) };
    };
    let newZteFrank = switch (parseSection(chars, 1)) {
      case (#ok(l)) { unwrapBlogs(l) };
      case (#err(e)) { return #err(e) };
    };
    let newHealingForums = switch (parseSection(chars, 2)) {
      case (#ok(l)) { unwrapBlogs(l) };
      case (#err(e)) { return #err(e) };
    };
    let newDragonWind = switch (parseSection(chars, 3)) {
      case (#ok(l)) { unwrapBlogs(l) };
      case (#err(e)) { return #err(e) };
    };
    let newTicker = switch (parseSection(chars, 4)) {
      case (#ok(l)) { unwrapTickers(l) };
      case (#err(e)) { return #err(e) };
    };
    let newContributors = switch (parseSection(chars, 5)) {
      case (#ok(l)) { unwrapContributors(l) };
      case (#err(e)) { return #err(e) };
    };

    // 5. Resolve repeated ids deterministically, then apply. From here on the
    // payload is fully validated. Every record is kept: the first occurrence of
    // an id is preserved and each repeat gets a fresh id above the maximum, so
    // restoring the same file always yields the same ids.
    let blog = resolveRepeatedIds(
      [newWarThreads, newZteFrank, newHealingForums, newDragonWind],
      func(e) = e.id,
      func(e, newId) = { e with id = newId },
    );
    let tick = resolveRepeatedIds(
      [newTicker],
      func(t) = t.id,
      func(t, newId) = { t with id = newId },
    );
    let resolvedWarThreads = blog[0];
    let resolvedZteFrank = blog[1];
    let resolvedHealingForums = blog[2];
    let resolvedDragonWind = blog[3];
    let resolvedTicker = tick[0];

    replaceAll(warThreads, resolvedWarThreads);
    replaceAll(zteFrank, resolvedZteFrank);
    replaceAll(healingForums, resolvedHealingForums);
    replaceAll(dragonWind, resolvedDragonWind);
    replaceAll(ticker, resolvedTicker);
    replaceAll(contributors, newContributors);

    contentState.baseRules := pages.baseRules;
    contentState.supportPage := pages.supportPage;
    contentState.aboutPage := pages.aboutPage;

    // Reset id counters past the highest restored id so future inserts do not
    // collide with restored records.
    blogState.nextId := nextIdAfter(
      [resolvedWarThreads, resolvedZteFrank, resolvedHealingForums, resolvedDragonWind],
      func(e : Types.BlogEntry) : Nat { e.id }
    );
    tickerState.nextId := nextIdAfter([resolvedTicker], func(t : Types.TickerEntry) : Nat { t.id });

    let pagesSet = List.empty<Text>();
    if (pages.baseRules != null) { pagesSet.add("baseRules") };
    if (pages.supportPage != null) { pagesSet.add("supportPage") };
    if (pages.aboutPage != null) { pagesSet.add("aboutPage") };

    #ok({
      warThreads = resolvedWarThreads.size();
      zteFrank = resolvedZteFrank.size();
      healingForums = resolvedHealingForums.size();
      dragonWind = resolvedDragonWind.size();
      ticker = resolvedTicker.size();
      contributors = newContributors.size();
      pagesSet = pagesSet.toArray();
    });
  };

  /// Replace every element of `target` with the elements of `source`.
  func replaceAll<T>(target : List.List<T>, source : List.List<T>) {
    target.clear();
    for (item in source.values()) {
      target.add(item);
    };
  };

  // ── Bounded chunked restore ─────────────────────────────────────────────
  //
  // A large snapshot cannot be parsed and applied in a single message without
  // exceeding the per-message instruction limit. The commit is therefore split
  // into bounded steps driven by the caller. Crucially, the payload is NEVER
  // parsed as a whole: the assembled blob is scanned as raw characters, and
  // each record is sliced out and parsed on its own. That keeps the cost of
  // every message proportional to one batch of records, not to the size of the
  // document, and avoids the O(n^2) array building the JSON parser performs on
  // a large array.

  /// A record parsed from one section of a restore payload, tagged by section.
  public type StagedItem = {
    #blog : Types.BlogEntry;
    #ticker : Types.TickerEntry;
    #contributor : Types.Contributor;
  };

  /// The top-level key naming section `section` (0..5).
  func sectionKey(section : Nat) : Text {
    switch (section) {
      case 0 { "warThreads" };
      case 1 { "zteFrank" };
      case 2 { "healingForums" };
      case 3 { "dragonWind" };
      case 4 { "ticker" };
      case _ { "contributors" };
    };
  };

  func parseSectionItem(section : Nat, chars : [Char], start : Nat, end : Nat) : Result.Result<StagedItem, Types.RestoreError> {
    switch (section) {
      case 4 {
        switch (parseTickerEntry(chars, start, end)) {
          case (#ok(t)) { #ok(#ticker(t)) };
          case (#err(e)) { #err(e) };
        };
      };
      case 5 {
        switch (parseContributor(chars, start, end)) {
          case (#ok(c)) { #ok(#contributor(c)) };
          case (#err(e)) { #err(e) };
        };
      };
      case _ {
        switch (parseBlogEntry(chars, start, end)) {
          case (#ok(e)) { #ok(#blog(e)) };
          case (#err(e)) { #err(e) };
        };
      };
    };
  };

  /// Parse every record of section `section` from the payload. Used by the
  /// single-shot path, which parses the whole document in one message.
  func parseSection(chars : [Char], section : Nat) : Result.Result<List.List<StagedItem>, Types.RestoreError> {
    let out = List.empty<StagedItem>();
    switch (sectionArraySpan(chars, section)) {
      case null { return #ok(out) };
      case (?(arrayStart, arrayEnd)) {
        var cursor = arrayStart + 1;
        loop {
          switch (nextElementSpan(chars, cursor, arrayEnd)) {
            case null { return #ok(out) };
            case (?(start, end)) {
              switch (parseSectionItem(section, chars, start, end)) {
                case (#ok(item)) { out.add(item) };
                case (#err(e)) { return #err(e) };
              };
              cursor := end;
            };
          };
        };
      };
    };
  };

  /// Unwrap a section of section-tagged items into the concrete blog records.
  /// Used by the single-shot path, which parses a whole section at once.
  func unwrapBlogs(items : List.List<StagedItem>) : List.List<Types.BlogEntry> {
    let out = List.empty<Types.BlogEntry>();
    for (item in items.values()) {
      switch (item) {
        case (#blog(e)) { out.add(e) };
        case _ {};
      };
    };
    out;
  };

  /// Unwrap a section of section-tagged items into the concrete ticker records.
  func unwrapTickers(items : List.List<StagedItem>) : List.List<Types.TickerEntry> {
    let out = List.empty<Types.TickerEntry>();
    for (item in items.values()) {
      switch (item) {
        case (#ticker(t)) { out.add(t) };
        case _ {};
      };
    };
    out;
  };

  /// Unwrap a section of section-tagged items into the concrete contributor records.
  func unwrapContributors(items : List.List<StagedItem>) : List.List<Types.Contributor> {
    let out = List.empty<Types.Contributor>();
    for (item in items.values()) {
      switch (item) {
        case (#contributor(c)) { out.add(c) };
        case _ {};
      };
    };
    out;
  };

  func addStaged(staged : Types.StagedRestore, section : Nat, item : StagedItem) {
    switch (item) {
      case (#blog(e)) {
        switch (section) {
          case 0 { staged.warThreads.add(e) };
          case 1 { staged.zteFrank.add(e) };
          case 2 { staged.healingForums.add(e) };
          case _ { staged.dragonWind.add(e) };
        };
      };
      case (#ticker(t)) { staged.ticker.add(t) };
      case (#contributor(c)) { staged.contributors.add(c) };
    };
  };

  /// Stage up to `budget` records starting at (`section`, `cursor`), parsing
  /// each record from its own bounded slice of the payload. `cursor` is a
  /// character offset into the current section's array, so a step resumes
  /// exactly where the previous one stopped instead of rescanning the document.
  /// Returns the advanced cursor and the highest id seen so far. Nothing is
  /// mutated on error, so a failed step leaves the session resumable.
  public func stageBatch(
    chars : [Char],
    staged : Types.StagedRestore,
    section : Nat,
    cursor : Nat,
    budget : Nat,
    maxId : Nat,
  ) : Result.Result<(Nat, Nat, Nat), Types.RestoreError> {
    var sec = section;
    var cur = cursor;
    var remaining = budget;
    var max = maxId;
    // The current section's array span is resolved once per section, not once
    // per record: `sectionArraySpan` scans the document from the start, so
    // calling it inside the record loop would make a batch cost O(records * n).
    var span : ?(Nat, Nat) = null;
    while (remaining > 0 and sec < sectionCount) {
      let (arrayStart, arrayEnd) = switch (span) {
        case (?s) { s };
        case null {
          switch (sectionArraySpan(chars, sec)) {
            case (?sp) { span := ?sp; sp };
            case null {
              // Absent or null section: nothing to stage, move on.
              sec += 1;
              cur := 0;
              continue;
            };
          };
        };
      };
      let element = nextElementSpan(chars, if (cur == 0) { arrayStart + 1 } else { cur }, arrayEnd);
      switch (element) {
        case null {
          sec += 1;
          cur := 0;
          span := null;
        };
        case (?(start, end)) {
          switch (parseSectionItem(sec, chars, start, end)) {
            case (#ok(item)) {
              switch (item) {
                case (#blog(e)) { if (e.id > max) { max := e.id } };
                case (#ticker(t)) { if (t.id > max) { max := t.id } };
                case (#contributor(_)) {};
              };
              addStaged(staged, sec, item);
            };
            case (#err(e)) { return #err(e) };
          };
          cur := end;
          remaining -= 1;
        };
      };
    };
    #ok((sec, cur, max));
  };

  /// Append the staged record at `index` of section `section` to the live list,
  /// resolving a repeated id against the running `claimed` set. The first
  /// occurrence of an id is preserved; each repeat is assigned `nextNew`, which
  /// advances. Returns the (possibly advanced) `nextNew`.
  func applyOne(
    staged : Types.StagedRestore,
    section : Nat,
    index : Nat,
    claimed : Set.Set<Nat>,
    nextNew : Nat,
    warThreads : List.List<Types.BlogEntry>,
    zteFrank : List.List<Types.BlogEntry>,
    healingForums : List.List<Types.BlogEntry>,
    dragonWind : List.List<Types.BlogEntry>,
    ticker : List.List<Types.TickerEntry>,
    contributors : List.List<Types.Contributor>,
  ) : Nat {
    var next = nextNew;
    switch (section) {
      case 0 {
        switch (staged.warThreads.get(index)) {
          case (?e) {
            let (id, n) = resolveId(e.id, claimed, next);
            warThreads.add({ e with id });
            next := n;
          };
          case null {};
        };
      };
      case 1 {
        switch (staged.zteFrank.get(index)) {
          case (?e) {
            let (id, n) = resolveId(e.id, claimed, next);
            zteFrank.add({ e with id });
            next := n;
          };
          case null {};
        };
      };
      case 2 {
        switch (staged.healingForums.get(index)) {
          case (?e) {
            let (id, n) = resolveId(e.id, claimed, next);
            healingForums.add({ e with id });
            next := n;
          };
          case null {};
        };
      };
      case 3 {
        switch (staged.dragonWind.get(index)) {
          case (?e) {
            let (id, n) = resolveId(e.id, claimed, next);
            dragonWind.add({ e with id });
            next := n;
          };
          case null {};
        };
      };
      case 4 {
        switch (staged.ticker.get(index)) {
          case (?t) {
            let (id, n) = resolveId(t.id, claimed, next);
            ticker.add({ t with id });
            next := n;
          };
          case null {};
        };
      };
      case _ {
        switch (staged.contributors.get(index)) {
          case (?c) { contributors.add(c) };
          case null {};
        };
      };
    };
    next;
  };

  /// Resolve one record's id against `claimed`: preserve the first occurrence,
  /// renumber a repeat with `nextNew`. Returns the id to store and the advanced
  /// `nextNew`, which is the next fresh id to hand out.
  func resolveId(id : Nat, claimed : Set.Set<Nat>, nextNew : Nat) : (Nat, Nat) {
    if (claimed.contains(id)) {
      // A repeat: hand out the next fresh id and advance past it.
      claimed.add(nextNew);
      (nextNew, nextNew + 1);
    } else {
      claimed.add(id);
      (id, nextNew);
    };
  };

  /// Apply up to `budget` staged records starting at (`section`, `cursor`) to
  /// the live lists, resolving repeated ids incrementally. Returns the advanced
  /// cursor and the advanced `nextNew`. The live lists must be empty before the
  /// first apply step.
  public func applyBatch(
    staged : Types.StagedRestore,
    warThreads : List.List<Types.BlogEntry>,
    zteFrank : List.List<Types.BlogEntry>,
    healingForums : List.List<Types.BlogEntry>,
    dragonWind : List.List<Types.BlogEntry>,
    ticker : List.List<Types.TickerEntry>,
    contributors : List.List<Types.Contributor>,
    section : Nat,
    cursor : Nat,
    budget : Nat,
    claimed : Set.Set<Nat>,
    nextNew : Nat,
  ) : (Nat, Nat, Nat) {
    var sec = section;
    var cur = cursor;
    var remaining = budget;
    var next = nextNew;
    while (remaining > 0 and sec < sectionCount) {
      let size = switch (sec) {
        case 0 { staged.warThreads.size() };
        case 1 { staged.zteFrank.size() };
        case 2 { staged.healingForums.size() };
        case 3 { staged.dragonWind.size() };
        case 4 { staged.ticker.size() };
        case _ { staged.contributors.size() };
      };
      if (cur >= size) {
        sec += 1;
        cur := 0;
      } else {
        next := applyOne(
          staged,
          sec,
          cur,
          claimed,
          next,
          warThreads,
          zteFrank,
          healingForums,
          dragonWind,
          ticker,
          contributors,
        );
        cur += 1;
        remaining -= 1;
      };
    };
    (sec, cur, next);
  };

  /// Set the static pages, reset the id counters past the highest restored id,
  /// and build the restore summary. Called once, after every staged record has
  /// been applied. The id counters are derived from the already-computed
  /// `maxId` and the running `nextNew`, so this never rescans the staged lists.
  public func finalizeStaged(
    staged : Types.StagedRestore,
    blogState : { var nextId : Nat },
    tickerState : { var nextId : Nat },
    contentState : {
      var baseRules : ?Types.PageRecord;
      var supportPage : ?Types.PageRecord;
      var aboutPage : ?Types.PageRecord;
    },
    nextNew : Nat,
  ) : Types.RestoreSummary {
    contentState.baseRules := staged.baseRules;
    contentState.supportPage := staged.supportPage;
    contentState.aboutPage := staged.aboutPage;

    // `nextNew` starts at `maxId + 1` and advances once per renumbered repeat,
    // so it is always the next unused id: every id below it is either a
    // preserved original or a freshly handed-out repeat. Assigning it directly
    // avoids a `Nat` subtraction the compiler cannot prove safe.
    blogState.nextId := nextNew;
    tickerState.nextId := nextNew;

    let pagesSet = List.empty<Text>();
    if (staged.baseRules != null) { pagesSet.add("baseRules") };
    if (staged.supportPage != null) { pagesSet.add("supportPage") };
    if (staged.aboutPage != null) { pagesSet.add("aboutPage") };

    {
      warThreads = staged.warThreads.size();
      zteFrank = staged.zteFrank.size();
      healingForums = staged.healingForums.size();
      dragonWind = staged.dragonWind.size();
      ticker = staged.ticker.size();
      contributors = staged.contributors.size();
      pagesSet = pagesSet.toArray();
    };
  };

  /// Next id to hand out after restoring: one past the highest id across the
  /// given lists, or 1 when all are empty.
  func nextIdAfter<T>(lists : [List.List<T>], idOf : T -> Nat) : Nat {
    var max = 0;
    for (list in lists.values()) {
      for (item in list.values()) {
        let id = idOf(item);
        if (id > max) { max := id };
      };
    };
    max + 1;
  };
};
