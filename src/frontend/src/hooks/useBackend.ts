import {
  type BroadcastLogEntry,
  type ContactSubmission,
  SortOrder,
  createActor,
} from "@/backend";
import type {
  BlogEntry,
  Contributor,
  PageRecord,
  PagedResult,
  TickerEntry,
} from "@/backend";
import { type BlogSortOrder, orderBlogEntries } from "@/lib/blogOrder";
import type {
  BackupStatus,
  BlogEntryFormData,
  ContributorFormData,
  ExportError,
  ExportOutcome,
  ExportProgress,
  RestoreError,
  RestoreOutcome,
  RestoreResult,
  TickerFormData,
} from "@/types";
import { useActor } from "@caffeineai/core-infrastructure";
import { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

// ── War Threads ──
export function useWarThreadsEntries() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry[]>({
    queryKey: ["war-threads"],
    queryFn: async () => {
      if (!actor) return [];
      const entries = await actor.getWarThreadsEntries();
      return orderBlogEntries(entries);
    },
    enabled: !!actor && !isFetching,
  });
}

/** Admin query — includes draft entries. */
export function useWarThreadsAllEntries() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry[]>({
    queryKey: ["war-threads", "all"],
    queryFn: async () => {
      if (!actor) return [];
      const entries = await actor.getWarThreadsAllEntries();
      return orderBlogEntries(entries);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useWarThreadsEntry(id: bigint | null) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry | null>({
    queryKey: ["war-threads", id],
    queryFn: async () => {
      if (!actor || id === null) return null;
      const result = await actor.getWarThreadsEntry(id);
      return result ?? null;
    },
    enabled: !!actor && !isFetching && id !== null,
  });
}

/** Admin query — returns draft entries too. */
export function useWarThreadsEntryAdmin(id: bigint | null) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry | null>({
    queryKey: ["war-threads", "admin", id],
    queryFn: async () => {
      if (!actor || id === null) return null;
      const result = await actor.getWarThreadsEntryAdmin(id);
      return result ?? null;
    },
    enabled: !!actor && !isFetching && id !== null,
  });
}

export function useAddWarThreadsEntry() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: BlogEntryFormData) => {
      if (!actor) throw new Error("Actor not available");
      return actor.addWarThreadsEntry(
        data.title,
        data.content,
        data.date,
        data.draft,
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["war-threads"] }),
  });
}

export function useUpdateWarThreadsEntry() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: BlogEntryFormData & { id: bigint }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.updateWarThreadsEntry(
        id,
        data.title,
        data.content,
        data.date,
        data.draft,
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["war-threads"] }),
  });
}

export function useDeleteWarThreadsEntry() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Actor not available");
      return actor.deleteWarThreadsEntry(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["war-threads"] }),
  });
}

/** Toggle draft status in place — invalidates both admin and public lists. */
export function useSetWarThreadsDraftStatus() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, draft }: { id: bigint; draft: boolean }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.setWarThreadsDraftStatus(id, draft);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["war-threads"] }),
  });
}

// ── ZTE Frank ──
export function useZTEFrankEntries() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry[]>({
    queryKey: ["zte-frank"],
    queryFn: async () => {
      if (!actor) return [];
      const entries = await actor.getZTEFrankEntries();
      return orderBlogEntries(entries);
    },
    enabled: !!actor && !isFetching,
  });
}

/** Admin query — includes draft entries. */
export function useZTEFrankAllEntries() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry[]>({
    queryKey: ["zte-frank", "all"],
    queryFn: async () => {
      if (!actor) return [];
      const entries = await actor.getZTEFrankAllEntries();
      return orderBlogEntries(entries);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useZTEFrankEntry(id: bigint | null) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry | null>({
    queryKey: ["zte-frank", id],
    queryFn: async () => {
      if (!actor || id === null) return null;
      const result = await actor.getZTEFrankEntry(id);
      return result ?? null;
    },
    enabled: !!actor && !isFetching && id !== null,
  });
}

/** Admin query — returns draft entries too. */
export function useZTEFrankEntryAdmin(id: bigint | null) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry | null>({
    queryKey: ["zte-frank", "admin", id],
    queryFn: async () => {
      if (!actor || id === null) return null;
      const result = await actor.getZTEFrankEntryAdmin(id);
      return result ?? null;
    },
    enabled: !!actor && !isFetching && id !== null,
  });
}

export function useAddZTEFrankEntry() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: BlogEntryFormData) => {
      if (!actor) throw new Error("Actor not available");
      return actor.addZTEFrankEntry(
        data.title,
        data.content,
        data.date,
        data.draft,
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["zte-frank"] }),
  });
}

