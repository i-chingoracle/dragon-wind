import List "mo:core/List";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Json "mo:json";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Extend RestoreSession with bounded-commit progress.
  //
  // A large snapshot cannot be parsed and applied in a single message without
  // exceeding the per-message instruction limit. RestoreSession therefore gains
  // the fields that let a commit be split across several messages:
  //   - assembled : ?Text            — the joined chunk payload
  //   - root : ?[(Text, Json.Json)]  — the parsed top-level object
  //   - staged : ?StagedRestore      — records parsed but not yet applied
  //   - phase / section / cursor     — bounded step cursors
  //
  // OldActor mirrors NewActor of 20261026_120000.mo exactly (the previously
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

  // Previously deployed RestoreSession shape (4 fields).
  type OldRestoreSession = {
    var totalChunks : Nat;
    var totalBytes : Nat;
    var received : Nat;
    var chunks : Map.Map<Nat, Text>;
  };

  // New RestoreSession shape with bounded-commit progress.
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
    var assembled : ?Text;
    var root : ?[(Text, Json.Json)];
    var staged : ?StagedRestore;
    var phase : Nat;
    var section : Nat;
    var cursor : Nat;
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
