import List "mo:core/List";
import AccessControl "mo:caffeineai-authorization/access-control";
import ContributorLib "../lib/contributors";
import Types "../types/common";

mixin (
  accessControlState : AccessControl.AccessControlState,
  contributors : List.List<Types.Contributor>,
  mediaUrls : List.List<Text>,
) {

  /// Record a media URL after a successful object-storage upload.
  /// Only Admin or Contributor may call this.
  public shared ({ caller }) func addMediaUrl(url : Text) : async () {
    if (not AccessControl.isAdmin(accessControlState, caller) and not ContributorLib.isContributor(contributors, caller)) {
      return;
    };
    // Avoid duplicates
    let already = mediaUrls.find(func(u : Text) : Bool { u == url });
    switch (already) {
      case (?_) {};
      case null { mediaUrls.add(url) };
    };
  };

  /// Return all tracked media URLs. Query — free to call.
  public query func getMediaUrls() : async [Text] {
    mediaUrls.toArray()
  };

  /// Remove a media URL (Admin only).
  public shared ({ caller }) func removeMediaUrl(url : Text) : async () {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      return;
    };
    mediaUrls.retain(func(u : Text) : Bool { u != url });
  };
};
