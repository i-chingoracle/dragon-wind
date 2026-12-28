import List "mo:core/List";
import Runtime "mo:core/Runtime";
import AccessControl "mo:caffeineai-authorization/access-control";
import Types "../types/common";
import EmailClient "mo:caffeineai-email/emailClient";
import ContactLib "../lib/contacts";
import ContributorLib "../lib/contributors";
import Result "mo:core/Result";
import Time "mo:core/Time";

mixin (
  accessControlState : AccessControl.AccessControlState,
  contributors : List.List<Types.Contributor>,
  contactSubmissions : List.List<Types.ContactSubmission>,
  contactState : { var nextId : Nat },
  broadcastLog : List.List<Types.BroadcastLogEntry>,
  broadcastLogState : { var nextId : Nat },
) {
  /// Public: any visitor can submit a contact form
  /// Public: any visitor can submit a contact form
  public shared func submitContact(
    firstName : Text,
    email : Text,
    message : Text,
    optedIn : Bool,
  ) : async Result.Result<Types.ContactSubmission, Text> {
    let submission = ContactLib.submitContact(contactSubmissions, contactState, firstName, email, message, optedIn);
    #ok(submission);
  };

  /// Admin-only: view all contact form submissions
  /// Admin-only: view all contact form submissions
  public query ({ caller }) func getContactSubmissions() : async [Types.ContactSubmission] {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    ContactLib.getSubmissions(contactSubmissions);
  };

  /// Admin-only: delete a contact submission by id
  /// Admin-only: delete a contact submission by id
  public shared ({ caller }) func deleteContactSubmission(id : Nat) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    ContactLib.deleteSubmission(contactSubmissions, id);
    #ok();
  };

  /// Admin-only: send broadcast email individually to each opted-in contact
  /// Admin-only: send broadcast email individually to each opted-in contact
  public shared ({ caller }) func sendBroadcast(
    subject : Text,
    richTextBody : Text,
  ) : async Result.Result<(), Text> {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    let emails = ContactLib.getOptedInEmails(contactSubmissions);
    for (recipientEmail in emails.values()) {
      let _ = await EmailClient.sendServiceEmail("Dragon Wind", [recipientEmail], subject, richTextBody);
    };
    let logEntry : Types.BroadcastLogEntry = {
      id = broadcastLogState.nextId;
      subject = subject;
      sentAt = Time.now();
      recipientCount = emails.size();
    };
    broadcastLogState.nextId += 1;
    broadcastLog.add(logEntry);
    #ok();
  };

  /// Admin-only: view broadcast log
  /// Admin-only: view broadcast log
  public query ({ caller }) func getBroadcastLog() : async [Types.BroadcastLogEntry] {
    if (not ContributorLib.isAdminOrContributor(accessControlState, contributors, caller)) {
      Runtime.trap("Unauthorized: Admin only");
    };
    broadcastLog.toArray();
  };
};
