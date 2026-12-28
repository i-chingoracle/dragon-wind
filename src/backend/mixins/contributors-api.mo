import List "mo:core/List";
import Runtime "mo:core/Runtime";
import AccessControl "mo:caffeineai-authorization/access-control";
import Types "../types/common";
import ContributorLib "../lib/contributors";
import Result "mo:core/Result";

mixin (
  accessControlState : AccessControl.AccessControlState,
  contributors : List.List<Types.Contributor>,
) {
  public query func getContributors() : async [Types.Contributor] {
    ContributorLib.getContributors(contributors);
  };

  /// Effective capability summary for the caller, so the frontend can tell
  /// whether the signed-in user has admin capability and whether that
  /// capability comes from the contributor roster.
  public query ({ caller }) func getCallerCapabilities() : async Types.CallerCapabilities {
    let isAdmin = AccessControl.isAdmin(accessControlState, caller);
    let isContributor = ContributorLib.isContributor(contributors, caller);
    {
      isAdmin;
      isContributor;
      hasAdminCapability = isAdmin or isContributor;
    };
  };

  public shared ({ caller }) func addContributor(
    principal : Principal,
    displayName : Text,
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    if (contributors.size() >= 3) {
      Runtime.trap("Maximum of 3 contributors allowed");
    };
    if (ContributorLib.isContributor(contributors, principal)) {
      return #err("Contributor already exists");
    };
    ignore ContributorLib.addContributor(contributors, principal, displayName);
    #ok();
  };

  public shared ({ caller }) func updateContributor(
    principal : Principal,
    displayName : Text,
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    if (ContributorLib.updateContributor(contributors, principal, displayName)) {
      #ok();
    } else {
      #err("Contributor not found");
    };
  };

  public shared ({ caller }) func removeContributor(
    principal : Principal
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    if (ContributorLib.removeContributor(contributors, principal)) {
      #ok();
    } else {
      #err("Contributor not found");
    };
  };
};
