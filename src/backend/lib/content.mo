import List "mo:core/List";
import Time "mo:core/Time";
import Types "../types/common";

module {
  public func getPage(
    page : ?Types.PageRecord
  ) : ?Types.PageRecord {
    page;
  };

  public func setPage(
    holder : { var page : ?Types.PageRecord },
    content : Text,
  ) : () {
    holder.page := ?{
      content;
      updatedAt = Time.now();
    };
  };

  public func getTicker(
    entries : List.List<Types.TickerEntry>
  ) : [Types.TickerEntry] {
    entries.toArray();
  };

  public func addTickerEntry(
    entries : List.List<Types.TickerEntry>,
    state : { var nextId : Nat },
    content : Text,
    order : Nat,
  ) : Types.TickerEntry {
    let id = state.nextId;
    state.nextId += 1;
    let entry : Types.TickerEntry = { id; content; order };
    entries.add(entry);
    entry;
  };

  public func updateTickerEntry(
    entries : List.List<Types.TickerEntry>,
    id : Types.EntryId,
    content : Text,
    order : Nat,
  ) : Bool {
    var found = false;
    entries.mapInPlace(
      func(e) {
        if (e.id == id) {
          found := true;
          { e with content; order };
        } else { e };
      }
    );
    found;
  };

  public func deleteTickerEntry(
    entries : List.List<Types.TickerEntry>,
    id : Types.EntryId,
  ) : Bool {
    let sizeBefore = entries.size();
    entries.retain(func(e) { e.id != id });
    entries.size() < sizeBefore;
  };
};
