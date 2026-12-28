import List "mo:core/List";
import Principal "mo:core/Principal";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Adds a `backupState` stable field backing the admin Backup & Restore
  // feature. It records the timestamps of the most recent backup and restore.
  //
  // Also seeds the Dragon Wind blog with clearly-labeled sample posts on a
  // fresh install. The fresh-install migration (20260608_120000_Init.mo) is
  // frozen and can no longer be edited, so the seed is expressed here as a
  // forward-only migration: when dragonWind is empty (which is exactly the
  // fresh-install state, since Init initializes it empty), it is populated
  // with sample posts. On an upgrade, existing dragonWind content is
  // preserved untouched. blogState.nextId is recomputed from the blog lists
  // so future inserts never collide with the seeded sample ids.
  //
  // OldActor mirrors NewActor of 20260802_194455.mo exactly (the previously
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
    backupState : {
      var lastBackupAt : ?Int;
      var lastRestoreAt : ?Int;
    };
  };

  // Clearly-labeled sample posts for the Dragon Wind blog. Each title is
  // explicitly marked "Sample" so visitors know it is demo content.
  func sampleDragonWindPosts() : List.List<BlogEntry> {
    let posts = List.empty<BlogEntry>();
    posts.add({
      id = 1;
      title = "Sample: Welcome to the Dragon Wind Blog";
      content = "<p>This is a sample post. It exists to demonstrate the Dragon Wind Blog and is demo content only.</p>";
      date = "2026-01-01";
      createdAt = 0;
      authorPrincipal = Principal.fromText("aaaaa-aa");
      draft = false;
    });
    posts.add({
      id = 2;
      title = "Sample: About Our Community";
      content = "<p>This is a sample post about the community. It is clearly labeled as sample content so visitors know it is a demo.</p>";
      date = "2026-01-08";
      createdAt = 0;
      authorPrincipal = Principal.fromText("aaaaa-aa");
      draft = false;
    });
    posts.add({
      id = 3;
      title = "Sample: Getting Started";
      content = "<p>This is a sample getting-started post. It is demo content only and will be replaced by real posts.</p>";
      date = "2026-01-15";
      createdAt = 0;
      authorPrincipal = Principal.fromText("aaaaa-aa");
      draft = false;
    });
    posts;
  };

  // Next id is one greater than the largest id across the given lists, or 1
  // when every list is empty.
  func computeNextBlogId(lists : [List.List<BlogEntry>]) : Nat {
    var next = 1;
    for (list in lists.values()) {
      for (e in list.values()) {
        if (e.id >= next) { next := e.id + 1 };
      };
    };
    next;
  };

  public func migration(old : OldActor) : NewActor {
    // Seed dragonWind with sample posts only when it is empty (fresh install).
    // On upgrade, existing content is preserved.
    let dragonWind = if (old.dragonWind.size() == 0) {
      sampleDragonWindPosts();
    } else {
      old.dragonWind;
    };

    {
      accessControlState = old.accessControlState;
      contributors = old.contributors;
      warThreads = old.warThreads;
      zteFrank = old.zteFrank;
      healingForums = old.healingForums;
      dragonWind;
      // Recompute so future inserts never collide with the seeded sample ids.
      blogState = { var nextId = computeNextBlogId([old.warThreads, old.zteFrank, old.healingForums, dragonWind]) };
      contentState = old.contentState;
      ticker = old.ticker;
      tickerState = old.tickerState;
      mediaUrls = old.mediaUrls;
      contactSubmissions = old.contactSubmissions;
      contactState = old.contactState;
      broadcastLog = old.broadcastLog;
      broadcastLogState = old.broadcastLogState;
      // New field — no backup/restore has happened yet.
      backupState = {
        var lastBackupAt = null;
        var lastRestoreAt = null;
      };
    };
  };
};
