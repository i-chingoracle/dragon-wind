import List "mo:core/List";
import Time "mo:core/Time";
import Types "../types/common";
import BlogTypes "../types/blog";
import Array "mo:core/Array";
import Text "mo:core/Text";
import Result "mo:core/Result";

module {
  /// Paginated result returned by getEntriesPaginated.
  public type PagedResult = {
    entries : [Types.BlogEntry];
    totalCount : Nat;
    totalPages : Nat;
  };

  /// Ascending comparator: display date ascending, then creation time
  /// ascending (earliest created first within a same-day group).
  public func compareByDate(a : Types.BlogEntry, b : Types.BlogEntry) : { #less; #equal; #greater } {
    let dateOrder = Text.compare(a.date, b.date);
    switch (dateOrder) {
      case (#equal) { Int.compare(a.createdAt, b.createdAt) };
      case (other) { other };
    };
  };

  /// Descending comparator: display date descending, then creation time
  /// descending (newest created first within a same-day group).
  public func compareByDateDesc(a : Types.BlogEntry, b : Types.BlogEntry) : { #less; #equal; #greater } {
    let dateOrder = Text.compare(b.date, a.date);
    switch (dateOrder) {
      case (#equal) { Int.compare(b.createdAt, a.createdAt) };
      case (other) { other };
    };
  };

  /// Public list query (homepage / archive). Excludes draft entries —
  /// only published entries are returned, sorted newest-first.
  public func getEntries(
    entries : List.List<Types.BlogEntry>
  ) : [Types.BlogEntry] {
    entries.toArray().filter(func(e) { not e.draft }).sort(compareByDateDesc);
  };

  /// Public single-entry query (BlogEntryPage). Returns null for draft
  /// entries so direct URL access to a draft yields not-found.
  public func getEntry(
    entries : List.List<Types.BlogEntry>,
    id : Types.EntryId,
  ) : ?Types.BlogEntry {
    switch (entries.find(func(e) { e.id == id })) {
      case (?e) { if (e.draft) { null } else { ?e } };
      case null { null };
    };
  };

  /// Admin list query — returns ALL entries including drafts, sorted
  /// newest-first. Mirrors getEntries without the draft filter.
  public func getAllEntries(
    entries : List.List<Types.BlogEntry>
  ) : [Types.BlogEntry] {
    entries.toArray().sort(compareByDateDesc);
  };

  /// Admin single-entry query — returns a single entry including
  /// drafts so admins can edit draft content.
  public func getEntryAdmin(
    entries : List.List<Types.BlogEntry>,
    id : Types.EntryId,
  ) : ?Types.BlogEntry {
    entries.find(func(e) { e.id == id });
  };

  /// Create a new entry. `draft` defaults to false (published) unless
  /// the caller explicitly passes true.
  public func addEntry(
    entries : List.List<Types.BlogEntry>,
    state : { var nextId : Nat },
    title : Text,
    content : Text,
    date : Text,
    author : Principal,
    draft : Bool,
  ) : Types.BlogEntry {
    let entry : Types.BlogEntry = {
      id = state.nextId;
      title;
      content;
      date;
      createdAt = Time.now();
      authorPrincipal = author;
      draft;
    };
    state.nextId := state.nextId + 1;
    entries.add(entry);
    entry;
  };

  /// Update an existing entry, including its draft state. `draft` is
  /// required so the toggle can be changed during a full re-edit.
  public func updateEntry(
    entries : List.List<Types.BlogEntry>,
    id : Types.EntryId,
    title : Text,
    content : Text,
    date : Text,
    draft : Bool,
  ) : Bool {
    var updated = false;
    entries.mapInPlace(
      func(e) {
        if (e.id == id) {
          updated := true;
          { e with title; content; date; draft };
        } else {
          e;
        };
      }
    );
    updated;
  };

  /// Dedicated draft toggle — flips an entry's draft field in place via
  /// mapInPlace without a full re-edit. Returns #ok on success or
  /// #err with a message if the entry was not found.
  public func setDraftStatus(
    entries : List.List<Types.BlogEntry>,
    id : Types.EntryId,
    draft : Bool,
  ) : Result.Result<(), Text> {
    var found = false;
    entries.mapInPlace(
      func(e) {
        if (e.id == id) {
          found := true;
          { e with draft };
        } else {
          e;
        };
      }
    );
    if (found) { #ok(()) } else { #err("Entry not found") };
  };

  public func deleteEntry(
    entries : List.List<Types.BlogEntry>,
    id : Types.EntryId,
  ) : Bool {
    var removed = false;
    let snapshot = entries.toArray();
    entries.clear();
    for (e in snapshot.values()) {
      if (e.id == id) {
        removed := true;
      } else {
        entries.add(e);
      };
    };
    removed;
  };

  /// Return a page of PUBLISHED entries (drafts excluded from results
  /// AND from totalCount/totalPages), optionally filtered by a
  /// case-insensitive search across title and content. `page` is 1-based.
  /// `sort` selects the ordering: `#oldest` reverses the default
  /// newest-first ordering (date desc, then createdAt desc).
  public func getEntriesPaginated(
    entries : List.List<Types.BlogEntry>,
    page : Nat,
    pageSize : Nat,
    searchQuery : Text,
    sort : ?BlogTypes.SortOrder,
  ) : PagedResult {
    let term = searchQuery.toLower();
    let filtered = entries.toArray().filter(
      func(e) {
        if (e.draft) {
          false;
        } else if (term == "") {
          true;
        } else {
          e.title.toLower().contains(#text term) or e.content.toLower().contains(#text term);
        };
      }
    );
    let ordered = switch (sort) {
      case (?#oldest) { filtered.sort(compareByDate) };
      case (_) { filtered.sort(compareByDateDesc) };
    };
    let totalCount = ordered.size();
    let size = if (pageSize == 0) { 1 } else { pageSize };
    let totalPages = if (totalCount == 0) { 0 } else { (totalCount + size - 1) / size };
    let start = if (page == 0) { 0 } else { (page - 1) * size };
    let pageEntries = if (start >= totalCount) {
      [];
    } else {
      let end = if (start + size > totalCount) { totalCount } else { start + size };
      Array.tabulate(end - start, func(i) { ordered[start + i] });
    };
    {
      entries = pageEntries;
      totalCount;
      totalPages;
    };
  };
};
