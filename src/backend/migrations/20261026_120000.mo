import List "mo:core/List";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Add chunked-restore session state.
  //
  // Introduces two new stable fields used by the chunked restore upload path:
  //   - restoreSessions : Map<Nat, RestoreSession> — in-progress uploads
  //   - restoreSessionState : { var nextId : Nat } — session id counter
  //
  // OldActor mirrors NewActor of 20260915_000000.mo exactly (the previously
  // deployed signature). NewActor adds the two new fields; every existing
  // field is carried through unchanged.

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

  type RestoreSession = {
    var totalChunks : Nat;
    var totalBytes : Nat;
    var received : Nat;
    var chunks : Map.Map<Nat, Text>;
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
      restoreSessions = Map.empty();
      restoreSessionState = { var nextId = 1 };
    };
  };
};