export function useUpdateZTEFrankEntry() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: BlogEntryFormData & { id: bigint }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.updateZTEFrankEntry(
        id,
        data.title,
        data.content,
        data.date,
        data.draft,
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["zte-frank"] }),
  });
}

export function useDeleteZTEFrankEntry() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Actor not available");
      return actor.deleteZTEFrankEntry(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["zte-frank"] }),
  });
}

/** Toggle draft status in place — invalidates both admin and public lists. */
export function useSetZTEFrankDraftStatus() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, draft }: { id: bigint; draft: boolean }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.setZTEFrankDraftStatus(id, draft);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["zte-frank"] }),
  });
}

// ── Healing Forums ──
export function useHealingForumsEntries() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry[]>({
    queryKey: ["healing-forums"],
    queryFn: async () => {
      if (!actor) return [];
      const entries = await actor.getHealingForumsEntries();
      return orderBlogEntries(entries);
    },
    enabled: !!actor && !isFetching,
  });
}

/** Admin query — includes draft entries. */
export function useHealingForumsAllEntries() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry[]>({
    queryKey: ["healing-forums", "all"],
    queryFn: async () => {
      if (!actor) return [];
      const entries = await actor.getHealingForumsAllEntries();
      return orderBlogEntries(entries);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useHealingForumsEntry(id: bigint | null) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry | null>({
    queryKey: ["healing-forums", id],
    queryFn: async () => {
      if (!actor || id === null) return null;
      const result = await actor.getHealingForumsEntry(id);
      return result ?? null;
    },
    enabled: !!actor && !isFetching && id !== null,
  });
}

/** Admin query — returns draft entries too. */
export function useHealingForumsEntryAdmin(id: bigint | null) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry | null>({
    queryKey: ["healing-forums", "admin", id],
    queryFn: async () => {
      if (!actor || id === null) return null;
      const result = await actor.getHealingForumsEntryAdmin(id);
      return result ?? null;
    },
    enabled: !!actor && !isFetching && id !== null,
  });
}

export function useAddHealingForumsEntry() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: BlogEntryFormData) => {
      if (!actor) throw new Error("Actor not available");
      return actor.addHealingForumsEntry(
        data.title,
        data.content,
        data.date,
        data.draft,
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["healing-forums"] }),
  });
}

export function useUpdateHealingForumsEntry() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: BlogEntryFormData & { id: bigint }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.updateHealingForumsEntry(
        id,
        data.title,
        data.content,
        data.date,
        data.draft,
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["healing-forums"] }),
  });
}

export function useDeleteHealingForumsEntry() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Actor not available");
      return actor.deleteHealingForumsEntry(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["healing-forums"] }),
  });
}

/** Toggle draft status in place — invalidates both admin and public lists. */
export function useSetHealingForumsDraftStatus() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, draft }: { id: bigint; draft: boolean }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.setHealingForumsDraftStatus(id, draft);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["healing-forums"] }),
  });
}

// ── Dragon Wind Blog ──
export function useDragonWindEntries() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry[]>({
    queryKey: ["dragon-wind-blog"],
    queryFn: async () => {
      if (!actor) return [];
      const entries = await actor.getDragonWindEntries();
      return orderBlogEntries(entries);
    },
    enabled: !!actor && !isFetching,
  });
}

/** Admin query — includes draft entries. */
export function useDragonWindAllEntries() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry[]>({
    queryKey: ["dragon-wind-blog", "all"],
    queryFn: async () => {
      if (!actor) return [];
      const entries = await actor.getDragonWindAllEntries();
      return orderBlogEntries(entries);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useDragonWindEntry(id: bigint | null) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry | null>({
    queryKey: ["dragon-wind-blog", id],
    queryFn: async () => {
      if (!actor || id === null) return null;
      const result = await actor.getDragonWindEntry(id);
      return result ?? null;
    },
    enabled: !!actor && !isFetching && id !== null,
  });
}

/** Admin query — returns draft entries too. */
export function useDragonWindEntryAdmin(id: bigint | null) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BlogEntry | null>({
    queryKey: ["dragon-wind-blog", "admin", id],
    queryFn: async () => {
      if (!actor || id === null) return null;
      const result = await actor.getDragonWindEntryAdmin(id);
      return result ?? null;
    },
    enabled: !!actor && !isFetching && id !== null,
  });
}

export function useAddDragonWindEntry() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: BlogEntryFormData) => {
      if (!actor) throw new Error("Actor not available");
      return actor.addDragonWindEntry(
        data.title,
        data.content,
        data.date,
        data.draft,
      );
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["dragon-wind-blog"] });
    },
  });
}

