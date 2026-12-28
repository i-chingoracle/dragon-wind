import List "mo:core/List";
import Map "mo:core/Map";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Drops the `translationCache` stable field introduced by 20260731_000000.mo.
  // The machine-translation feature has been removed from the canister, so the
  // cache (and its supporting types/imports) no longer exist in main.mo. This
  // migration consumes the old `translationCache` field and intentionally does
  // not carry it forward, freeing its storage on upgrade.
  //
  // OldActor mirrors NewActor of 20260731_000000.mo exactly (the previously
  // deployed signature, including translationCache). NewActor omits
  // translationCache to match the new main.mo stable fields.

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
  // self-contained — no project imports). The shapes mirror the now-removed
  // types/translation.mo. translationCache is a Map from TranslationKey to
  // Translation; it is consumed in OldActor and intentionally dropped from
  // NewActor.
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
    translationCache : Map.Map<TranslationKey, Translation>;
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
      // translationCache intentionally dropped — the machine-translation
      // feature has been removed from the canister.
    };
  };
};
