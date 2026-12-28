import List "mo:core/List";
import Runtime "mo:core/Runtime";
import AccessControl "mo:caffeineai-authorization/access-control";
import Types "../types/common";
import ContributorLib "../lib/contributors";
import Time "mo:core/Time";
import ContentLib "../lib/content";
import Result "mo:core/Result";

mixin (
  accessControlState : AccessControl.AccessControlState,
  contributors : List.List<Types.Contributor>,
  contentState : {
    var baseRules : ?Types.PageRecord;
    var supportPage : ?Types.PageRecord;
    var aboutPage : ?Types.PageRecord;
  },
  ticker : List.List<Types.TickerEntry>,
  tickerState : { var nextId : Nat },
) {
  // ── Base Rules ───────────────────────────────────────────────────────────

  public query func getBaseRules() : async Types.PageRecord {
    switch (ContentLib.getPage(contentState.baseRules)) {
      case (?page) { page };
      case null { { content = ""; updatedAt = 0 } };
    };
  };

  public shared ({ caller }) func setBaseRules(content : Text) : async Result.Result<(), Text> {
    if (not AccessControl.isAdmin(accessControlState, caller) and not ContributorLib.isContributor(contributors, caller)) {
      Runtime.trap("Unauthorized: Admin or Contributor only");
    };
    // Base Rules accepts unlimited length content
    contentState.baseRules := ?{ content; updatedAt = Time.now() };
    #ok();
  };

  // ── Support Page ─────────────────────────────────────────────────────────

  public query func getSupportPage() : async Types.PageRecord {
    switch (ContentLib.getPage(contentState.supportPage)) {
      case (?page) { page };
      case null { { content = ""; updatedAt = 0 } };
    };
  };

  public shared ({ caller }) func setSupportPage(content : Text) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    contentState.supportPage := ?{ content; updatedAt = Time.now() };
    #ok();
  };

  // ── About Page ───────────────────────────────────────────────────────────

  public query func getAboutPage() : async Types.PageRecord {
    switch (ContentLib.getPage(contentState.aboutPage)) {
      case (?page) { page };
      case null { { content = ""; updatedAt = 0 } };
    };
  };

  public shared ({ caller }) func setAboutPage(content : Text) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    contentState.aboutPage := ?{ content; updatedAt = Time.now() };
    #ok();
  };

  // ── Ticker ───────────────────────────────────────────────────────────────

  public query func getTicker() : async [Types.TickerEntry] {
    ContentLib.getTicker(ticker);
  };

  public shared ({ caller }) func addTickerEntry(
    content : Text,
  ) : async Result.Result<Nat, Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    if (ticker.size() >= 30) {
      Runtime.trap("Ticker already has 30 entries (maximum)");
    };
    if (content.size() > 300) {
      Runtime.trap("Ticker content exceeds 300 character limit");
    };
    let order = ticker.size();
    let entry = ContentLib.addTickerEntry(ticker, tickerState, content, order);
    #ok(entry.id);
  };

  public shared ({ caller }) func updateTickerEntry(
    id : Types.EntryId,
    content : Text,
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    if (content.size() > 300) {
      Runtime.trap("Ticker content exceeds 300 character limit");
    };
    if (ContentLib.updateTickerEntry(ticker, id, content, 0)) {
      #ok();
    } else {
      #err("Ticker entry not found");
    };
  };

  public shared ({ caller }) func deleteTickerEntry(
    id : Types.EntryId
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    if (ContentLib.deleteTickerEntry(ticker, id)) {
      #ok();
    } else {
      #err("Ticker entry not found");
    };
  };
};