export function useUpdateDragonWindEntry() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: BlogEntryFormData & { id: bigint }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.updateDragonWindEntry(
        id,
        data.title,
        data.content,
        data.date,
        data.draft,
      );
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["dragon-wind-blog"] });
    },
  });
}

export function useDeleteDragonWindEntry() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Actor not available");
      return actor.deleteDragonWindEntry(id);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["dragon-wind-blog"] });
    },
  });
}

/** Toggle draft status in place — invalidates both admin and public lists. */
export function useSetDragonWindDraftStatus() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, draft }: { id: bigint; draft: boolean }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.setDragonWindDraftStatus(id, draft);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["dragon-wind-blog"] });
    },
  });
}

// ── Pages ──
export function useBaseRules() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<PageRecord | null>({
    queryKey: ["base-rules"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getBaseRules();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSetBaseRules() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (content: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.setBaseRules(content);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["base-rules"] }),
  });
}

export function useSupportPage() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<PageRecord | null>({
    queryKey: ["support"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getSupportPage();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSetSupportPage() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (content: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.setSupportPage(content);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["support"] }),
  });
}

export function useAboutPage() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<PageRecord | null>({
    queryKey: ["about"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getAboutPage();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSetAboutPage() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (content: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.setAboutPage(content);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["about"] }),
  });
}

// ── Ticker ──
export function useTicker() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<TickerEntry[]>({
    queryKey: ["ticker"],
    queryFn: async () => (actor ? actor.getTicker() : []),
    enabled: !!actor && !isFetching,
  });
}

export function useAddTickerEntry() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: TickerFormData) => {
      if (!actor) throw new Error("Actor not available");
      return actor.addTickerEntry(data.content);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ticker"] }),
  });
}

export function useUpdateTickerEntry() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, content }: TickerFormData & { id: bigint }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.updateTickerEntry(id, content);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ticker"] }),
  });
}

export function useDeleteTickerEntry() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Actor not available");
      return actor.deleteTickerEntry(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["ticker"] }),
  });
}

// ── Contributors ──
export function useContributors() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<Contributor[]>({
    queryKey: ["contributors"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getContributors();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddContributor() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: ContributorFormData) => {
      if (!actor) throw new Error("Actor not available");
      return actor.addContributor(
        Principal.fromText(data.principal),
        data.displayName,
      );
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["contributors"] }),
  });
}

// ── Paginated entries ──
// sortOrder is passed to the backend as the generated SortOrder enum (a Candid
// opt). The backend sorts the full filtered list by display date then creation
// time before paginating, so the queryKey must include sortOrder to refetch
// when the user toggles sort.
function toSortOrder(sortOrder: BlogSortOrder): SortOrder {
  return sortOrder === "oldest" ? SortOrder.oldest : SortOrder.newest;
}

export function useWarThreadsEntriesPaginated(
  page: number,
  pageSize: number,
  searchQuery: string,
  sortOrder: BlogSortOrder = "newest",
) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<PagedResult>({
    queryKey: [
      "war-threads",
      "paginated",
      page,
      pageSize,
      searchQuery,
      sortOrder,
    ],
    queryFn: async () => {
      if (!actor) return { entries: [], totalCount: 0n, totalPages: 0n };
      return actor.getWarThreadsEntriesPaginated(
        BigInt(page),
        BigInt(pageSize),
        searchQuery,
        toSortOrder(sortOrder),
      );
    },
    enabled: !!actor && !isFetching,
  });
}

export function useHealingForumsEntriesPaginated(
  page: number,
  pageSize: number,
  searchQuery: string,
  sortOrder: BlogSortOrder = "newest",
) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<PagedResult>({
    queryKey: [
      "healing-forums",
      "paginated",
      page,
      pageSize,
      searchQuery,
      sortOrder,
    ],
    queryFn: async () => {
      if (!actor) return { entries: [], totalCount: 0n, totalPages: 0n };
      return actor.getHealingForumsEntriesPaginated(
        BigInt(page),
        BigInt(pageSize),
        searchQuery,
        toSortOrder(sortOrder),
      );
    },
    enabled: !!actor && !isFetching,
  });
}

