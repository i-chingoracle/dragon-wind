import CommonTypes "common";

module {
  public type BlogEntry = CommonTypes.BlogEntry;
  public type EntryId = CommonTypes.EntryId;

  public type BlogSection = {
    #warThreads;
    #zteFrank;
    #healingForums;
    #dragonWind;
  };

  /// Sort direction for paginated blog queries. `#newest` orders by display
  /// date descending, then creation time descending (newest created first
  /// within a same-day group). `#oldest` reverses that exact ordering.
  public type SortOrder = {
    #newest;
    #oldest;
  };
};
