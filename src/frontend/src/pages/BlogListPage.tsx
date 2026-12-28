import { SectionHeader } from "@/components/SectionHeader";
import {
  useDragonWindEntriesPaginated,
  useHealingForumsEntriesPaginated,
  useWarThreadsEntriesPaginated,
  useZTEFrankEntriesPaginated,
} from "@/hooks/useBackend";
import type { BlogSortOrder } from "@/lib/blogOrder";
import type { BlogEntry, BlogSection } from "@/types";
import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, FileText, Home, Search, X } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";

type SortOrder = BlogSortOrder;

function readSortFromUrl(): SortOrder {
  if (typeof window === "undefined") return "newest";
  const params = new URLSearchParams(window.location.search);
  return params.get("sort") === "oldest" ? "oldest" : "newest";
}

function writeSortToUrl(order: SortOrder) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (order === "newest") {
    url.searchParams.delete("sort");
  } else {
    url.searchParams.set("sort", order);
  }
  window.history.replaceState(null, "", url);
}

function getSectionMeta(section: BlogSection): {
  title: string;
  subtitle: string;
} {
  switch (section) {
    case "war-threads":
      return {
        title: "War Threads",
        subtitle: "Field reports and analysis from the front lines.",
      };
    case "zte-frank":
      return {
        title: "ZTE Frank",
        subtitle: "Dispatches and reflections from ZTE Frank.",
      };
    case "healing-forums":
      return {
        title: "Healing Forums",
        subtitle: "Community discussions on healing and recovery.",
      };
    case "dragon-wind-blog":
      return {
        title: "Dragon Wind",
        subtitle: "Stories and updates from the Dragon Wind project.",
      };
    default:
      return {
        title: "Archive",
        subtitle: "Browse all entries.",
      };
  }
}

function getSectionDocumentTitle(section: BlogSection): string {
  switch (section) {
    case "war-threads":
      return "War Threads";
    case "zte-frank":
      return "ZTE Frank";
    case "healing-forums":
      return "Healing Forums";
    case "dragon-wind-blog":
      return "Dragon Wind";
    default:
      return "Archive";
  }
}

function useEntriesForSection(
  section: BlogSection,
  page: number,
  pageSize: number,
  searchQuery: string,
  sortOrder: SortOrder,
) {
  const wt = useWarThreadsEntriesPaginated(
    page,
    pageSize,
    searchQuery,
    sortOrder,
  );
  const zf = useZTEFrankEntriesPaginated(
    page,
    pageSize,
    searchQuery,
    sortOrder,
  );
  const hf = useHealingForumsEntriesPaginated(
    page,
    pageSize,
    searchQuery,
    sortOrder,
  );
  const dw = useDragonWindEntriesPaginated(
    page,
    pageSize,
    searchQuery,
    sortOrder,
  );

  switch (section) {
    case "war-threads":
      return wt;
    case "zte-frank":
      return zf;
    case "healing-forums":
      return hf;
    case "dragon-wind-blog":
      return dw;
    default:
      return {
        data: { entries: [], totalCount: 0n, totalPages: 0n },
        isLoading: false,
      };
  }
}

