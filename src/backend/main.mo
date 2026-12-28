import List "mo:core/List";
import Map "mo:core/Map";
import Iter "mo:core/Iter";
import Principal "mo:core/Principal";
import AccessControl "mo:caffeineai-authorization/access-control";
import MixinAuthorization "mo:caffeineai-authorization/MixinAuthorization";
import MixinObjectStorage "mo:caffeineai-object-storage/Mixin";
import OQL "mo:caffeineai-oql";
import Expose "mo:caffeineai-oql/Expose";
import Entity "mo:caffeineai-oql/Entity";
import ListEntity "mo:caffeineai-oql/ListEntity";
import RecordValue "mo:caffeineai-oql/RecordValue";
import PrincipalValue "mo:caffeineai-oql/PrincipalValue";
import IntValue "mo:caffeineai-oql/IntValue";
import NatValue "mo:caffeineai-oql/NatValue";
import TextValue "mo:caffeineai-oql/TextValue";
import BoolValue "mo:caffeineai-oql/BoolValue";
import BlogMixin "mixins/blog-api";
import ContentMixin "mixins/content-api";
import ContributorsMixin "mixins/contributors-api";
import StaticMixin "mixins/static-api";
import Types "types/common";
import BackupTypes "types/backup";
import ContactsMixin "mixins/contacts-api";
import MediaMixin "mixins/media-api";
import BackupMixin "mixins/backup-api";
import ApiDocMixin "mixins/api-doc";

