import { ShareBar } from "@/components/ShareBar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  useDragonWindEntries,
  useDragonWindEntry,
  useHealingForumsEntries,
  useHealingForumsEntry,
  useWarThreadsEntries,
  useWarThreadsEntry,
  useZTEFrankEntries,
  useZTEFrankEntry,
} from "@/hooks/useBackend";
import { type BlogSortOrder, orderBlogEntries } from "@/lib/blogOrder";
import type { BlogEntry, BlogSection } from "@/types";
import { Link, useParams } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Calendar } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useMemo } from "react";

type SortOrder = BlogSortOrder;

function getSectionMeta(section: BlogSection): {
  label: string;
  listPath: string;
} {
  switch (section) {
    case "war-threads":
      return { label: "War Threads", listPath: "/war-threads" };
    case "zte-frank":
      return { label: "ZTE Frank", listPath: "/zte-frank" };
    case "healing-forums":
      return { label: "Healing Forums", listPath: "/healing-forums" };
    case "dragon-wind-blog":
      return { label: "Dragon Wind", listPath: "/dragon-wind-blog" };
    default:
      return { label: "Dragon Wind", listPath: "/" };
  }
}

function readSortFromUrl(): SortOrder {
  if (typeof window === "undefined") return "newest";
  const params = new URLSearchParams(window.location.search);
  return params.get("sort") === "oldest" ? "oldest" : "newest";
}

function useEntryForSection(section: BlogSection, id: bigint | null) {
  const wt = useWarThreadsEntry(section === "war-threads" ? id : null);
  const zf = useZTEFrankEntry(section === "zte-frank" ? id : null);
  const hf = useHealingForumsEntry(section === "healing-forums" ? id : null);
  const dw = useDragonWindEntry(section === "dragon-wind-blog" ? id : null);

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
      return { data: null, isLoading: false, error: null };
  }
}

function useEntriesListForSection(section: BlogSection) {
  const wt = useWarThreadsEntries();
  const zf = useZTEFrankEntries();
  const hf = useHealingForumsEntries();
  const dw = useDragonWindEntries();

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
      return { data: [], isLoading: false };
  }
}

/** Compute prev/next neighbors based on the sort order shown on the archive.
 *  Default newest-to-oldest: Next = older entry, Prev = newer entry. */
function useNeighbors(
  section: BlogSection,
  currentId: bigint | null,
  sortOrder: SortOrder,
): { prev: BlogEntry | null; next: BlogEntry | null } {
  const { data: entries } = useEntriesListForSection(section);

  return useMemo(() => {
    if (!entries || entries.length === 0 || currentId === null) {
      return { prev: null, next: null };
    }
    // Order by display date then creation time, matching the archive list.
    // "newest" runs newest-created first; "oldest" reverses it.
    const ordered = orderBlogEntries(entries, sortOrder);
    const idx = ordered.findIndex((e) => e.id === currentId);
    if (idx === -1) return { prev: null, next: null };
    // Prev = previous row, Next = next row in the archive's current order.
    const prev = idx > 0 ? ordered[idx - 1] : null;
    const next = idx < ordered.length - 1 ? ordered[idx + 1] : null;
    return { prev, next };
  }, [entries, currentId, sortOrder]);
}

function buildEntryUrl(
  section: BlogSection,
  id: bigint,
  sort: SortOrder,
): string {
  const base = `/${section}/${id}`;
  return sort === "oldest" ? `${base}?sort=oldest` : base;
}

function EntrySkeleton() {
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 h-4 w-32 animate-pulse rounded bg-muted" />
      <div className="mb-4 h-10 w-3/4 animate-pulse rounded bg-muted" />
      <div className="mb-8 flex gap-4">
        <div className="h-4 w-28 animate-pulse rounded bg-muted" />
      </div>
      <div className="space-y-3">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-4 w-full animate-pulse rounded bg-muted" />
        ))}
      </div>
    </div>
  );
}