export function useDragonWindEntriesPaginated(
  page: number,
  pageSize: number,
  searchQuery: string,
  sortOrder: BlogSortOrder = "newest",
) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<PagedResult>({
    queryKey: [
      "dragon-wind-blog",
      "paginated",
      page,
      pageSize,
      searchQuery,
      sortOrder,
    ],
    queryFn: async () => {
      if (!actor) return { entries: [], totalCount: 0n, totalPages: 0n };
      return actor.getDragonWindEntriesPaginated(
        BigInt(page),
        BigInt(pageSize),
        searchQuery,
        toSortOrder(sortOrder),
      );
    },
    enabled: !!actor && !isFetching,
  });
}

export function useZTEFrankEntriesPaginated(
  page: number,
  pageSize: number,
  searchQuery: string,
  sortOrder: BlogSortOrder = "newest",
) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<PagedResult>({
    queryKey: [
      "zte-frank",
      "paginated",
      page,
      pageSize,
      searchQuery,
      sortOrder,
    ],
    queryFn: async () => {
      if (!actor) return { entries: [], totalCount: 0n, totalPages: 0n };
      return actor.getZTEFrankEntriesPaginated(
        BigInt(page),
        BigInt(pageSize),
        searchQuery,
        toSortOrder(sortOrder),
      );
    },
    enabled: !!actor && !isFetching,
  });
}

export function useRemoveContributor() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (principal: string) => {
      if (!actor) throw new Error("Actor not available");
      return actor.removeContributor(Principal.fromText(principal));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["contributors"] }),
  });
}

// ── Contact Submissions ──
export function useContactSubmissions() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<ContactSubmission[]>({
    queryKey: ["contact-submissions"],
    queryFn: async () => {
      if (!actor) return [];
      const entries = await actor.getContactSubmissions();
      return entries.sort((a, b) => Number(b.submittedAt - a.submittedAt));
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSubmitContact() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: {
      firstName: string;
      email: string;
      message: string;
      optedIn: boolean;
    }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.submitContact(
        data.firstName,
        data.email,
        data.message,
        data.optedIn,
      );
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["contact-submissions"] }),
  });
}

export function useDeleteContactSubmission() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Actor not available");
      return actor.deleteContactSubmission(id);
    },
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ["contact-submissions"] }),
  });
}

// ── Broadcast Email ──
export function useBroadcastLog() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BroadcastLogEntry[]>({
    queryKey: ["broadcast-log"],
    queryFn: async () => {
      if (!actor) return [];
      const entries = await actor.getBroadcastLog();
      return entries.sort((a, b) => Number(b.sentAt - a.sentAt));
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSendBroadcast() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { subject: string; htmlBody: string }) => {
      if (!actor) throw new Error("Actor not available");
      return actor.sendBroadcast(data.subject, data.htmlBody);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["broadcast-log"] }),
  });
}

// ── Backup & Restore ──
/** Admin-only. Report the timestamps of the most recent backup and restore. */
export function useBackupStatus() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<BackupStatus | null>({
    queryKey: ["backup-status"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getBackupStatus();
    },
    enabled: !!actor && !isFetching,
  });
}

/**
 * A backend `ExportError` surfaced as a thrown error, so the page can map it to
 * a specific, human-readable reason instead of a generic message.
 */
export class ExportFailure extends Error {
  readonly exportError: ExportError;
  constructor(exportError: ExportError) {
    super(exportError.__kind__);
    this.name = "ExportFailure";
    this.exportError = exportError;
  }
}

/**
 * Upper bound on `commitExport` calls for one export. Each call returns the next
 * bounded piece of the document, so a healthy export finishes in roughly
 * `totalChunks` steps; this guard only trips if the session stops advancing, so
 * a broken export fails with a clear reason instead of looping forever.
 */
const EXPORT_MAX_STEPS = 5000;

/**
 * Admin-only. Serialize all site content into a downloadable backup blob using
 * bounded steps so a large snapshot never travels in one oversized message:
 * beginExport → commitExport (repeated until done), collecting each returned
 * `piece` in order.
 *
 * `commitExport` performs one bounded unit of work per call and returns the next
 * piece of the document directly, reporting progress through `done`: it returns
 * `done = false` while work remains and `done = true` on the final step. The
 * pieces are concatenated in order, which yields the same JSON document the
 * single-shot `exportBackup` returns — so the downloaded file still restores
 * through the existing Restore flow. The backend no longer retains every piece,
 * so `getExportChunk` is not used to re-fetch the document.
 *
 * Resolves with the assembled backup text. A backend rejection throws an
 * `ExportFailure` carrying the specific `ExportError`; a transport failure
 * (canister trap, ingress rejection, network error) propagates as its own error
 * so the page can classify it into a specific reason.
 */
