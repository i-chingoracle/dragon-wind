import List "mo:core/List";
import Runtime "mo:core/Runtime";
import AccessControl "mo:caffeineai-authorization/access-control";
import BlogLib "../lib/blog";
import ContributorLib "../lib/contributors";
import Types "../types/common";
import BlogTypes "../types/blog";
import Result "mo:core/Result";

mixin (
  accessControlState : AccessControl.AccessControlState,
  contributors : List.List<Types.Contributor>,
  warThreads : List.List<Types.BlogEntry>,
  zteFrank : List.List<Types.BlogEntry>,
  healingForums : List.List<Types.BlogEntry>,
  dragonWind : List.List<Types.BlogEntry>,
  blogState : { var nextId : Nat },
) {
  // ── War Threads ──────────────────────────────────────────────────────────

  public query func getWarThreadsEntries() : async [Types.BlogEntry] {
    BlogLib.getEntries(warThreads);
  };

  public query func getWarThreadsEntry(id : Types.EntryId) : async ?Types.BlogEntry {
    BlogLib.getEntry(warThreads, id);
  };

  public query func getWarThreadsAllEntries() : async [Types.BlogEntry] {
    BlogLib.getAllEntries(warThreads);
  };

  public query func getWarThreadsEntryAdmin(id : Types.EntryId) : async ?Types.BlogEntry {
    BlogLib.getEntryAdmin(warThreads, id);
  };

  public shared ({ caller }) func addWarThreadsEntry(
    title : Text,
    content : Text,
    date : Text,
    draft : Bool,
  ) : async Result.Result<Nat, Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      return #err("Unauthorized: Admin or Contributor only");
    };
    let entry = BlogLib.addEntry(warThreads, blogState, title, content, date, caller, draft);
    #ok(entry.id);
  };

  public shared ({ caller }) func updateWarThreadsEntry(
    id : Types.EntryId,
    title : Text,
    content : Text,
    date : Text,
    draft : Bool,
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin or Contributor only");
    };
    if (BlogLib.updateEntry(warThreads, id, title, content, date, draft)) {
      #ok(());
    } else {
      #err("Entry not found");
    };
  };

  public shared ({ caller }) func setWarThreadsDraftStatus(
    id : Types.EntryId,
    draft : Bool,
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin or Contributor only");
    };
    BlogLib.setDraftStatus(warThreads, id, draft);
  };

  public shared ({ caller }) func deleteWarThreadsEntry(
    id : Types.EntryId
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    if (BlogLib.deleteEntry(warThreads, id)) {
      #ok(());
    } else {
      #err("Entry not found");
    };
  };

  // ── ZTE Frank ────────────────────────────────────────────────────────────

  public query func getZTEFrankEntries() : async [Types.BlogEntry] {
    BlogLib.getEntries(zteFrank);
  };

  public query func getZTEFrankEntry(id : Types.EntryId) : async ?Types.BlogEntry {
    BlogLib.getEntry(zteFrank, id);
  };

  public query func getZTEFrankAllEntries() : async [Types.BlogEntry] {
    BlogLib.getAllEntries(zteFrank);
  };

  public query func getZTEFrankEntryAdmin(id : Types.EntryId) : async ?Types.BlogEntry {
    BlogLib.getEntryAdmin(zteFrank, id);
  };

  public shared ({ caller }) func addZTEFrankEntry(
    title : Text,
    content : Text,
    date : Text,
    draft : Bool,
  ) : async Result.Result<Nat, Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      return #err("Unauthorized: Admin or Contributor only");
    };
    let entry = BlogLib.addEntry(zteFrank, blogState, title, content, date, caller, draft);
    #ok(entry.id);
  };

  public shared ({ caller }) func updateZTEFrankEntry(
    id : Types.EntryId,
    title : Text,
    content : Text,
    date : Text,
    draft : Bool,
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin or Contributor only");
    };
    if (BlogLib.updateEntry(zteFrank, id, title, content, date, draft)) {
      #ok(());
    } else {
      #err("Entry not found");
    };
  };

  public shared ({ caller }) func setZTEFrankDraftStatus(
    id : Types.EntryId,
    draft : Bool,
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin or Contributor only");
    };
    BlogLib.setDraftStatus(zteFrank, id, draft);
  };

  public shared ({ caller }) func deleteZTEFrankEntry(
    id : Types.EntryId
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    if (BlogLib.deleteEntry(zteFrank, id)) {
      #ok(());
    } else {
      #err("Entry not found");
    };
  };

  // ── Healing Forums ───────────────────────────────────────────────────────

  public query func getHealingForumsEntries() : async [Types.BlogEntry] {
    BlogLib.getEntries(healingForums);
  };

  public query func getHealingForumsEntry(id : Types.EntryId) : async ?Types.BlogEntry {
    BlogLib.getEntry(healingForums, id);
  };

  public query func getHealingForumsAllEntries() : async [Types.BlogEntry] {
    BlogLib.getAllEntries(healingForums);
  };

  public query func getHealingForumsEntryAdmin(id : Types.EntryId) : async ?Types.BlogEntry {
    BlogLib.getEntryAdmin(healingForums, id);
  };

  public shared ({ caller }) func addHealingForumsEntry(
    title : Text,
    content : Text,
    date : Text,
    draft : Bool,
  ) : async Result.Result<Nat, Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      return #err("Unauthorized: Admin or Contributor only");
    };
    let entry = BlogLib.addEntry(healingForums, blogState, title, content, date, caller, draft);
    #ok(entry.id);
  };

  public shared ({ caller }) func updateHealingForumsEntry(
    id : Types.EntryId,
    title : Text,
    content : Text,
    date : Text,
    draft : Bool,
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin or Contributor only");
    };
    if (BlogLib.updateEntry(healingForums, id, title, content, date, draft)) {
      #ok(());
    } else {
      #err("Entry not found");
    };
  };

  public shared ({ caller }) func setHealingForumsDraftStatus(
    id : Types.EntryId,
    draft : Bool,
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin or Contributor only");
    };
    BlogLib.setDraftStatus(healingForums, id, draft);
  };

  public shared ({ caller }) func deleteHealingForumsEntry(
    id : Types.EntryId
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    if (BlogLib.deleteEntry(healingForums, id)) {
      #ok(());
    } else {
      #err("Entry not found");
    };
  };

  // ── Dragon Wind Blog ─────────────────────────────────────────────────────

  public query func getDragonWindEntries() : async [Types.BlogEntry] {
    BlogLib.getEntries(dragonWind);
  };

  public query func getDragonWindEntry(id : Types.EntryId) : async ?Types.BlogEntry {
    BlogLib.getEntry(dragonWind, id);
  };

  public query func getDragonWindAllEntries() : async [Types.BlogEntry] {
    BlogLib.getAllEntries(dragonWind);
  };

  public query func getDragonWindEntryAdmin(id : Types.EntryId) : async ?Types.BlogEntry {
    BlogLib.getEntryAdmin(dragonWind, id);
  };

  public shared ({ caller }) func addDragonWindEntry(
    title : Text,
    content : Text,
    date : Text,
    draft : Bool,
  ) : async Result.Result<Nat, Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      return #err("Unauthorized: Admin or Contributor only");
    };
    let entry = BlogLib.addEntry(dragonWind, blogState, title, content, date, caller, draft);
    #ok(entry.id);
  };

  public shared ({ caller }) func updateDragonWindEntry(
    id : Types.EntryId,
    title : Text,
    content : Text,
    date : Text,
    draft : Bool,
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin or Contributor only");
    };
    if (BlogLib.updateEntry(dragonWind, id, title, content, date, draft)) {
      #ok(());
    } else {
      #err("Entry not found");
    };
  };

  public shared ({ caller }) func setDragonWindDraftStatus(
    id : Types.EntryId,
    draft : Bool,
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin or Contributor only");
    };
    BlogLib.setDraftStatus(dragonWind, id, draft);
  };

  public shared ({ caller }) func deleteDragonWindEntry(
    id : Types.EntryId
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    if (BlogLib.deleteEntry(dragonWind, id)) {
      #ok(());
    } else {
      #err("Entry not found");
    };
  };

  // ── Paginated query endpoints ────────────────────────────────────────────

  public query func getWarThreadsEntriesPaginated(
    page : Nat,
    pageSize : Nat,
    searchQuery : Text,
    sort : ?BlogTypes.SortOrder,
  ) : async BlogLib.PagedResult {
    BlogLib.getEntriesPaginated(warThreads, page, pageSize, searchQuery, sort);
  };

  public query func getHealingForumsEntriesPaginated(
    page : Nat,
    pageSize : Nat,
    searchQuery : Text,
    sort : ?BlogTypes.SortOrder,
  ) : async BlogLib.PagedResult {
    BlogLib.getEntriesPaginated(healingForums, page, pageSize, searchQuery, sort);
  };

  public query func getDragonWindEntriesPaginated(
    page : Nat,
    pageSize : Nat,
    searchQuery : Text,
    sort : ?BlogTypes.SortOrder,
  ) : async BlogLib.PagedResult {
    BlogLib.getEntriesPaginated(dragonWind, page, pageSize, searchQuery, sort);
  };

  public query func getZTEFrankEntriesPaginated(
    page : Nat,
    pageSize : Nat,
    searchQuery : Text,
    sort : ?BlogTypes.SortOrder,
  ) : async BlogLib.PagedResult {
    BlogLib.getEntriesPaginated(zteFrank, page, pageSize, searchQuery, sort);
  };
};
