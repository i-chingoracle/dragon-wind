import List "mo:core/List";
import Time "mo:core/Time";
import AccessControl "mo:caffeineai-authorization/access-control";
import Types "../types/common";

module {
  public func getContributors(
    contributors : List.List<Types.Contributor>
  ) : [Types.Contributor] {
    contributors.toArray();
  };

  public func addContributor(
    contributors : List.List<Types.Contributor>,
    principal : Principal,
    displayName : Text,
  ) : Types.Contributor {
    let contributor : Types.Contributor = {
      principal;
      displayName;
      addedAt = Time.now();
    };
    contributors.add(contributor);
    contributor;
  };

  public func updateContributor(
    contributors : List.List<Types.Contributor>,
    principal : Principal,
    displayName : Text,
  ) : Bool {
    var updated = false;
    contributors.mapInPlace(
      func(c) {
        if (c.principal == principal) {
          updated := true;
          { c with displayName };
        } else {
          c;
        };
      }
    );
    updated;
  };

  public func removeContributor(
    contributors : List.List<Types.Contributor>,
    principal : Principal,
  ) : Bool {
    var removed = false;
    let snapshot = contributors.toArray();
    contributors.clear();
    for (c in snapshot.values()) {
      if (c.principal == principal) {
        removed := true;
      } else {
        contributors.add(c);
      };
    };
    removed;
  };

  public func isContributor(
    contributors : List.List<Types.Contributor>,
    principal : Principal,
  ) : Bool {
    switch (contributors.find(func(c) { c.principal == principal })) {
      case (?_) { true };
      case null { false };
    };
  };

  /// Single authorization predicate: true when the caller is an admin OR the
  /// caller's principal is on the contributor roster.
  public func isAdminOrContributor(
    accessControlState : AccessControl.AccessControlState,
    contributors : List.List<Types.Contributor>,
    caller : Principal,
  ) : Bool {
    AccessControl.isAdmin(accessControlState, caller) or isContributor(contributors, caller);
  };
};