actor {
  // ── Authorization ─────────────────────────────────────────────────────
  let accessControlState : AccessControl.AccessControlState;
  include MixinAuthorization(accessControlState, null);

  // ── Object Storage ────────────────────────────────────────────────────
  include MixinObjectStorage();

  // ── Contributors ──────────────────────────────────────────────────────
  let contributors : List.List<Types.Contributor>;
  include ContributorsMixin(accessControlState, contributors);

  // ── Blog Sections ─────────────────────────────────────────────────────
  let warThreads : List.List<Types.BlogEntry>;
  let zteFrank : List.List<Types.BlogEntry>;
  let healingForums : List.List<Types.BlogEntry>;
  let dragonWind : List.List<Types.BlogEntry>;
  let blogState : { var nextId : Nat };
  include BlogMixin(
    accessControlState,
    contributors,
    warThreads,
    zteFrank,
    healingForums,
    dragonWind,
    blogState,
  );

  // ── Static Pages & Ticker ─────────────────────────────────────────────
  let contentState : {
    var baseRules : ?Types.PageRecord;
    var supportPage : ?Types.PageRecord;
    var aboutPage : ?Types.PageRecord;
  };
  let ticker : List.List<Types.TickerEntry>;
  let tickerState : { var nextId : Nat };
  include ContentMixin(
    accessControlState,
    contributors,
    contentState,
    ticker,
    tickerState,
  );


  // ── Contact Form & Broadcasts ─────────────────────────────────────────
  let contactSubmissions : List.List<Types.ContactSubmission>;
  let contactState : { var nextId : Nat };
  let broadcastLog : List.List<Types.BroadcastLogEntry>;
  let broadcastLogState : { var nextId : Nat };
  include ContactsMixin(
    accessControlState,
    contributors,
    contactSubmissions,
    contactState,
    broadcastLog,
    broadcastLogState,
  );

  // ── Media Library ─────────────────────────────────────────────────────
  let mediaUrls : List.List<Text>;
  include MediaMixin(accessControlState, contributors, mediaUrls);

  // ── Backup & Restore ──────────────────────────────────────────────────
  let backupState : {
    var lastBackupAt : ?Types.Timestamp;
    var lastRestoreAt : ?Types.Timestamp;
  };
  // In-progress chunked restore uploads, keyed by session id.
  let restoreSessions : Map.Map<Nat, BackupTypes.RestoreSession>;
  let restoreSessionState : { var nextId : Nat };
  // In-progress chunked export downloads, keyed by session id.
  let exportSessions : Map.Map<Nat, BackupTypes.ExportSession>;
  let exportSessionState : { var nextId : Nat };
  include BackupMixin(
    accessControlState,
    warThreads,
    zteFrank,
    healingForums,
    dragonWind,
    blogState,
    contentState,
    ticker,
    tickerState,
    contributors,
    backupState,
    restoreSessions,
    restoreSessionState,
    exportSessions,
    exportSessionState,
  );

  // ── API Documentation ─────────────────────────────────────────────────
  include ApiDocMixin();

  // ── Static HTTP (robots.txt / sitemap.xml) ────────────────────────────
  include StaticMixin();

  // ── OQL (Data Intelligence) ───────────────────────────────────────────
  // Exposes every persisted (non-transient) collection as a queryable entity.
  // No business logic, endpoints, or types are changed — only queryability.
  transient let anyP = Principal.fromText("aaaaa-aa"); // sample owner; value ignored

  include Expose({
    entities = [
      // Contributors — admin-managed author roster (controller-only).
      contributors.toEntity("contributor", "Contributor", "principal")
        .sample({ principal = anyP; displayName = ""; addedAt = 0 })
        .controllerOnly()
        .build(),

      // Blog sections — published content, world-readable.
      // Draft entries are filtered out of the iterator so world-readable OQL
      // never exposes them. Entity.new (auto-derive) is used instead of
      // .toEntity so we can supply a draft-excluding values() fn while
      // keeping the same sample shape (incl. `draft`) for schema accuracy.
      Entity.new<Types.BlogEntry>("warThread", func () = warThreads.values().filter(func(e) { not e.draft }), "BlogEntry", "id")
        .sample({ id = 0; title = ""; content = ""; date = ""; createdAt = 0; authorPrincipal = anyP; draft = false })
        .public_()
        .build(),
      Entity.new<Types.BlogEntry>("zteFrank", func () = zteFrank.values().filter(func(e) { not e.draft }), "BlogEntry", "id")
        .sample({ id = 0; title = ""; content = ""; date = ""; createdAt = 0; authorPrincipal = anyP; draft = false })
        .public_()
        .build(),
      Entity.new<Types.BlogEntry>("healingForum", func () = healingForums.values().filter(func(e) { not e.draft }), "BlogEntry", "id")
        .sample({ id = 0; title = ""; content = ""; date = ""; createdAt = 0; authorPrincipal = anyP; draft = false })
        .public_()
        .build(),
      Entity.new<Types.BlogEntry>("dragonWind", func () = dragonWind.values().filter(func(e) { not e.draft }), "BlogEntry", "id")
        .sample({ id = 0; title = ""; content = ""; date = ""; createdAt = 0; authorPrincipal = anyP; draft = false })
        .public_()
        .build(),

      // Ticker — public scrolling marquee entries.
      ticker.toEntity("ticker", "TickerEntry", "id")
        .sample({ id = 0; content = ""; order = 0 })
        .public_()
        .build(),

      // Contact submissions — private user messages (controller-only).
      contactSubmissions.toEntity("contactSubmission", "ContactSubmission", "id")
        .sample({ id = 0; firstName = ""; email = ""; message = ""; optedIn = false; submittedAt = 0 })
        .controllerOnly()
        .build(),

      // Broadcast log — admin email-blast history (controller-only).
      broadcastLog.toEntity("broadcastLog", "BroadcastLogEntry", "id")
        .sample({ id = 0; subject = ""; sentAt = 0; recipientCount = 0 })
        .controllerOnly()
        .build(),

      // Media library — list of media URLs (primitive Text rows, manual mode).
      OQL.Entity.manual<Text>("mediaUrl", func () = mediaUrls.values(), "MediaUrl", "url")
        .payload("url", func (u) = u)
        .public_()
        .build(),

      // Static pages (Base Rules, Support, About) — single-record pages held
      // in contentState as ?PageRecord fields. Exposed as one entity with a
      // `pageKey` primary key so each page is a queryable row. Public-facing
      // content (mirrors the public getBaseRules/getSupportPage/getAboutPage
      // query methods), so world-readable.
      OQL.Entity.manual<{ pageKey : Text; content : Text; updatedAt : Int }>(
        "staticPage",
        func () = do {
          let rows = List.empty<{ pageKey : Text; content : Text; updatedAt : Int }>();
          switch (contentState.baseRules) {
            case (?p) rows.add({ pageKey = "baseRules"; content = p.content; updatedAt = p.updatedAt });
            case null {};
          };
          switch (contentState.supportPage) {
            case (?p) rows.add({ pageKey = "supportPage"; content = p.content; updatedAt = p.updatedAt });
            case null {};
          };
          switch (contentState.aboutPage) {
            case (?p) rows.add({ pageKey = "aboutPage"; content = p.content; updatedAt = p.updatedAt });
            case null {};
          };
          rows.values();
        },
        "PageRecord",
        "pageKey",
      )
        .payload("pageKey", func (r) = r.pageKey)
        .payload("content", func (r) = r.content)
        .payload("updatedAt", func (r) = r.updatedAt)
        .sample({ pageKey = ""; content = ""; updatedAt = 0 })
        .public_()
        .build(),
    ];
  });
};

