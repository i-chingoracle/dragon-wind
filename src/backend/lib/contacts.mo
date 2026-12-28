import List "mo:core/List";
import Time "mo:core/Time";
import Types "../types/common";

module {
  public func submitContact(
    submissions : List.List<Types.ContactSubmission>,
    state : { var nextId : Nat },
    firstName : Text,
    email : Text,
    message : Text,
    optedIn : Bool,
  ) : Types.ContactSubmission {
    let id = state.nextId;
    state.nextId += 1;
    let submission : Types.ContactSubmission = {
      id;
      firstName;
      email;
      message;
      optedIn;
      submittedAt = Time.now();
    };
    submissions.add(submission);
    submission;
  };

  public func getSubmissions(
    submissions : List.List<Types.ContactSubmission>
  ) : [Types.ContactSubmission] {
    submissions.toArray();
  };

  public func deleteSubmission(
    submissions : List.List<Types.ContactSubmission>,
    id : Nat,
  ) {
    submissions.retain(func(s) { s.id != id });
  };

  public func getOptedInEmails(
    submissions : List.List<Types.ContactSubmission>
  ) : [Text] {
    let result = List.empty<Text>();
    for (s in submissions.values()) {
      if (s.optedIn) { result.add(s.email) };
    };
    result.toArray();
  };
};
