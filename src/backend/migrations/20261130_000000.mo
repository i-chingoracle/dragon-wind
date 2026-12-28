import List "mo:core/List";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Set "mo:core/Set";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Add byte-bounded export splitting state.
  //
  // ExportSession gains two fields so a single record larger than the per-piece
  // byte cap can be split across several pieces instead of being emitted in one
  // oversized reply:
  //   - `pending` holds the serialized text of the record being split;
  //   - `pendingOffset` is the character offset into `pending` where the next
  //     piece resumes.
  // Existing sessions start with no record mid-split, so both default to empty
  // and zero. Every other field carries through unchanged.
  //
  // OldActor mirrors NewActor of 20261129_000000.mo exactly (the previously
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
  };

  type NewExportSession = {
    var phase : Nat;
    var section : Nat;
    var cursor : Nat;
    var chunks : List.List<Text>;
    var totalChunks : Nat;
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
      exportSessions = old.exportSessions.map(
        func(_, s) {
          {
            var phase = s.phase;
            var section = s.section;
            var cursor = s.cursor;
            var chunks = s.chunks;
            var totalChunks = s.totalChunks;
            var pending = "";
            var pendingOffset = 0;
          };
        }
      );
      exportSessionState = old.exportSessionState;
    };
  };
};
