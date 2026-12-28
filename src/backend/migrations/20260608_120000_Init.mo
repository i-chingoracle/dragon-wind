import List "mo:core/List";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // ── Fresh install: OldActor is empty, NewActor defines all stable fields ──

  type OldActor = {};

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

  type NewActor = {
    // AccessControl — opaque state injected by MixinAuthorization
    accessControlState : AccessControl.AccessControlState;

    // Contributors
    contributors : List.List<Contributor>;

    // Blog sections
    warThreads : List.List<BlogEntry>;
    zteFrank : List.List<BlogEntry>;
    healingForums : List.List<BlogEntry>;
    dragonWind : List.List<BlogEntry>;
    blogState : { var nextId : Nat };

    // Content
    contentState : {
      var baseRules : ?PageRecord;
      var supportPage : ?PageRecord;
      var aboutPage : ?PageRecord;
    };
    ticker : List.List<TickerEntry>;
    tickerState : { var nextId : Nat };

    // Contacts
    contactSubmissions : List.List<ContactSubmission>;
    contactState : { var nextId : Nat };
  };

  public func migration(_ : OldActor) : NewActor {
    {
      accessControlState = AccessControl.initState();
      contributors = List.empty<Contributor>();
      warThreads = List.empty<BlogEntry>();
      zteFrank = List.empty<BlogEntry>();
      healingForums = List.empty<BlogEntry>();
      dragonWind = List.empty<BlogEntry>();
      blogState = { var nextId = 1 };
      contentState = {
        var baseRules = null;
        var supportPage = null;
        var aboutPage = null;
      };
      ticker = List.empty<TickerEntry>();
      tickerState = { var nextId = 1 };
      contactSubmissions = List.empty<ContactSubmission>();
      contactState = { var nextId = 1 };
    };
  };
};
