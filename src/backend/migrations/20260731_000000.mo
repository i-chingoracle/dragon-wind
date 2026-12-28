import List "mo:core/List";
import Map "mo:core/Map";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Introduces a stable `translationCache` field backing the machine-translation
  // feature. The cache is keyed by TranslationKey (a variant over entry/page
  // translation slots) and stores TranslatedEntry / TranslatedPage values. It
  // starts empty on both fresh install and upgrade — translations are populated
  // lazily on the first cache-miss outcall for each (entryId/pageKey, language).
  //
  // OldActor mirrors NewActor of 20260730_000000.mo exactly (the previously
  // deployed signature). NewActor adds the single new stable field.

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

  // TranslationKey and Translation are inlined here (migration files must be
  // self-contained — no project imports). The shapes mirror
  // types/translation.mo. TranslationKey is a variant; Translation is a variant
  // over TranslatedEntry / TranslatedPage. The cache is a Map from
  // TranslationKey to Translation.
  type BlogSection = {
    #warThreads;
    #zteFrank;
    #healingForums;
    #dragonWind;
  };

  type Language = {
    #en;
    #uk;
    #fr;
    #de;
    #ru;
    #es;
    #pt;
    #zh;
  };

  type PageKey = {
    #baseRules;
    #support;
    #about;
  };

  type TranslationKey = {
    #entry : { section : BlogSection; id : Nat; language : Language };
    #page : { pageKey : PageKey; language : Language };
  };

  type TranslatedEntry = {
    title : Text;
    content : Text;
  };

  type TranslatedPage = {
    content : Text;
  };

  type Translation = {
    #entry : TranslatedEntry;
    #page : TranslatedPage;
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
    translationCache : Map.Map<TranslationKey, Translation>;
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
      // New field — empty cache; populated lazily on first cache-miss outcall.
      translationCache = Map.empty();
    };
  };
};
