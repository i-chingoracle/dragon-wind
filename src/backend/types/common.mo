import Time "mo:core/Time";

module {
  public type Timestamp = Int; // Time.now() nanoseconds
  public type EntryId = Nat;

  /// Rich text HTML content
  /// Rich text HTML content
  public type RichText = Text;

  /// A single blog/content entry shared across War Threads, ZTE Frank,
  /// Healing Forums, and Dragon Wind blog sections.
  public type BlogEntry = {
    id : EntryId;
    title : Text;
    content : RichText;
    date : Text; // user-set display date (ISO-8601 string recommended)
    createdAt : Timestamp;
    authorPrincipal : Principal;
    draft : Bool; // true hides entry from user-facing pages; admin sees all
  };

  /// Single-record page (Base Rules, Support, About)
  public type PageRecord = {
    content : RichText;
    updatedAt : Timestamp;
  };

  /// Ticker entry (up to 30, max 300 chars, HTML-compatible)
  public type TickerEntry = {
    id : EntryId;
    content : Text; // max 300 chars
    order : Nat;
  };

  /// Contributor record stored by Admin
  public type Contributor = {
    principal : Principal;
    displayName : Text;
    addedAt : Timestamp;
  };

  /// Effective capability summary for the calling principal.
  /// `isAdmin` is true when the caller holds the admin role.
  /// `isContributor` is true when the caller's principal is on the roster.
  /// `hasAdminCapability` is true when the caller is an admin OR a contributor
  /// (the single authorization predicate used by every admin-gated method).
  public type CallerCapabilities = {
    isAdmin : Bool;
    isContributor : Bool;
    hasAdminCapability : Bool;
  };

  /// Broadcast log entry
  public type BroadcastLogEntry = {
    id : EntryId;
    subject : Text;
    sentAt : Timestamp;
    recipientCount : Nat;
  };

  /// Contact form submission
  public type ContactSubmission = {
    id : EntryId;
    firstName : Text;
    email : Text;
    message : Text;
    optedIn : Bool;
    submittedAt : Timestamp;
  };
};