function PrevNextControls({
  section,
  prev,
  next,
  sort,
}: {
  section: BlogSection;
  prev: BlogEntry | null;
  next: BlogEntry | null;
  sort: SortOrder;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        asChild={prev !== null}
        variant="outline"
        disabled={prev === null}
        className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-accent transition-colors hover:bg-accent/10 hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50"
        data-ocid={`${section}.entry.prev`}
        aria-label={
          prev ? `Go to previous entry: ${prev.title}` : "No previous entry"
        }
      >
        {prev ? (
          <Link to={buildEntryUrl(section, prev.id, sort)}>
            <ArrowLeft className="size-4" />
            <span className="truncate">Previous</span>
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1">
            <ArrowLeft className="size-4" />
            <span>Previous</span>
          </span>
        )}
      </Button>

      <Button
        asChild={next !== null}
        variant="outline"
        disabled={next === null}
        className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium text-accent transition-colors hover:bg-accent/10 hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50"
        data-ocid={`${section}.entry.next`}
        aria-label={next ? `Go to next entry: ${next.title}` : "No next entry"}
      >
        {next ? (
          <Link to={buildEntryUrl(section, next.id, sort)}>
            <span className="truncate">Next</span>
            <ArrowRight className="size-4" />
          </Link>
        ) : (
          <span className="inline-flex items-center gap-1">
            <span>Next</span>
            <ArrowRight className="size-4" />
          </span>
        )}
      </Button>
    </div>
  );
}

export function BlogEntryPage() {
  const params = useParams({ strict: false }) as Record<string, string>;
  const rawId = params.id;
  const id = rawId ? BigInt(rawId) : null;

  const path = typeof window !== "undefined" ? window.location.pathname : "";
  let section: BlogSection = "war-threads";
  if (path.startsWith("/zte-frank/")) section = "zte-frank";
  else if (path.startsWith("/healing-forums/")) section = "healing-forums";
  else if (path.startsWith("/dragon-wind-blog/")) section = "dragon-wind-blog";

  const sortOrder = readSortFromUrl();
  const { data: entry, isLoading, error } = useEntryForSection(section, id);
  const { prev, next } = useNeighbors(section, id, sortOrder);
  const meta = getSectionMeta(section);

  const displayTitle = entry?.title ?? "";
  const displayContent = entry?.content ?? "";

  useEffect(() => {
    document.title = `${displayTitle} — Dragon Wind`;
  }, [displayTitle]);

  if (isLoading) {
    return (
      <div className="container py-12 md:py-16">
        <EntrySkeleton />
      </div>
    );
  }

  if (error || !entry) {
    return (
      <div className="container flex flex-col items-center justify-center py-24 text-center">
        <h1 className="font-display text-3xl font-semibold text-foreground">
          Entry not found
        </h1>
        <p className="mt-2 text-muted-foreground">
          The entry you are looking for does not exist.
        </p>
        <Button
          asChild
          variant="outline"
          className="mt-6"
          data-ocid="blog_entry.back_button"
        >
          <Link to="/">
            <ArrowLeft className="mr-1.5 size-4" />
            Back to list
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container py-10 md:py-16">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mx-auto max-w-3xl"
      >
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-ml-3 text-muted-foreground hover:text-foreground"
            data-ocid="blog_entry.back_button"
          >
            <Link to={meta.listPath}>
              <ArrowLeft className="mr-1.5 size-4" />
              Back to {meta.label}
            </Link>
          </Button>
          <PrevNextControls
            section={section}
            prev={prev}
            next={next}
            sort={sortOrder}
          />
        </div>

        <div className="mb-8">
          <div className="mb-3 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="size-4" />
              {new Date(entry.date).toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold leading-tight text-foreground md:text-4xl">
            {displayTitle}
          </h1>
        </div>

        <Card className="border border-border bg-card shadow-sm">
          <CardContent className="p-6 md:p-10">
            <div
              className="prose prose-invert max-w-none prose-headings:font-display prose-headings:text-foreground prose-p:text-muted-foreground prose-a:text-primary prose-strong:text-foreground prose-img:rounded-lg"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: Rich text content from trusted admin editor
              dangerouslySetInnerHTML={{ __html: displayContent }}
              data-ocid="blog_entry.content"
            />
          </CardContent>
        </Card>

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <ShareBar
            url={typeof window !== "undefined" ? window.location.href : ""}
            title={displayTitle}
          />
        </div>
      </motion.div>
    </div>
  );
}
