import type { BlogEntry } from "@/backend";

export type BlogSortOrder = "newest" | "oldest";

/**
 * Order blog entries by display date, then by creation time as the tie-break.
 *
 * The backend already returns entries in this order (display date, then
 * `createdAt`, newest first), but the client re-applies it so every surface —
 * home preview, archive, post page neighbours and the admin list — shares one
 * deterministic ordering even when several entries share the same display date.
 *
 * `newest` puts the most recently created entry of a same-day group first;
 * `oldest` reverses that so the earliest-created entry of the group comes first.
 */
export function orderBlogEntries(
  entries: readonly BlogEntry[],
  sortOrder: BlogSortOrder = "newest",
): BlogEntry[] {
  const direction = sortOrder === "oldest" ? 1 : -1;
  return [...entries].sort((a, b) => {
    const byDate = a.date.localeCompare(b.date);
    if (byDate !== 0) return byDate * direction;
    if (a.createdAt === b.createdAt) return 0;
    return (a.createdAt < b.createdAt ? -1 : 1) * direction;
  });
}