export function useExportBackup(
  onProgress?: (progress: ExportProgress) => void,
) {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation<ExportOutcome, Error, void>({
    mutationFn: async () => {
      if (!actor) throw new Error("Actor not available");

      const begin = await actor.beginExport();
      if (begin.__kind__ === "err") throw new ExportFailure(begin.err);
      const sessionId = begin.ok;

      onProgress?.({ step: 0, totalChunks: 0 });

      // Each commitExport call returns the next bounded piece of the document.
      // Collect the pieces in order until the backend reports done. Every step
      // is checked for an error Result so a rejection is never mistaken for
      // "still working" and silently ends the loop. A bounded step count guards
      // against a session that never finishes.
      const pieces: string[] = [];
      let totalChunks = 0;
      let steps = 0;
      let done = false;
      while (!done) {
        if (steps >= EXPORT_MAX_STEPS) {
          await actor.abortExport(sessionId).catch(() => undefined);
          throw new Error(
            "The export stopped making progress before it finished. Try the export again.",
          );
        }
        steps += 1;

        const committed = await actor.commitExport(sessionId);
        if (committed.__kind__ === "err") {
          await actor.abortExport(sessionId).catch(() => undefined);
          throw new ExportFailure(committed.err);
        }

        if (committed.ok.piece) pieces.push(committed.ok.piece);
        totalChunks = Number(committed.ok.totalChunks);
        done = committed.ok.done;
        onProgress?.({ step: pieces.length, totalChunks });
      }

      if (!Number.isFinite(totalChunks) || totalChunks < 1) {
        await actor.abortExport(sessionId).catch(() => undefined);
        throw new Error(
          "The export finished without producing any pieces. Try the export again.",
        );
      }

      const blob = pieces.join("");
      if (blob.length === 0) {
        await actor.abortExport(sessionId).catch(() => undefined);
        throw new Error(
          "The export finished but returned no data. Try the export again.",
        );
      }

      return { blob, totalChunks };
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["backup-status"] });
    },
  });
}

/**
 * Chunk size for the chunked restore upload. Kept well under the IC update-call
 * ingress limit so a large snapshot (about 1.68 MB) can be uploaded in several
 * bounded calls instead of one oversized message.
 */
export const RESTORE_CHUNK_SIZE = 256 * 1024;

/**
 * The real UTF-8 byte length of a backup string. The chunk-vs-single-shot
 * decision and the reported `totalBytes` must both use this, not the JavaScript
 * string length: a non-ASCII snapshot encodes to more bytes than it has
 * characters, so a string-length comparison can misroute a file near the
 * threshold and a string-length total would mismatch the uploaded chunk bytes.
 */
export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** Progress of an in-flight chunked restore, for the page's progress display. */
export interface RestoreProgress {
  /** Chunks uploaded so far. */
  uploaded: number;
  /** Total chunks the upload will send. */
  total: number;
}

/** Query keys for every content collection a restore can overwrite. */
const RESTORE_CONTENT_QUERY_KEYS: string[][] = [
  ["war-threads"],
  ["zte-frank"],
  ["healing-forums"],
  ["dragon-wind-blog"],
  ["base-rules"],
  ["support"],
  ["about"],
  ["ticker"],
  ["contributors"],
];

/** Invalidate every content query plus the backup status after a restore. */
function invalidateRestoredContent(qc: ReturnType<typeof useQueryClient>) {
  for (const queryKey of RESTORE_CONTENT_QUERY_KEYS) {
    void qc.invalidateQueries({ queryKey });
  }
  void qc.invalidateQueries({ queryKey: ["backup-status"] });
}

/**
 * Admin-only. Restore a large backup by uploading it in chunks:
 * beginRestore → uploadRestoreChunk (per chunk) → commitRestore (repeated).
 *
 * `commitRestore` performs one bounded unit of work per call and reports
 * progress through `done`: it returns `done = false` while work remains and
 * `done = true` with the restore summary on the final step. The loop therefore
 * repeats `commitRestore` until `done` is true and treats that final summary as
 * the restore result, so a large snapshot is committed across several bounded
 * messages instead of one oversized call.
 *
 * Resolves with the restore summary on success. A backend rejection throws a
 * `RestoreFailure` carrying the specific `RestoreError`; a transport failure
 * (canister trap, ingress rejection, network error) propagates as its own
 * error so the page can classify it into a specific reason. The backend leaves
 * current content unchanged on any failure.
 */
