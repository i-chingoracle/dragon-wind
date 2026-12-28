import CommonTypes "common";
import List "mo:core/List";
import Map "mo:core/Map";
import Set "mo:core/Set";

module {
  public type Timestamp = CommonTypes.Timestamp;
  public type BlogEntry = CommonTypes.BlogEntry;
  public type PageRecord = CommonTypes.PageRecord;
  public type TickerEntry = CommonTypes.TickerEntry;
  public type Contributor = CommonTypes.Contributor;

  /// The full serialized site-content snapshot produced by exportBackup and
  /// consumed by the restore flow. A single downloadable text blob: a raw JSON
  /// object with no wrapper or envelope.
  public type BackupBlob = Text;

  /// Timestamps of the most recent backup and restore activity.
  public type BackupStatus = {
    lastBackupAt : ?Timestamp;
    lastRestoreAt : ?Timestamp;
  };

  /// Identifier of an in-progress chunked restore upload.
  public type RestoreSessionId = Nat;

  /// Records parsed from a restore payload but not yet applied to live content.
  /// Held by a session between bounded commit steps so no single message has to
  /// parse and apply the whole snapshot at once.
  public type StagedRestore = {
    var warThreads : List.List<BlogEntry>;
    var zteFrank : List.List<BlogEntry>;
    var healingForums : List.List<BlogEntry>;
    var dragonWind : List.List<BlogEntry>;
    var ticker : List.List<TickerEntry>;
    var contributors : List.List<Contributor>;
    var baseRules : ?PageRecord;
    var supportPage : ?PageRecord;
    var aboutPage : ?PageRecord;
  };

  /// Internal per-session state for a chunked restore upload.
  ///
  /// `chunks` accumulates the uploaded pieces. The remaining fields drive the
  /// bounded commit, which never parses or materializes the whole payload in a
  /// single message:
  ///
  ///   - `chars` is the assembled payload as a random-access character array,
  ///     so a step can resume scanning at an exact offset instead of re-reading
  ///     the blob from the start;
  ///   - `phase` is 0 (assemble), 1 (stage records), 2 (apply records), or 3
  ///     (finished);
  ///   - `section` / `cursor` track how far the bounded staging and apply steps
  ///     have progressed (`cursor` is a character offset into the current
  ///     section's array while staging, and a record index while applying);
  ///   - `staged` holds the parsed records;
  ///   - `claimed` / `nextNew` / `maxId` carry the incremental id-remapping
  ///     state so repeated ids are resolved without rescanning every list.
  public type RestoreSession = {
    var totalChunks : Nat;
    var totalBytes : Nat;
    var received : Nat;
    var chunks : Map.Map<Nat, Text>;
    var chars : ?[Char];
    var staged : ?StagedRestore;
    var phase : Nat;
    var section : Nat;
    var cursor : Nat;
    var claimed : Set.Set<Nat>;
    var nextNew : Nat;
    var maxId : Nat;
  };

  /// Identifier of an in-progress chunked export download.
  public type ExportSessionId = Nat;

  /// Internal per-session state for a chunked export download.
  ///
  /// The export is a deterministic, resumable generator: each `commitExport`
  /// call renders the next bounded piece from the stable data and returns it to
  /// the caller. The session therefore retains only its cursor/phase/section
  /// state plus the single most recent piece — never the whole document — so
  /// peak Wasm memory stays bounded regardless of snapshot size.
  ///
  ///   - `phase` is 0 (build) or 1 (finished);
  ///   - `section` / `cursor` track how far the bounded build has progressed
  ///     (`cursor` is a record index into the current section);
  ///   - `pieceCount` is the number of pieces emitted so far (the index of the
  ///     next piece to emit);
  ///   - `lastPiece` holds only the most recently emitted piece, so
  ///     `getExportChunk(pieceCount - 1)` can re-serve it without rebuilding;
  ///   - `pending` holds the serialized text of a single record that is larger
  ///     than the per-piece byte cap, so it can be split across several pieces
  ///     instead of being emitted in one oversized reply;
  ///   - `pendingOffset` is the character offset into `pending` where the next
  ///     piece resumes (0 when no record is mid-split).
  public type ExportSession = {
    var phase : Nat;
    var section : Nat;
    var cursor : Nat;
    var pieceCount : Nat;
    var lastPiece : Text;
    var pending : Text;
    var pendingOffset : Nat;
  };

  /// Result of one bounded export step.
  ///
  /// `done` is `false` while the export still has bounded work remaining (the
  /// caller must call `commitExport` again); it is `true` on the final step,
  /// when `totalChunks` is the number of pieces the caller can download with
  /// `getExportChunk`. `totalChunks` is the count emitted so far on every step.
  /// `piece` is the piece emitted by this step (empty when the step only
  /// advanced the cursor without producing output); the caller appends it in
  /// order to assemble the document.
  public type ExportResult = {
    done : Bool;
    totalChunks : Nat;
    piece : Text;
  };

  /// Machine-readable reason an export failed. Every distinct failure maps to
  /// exactly one tag so the frontend can render a specific message.
  public type ExportError = {
    /// The caller is not an admin or contributor.
    #unauthorized;
    /// The referenced export session does not exist or was already consumed.
    #unknownSession : { sessionId : ExportSessionId };
    /// A chunk was requested with an out-of-range index.
    #invalidChunk : { detail : Text };
    /// The snapshot could not be serialized.
    #serializeFailed : { detail : Text };
  };

  /// Machine-readable reason a restore failed. Every distinct failure maps to
  /// exactly one tag so the frontend can render a specific message.
  public type RestoreError = {
    /// The assembled payload was not valid JSON.
    #invalidJson : { detail : Text };
    /// The `version` field was absent or not a supported integer.
    #unsupportedVersion : { found : ?Text };
    /// A required field was missing or had the wrong type.
    #invalidField : { path : Text; detail : Text };
    /// The assembled payload exceeded the maximum accepted size.
    #tooLarge : { limitBytes : Nat; actualBytes : Nat };
    /// The caller is not an admin.
    #unauthorized;
    /// The referenced restore session does not exist or was already consumed.
    #unknownSession : { sessionId : RestoreSessionId };
    /// A chunk was uploaded with an out-of-range index or duplicate index.
    #invalidChunk : { detail : Text };
    /// The upload was not complete when commit was requested.
    #incompleteUpload : { received : Nat; expected : Nat };
  };

  /// What a successful restore found in the file and changed on the site.
  public type RestoreSummary = {
    warThreads : Nat;
    zteFrank : Nat;
    healingForums : Nat;
    dragonWind : Nat;
    ticker : Nat;
    contributors : Nat;
    /// Names of the static pages that were set by the restore
    /// ("baseRules", "supportPage", "aboutPage").
    pagesSet : [Text];
  };

  /// Result of a restore step.
  ///
  /// `done` is `false` while a chunked commit still has bounded work remaining
  /// (the caller must call `commitRestore` again); it is `true` on the final
  /// step, when `summary` describes the completed restore. The single-shot
  /// `restoreBackup` path always returns `done = true`.
  public type RestoreResult = {
    summary : RestoreSummary;
    done : Bool;
  };
};
