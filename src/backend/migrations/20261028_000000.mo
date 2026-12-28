import List "mo:core/List";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Set "mo:core/Set";
import Json "mo:json";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Replace the whole-blob parse in the chunked restore with a bounded,
  // per-record scan.
  //
  // The previous RestoreSession held `assembled : ?Text` and
  // `root : ?[(Text, Json.Json)]` — the joined payload and its fully parsed
  // top-level object. Parsing that 1.68 MB document in one message exceeded the
  // per-message instruction limit. The new shape instead holds the payload as a
  // random-access character array (`chars`) so a commit step can resume
  // scanning at an exact offset, plus the incremental id-remapping state
  // (`claimed` / `nextNew` / `maxId`) so repeated ids are resolved without
  // rescanning every staged list.
  //
  // OldActor mirrors NewActor of 20261027_000000.mo exactly (the previously
  // deployed signature). NewActor carries every existing field through
  // unchanged and widens RestoreSession. In-progress sessions from the previous
  // version are dropped (restoreSessions is reset to empty) because their
  // partial uploads cannot be resumed under the new bounded protocol; the
  // caller simply starts a new restore.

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

  // Previously deployed RestoreSession shape (11 fields, whole-blob parse).
  type OldStagedRestore = {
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

  type OldRestoreSession = {
    var totalChunks : Nat;
    var totalBytes : Nat;
    var received : Nat;
    var chunks : Map.Map<Nat, Text>;
    var assembled : ?Text;
    var root : ?[(Text, Json.Json)];
    var staged : ?OldStagedRestore;
    var phase : Nat;
    var section : Nat;
    var cursor : Nat;
  };

  // New RestoreSession shape with a bounded, per-record scan.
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

  type NewRestoreSession = {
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
    restoreSessions : Map.Map<Nat, OldRestoreSession>;
    restoreSessionState : { var nextId : Nat };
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
    restoreSessions : Map.Map<Nat, NewRestoreSession>;
    restoreSessionState : { var nextId : Nat };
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
      // Drop any in-progress sessions: their partial uploads cannot be resumed
      // under the new bounded protocol.
      restoreSessions = Map.empty();
      restoreSessionState = old.restoreSessionState;
    };
  };
};