export class RestoreFailure extends Error {
  readonly restoreError: RestoreError;
  constructor(restoreError: RestoreError) {
    super(restoreError.__kind__);
    this.name = "RestoreFailure";
    this.restoreError = restoreError;
  }
}

/**
 * Split a backup string into chunks whose boundaries and reported byte total
 * are computed consistently in UTF-8 bytes. Slicing the encoded bytes (rather
 * than the JS string) keeps a multi-byte character from being split across a
 * boundary, and decoding each slice with a streaming decoder preserves any
 * sequence that straddles a chunk edge. The sum of the chunks' encoded lengths
 * therefore equals `totalBytes` exactly, so the backend's size re-check accepts
 * a non-ASCII snapshot instead of rejecting it.
 */
function chunkBackupByBytes(blob: string): {
  chunks: string[];
  totalBytes: number;
} {
  const bytes = new TextEncoder().encode(blob);
  const decoder = new TextDecoder("utf-8");
  const chunks: string[] = [];
  for (let offset = 0; offset < bytes.length; offset += RESTORE_CHUNK_SIZE) {
    const slice = bytes.subarray(offset, offset + RESTORE_CHUNK_SIZE);
    chunks.push(decoder.decode(slice, { stream: true }));
  }
  // Flush any multi-byte sequence left buffered at the final boundary into the
  // last chunk so the chunk count stays ceil(totalBytes / RESTORE_CHUNK_SIZE).
  const tail = decoder.decode();
  if (tail) {
    if (chunks.length === 0) chunks.push(tail);
    else chunks[chunks.length - 1] += tail;
  }
  if (chunks.length === 0) chunks.push("");
  return { chunks, totalBytes: bytes.length };
}

export function useChunkedRestore(
  onProgress?: (progress: RestoreProgress) => void,
) {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation<RestoreOutcome, Error, string>({
    mutationFn: async (blob: string) => {
      if (!actor) throw new Error("Actor not available");

      const { chunks, totalBytes } = chunkBackupByBytes(blob);

      const begin = await actor.beginRestore(
        BigInt(chunks.length),
        BigInt(totalBytes),
      );
      if (begin.__kind__ === "err") throw new RestoreFailure(begin.err);
      const sessionId = begin.ok;

      onProgress?.({ uploaded: 0, total: chunks.length });
      for (let index = 0; index < chunks.length; index += 1) {
        const uploaded = await actor.uploadRestoreChunk(
          sessionId,
          BigInt(index),
          chunks[index],
        );
        if (uploaded.__kind__ === "err") {
          // Best-effort cleanup so a failed upload does not leak a session.
          await actor.abortRestore(sessionId).catch(() => undefined);
          throw new RestoreFailure(uploaded.err);
        }
        onProgress?.({ uploaded: index + 1, total: chunks.length });
      }

      // commitRestore does one bounded batch per call: it returns done = false
      // while work remains and done = true with the summary on the final step.
      // Loop until the backend reports the restore is complete, then use that
      // final summary as the restore result.
      let committed = await actor.commitRestore(sessionId);
      while (committed.__kind__ === "ok" && !committed.ok.done) {
        committed = await actor.commitRestore(sessionId);
      }
      if (committed.__kind__ === "err") throw new RestoreFailure(committed.err);
      return { summary: committed.ok.summary, chunked: true };
    },
    onSuccess: () => invalidateRestoredContent(qc),
  });
}

/** Admin-only. Restore a small backup in a single call. */
export function useSingleShotRestore() {
  const { actor } = useActor(createActor);
  const qc = useQueryClient();
  return useMutation<RestoreOutcome, Error, string>({
    mutationFn: async (blob: string) => {
      if (!actor) throw new Error("Actor not available");
      const result:
        | { __kind__: "ok"; ok: RestoreResult }
        | { __kind__: "err"; err: RestoreError } =
        await actor.restoreBackup(blob);
      if (result.__kind__ === "err") throw new RestoreFailure(result.err);
      return { summary: result.ok.summary, chunked: false };
    },
    onSuccess: () => invalidateRestoredContent(qc),
  });
}