function ArchiveListItem({
  entry,
  section,
  index,
  sortOrder,
}: {
  entry: BlogEntry;
  section: BlogSection;
  index: number;
  sortOrder: SortOrder;
}) {
  const to =
    sortOrder === "oldest"
      ? `/${section}/${entry.id}?sort=oldest`
      : `/${section}/${entry.id}`;

  return (
    <div
      className="rounded-md border border-border/40 bg-card/40 transition-smooth hover:border-accent/60 hover:bg-card"
      data-ocid={`${section}.list.item.${index + 1}`}
    >
      <Link
        to={to}
        className="group flex items-center justify-between gap-4 px-4 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        <span className="shrink-0 text-sm font-medium tabular-nums text-accent">
          {new Date(entry.date).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </span>
        <span className="min-w-0 flex-1 text-sm font-semibold text-foreground transition-colors group-hover:text-primary">
          {entry.title}
        </span>
        <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
      </Link>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card/50 py-16 text-center">
      <FileText className="mb-3 size-10 text-muted-foreground/60" />
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

function PageJumpInput({
  totalPages,
  onJump,
}: { totalPages: number; onJump: (page: number) => void }) {
  const [value, setValue] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const n = Number.parseInt(value, 10);
    if (!Number.isNaN(n) && n >= 1 && n <= totalPages) {
      onJump(n);
      setValue("");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2">
      <span className="text-sm text-muted-foreground">Go to</span>
      <input
        type="text"
        inputMode="numeric"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="#"
        className="w-14 rounded-md border border-border bg-card px-2 py-1.5 text-center text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
        data-ocid="archive.page_jump_input"
      />
      <button
        type="submit"
        className="rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
        data-ocid="archive.page_jump_button"
      >
        Go
      </button>
    </form>
  );
}

export function BlogListPage() {
  const params = useParams({ strict: false }) as Record<string, string>;
  const rawSection = params.section;

  const path = typeof window !== "undefined" ? window.location.pathname : "";

  const section: BlogSection =
    rawSection === "war-threads" ||
    rawSection === "zte-frank" ||
    rawSection === "healing-forums" ||
    rawSection === "dragon-wind-blog"
      ? rawSection
      : path.startsWith("/zte-frank")
        ? "zte-frank"
        : path.startsWith("/healing-forums")
          ? "healing-forums"
          : path.startsWith("/dragon-wind-blog")
            ? "dragon-wind-blog"
            : "war-threads";

  const [page, setPage] = useState(1);
  const pageSize = 50;
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>(readSortFromUrl);

  const { data, isLoading } = useEntriesForSection(
    section,
    page,
    pageSize,
    searchQuery,
    sortOrder,
  );
  const entries = data?.entries ?? [];
  const totalPages = Number(data?.totalPages ?? 0);
  const totalCount = Number(data?.totalCount ?? 0);
  const meta = getSectionMeta(section);
  useEffect(() => {
    document.title = getSectionDocumentTitle(section);
  }, [section]);

  function handleSearchChange(value: string) {
    setSearchQuery(value);
    setPage(1);
  }

  function handleClearSearch() {
    setSearchQuery("");
    setPage(1);
  }

  function handleSortChange(order: SortOrder) {
    setSortOrder(order);
    writeSortToUrl(order);
    setPage(1);
  }

  return (
    <div className="container py-10 md:py-14">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Back to Home */}
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-accent transition-colors hover:text-primary"
            data-ocid="archive.back_to_home"
          >
            <Home className="size-4" />
            <span>Back to Home</span>
          </Link>
        </div>

        {/* Hero Image */}
        <div className="mb-8 rounded-lg border border-border bg-card p-3 md:p-4">
          <img
            src="/assets/images/use_this_hero_image.png"
            alt="Dragon Wind"
            className="h-[180px] w-full rounded-md object-cover md:h-[280px]"
            loading="eager"
            data-ocid="archive.hero_image"
          />
        </div>

        <div className="mb-8">
          <SectionHeader title={meta.title} subtitle={meta.subtitle} />
        </div>

        {/* Search + Sort + Results Counter */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative max-w-md flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={`Search ${meta.title}...`}
                className="w-full rounded-md border border-border bg-card py-2.5 pl-10 pr-10 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/50"
                data-ocid={`${section}.search_input`}
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                  aria-label="Clear search"
                  data-ocid={`${section}.clear_search_button`}
                >
                  <X className="size-4" />
                </button>
              )}
            </div>

            {/* Sort toggle */}
            <div className="flex items-center gap-1 rounded-md border border-border bg-card p-0.5">
              <button
                type="button"
                onClick={() => handleSortChange("newest")}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  sortOrder === "newest"
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                data-ocid={`${section}.sort_newest_button`}
              >
                Newest
              </button>
              <button
                type="button"
                onClick={() => handleSortChange("oldest")}
                className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                  sortOrder === "oldest"
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
                data-ocid={`${section}.sort_oldest_button`}
              >
                Oldest
              </button>
            </div>
          </div>

          {/* Results counter */}
          {!isLoading && totalCount > 0 && (
            <div className="text-sm font-medium text-primary whitespace-nowrap">
              {`Showing ${(page - 1) * pageSize + 1}-${Math.min(page * pageSize, totalCount)} of ${totalCount}`}
            </div>
          )}
        </div>

        {/* Pagination navigation row directly under results counter */}
        {!isLoading && totalPages > 1 && (
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page <= 1}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              data-ocid={`${section}.pagination_prev`}
            >
              <ArrowLeft className="size-4" />
              <span>Previous</span>
            </button>

            <PageJumpInput totalPages={totalPages} onJump={setPage} />

            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page >= totalPages}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
              data-ocid={`${section}.pagination_next`}
            >
              <span>Next</span>
              <ArrowRight className="size-4" />
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="flex flex-col gap-3">
            {Array.from({ length: 6 }, (_, i) => `skeleton-${i}`).map((id) => (
              <div
                key={id}
                className="h-12 animate-pulse rounded-md bg-muted"
              />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <EmptyState message={`No entries archived in ${meta.title} yet.`} />
        ) : (
          <>
            <div className="flex flex-col gap-2">
              {entries.map((entry, idx) => (
                <ArchiveListItem
                  key={String(entry.id)}
                  entry={entry}
                  section={section}
                  index={idx}
                  sortOrder={sortOrder}
                />
              ))}
            </div>

            {/* Bottom pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm text-muted-foreground">
                  {`Page ${page} of ${totalPages}`}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page <= 1}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                    data-ocid={`${section}.pagination_prev_bottom`}
                  >
                    <ArrowLeft className="size-4" />
                    <span>Previous</span>
                  </button>

                  <PageJumpInput totalPages={totalPages} onJump={setPage} />

                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={page >= totalPages}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
                    data-ocid={`${section}.pagination_next_bottom`}
                  >
                    <span>Next</span>
                    <ArrowRight className="size-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}
