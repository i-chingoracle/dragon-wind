import List "mo:core/List";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Result "mo:core/Result";
import Runtime "mo:core/Runtime";
import Set "mo:core/Set";
import Time "mo:core/Time";
import AccessControl "mo:caffeineai-authorization/access-control";
import BackupLib "../lib/backup";
import ContributorLib "../lib/contributors";
import Types "../types/backup";

mixin (
  accessControlState : AccessControl.AccessControlState,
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
  backupState : {
    var lastBackupAt : ?Types.Timestamp;
    var lastRestoreAt : ?Types.Timestamp;
  },
  restoreSessions : Map.Map<Types.RestoreSessionId, Types.RestoreSession>,
  restoreSessionState : { var nextId : Nat },
  exportSessions : Map.Map<Types.ExportSessionId, Types.ExportSession>,
  exportSessionState : { var nextId : Nat },
) {
  /// Shared restore application used by the single-shot path.
  func applyRestore(blob : Types.BackupBlob) : Result.Result<Types.RestoreSummary, Types.RestoreError> {
    BackupLib.restoreAll(
      blob,
      warThreads,
      zteFrank,
      healingForums,
      dragonWind,
      blogState,
      contentState,
      ticker,
      tickerState,
      contributors,
    );
  };

  /// A zeroed summary used for the intermediate steps of a bounded commit.
  func emptySummary() : Types.RestoreSummary {
    {
      warThreads = 0;
      zteFrank = 0;
      healingForums = 0;
      dragonWind = 0;
      ticker = 0;
      contributors = 0;
      pagesSet = [];
    };
  };

  /// Bounded commit step 0: join the uploaded chunks into a random-access
  /// character array, then validate the version and the static pages by
  /// scanning only the small slices they occupy. The whole payload is never
  /// parsed as one JSON document, so this step stays bounded even for a
  /// multi-megabyte snapshot. Nothing is applied yet.
  func commitAssemble(session : Types.RestoreSession) : Result.Result<Types.RestoreResult, Types.RestoreError> {
    let assembled = List.empty<Text>();
    var i = 0;
    while (i < session.totalChunks) {
      switch (session.chunks.get(i)) {
        case (?c) { assembled.add(c) };
        case null {
          return #err(#incompleteUpload({ received = session.received; expected = session.totalChunks }));
        };
      };
      i += 1;
    };
    let blob = assembled.toArray().values().join("");
    if (blob.size() > BackupLib.maxRestoreBytes) {
      return #err(#tooLarge({ limitBytes = BackupLib.maxRestoreBytes; actualBytes = blob.size() }));
    };
    let chars = blob.toArray();
    switch (BackupLib.parseVersion(chars)) {
      case (#ok()) {};
      case (#err(e)) { return #err(e) };
    };
    let pages = switch (BackupLib.parsePages(chars)) {
      case (#ok(p)) { p };
      case (#err(e)) { return #err(e) };
    };
    session.chars := ?chars;
    let staged : Types.StagedRestore = {
      var warThreads = List.empty();
      var zteFrank = List.empty();
      var healingForums = List.empty();
      var dragonWind = List.empty();
      var ticker = List.empty();
      var contributors = List.empty();
      var baseRules = pages.baseRules;
      var supportPage = pages.supportPage;
      var aboutPage = pages.aboutPage;
    };
    session.staged := ?staged;
    session.phase := 1;
    session.section := 0;
    session.cursor := 0;
    #ok({ summary = emptySummary(); done = false });
  };

  /// Bounded commit step 1: parse up to one batch of records into the session's
  /// staging area, each record from its own bounded slice of the payload. When
  /// every section is staged, clear the live lists ready for the apply steps.
  func commitStage(session : Types.RestoreSession) : Result.Result<Types.RestoreResult, Types.RestoreError> {
    let chars = switch (session.chars) {
      case (?c) { c };
      case null { return #err(#invalidJson({ detail = "internal: restore session has no assembled payload" })) };
    };
    let staged = switch (session.staged) {
      case (?s) { s };
      case null { return #err(#invalidJson({ detail = "internal: restore session has no staging area" })) };
    };
    let (nextSection, nextCursor, maxId) = switch (BackupLib.stageBatch(chars, staged, session.section, session.cursor, BackupLib.batchSize, session.maxId)) {
      case (#ok(triple)) { triple };
      case (#err(e)) { return #err(e) };
    };
    session.section := nextSection;
    session.cursor := nextCursor;
    session.maxId := maxId;
    if (nextSection >= BackupLib.sectionCount) {
      // Every record is parsed and validated. Clear the live lists so the apply
      // steps can fill them from the start, and seed the incremental id
      // remapping above the highest id seen in the file.
      warThreads.clear();
      zteFrank.clear();
      healingForums.clear();
      dragonWind.clear();
      ticker.clear();
      contributors.clear();
      session.claimed := Set.empty();
      session.nextNew := maxId + 1;
      session.phase := 2;
      session.section := 0;
      session.cursor := 0;
    };
    #ok({ summary = emptySummary(); done = false });
  };

  /// Bounded commit step 2: copy up to one batch of staged records into the
  /// live lists, resolving repeated ids incrementally. When every record is
  /// applied, finalize the restore, discard the session, and return the summary
  /// with `done = true`.
  func commitApply(session : Types.RestoreSession, sessionId : Types.RestoreSessionId) : Result.Result<Types.RestoreResult, Types.RestoreError> {
    let staged = switch (session.staged) {
      case (?s) { s };
      case null { return #err(#invalidJson({ detail = "internal: restore session has no staging area" })) };
    };
    let (nextSection, nextCursor, nextNew) = BackupLib.applyBatch(
      staged,
      warThreads,
      zteFrank,
      healingForums,
      dragonWind,
      ticker,
      contributors,
      session.section,
      session.cursor,
      BackupLib.batchSize,
      session.claimed,
      session.nextNew,
    );
    session.section := nextSection;
    session.cursor := nextCursor;
    session.nextNew := nextNew;
    if (nextSection >= BackupLib.sectionCount) {
      let summary = BackupLib.finalizeStaged(staged, blogState, tickerState, contentState, nextNew);
      restoreSessions.remove(sessionId);
      backupState.lastRestoreAt := ?Time.now();
      return #ok({ summary; done = true });
    };
    #ok({ summary = emptySummary(); done = false });
  };

  /// Admin-only. Serialize all site content into a single downloadable text
  /// blob and record the backup timestamp.
  public shared ({ caller }) func exportBackup() : async Types.BackupBlob {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin or Contributor only");
    };
    let blob = BackupLib.exportAll(
      warThreads,
      zteFrank,
      healingForums,
      dragonWind,
      contentState,
      ticker,
      contributors,
    );
    backupState.lastBackupAt := ?Time.now();
    blob;
  };

  /// Admin-only. Open a chunked export download and return its session id.
  public shared ({ caller }) func beginExport() : async Result.Result<Types.ExportSessionId, Types.ExportError> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      return #err(#unauthorized);
    };
    let id = exportSessionState.nextId;
    exportSessionState.nextId += 1;
    let session : Types.ExportSession = {
      var phase = 0;
      var section = 0;
      var cursor = 0;
      var pieceCount = 0;
      var lastPiece = "";
      var pending = "";
      var pendingOffset = 0;
    };
    exportSessions.add(id, session);
    #ok(id);
  };

  /// Admin-only. Perform one bounded unit of export work. Returns `done = false`
  /// while work remains; repeat until `done = true`. Each call renders the next
  /// bounded piece from the stable data and returns it in `piece`; the caller
  /// appends the pieces in order to assemble the document. The session retains
  /// only its cursor state and the most recent piece, never the whole document,
  /// so peak Wasm memory stays bounded regardless of snapshot size.
  public shared ({ caller }) func commitExport(sessionId : Types.ExportSessionId) : async Result.Result<Types.ExportResult, Types.ExportError> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      return #err(#unauthorized);
    };
    let session = switch (exportSessions.get(sessionId)) {
      case (?s) { s };
      case null { return #err(#unknownSession({ sessionId })) };
    };
    if (session.phase == 1) {
      return #ok({ done = true; totalChunks = session.pieceCount; piece = "" });
    };
    let (piece, nextSection, nextCursor, nextPending, nextPendingOffset, done) = switch (BackupLib.exportStep(
      warThreads,
      zteFrank,
      healingForums,
      dragonWind,
      contentState,
      ticker,
      contributors,
      session.section,
      session.cursor,
      session.pending,
      session.pendingOffset,
    )) {
      case (#ok(t)) { t };
      case (#err(e)) { return #err(e) };
    };
    if (piece.size() > 0) {
      session.pieceCount += 1;
      session.lastPiece := piece;
    };
    let advanced = nextSection != session.section or nextCursor != session.cursor or nextPendingOffset != session.pendingOffset;
    session.section := nextSection;
    session.cursor := nextCursor;
    session.pending := nextPending;
    session.pendingOffset := nextPendingOffset;
    if (done) {
      session.phase := 1;
      backupState.lastBackupAt := ?Time.now();
    } else if (piece.size() == 0 and not advanced) {
      // A bounded step that neither emitted a piece nor advanced the cursor
      // would loop forever. This cannot happen for a well-formed session, but
      // guard it so the caller gets a specific failure instead of a stall.
      return #err(#serializeFailed({ detail = "the " # BackupLib.exportSectionLabel(nextSection) # " section could not be serialized" }));
    };
    #ok({ done; totalChunks = session.pieceCount; piece });
  };

  /// Admin-only. Return one emitted piece of a finished export by index.
  ///
  /// The export is a generator that does not retain the whole document, so only
  /// the most recently emitted piece (`index = totalChunks - 1`) can be re-served
  /// from the session. The frontend assembles the document from the `piece`
  /// returned by each `commitExport` call; this method exists for the final
  /// piece and for compatibility.
  public shared ({ caller }) func getExportChunk(sessionId : Types.ExportSessionId, index : Nat) : async Result.Result<Text, Types.ExportError> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      return #err(#unauthorized);
    };
    let session = switch (exportSessions.get(sessionId)) {
      case (?s) { s };
      case null { return #err(#unknownSession({ sessionId })) };
    };
    if (session.pieceCount == 0 or index + 1 != session.pieceCount) {
      return #err(#invalidChunk({ detail = "chunk index out of range" }));
    };
    #ok(session.lastPiece);
  };

  /// Admin-only. Discard an export session without downloading it.
  public shared ({ caller }) func abortExport(sessionId : Types.ExportSessionId) : async Result.Result<(), Types.ExportError> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      return #err(#unauthorized);
    };
    switch (exportSessions.get(sessionId)) {
      case (?_) {
        exportSessions.remove(sessionId);
        #ok(());
      };
      case null { #err(#unknownSession({ sessionId })) };
    };
  };

  /// Admin-only. Restore all site content from a single backup blob,
  /// overwriting the current data (destructive). Records the restore timestamp
  /// on success. Returns a machine-readable error on failure.
  public shared ({ caller }) func restoreBackup(blob : Types.BackupBlob) : async Result.Result<Types.RestoreResult, Types.RestoreError> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      return #err(#unauthorized);
    };
    if (blob.size() > BackupLib.maxRestoreBytes) {
      return #err(#tooLarge({ limitBytes = BackupLib.maxRestoreBytes; actualBytes = blob.size() }));
    };
    switch (applyRestore(blob)) {
      case (#ok(summary)) {
        backupState.lastRestoreAt := ?Time.now();
        #ok({ summary; done = true });
      };
      case (#err(e)) { #err(e) };
    };
  };

  /// Admin-only. Open a chunked restore upload and return its session id.
  public shared ({ caller }) func beginRestore(totalChunks : Nat, totalBytes : Nat) : async Result.Result<Types.RestoreSessionId, Types.RestoreError> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      return #err(#unauthorized);
    };
    if (totalBytes > BackupLib.maxRestoreBytes) {
      return #err(#tooLarge({ limitBytes = BackupLib.maxRestoreBytes; actualBytes = totalBytes }));
    };
    if (totalChunks == 0) {
      return #err(#invalidChunk({ detail = "totalChunks must be at least 1" }));
    };
    let id = restoreSessionState.nextId;
    restoreSessionState.nextId += 1;
    let session : Types.RestoreSession = {
      var totalChunks;
      var totalBytes;
      var received = 0;
      var chunks = Map.empty();
      var chars = null;
      var staged = null;
      var phase = 0;
      var section = 0;
      var cursor = 0;
      var claimed = Set.empty();
      var nextNew = 0;
      var maxId = 0;
    };
    restoreSessions.add(id, session);
    #ok(id);
  };

  /// Admin-only. Upload one chunk of a restore payload by index.
  public shared ({ caller }) func uploadRestoreChunk(sessionId : Types.RestoreSessionId, index : Nat, chunk : Text) : async Result.Result<(), Types.RestoreError> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      return #err(#unauthorized);
    };
    let session = switch (restoreSessions.get(sessionId)) {
      case (?s) { s };
      case null { return #err(#unknownSession({ sessionId })) };
    };
    if (index >= session.totalChunks) {
      return #err(#invalidChunk({ detail = "chunk index out of range" }));
    };
    if (session.chunks.get(index) != null) {
      return #err(#invalidChunk({ detail = "chunk index already uploaded" }));
    };
    session.chunks.add(index, chunk);
    session.received += 1;
    #ok(());
  };

  /// Admin-only. Finish a completed chunked restore in bounded steps.
  ///
  /// A large snapshot cannot be parsed and applied in a single message without
  /// exceeding the per-message instruction limit, so this method performs one
  /// bounded unit of work per call and reports progress through `done`:
  ///
  ///   1. assemble the uploaded chunks and validate the version/pages (phase 0),
  ///   2. stage the parsed records in bounded batches (phase 1),
  ///   3. apply the staged records to live content in bounded batches (phase 2).
  ///
  /// The payload is never parsed as one JSON document: each record is sliced
  /// out of the raw text and parsed on its own, so no single message's cost
  /// grows with the size of the snapshot. Each call returns `done = false`
  /// while work remains; the caller repeats `commitRestore` until it returns
  /// `done = true` with the restore summary. The session is discarded only on
  /// the final step. On any failure the current site content is left unchanged
  /// and the session is kept so the caller may retry or abort.
  public shared ({ caller }) func commitRestore(sessionId : Types.RestoreSessionId) : async Result.Result<Types.RestoreResult, Types.RestoreError> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      return #err(#unauthorized);
    };
    let session = switch (restoreSessions.get(sessionId)) {
      case (?s) { s };
      case null { return #err(#unknownSession({ sessionId })) };
    };
    if (session.received != session.totalChunks) {
      return #err(#incompleteUpload({ received = session.received; expected = session.totalChunks }));
    };
    switch (session.phase) {
      case 0 { commitAssemble(session) };
      case 1 { commitStage(session) };
      case 2 { commitApply(session, sessionId) };
      case _ { #err(#unknownSession({ sessionId })) };
    };
  };

  /// Admin-only. Discard an in-progress restore session without applying it.
  public shared ({ caller }) func abortRestore(sessionId : Types.RestoreSessionId) : async Result.Result<(), Types.RestoreError> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      return #err(#unauthorized);
    };
    switch (restoreSessions.get(sessionId)) {
      case (?_) {
        restoreSessions.remove(sessionId);
        #ok(());
      };
      case null { #err(#unknownSession({ sessionId })) };
    };
  };

  /// Report the timestamps of the most recent backup and restore.
  public query func getBackupStatus() : async Types.BackupStatus {
    {
      lastBackupAt = backupState.lastBackupAt;
      lastRestoreAt = backupState.lastRestoreAt;
    };
  };
};
