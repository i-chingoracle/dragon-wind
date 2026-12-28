import List "mo:core/List";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Set "mo:core/Set";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Make the chunked export a memory-safe generator.
  //
  // ExportSession no longer retains every emitted piece in `chunks` (which held
  // the whole snapshot in Wasm memory and drove the export past the canister's
  // Wasm memory limit). It now keeps only its cursor/phase/section state plus
  // the single most recent piece:
  //   - `chunks : List<Text>` and `totalChunks : Nat` are replaced by
  //     `pieceCount : Nat` (pieces emitted so far) and `lastPiece : Text` (the
  //     most recent piece, so `getExportChunk` can re-serve it);
  //   - `pending` / `pendingOffset` carry through unchanged.
  // An in-progress export session is transient work: any session that existed
  // before the upgrade is discarded (the map is rebuilt empty) and the admin
  // simply starts a fresh export. No durable content is affected.
  //
  // OldActor mirrors NewActor of 20261130_000000.mo exactly (the previously
  // deployed signature).

  type PageRecord = {
    content : Text;
    updatedAt : Int;
  };

  type BlogEntry = {
    id : Nat;
    title : Text;
    content : Text;
    date : Text;
    createdAt : Int;
    authorPrincipal : Principal;
    draft : Bool;
  };

  type TickerEntry = {
    id : Nat;
    content : Text;
    order : Nat;
  };

  type Contributor = {
    principal : Principal;
    displayName : Text;
    addedAt : Int;
  };

  type ContactSubmission = {
    id : Nat;
    firstName : Text;
    email : Text;
    message : Text;
    optedIn : Bool;
    submittedAt : Int;
  };

  type BroadcastLogEntry = {
    id : Nat;
    subject : Text;
    sentAt : Int;
    recipientCount : Nat;
  };

  type StagedRestore = {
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

  type RestoreSession = {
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

  type OldExportSession = {
    var phase : Nat;
    var section : Nat;
    var cursor : Nat;
    var chunks : List.List<Text>;
    var totalChunks : Nat;
    var pending : Text;
    var pendingOffset : Nat;
  };

  type NewExportSession = {
    var phase : Nat;
    var section : Nat;
    var cursor : Nat;
    var pieceCount : Nat;
    var lastPiece : Text;
    var pending : Text;
    var pendingOffset : Nat;
  };

  type OldActor = {
    accessControlState : AccessControl.AccessControlState;
    contributors : List.List<Contributor>;
    warThreads : List.List<BlogEntry>;
    zteFrank : List.List<BlogEntry>;
    healingForums : List.List<BlogEntry>;
    dragonWind : List.List<BlogEntry>;
    blogState : { var nextId : Nat };
    contentState : {
      var baseRules : ?PageRecord;
      var supportPage : ?PageRecord;
      var aboutPage : ?PageRecord;
    };
    ticker : List.List<TickerEntry>;
    tickerState : { var nextId : Nat };
    mediaUrls : List.List<Text>;
    contactSubmissions : List.List<ContactSubmission>;
    contactState : { var nextId : Nat };
    broadcastLog : List.List<BroadcastLogEntry>;
    broadcastLogState : { var nextId : Nat };
    backupState : {
      var lastBackupAt : ?Int;
      var lastRestoreAt : ?Int;
    };
    restoreSessions : Map.Map<Nat, RestoreSession>;
    restoreSessionState : { var nextId : Nat };
    exportSessions : Map.Map<Nat, OldExportSession>;
    exportSessionState : { var nextId : Nat };
  };

  type NewActor = {
    accessControlState : AccessControl.AccessControlState;
    contributors : List.List<Contributor>;
    warThreads : List.List<BlogEntry>;
    zteFrank : List.List<BlogEntry>;
    healingForums : List.List<BlogEntry>;
    dragonWind : List.List<BlogEntry>;
    blogState : { var nextId : Nat };
    contentState : {
      var baseRules : ?PageRecord;
      var supportPage : ?PageRecord;
      var aboutPage : ?PageRecord;
    };
    ticker : List.List<TickerEntry>;
    tickerState : { var nextId : Nat };
    mediaUrls : List.List<Text>;
    contactSubmissions : List.List<ContactSubmission>;
    contactState : { var nextId : Nat };
    broadcastLog : List.List<BroadcastLogEntry>;
    broadcastLogState : { var nextId : Nat };
    backupState : {
      var lastBackupAt : ?Int;
      var lastRestoreAt : ?Int;
    };
    restoreSessions : Map.Map<Nat, RestoreSession>;
    restoreSessionState : { var nextId : Nat };
    exportSessions : Map.Map<Nat, NewExportSession>;
    exportSessionState : { var nextId : Nat };
  };

  public func migration(old : OldActor) : NewActor {
    {
      accessControlState = old.accessControlState;
      contributors = old.contributors;
      warThreads = old.warThreads;
      zteFrank = old.zteFrank;
      healingForums = old.healingForums;
      dragonWind = old.dragonWind;
      blogState = old.blogState;
      contentState = old.contentState;
      ticker = old.ticker;
      tickerState = old.tickerState;
      mediaUrls = old.mediaUrls;
      contactSubmissions = old.contactSubmissions;
      contactState = old.contactState;
      broadcastLog = old.broadcastLog;
      broadcastLogState = old.broadcastLogState;
      backupState = old.backupState;
      restoreSessions = old.restoreSessions;
      restoreSessionState = old.restoreSessionState;
      // In-progress export sessions are transient; discard them and let the
      // admin start a fresh export under the new generator.
      exportSessions = Map.empty();
      exportSessionState = old.exportSessionState;
    };
  };
};
