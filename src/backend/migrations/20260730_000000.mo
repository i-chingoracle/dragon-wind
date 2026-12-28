import List "mo:core/List";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Adds a `draft : Bool` field to every BlogEntry across all 4 blog sections.
  // Existing entries default to published (draft = false) so current content
  // remains visible after migration. New entries created in the Admin Area
  // default to published unless draft is explicitly toggled on.
  // OldActor mirrors NewActor of 20260614_120000_AddContactsBack.mo exactly.

  type PageRecord = {
    content : Text;
    updatedAt : Int;
  };

  type OldBlogEntry = {
    id : Nat;
    title : Text;
    content : Text;
    date : Text;
    createdAt : Int;
    authorPrincipal : Principal;
  };

  type NewBlogEntry = {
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
    warThreads : List.List<OldBlogEntry>;
    zteFrank : List.List<OldBlogEntry>;
    healingForums : List.List<OldBlogEntry>;
    dragonWind : List.List<OldBlogEntry>;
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
  };

  type NewActor = {
    accessControlState : AccessControl.AccessControlState;
    contributors : List.List<Contributor>;
    warThreads : List.List<NewBlogEntry>;
    zteFrank : List.List<NewBlogEntry>;
    healingForums : List.List<NewBlogEntry>;
    dragonWind : List.List<NewBlogEntry>;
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
  };

  func addDraftDefault(entries : List.List<OldBlogEntry>) : List.List<NewBlogEntry> {
    entries.map(
      func(e) { { e with draft = false } }
    );
  };

  public func migration(old : OldActor) : NewActor {
    {
      accessControlState = old.accessControlState;
      contributors = old.contributors;
      warThreads = addDraftDefault(old.warThreads);
      zteFrank = addDraftDefault(old.zteFrank);
      healingForums = addDraftDefault(old.healingForums);
      dragonWind = addDraftDefault(old.dragonWind);
      blogState = old.blogState;
      contentState = old.contentState;
      ticker = old.ticker;
      tickerState = old.tickerState;
      mediaUrls = old.mediaUrls;
      contactSubmissions = old.contactSubmissions;
      contactState = old.contactState;
      broadcastLog = old.broadcastLog;
      broadcastLogState = old.broadcastLogState;
    };
  };
};
