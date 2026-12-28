import List "mo:core/List";
import Principal "mo:core/Principal";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Delete and recreate the Dragon Wind Blog section only.
  //
  // Clears the dragonWind post list and resets the shared blog id counter so
  // the next added post starts from id 1. War Threads, Healing Forums, and
  // ZTE Frank sections and all their posts are preserved completely untouched.
  //
  // OldActor mirrors NewActor of 20260910_000000.mo exactly (the previously
  // deployed signature). NewActor has the same shape — only the data is
  // transformed: dragonWind is emptied and blogState.nextId is reset to 1.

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
  };

  public func migration(old : OldActor) : NewActor {
    {
      accessControlState = old.accessControlState;
      contributors = old.contributors;
      warThreads = old.warThreads;
      zteFrank = old.zteFrank;
      healingForums = old.healingForums;
      // Delete and recreate the Dragon Wind Blog: clear its posts.
      dragonWind = List.empty();
      // Reset the shared blog id counter so the next added post starts from id 1.
      blogState = { var nextId = 1 };
      contentState = old.contentState;
      ticker = old.ticker;
      tickerState = old.tickerState;
      mediaUrls = old.mediaUrls;
      contactSubmissions = old.contactSubmissions;
      contactState = old.contactState;
      broadcastLog = old.broadcastLog;
      broadcastLogState = old.broadcastLogState;
      backupState = old.backupState;
    };
  };
};
