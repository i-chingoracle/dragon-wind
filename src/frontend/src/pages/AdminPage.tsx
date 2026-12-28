import type { BlogEntry, Contributor, TickerEntry } from "@/backend";
import { MediaTab } from "@/components/MediaTab";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { RichTextEditor } from "@/components/RichTextEditor";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import {
  useAboutPage,
  useAddContributor,
  useAddDragonWindEntry,
  useAddHealingForumsEntry,
  useAddTickerEntry,
  useAddWarThreadsEntry,
  useAddZTEFrankEntry,
  useBaseRules,
  useBroadcastLog,
  useContactSubmissions,
  useContributors,
  useDeleteContactSubmission,
  useDeleteDragonWindEntry,
  useDeleteHealingForumsEntry,
  useDeleteTickerEntry,
  useDeleteWarThreadsEntry,
  useDeleteZTEFrankEntry,
  useDragonWindAllEntries,
  useHealingForumsAllEntries,
  useRemoveContributor,
  useSendBroadcast,
  useSetAboutPage,
  useSetBaseRules,
  useSetDragonWindDraftStatus,
  useSetHealingForumsDraftStatus,
  useSetSupportPage,
  useSetWarThreadsDraftStatus,
  useSetZTEFrankDraftStatus,
  useSupportPage,
  useTicker,
  useUpdateDragonWindEntry,
  useUpdateHealingForumsEntry,
  useUpdateTickerEntry,
  useUpdateWarThreadsEntry,
  useUpdateZTEFrankEntry,
  useWarThreadsAllEntries,
  useZTEFrankAllEntries,
} from "@/hooks/useBackend";
import type { BlogSection } from "@/types";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  DatabaseBackup,
  FileText,
  Mail,
  Megaphone,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

// ── Types ──
interface BlogEditorState {
  open: boolean;
  editingId: bigint | null;
  title: string;
  date: string;
  content: string;
  draft: boolean;
}

interface TickerEditorState {
  open: boolean;
  editingId: bigint | null;
  content: string;
}

interface ContributorEditorState {
  open: boolean;
  principal: string;
  displayName: string;
}

// ── Helpers ──
const todayInputValue = () => new Date().toISOString().split("T")[0];

function stripHtml(html: string) {
  return html.replace(/<[^>]*>/g, "");
}

// ── Pagination Hook ──
const ADMIN_PAGE_SIZE = 5;

function usePagination<T>(items: T[] | undefined) {
  const [page, setPage] = useState(1);
  const [jumpValue, setJumpValue] = useState("");
  const prevLengthRef = useRef<number | undefined>(undefined);

  const total = items?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE));

  // Reset to page 1 when entry count changes (add/delete) using ref comparison
  if (prevLengthRef.current !== undefined && prevLengthRef.current !== total) {
    setPage(1);
    setJumpValue("");
  }
  prevLengthRef.current = total;

  // Clamp safe page
  const safePage = Math.min(page, totalPages);

  const start = (safePage - 1) * ADMIN_PAGE_SIZE;
  const end = start + ADMIN_PAGE_SIZE;
  const pageItems = items?.slice(start, end) ?? [];

  const handleJump = useCallback(
    (_e: React.KeyboardEvent<HTMLInputElement> | React.MouseEvent) => {
      const num = Number.parseInt(jumpValue, 10);
      if (!Number.isNaN(num)) {
        setPage(Math.max(1, Math.min(num, totalPages)));
        setJumpValue("");
      }
    },
    [jumpValue, totalPages],
  );

  return {
    page: safePage,
    totalPages,
    total,
    pageItems,
    jumpValue,
    setJumpValue,
    handleJump,
    goPrev: () => setPage((p) => Math.max(1, p - 1)),
    goNext: () => setPage((p) => Math.min(totalPages, p + 1)),
    rangeStart: total === 0 ? 0 : start + 1,
    rangeEnd: Math.min(end, total),
  };
}

// ── Pagination Controls ──
function PaginationControls({
  page,
  totalPages,
  total,
  rangeStart,
  rangeEnd,
  jumpValue,
  setJumpValue,
  handleJump,
  goPrev,
  goNext,
  dataOcid,
}: {
  page: number;
  totalPages: number;
  total: number;
  rangeStart: number;
  rangeEnd: number;
  jumpValue: string;
  setJumpValue: (v: string) => void;
  handleJump: (
    e: React.KeyboardEvent<HTMLInputElement> | React.MouseEvent,
  ) => void;
  goPrev: () => void;
  goNext: () => void;
  dataOcid: string;
}) {
  if (total === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
      {/* Results counter */}
      <span
        className="text-xs text-muted-foreground"
        data-ocid={`${dataOcid}.results_counter`}
      >
        Showing {rangeStart}–{rangeEnd} of {total}
      </span>

      {/* Nav + jump */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={goPrev}
          disabled={page === 1}
          className="flex size-7 items-center justify-center rounded border border-border bg-card text-foreground transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Previous page"
          data-ocid={`${dataOcid}.pagination_prev`}
        >
          <ChevronLeft className="size-3.5" />
        </button>

        <span className="text-xs text-muted-foreground whitespace-nowrap">
          Page {page} of {totalPages}
        </span>

        <button
          type="button"
          onClick={goNext}
          disabled={page === totalPages}
          className="flex size-7 items-center justify-center rounded border border-border bg-card text-foreground transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Next page"
          data-ocid={`${dataOcid}.pagination_next`}
        >
          <ChevronRight className="size-3.5" />
        </button>

        {/* Jump input */}
        <div className="flex items-center gap-1">
          <input
            type="number"
            min={1}
            max={totalPages}
            value={jumpValue}
            onChange={(e) => setJumpValue(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleJump(e)}
            placeholder="#"
            className="h-7 w-12 rounded border border-border bg-background px-1.5 text-center text-xs text-foreground placeholder:text-muted-foreground focus:border-accent focus:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            aria-label="Jump to page"
            data-ocid={`${dataOcid}.page_jump_input`}
          />
          <button
            type="button"
            onClick={handleJump}
            className="h-7 rounded border border-accent bg-accent px-2 text-xs font-medium text-accent-foreground transition-colors hover:bg-accent/80"
            data-ocid={`${dataOcid}.page_jump_button`}
          >
            Go
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Section Card ──
function SectionCard({
  title,
  description,
  onEdit,
  children,
  dataOcid,
}: {
  title: string;
  description?: string;
  onEdit?: () => void;
  children?: React.ReactNode;
  dataOcid?: string;
}) {
  return (
    <div
      className="rounded-lg border border-border bg-card p-5 shadow-sm transition-smooth hover:shadow-md"
      data-ocid={dataOcid}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-lg font-semibold text-foreground">
            {title}
          </h3>
          {description && (
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          )}
        </div>
        {onEdit && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onEdit}
            data-ocid={`${dataOcid}.edit_button`}
          >
            <Pencil className="mr-1.5 size-3.5" />
            Edit
          </Button>
        )}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
}

// ── Page Editor Dialog ──
function PageEditorDialog({
  open,
  onClose,
  title,
  content,
  onChange,
  onSave,
  isPending,
  maxLength,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  content: string;
  onChange: (v: string) => void;
  onSave: () => void;
  isPending: boolean;
  maxLength?: number;
}) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Edit {title}</DialogTitle>
          <DialogDescription>Update the content below.</DialogDescription>
        </DialogHeader>
        <div className="overflow-y-auto flex-1 py-2">
          <RichTextEditor
            value={content}
            onChange={onChange}
            maxLength={maxLength}
          />
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isPending}
            data-ocid="page_editor.cancel_button"
          >
            <X className="mr-1.5 size-4" />
            Cancel
          </Button>
          <Button
            onClick={onSave}
            disabled={isPending}
            data-ocid="page_editor.save_button"
          >
            <Save className="mr-1.5 size-4" />
            {isPending ? "Saving..." : "Save Changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Blog Entry Editor Dialog ──
function BlogEntryEditorDialog({
  open,
  onClose,
  state,
  setState,
  onSave,
  isPending,
  sectionLabel,
}: {
  open: boolean;
  onClose: () => void;
  state: BlogEditorState;
  setState: React.Dispatch<React.SetStateAction<BlogEditorState>>;
  onSave: () => void;
  isPending: boolean;
  sectionLabel: string;
}) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>
            {state.editingId ? "Edit" : "Add"} {sectionLabel} Entry
          </DialogTitle>
          <DialogDescription>
            Fill in the details for this blog entry.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4 overflow-y-auto flex-1 py-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="blog-title">Title</Label>
            <Input
              id="blog-title"
              value={state.title}
              onChange={(e) =>
                setState((s) => ({ ...s, title: e.target.value }))
              }
              placeholder="Entry title"
              data-ocid="blog_editor.title_input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="blog-date">Date</Label>
            <Input
              id="blog-date"
              type="date"
              value={state.date}
              onChange={(e) =>
                setState((s) => ({ ...s, date: e.target.value }))
              }
              data-ocid="blog_editor.date_input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Content</Label>
            <RichTextEditor
              value={state.content}
              onChange={(v) => setState((s) => ({ ...s, content: v }))}
            />
          </div>
          <label
            htmlFor="blog-draft"
            className="flex cursor-pointer items-center gap-2.5 rounded-md border border-border bg-background px-3 py-2.5"
          >
            <input
              id="blog-draft"
              type="checkbox"
              checked={state.draft}
              onChange={(e) =>
                setState((s) => ({ ...s, draft: e.target.checked }))
              }
              className="size-4 rounded border-border accent-accent"
              data-ocid="blog_editor.draft_toggle"
            />
            <span className="text-sm font-medium text-foreground">
              Save as draft
            </span>
            <span className="text-xs text-muted-foreground">
              (drafts are hidden from public pages)
            </span>
          </label>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isPending}
            data-ocid="blog_editor.cancel_button"
          >
            <X className="mr-1.5 size-4" />
            Cancel
          </Button>
          <Button
            onClick={onSave}
            disabled={isPending || !state.title.trim() || !state.date}
            data-ocid="blog_editor.save_button"
          >
            <Save className="mr-1.5 size-4" />
            {isPending ? "Saving..." : "Save Entry"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Blog Section Admin Card ──
function BlogSectionAdmin({
  label,
  section: _section,
  entries,
  isLoading,
  onAdd,
  onEdit,
  onDelete,
  deletePending,
  onToggleDraft,
  draftPending,
  dataOcid,
}: {
  label: string;
  section: BlogSection;
  entries: BlogEntry[] | undefined;
  isLoading: boolean;
  onAdd: () => void;
  onEdit: (entry: BlogEntry) => void;
  onDelete: (id: bigint) => void;
  deletePending: boolean;
  onToggleDraft: (entry: BlogEntry) => void;
  draftPending: boolean;
  dataOcid: string;
}) {
  const pagination = usePagination(entries);

  return (
    <SectionCard
      title={label}
      description={`Manage ${label.toLowerCase()} entries`}
      dataOcid={dataOcid}
    >
      <div className="flex justify-end">
        <Button size="sm" onClick={onAdd} data-ocid={`${dataOcid}.add_button`}>
          <Plus className="mr-1.5 size-3.5" />
          Add Entry
        </Button>
      </div>
      {isLoading ? (
        <div className="mt-4 flex flex-col gap-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : !entries || entries.length === 0 ? (
        <div
          className="mt-4 rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground"
          data-ocid={`${dataOcid}.empty_state`}
        >
          No entries yet. Click "Add Entry" to create one.
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-col gap-2">
            {pagination.pageItems.map((entry, idx) => {
              const globalIdx = (pagination.page - 1) * ADMIN_PAGE_SIZE + idx;
              return (
                <div
                  key={entry.id.toString()}
                  className="flex items-center justify-between gap-3 rounded-md border border-border bg-background px-3 py-2"
                  data-ocid={`${dataOcid}.item.${globalIdx + 1}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-foreground">
                        {entry.title}
                      </p>
                      <span
                        className={`inline-flex shrink-0 items-center rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                          entry.draft
                            ? "bg-muted text-muted-foreground"
                            : "bg-accent text-accent-foreground"
                        }`}
                        data-ocid={`${dataOcid}.status_badge.${globalIdx + 1}`}
                      >
                        {entry.draft ? "Draft" : "Published"}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {entry.date}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 px-2 text-xs"
                      onClick={() => onToggleDraft(entry)}
                      disabled={draftPending}
                      data-ocid={`${dataOcid}.draft_toggle.${globalIdx + 1}`}
                    >
                      {entry.draft ? "Publish" : "Draft"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => onEdit(entry)}
                      data-ocid={`${dataOcid}.edit_button.${globalIdx + 1}`}
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 text-destructive hover:text-destructive"
                          data-ocid={`${dataOcid}.delete_trigger.${globalIdx + 1}`}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Entry</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete "{entry.title}"?
                            This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel
                            data-ocid={`${dataOcid}.delete_cancel.${globalIdx + 1}`}
                          >
                            Cancel
                          </AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => onDelete(entry.id)}
                            disabled={deletePending}
                            data-ocid={`${dataOcid}.delete_confirm.${globalIdx + 1}`}
                          >
                            <Trash2 className="mr-1.5 size-4" />
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              );
            })}
          </div>
          <PaginationControls
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            rangeStart={pagination.rangeStart}
            rangeEnd={pagination.rangeEnd}
            jumpValue={pagination.jumpValue}
            setJumpValue={pagination.setJumpValue}
            handleJump={pagination.handleJump}
            goPrev={pagination.goPrev}
            goNext={pagination.goNext}
            dataOcid={`${dataOcid}.pagination`}
          />
        </>
      )}
    </SectionCard>
  );
}

// ── Content Tab ──
function ContentTab() {
  const [blogEditor, setBlogEditor] = useState<BlogEditorState>({
    open: false,
    editingId: null,
    title: "",
    date: todayInputValue(),
    content: "",
    draft: false,
  });
  const [activeBlogSection, setActiveBlogSection] =
    useState<BlogSection>("war-threads");

  const warThreadsQ = useWarThreadsAllEntries();
  const zteFrankQ = useZTEFrankAllEntries();
  const healingQ = useHealingForumsAllEntries();
  const dragonQ = useDragonWindAllEntries();

  const addWarM = useAddWarThreadsEntry();
  const updateWarM = useUpdateWarThreadsEntry();
  const deleteWarM = useDeleteWarThreadsEntry();
  const draftWarM = useSetWarThreadsDraftStatus();

  const addZteM = useAddZTEFrankEntry();
  const updateZteM = useUpdateZTEFrankEntry();
  const deleteZteM = useDeleteZTEFrankEntry();
  const draftZteM = useSetZTEFrankDraftStatus();

  const addHealM = useAddHealingForumsEntry();
  const updateHealM = useUpdateHealingForumsEntry();
  const deleteHealM = useDeleteHealingForumsEntry();
  const draftHealM = useSetHealingForumsDraftStatus();

  const addDragM = useAddDragonWindEntry();
  const updateDragM = useUpdateDragonWindEntry();
  const deleteDragM = useDeleteDragonWindEntry();
  const draftDragM = useSetDragonWindDraftStatus();

  const blogData = useMemo(
    () => ({
      "war-threads": {
        label: "War Threads Updates",
        entries: warThreadsQ.data,
        isLoading: warThreadsQ.isLoading,
        add: addWarM,
        update: updateWarM,
        delete: deleteWarM,
        setDraft: draftWarM,
      },
      "zte-frank": {
        label: "ZTE Frank",
        entries: zteFrankQ.data,
        isLoading: zteFrankQ.isLoading,
        add: addZteM,
        update: updateZteM,
        delete: deleteZteM,
        setDraft: draftZteM,
      },
      "healing-forums": {
        label: "Healing Forums",
        entries: healingQ.data,
        isLoading: healingQ.isLoading,
        add: addHealM,
        update: updateHealM,
        delete: deleteHealM,
        setDraft: draftHealM,
      },
      "dragon-wind-blog": {
        label: "Dragon Wind Blog",
        entries: dragonQ.data,
        isLoading: dragonQ.isLoading,
        add: addDragM,
        update: updateDragM,
        delete: deleteDragM,
        setDraft: draftDragM,
      },
    }),
    [
      warThreadsQ,
      zteFrankQ,
      healingQ,
      dragonQ,
      addWarM,
      updateWarM,
      deleteWarM,
      draftWarM,
      addZteM,
      updateZteM,
      deleteZteM,
      draftZteM,
      addHealM,
      updateHealM,
      deleteHealM,
      draftHealM,
      addDragM,
      updateDragM,
      deleteDragM,
      draftDragM,
    ],
  );

  const openBlogEditor = useCallback(
    (section: BlogSection, entry?: BlogEntry) => {
      setActiveBlogSection(section);
      setBlogEditor({
        open: true,
        editingId: entry?.id ?? null,
        title: entry?.title ?? "",
        date: entry?.date ?? todayInputValue(),
        content: entry?.content ?? "",
        draft: entry?.draft ?? false,
      });
    },
    [],
  );

  const closeBlogEditor = useCallback(() => {
    setBlogEditor((s) => ({ ...s, open: false }));
  }, []);

  const saveBlog = useCallback(() => {
    const section = blogData[activeBlogSection];
    const data = {
      title: blogEditor.title.trim(),
      content: blogEditor.content,
      date: blogEditor.date,
      draft: blogEditor.draft,
    };
    if (!data.title || !data.date) {
      toast.error("Title and date are required");
      return;
    }
    if (blogEditor.editingId) {
      section.update.mutate(
        { ...data, id: blogEditor.editingId },
        {
          onSuccess: () => {
            toast.success("Entry updated");
            closeBlogEditor();
          },
          onError: (err: Error) => toast.error(err.message || "Update failed"),
        },
      );
    } else {
      section.add.mutate(data, {
        onSuccess: () => {
          toast.success("Entry added");
          closeBlogEditor();
        },
        onError: (err: Error) => toast.error(err.message || "Add failed"),
      });
    }
  }, [blogEditor, activeBlogSection, blogData, closeBlogEditor]);

  const deleteBlog = useCallback(
    (section: BlogSection, id: bigint) => {
      blogData[section].delete.mutate(id, {
        onSuccess: () => toast.success("Entry deleted"),
        onError: (err: Error) => toast.error(err.message || "Delete failed"),
      });
    },
    [blogData],
  );

  const toggleDraft = useCallback(
    (section: BlogSection, entry: BlogEntry) => {
      blogData[section].setDraft.mutate(
        { id: entry.id, draft: !entry.draft },
        {
          onSuccess: () =>
            toast.success(
              entry.draft ? "Entry published" : "Entry moved to draft",
            ),
          onError: (err: Error) =>
            toast.error(err.message || "Draft status update failed"),
        },
      );
    },
    [blogData],
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 lg:grid-cols-2">
        {(Object.keys(blogData) as BlogSection[]).map((section) => (
          <BlogSectionAdmin
            key={section}
            label={blogData[section].label}
            section={section}
            entries={blogData[section].entries}
            isLoading={blogData[section].isLoading}
            onAdd={() => openBlogEditor(section)}
            onEdit={(entry) => openBlogEditor(section, entry)}
            onDelete={(id) => deleteBlog(section, id)}
            deletePending={blogData[section].delete.isPending}
            onToggleDraft={(entry) => toggleDraft(section, entry)}
            draftPending={blogData[section].setDraft.isPending}
            dataOcid={`admin.content.${section.replace(/-/g, "_")}`}
          />
        ))}
      </div>

      <BlogEntryEditorDialog
        open={blogEditor.open}
        onClose={closeBlogEditor}
        state={blogEditor}
        setState={setBlogEditor}
        onSave={saveBlog}
        isPending={
          blogData[activeBlogSection].add.isPending ||
          blogData[activeBlogSection].update.isPending
        }
        sectionLabel={blogData[activeBlogSection].label}
      />
    </div>
  );
}

// ── Pages Tab ──
function PagesTab() {
  const { isAdmin, isContributor } = useAuth();
  const canEditPages = isAdmin || isContributor;

  const [pageEditor, setPageEditor] = useState<{
    open: boolean;
    key: "base-rules" | "support" | "about" | null;
    content: string;
  }>({ open: false, key: null, content: "" });

  const baseRulesQ = useBaseRules();
  const supportQ = useSupportPage();
  const aboutQ = useAboutPage();

  const setBaseRulesM = useSetBaseRules();
  const setSupportM = useSetSupportPage();
  const setAboutM = useSetAboutPage();

  const pageMutations = useMemo(
    () => ({
      "base-rules": setBaseRulesM,
      support: setSupportM,
      about: setAboutM,
    }),
    [setBaseRulesM, setSupportM, setAboutM],
  );

  const openPageEditor = useCallback(
    (key: "base-rules" | "support" | "about") => {
      const contentMap: Record<string, string | undefined> = {
        "base-rules": baseRulesQ.data?.content,
        support: supportQ.data?.content,
        about: aboutQ.data?.content,
      };
      setPageEditor({ open: true, key, content: contentMap[key] ?? "" });
    },
    [baseRulesQ.data, supportQ.data, aboutQ.data],
  );

  const closePageEditor = useCallback(() => {
    setPageEditor((s) => ({ ...s, open: false }));
  }, []);

  const savePage = useCallback(() => {
    if (!pageEditor.key) return;
    const mutation = pageMutations[pageEditor.key];
    mutation.mutate(pageEditor.content, {
      onSuccess: () => {
        toast.success("Page saved successfully");
        closePageEditor();
      },
      onError: (err: Error) => {
        toast.error(err.message || "Failed to save page");
      },
    });
  }, [pageEditor, pageMutations, closePageEditor]);

  const pageLabels: Record<string, string> = {
    "base-rules": "Base Rules",
    support: "Support Page",
    about: "About Page",
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <SectionCard
          title="Base Rules"
          description="Editable by Admin and Contributors"
          onEdit={() => openPageEditor("base-rules")}
          dataOcid="admin.pages.base_rules"
        />
        {canEditPages && (
          <>
            <SectionCard
              title="Support Page"
              description="Editable by Admin and Contributors"
              onEdit={() => openPageEditor("support")}
              dataOcid="admin.pages.support"
            />
            <SectionCard
              title="About Page"
              description="Editable by Admin and Contributors"
              onEdit={() => openPageEditor("about")}
              dataOcid="admin.pages.about"
            />
          </>
        )}
      </div>

      <PageEditorDialog
        open={pageEditor.open}
        onClose={closePageEditor}
        title={pageLabels[pageEditor.key ?? ""] ?? ""}
        content={pageEditor.content}
        onChange={(v) => setPageEditor((s) => ({ ...s, content: v }))}
        onSave={savePage}
        isPending={
          pageEditor.key ? pageMutations[pageEditor.key].isPending : false
        }
      />
    </div>
  );
}

// ── Contributors Tab ──
function ContributorsTab() {
  const { data: contributors, isLoading } = useContributors();
  const addM = useAddContributor();
  const removeM = useRemoveContributor();

  const [editor, setEditor] = useState<ContributorEditorState>({
    open: false,
    principal: "",
    displayName: "",
  });

  const openAdd = useCallback(() => {
    setEditor({ open: true, principal: "", displayName: "" });
  }, []);

  const closeEditor = useCallback(() => {
    setEditor((s) => ({ ...s, open: false }));
  }, []);

  const save = useCallback(() => {
    if (!editor.principal.trim()) {
      toast.error("Principal ID is required");
      return;
    }
    if (!editor.displayName.trim()) {
      toast.error("Display name is required");
      return;
    }
    if ((contributors?.length ?? 0) >= 3) {
      toast.error("Maximum of 3 contributors reached");
      return;
    }
    addM.mutate(
      {
        principal: editor.principal.trim(),
        displayName: editor.displayName.trim(),
      },
      {
        onSuccess: () => {
          toast.success("Contributor added");
          closeEditor();
        },
        onError: (err: Error) => toast.error(err.message || "Add failed"),
      },
    );
  }, [editor, contributors, addM, closeEditor]);

  const handleRemove = useCallback(
    (principal: string) => {
      removeM.mutate(principal, {
        onSuccess: () => toast.success("Contributor removed"),
        onError: (err: Error) => toast.error(err.message || "Remove failed"),
      });
    },
    [removeM],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {contributors?.length ?? 0} / 3 contributors
        </p>
        <Button
          size="sm"
          onClick={openAdd}
          disabled={(contributors?.length ?? 0) >= 3}
          data-ocid="admin.contributors.add_button"
        >
          <Plus className="mr-1.5 size-3.5" />
          Add Contributor
        </Button>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : !contributors || contributors.length === 0 ? (
        <div
          className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground"
          data-ocid="admin.contributors.empty_state"
        >
          No contributors yet.
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Principal ID</TableHead>
                <TableHead className="w-[100px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contributors.map((c, idx) => (
                <TableRow
                  key={c.principal.toText()}
                  data-ocid={`admin.contributors.item.${idx + 1}`}
                >
                  <TableCell className="font-medium">{c.displayName}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {c.principal.toText()}
                  </TableCell>
                  <TableCell>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 text-destructive hover:text-destructive"
                          data-ocid={`admin.contributors.delete_trigger.${idx + 1}`}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Remove Contributor
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            Remove {c.displayName}? This cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel
                            data-ocid={`admin.contributors.delete_cancel.${idx + 1}`}
                          >
                            Cancel
                          </AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleRemove(c.principal.toText())}
                            disabled={removeM.isPending}
                            data-ocid={`admin.contributors.delete_confirm.${idx + 1}`}
                          >
                            <Trash2 className="mr-1.5 size-4" />
                            Remove
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={editor.open} onOpenChange={(v) => !v && closeEditor()}>
        <DialogContent className="max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Add Contributor</DialogTitle>
            <DialogDescription>
              Add a new contributor by Principal ID.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 overflow-y-auto flex-1 py-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="contrib-principal">Principal ID</Label>
              <Input
                id="contrib-principal"
                value={editor.principal}
                onChange={(e) =>
                  setEditor((s) => ({ ...s, principal: e.target.value }))
                }
                placeholder="aaaaa-aa..."
                data-ocid="contributor_editor.principal_input"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="contrib-name">Display Name</Label>
              <Input
                id="contrib-name"
                value={editor.displayName}
                onChange={(e) =>
                  setEditor((s) => ({ ...s, displayName: e.target.value }))
                }
                placeholder="Contributor name"
                data-ocid="contributor_editor.name_input"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={closeEditor}
              disabled={addM.isPending}
              data-ocid="contributor_editor.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={save}
              disabled={addM.isPending}
              data-ocid="contributor_editor.save_button"
            >
              <Save className="mr-1.5 size-4" />
              {addM.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Ticker Tab ──
function TickerTab() {
  const { data: entries, isLoading } = useTicker();
  const addM = useAddTickerEntry();
  const updateM = useUpdateTickerEntry();
  const deleteM = useDeleteTickerEntry();

  const [editor, setEditor] = useState<TickerEditorState>({
    open: false,
    editingId: null,
    content: "",
  });

  const openAdd = useCallback(() => {
    setEditor({ open: true, editingId: null, content: "" });
  }, []);

  const openEdit = useCallback((entry: TickerEntry) => {
    setEditor({ open: true, editingId: entry.id, content: entry.content });
  }, []);

  const closeEditor = useCallback(() => {
    setEditor((s) => ({ ...s, open: false }));
  }, []);

  const save = useCallback(() => {
    if (!editor.content.trim()) {
      toast.error("Content is required");
      return;
    }
    if (editor.content.length > 300) {
      toast.error("Content must be 300 characters or less");
      return;
    }
    if (editor.editingId) {
      updateM.mutate(
        { id: editor.editingId, content: editor.content.trim() },
        {
          onSuccess: () => {
            toast.success("Ticker updated");
            closeEditor();
          },
          onError: (err: Error) => toast.error(err.message || "Update failed"),
        },
      );
    } else {
      if ((entries?.length ?? 0) >= 30) {
        toast.error("Maximum of 30 ticker entries reached");
        return;
      }
      addM.mutate(
        { content: editor.content.trim() },
        {
          onSuccess: () => {
            toast.success("Ticker added");
            closeEditor();
          },
          onError: (err: Error) => toast.error(err.message || "Add failed"),
        },
      );
    }
  }, [editor, entries, addM, updateM, closeEditor]);

  const handleDelete = useCallback(
    (id: bigint) => {
      deleteM.mutate(id, {
        onSuccess: () => toast.success("Ticker deleted"),
        onError: (err: Error) => toast.error(err.message || "Delete failed"),
      });
    },
    [deleteM],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {entries?.length ?? 0} / 30 entries
        </p>
        <Button
          size="sm"
          onClick={openAdd}
          disabled={(entries?.length ?? 0) >= 30}
          data-ocid="admin.ticker.add_button"
        >
          <Plus className="mr-1.5 size-3.5" />
          Add Ticker
        </Button>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : !entries || entries.length === 0 ? (
        <div
          className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground"
          data-ocid="admin.ticker.empty_state"
        >
          No ticker entries yet.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {entries.map((entry, idx) => (
            <div
              key={entry.id.toString()}
              className="flex items-center justify-between gap-3 rounded-md border border-border bg-card px-4 py-3"
              data-ocid={`admin.ticker.item.${idx + 1}`}
            >
              <div className="min-w-0">
                <p className="truncate text-sm text-foreground">
                  {stripHtml(entry.content)}
                </p>
                <p className="text-xs text-muted-foreground">
                  Order: {entry.order.toString()}
                </p>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  onClick={() => openEdit(entry)}
                  data-ocid={`admin.ticker.edit_button.${idx + 1}`}
                >
                  <Pencil className="size-3.5" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-destructive hover:text-destructive"
                      data-ocid={`admin.ticker.delete_trigger.${idx + 1}`}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Ticker Entry</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure? This cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel
                        data-ocid={`admin.ticker.delete_cancel.${idx + 1}`}
                      >
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleDelete(entry.id)}
                        disabled={deleteM.isPending}
                        data-ocid={`admin.ticker.delete_confirm.${idx + 1}`}
                      >
                        <Trash2 className="mr-1.5 size-4" />
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={editor.open} onOpenChange={(v) => !v && closeEditor()}>
        <DialogContent className="max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {editor.editingId ? "Edit" : "Add"} Ticker Entry
            </DialogTitle>
            <DialogDescription>
              HTML-compatible text, max 300 characters.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4 overflow-y-auto flex-1 py-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ticker-content">Content (HTML compatible)</Label>
              <Input
                id="ticker-content"
                value={editor.content}
                onChange={(e) =>
                  setEditor((s) => ({ ...s, content: e.target.value }))
                }
                placeholder="Ticker message..."
                maxLength={300}
                data-ocid="ticker_editor.content_input"
              />
              <p className="text-xs text-muted-foreground text-right">
                {editor.content.length} / 300
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={closeEditor}
              disabled={addM.isPending || updateM.isPending}
              data-ocid="ticker_editor.cancel_button"
            >
              Cancel
            </Button>
            <Button
              onClick={save}
              disabled={addM.isPending || updateM.isPending}
              data-ocid="ticker_editor.save_button"
            >
              <Save className="mr-1.5 size-4" />
              {addM.isPending || updateM.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Contact Submissions Tab ──
function ContactSubmissionsTab() {
  const { data: submissions, isLoading } = useContactSubmissions();
  const deleteM = useDeleteContactSubmission();
  const pagination = usePagination(submissions);

  const handleDelete = useCallback(
    (id: bigint) => {
      deleteM.mutate(id, {
        onSuccess: () => toast.success("Submission deleted"),
        onError: (err: Error) => toast.error(err.message || "Delete failed"),
      });
    },
    [deleteM],
  );

  const formatDate = (ts: bigint) =>
    new Date(Number(ts / 1_000_000n)).toLocaleString("en-US");

  return (
    <div className="flex flex-col gap-4">
      {isLoading ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      ) : !submissions || submissions.length === 0 ? (
        <div
          className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground"
          data-ocid="admin.contact_submissions.empty_state"
        >
          No contact submissions yet.
        </div>
      ) : (
        <>
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Message</TableHead>
                    <TableHead>Opt-in</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="w-[80px]">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagination.pageItems.map((s, idx) => (
                    <TableRow
                      key={s.id.toString()}
                      data-ocid={`admin.contact_submissions.item.${idx + 1}`}
                    >
                      <TableCell className="font-medium">
                        {s.firstName}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {s.email}
                      </TableCell>
                      <TableCell>
                        <p className="max-w-[200px] truncate text-xs">
                          {s.message}
                        </p>
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${
                            s.optedIn
                              ? "bg-accent text-accent-foreground"
                              : "border border-accent text-primary"
                          }`}
                        >
                          {s.optedIn ? "Yes" : "No"}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(s.submittedAt)}
                      </TableCell>
                      <TableCell>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8 text-destructive hover:text-destructive"
                              data-ocid={`admin.contact_submissions.delete_trigger.${idx + 1}`}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Delete Submission
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                Delete submission from {s.firstName}? This
                                cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel
                                data-ocid={`admin.contact_submissions.delete_cancel.${idx + 1}`}
                              >
                                Cancel
                              </AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(s.id)}
                                disabled={deleteM.isPending}
                                data-ocid={`admin.contact_submissions.delete_confirm.${idx + 1}`}
                              >
                                <Trash2 className="mr-1.5 size-4" />
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
          <PaginationControls
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            rangeStart={pagination.rangeStart}
            rangeEnd={pagination.rangeEnd}
            jumpValue={pagination.jumpValue}
            setJumpValue={pagination.setJumpValue}
            handleJump={pagination.handleJump}
            goPrev={pagination.goPrev}
            goNext={pagination.goNext}
            dataOcid="admin.contact_submissions.pagination"
          />
        </>
      )}
    </div>
  );
}

// ── Broadcast Email Tab ──
function BroadcastEmailTab() {
  const { data: log, isLoading: logLoading } = useBroadcastLog();
  const sendM = useSendBroadcast();

  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");

  const handleSend = useCallback(() => {
    if (!subject.trim()) {
      toast.error("Subject is required");
      return;
    }
    if (!body.trim()) {
      toast.error("Email body is required");
      return;
    }
    sendM.mutate(
      { subject: subject.trim(), htmlBody: body },
      {
        onSuccess: () => {
          toast.success("Broadcast sent successfully");
          setSubject("");
          setBody("");
        },
        onError: (err: Error) => toast.error(err.message || "Broadcast failed"),
      },
    );
  }, [subject, body, sendM]);

  const formatDate = (ts: bigint) =>
    new Date(Number(ts / 1_000_000n)).toLocaleString("en-US");

  return (
    <div className="flex flex-col gap-6">
      {/* Compose */}
      <SectionCard
        title="Compose Broadcast"
        description="Send an email to all opted-in contacts"
        dataOcid="admin.broadcast_email.compose"
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="broadcast-subject">Subject</Label>
            <Input
              id="broadcast-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Broadcast subject..."
              data-ocid="admin.broadcast_email.subject_input"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Body</Label>
            <RichTextEditor value={body} onChange={setBody} />
          </div>
          <div className="flex justify-end">
            <Button
              onClick={handleSend}
              disabled={sendM.isPending}
              className="border-accent bg-accent text-accent-foreground hover:bg-accent/80"
              data-ocid="admin.broadcast_email.send_button"
            >
              <Megaphone className="mr-1.5 size-4" />
              {sendM.isPending ? "Sending..." : "Send Broadcast"}
            </Button>
          </div>
        </div>
      </SectionCard>

      {/* Log */}
      <SectionCard
        title="Broadcast Log"
        description="History of sent broadcasts"
        dataOcid="admin.broadcast_email.log"
      >
        {logLoading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : !log || log.length === 0 ? (
          <div
            className="rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground"
            data-ocid="admin.broadcast_email.empty_state"
          >
            No broadcasts sent yet.
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Subject</TableHead>
                    <TableHead>Sent At</TableHead>
                    <TableHead>Recipients</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {log.map((entry, idx) => (
                    <TableRow
                      key={entry.id.toString()}
                      data-ocid={`admin.broadcast_email.item.${idx + 1}`}
                    >
                      <TableCell className="font-medium">
                        {entry.subject}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(entry.sentAt)}
                      </TableCell>
                      <TableCell className="text-xs">
                        {entry.recipientCount.toString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

// ── Main Admin Page ──
export default function AdminPage() {
  const { isLoading, principal, isAdmin, isContributor } = useAuth();
  const canManageContent = isAdmin || isContributor;
  useEffect(() => {
    document.title = "Admin — Dragon Wind";
  }, []);

  if (isLoading) {
    return (
      <div className="container py-12">
        <div className="flex flex-col gap-4">
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  return (
    <ProtectedRoute requireAdmin>
      <div className="container py-8" data-ocid="admin.page">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="font-display text-3xl font-semibold text-foreground">
              Admin Dashboard
            </h1>
            <p className="mt-1 text-muted-foreground">
              Manage content, contributors, and site settings.
            </p>
            {canManageContent && (
              <p
                className="mt-2 inline-flex items-center gap-1.5 rounded border border-accent/40 bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent"
                data-ocid="admin.access_badge"
              >
                <ShieldCheck className="size-3.5" />
                {isAdmin ? "Admin access" : "Contributor access"}
              </p>
            )}
          </div>
          <Link
            to="/admin/backup"
            className="inline-flex shrink-0 items-center gap-1.5 rounded border border-accent bg-accent px-3 py-2 text-sm font-medium text-accent-foreground transition-colors duration-200 hover:bg-accent/90"
            data-ocid="admin.backup_restore.link"
          >
            <DatabaseBackup className="size-4" />
            Backup &amp; Restore
          </Link>
        </div>

        <div
          className="mb-6 rounded-lg border border-border bg-card p-4 shadow-sm"
          data-ocid="admin.principal.panel"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Signed-in Principal ID
          </p>
          <p
            className="mt-1 break-all font-mono text-sm text-foreground"
            data-ocid="admin.principal.value"
          >
            {principal ? principal.toText() : "Not available"}
          </p>
        </div>

        <Tabs defaultValue="content" className="w-full">
          <TabsList
            className="mb-6 h-auto gap-1 rounded-lg border border-border bg-card p-1"
            data-ocid="admin.tabs"
          >
            <TabsTrigger
              value="content"
              className="data-[state=active]:bg-accent data-[state=active]:text-accent-foreground data-[state=inactive]:bg-card data-[state=inactive]:text-foreground"
              data-ocid="admin.tab.content"
            >
              <FileText className="mr-1.5 size-4" />
              Content
            </TabsTrigger>
            <TabsTrigger
              value="pages"
              className="data-[state=active]:bg-accent data-[state=active]:text-accent-foreground data-[state=inactive]:bg-card data-[state=inactive]:text-foreground"
              data-ocid="admin.tab.pages"
            >
              <FileText className="mr-1.5 size-4" />
              Pages
            </TabsTrigger>
            <TabsTrigger
              value="contributors"
              className="data-[state=active]:bg-accent data-[state=active]:text-accent-foreground data-[state=inactive]:bg-card data-[state=inactive]:text-foreground"
              data-ocid="admin.tab.contributors"
            >
              <Users className="mr-1.5 size-4" />
              Contributors
            </TabsTrigger>
            <TabsTrigger
              value="ticker"
              className="data-[state=active]:bg-accent data-[state=active]:text-accent-foreground data-[state=inactive]:bg-card data-[state=inactive]:text-foreground"
              data-ocid="admin.tab.ticker"
            >
              <Activity className="mr-1.5 size-4" />
              Ticker
            </TabsTrigger>
            <TabsTrigger
              value="media"
              className="data-[state=active]:bg-accent data-[state=active]:text-accent-foreground data-[state=inactive]:bg-card data-[state=inactive]:text-foreground"
              data-ocid="admin.tab.media"
            >
              <FileText className="mr-1.5 size-4" />
              Media
            </TabsTrigger>
            <TabsTrigger
              value="contact-submissions"
              className="data-[state=active]:bg-accent data-[state=active]:text-accent-foreground data-[state=inactive]:bg-card data-[state=inactive]:text-foreground"
              data-ocid="admin.tab.contact_submissions"
            >
              <Mail className="mr-1.5 size-4" />
              Contact Submissions
            </TabsTrigger>
            <TabsTrigger
              value="broadcast-email"
              className="data-[state=active]:bg-accent data-[state=active]:text-accent-foreground data-[state=inactive]:bg-card data-[state=inactive]:text-foreground"
              data-ocid="admin.tab.broadcast_email"
            >
              <Megaphone className="mr-1.5 size-4" />
              Broadcast Email
            </TabsTrigger>
          </TabsList>

          <TabsContent value="content" data-ocid="admin.panel.content">
            <ContentTab />
          </TabsContent>
          <TabsContent value="pages" data-ocid="admin.panel.pages">
            <PagesTab />
          </TabsContent>
          <TabsContent
            value="contributors"
            data-ocid="admin.panel.contributors"
          >
            <ContributorsTab />
          </TabsContent>
          <TabsContent value="ticker" data-ocid="admin.panel.ticker">
            <TickerTab />
          </TabsContent>
          <TabsContent value="media" data-ocid="admin.panel.media">
            <MediaTab />
          </TabsContent>
          <TabsContent
            value="contact-submissions"
            data-ocid="admin.panel.contact_submissions"
          >
            <ContactSubmissionsTab />
          </TabsContent>
          <TabsContent
            value="broadcast-email"
            data-ocid="admin.panel.broadcast_email"
          >
            <BroadcastEmailTab />
          </TabsContent>
        </Tabs>
      </div>
    </ProtectedRoute>
  );
}
