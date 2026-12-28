import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import {
  ExportFailure,
  RESTORE_CHUNK_SIZE,
  RestoreFailure,
  type RestoreProgress,
  useBackupStatus,
  useChunkedRestore,
  useExportBackup,
  useSingleShotRestore,
  utf8ByteLength,
} from "@/hooks/useBackend";
import type {
  ExportError,
  ExportProgress,
  RestoreError,
  RestoreOutcome,
} from "@/types";
import {
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  FileUp,
  Loader2,
  UploadCloud,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

/** Convert a Motoko nanosecond timestamp to a readable local date string. */
function formatTimestamp(timestamp: bigint | null | undefined): string | null {
  if (timestamp === null || timestamp === undefined) return null;
  const date = new Date(Number(timestamp / 1_000_000n));
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Format a byte count for the "too large" reason. */
function formatBytes(bytes: bigint): string {
  const value = Number(bytes);
  if (!Number.isFinite(value)) return `${bytes} bytes`;
  if (value < 1024) return `${value} bytes`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Map a backend `RestoreError` to a specific, human-readable reason. Every
 * variant is handled explicitly so the admin never sees a generic failure.
 */
export function describeRestoreError(error: RestoreError): string {
  switch (error.__kind__) {
    case "invalidJson":
      return `The file is not valid JSON. ${error.invalidJson.detail}`.trim();
    case "unsupportedVersion":
      return error.unsupportedVersion.found
        ? `This backup uses an unsupported format version ("${error.unsupportedVersion.found}"). Export a fresh backup from this page and try again.`
        : "This backup is missing a supported format version. Export a fresh backup from this page and try again.";
    case "invalidField":
      return `The backup has a missing or invalid field at "${error.invalidField.path}": ${error.invalidField.detail}.`;
    case "tooLarge":
      return `The backup is too large (${formatBytes(
        error.tooLarge.actualBytes,
      )}); the limit is ${formatBytes(error.tooLarge.limitBytes)}.`;
    case "unauthorized":
      return "You are not authorized to restore backups. Sign in as an admin and try again.";
    case "unknownSession":
      return `The restore session (${error.unknownSession.sessionId}) is no longer valid. Start the restore again.`;
    case "invalidChunk":
      return `A chunk of the upload was rejected: ${error.invalidChunk.detail}. Try the restore again.`;
    case "incompleteUpload":
      return `The upload did not finish — received ${error.incompleteUpload.received} of ${error.incompleteUpload.expected} chunks. Try the restore again.`;
    default:
      return "The backup could not be restored.";
  }
}

/**
 * Map a non-Result restore failure — a canister trap, an ingress rejection, a
 * network failure, or an unavailable actor — to a specific, human-readable
 * reason. These errors never carry a `RestoreError`, so they are classified
 * from the thrown error itself instead of falling back to a generic message.
 */
export function describeRestoreFailure(error: unknown): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  const lower = message.toLowerCase();

  // The actor was not ready when the restore was attempted.
  if (lower.includes("actor not available")) {
    return "The backend is not connected yet. Wait a moment, then try the restore again.";
  }

  // A network-level failure: the request never reached the canister.
  if (
    error instanceof TypeError ||
    lower.includes("failed to fetch") ||
    lower.includes("networkerror") ||
    lower.includes("network error") ||
    lower.includes("load failed")
  ) {
    return "The restore could not reach the server. Check your connection and try again.";
  }

  // The canister rejected the call (trap or explicit reject).
  if (lower.includes("reject code") || lower.includes("rejected")) {
    if (lower.includes("ic0503") || lower.includes("trapped")) {
      return "The server rejected the restore because it could not process the file. Export a fresh backup and try again.";
    }
    if (lower.includes("ic0504") || lower.includes("canister is stopped")) {
      return "The server is temporarily unavailable. Try the restore again in a moment.";
    }
    if (lower.includes("ic0406") || lower.includes("canister not found")) {
      return "The server could not be found. Reload the page and try the restore again.";
    }
    return `The server rejected the restore: ${message}. Try the restore again.`;
  }

  // The request timed out or was dropped before it completed.
  if (lower.includes("timeout") || lower.includes("timed out")) {
    return "The restore timed out before it finished. Try the restore again.";
  }

  // An ingress rejection (for example, the payload exceeded the message limit).
  if (lower.includes("ingress") || lower.includes("queue full")) {
    return "The upload was rejected before it reached the server. Try the restore again.";
  }

  // Anything else: surface the underlying message rather than a generic one.
  if (message) {
    return `The restore failed: ${message}`;
  }
  return "The restore failed unexpectedly. Reload the page and try again.";
}

/**
 * Map a backend `ExportError` to a specific, human-readable reason. Every
 * variant is handled explicitly so the admin never sees a generic failure.
 */
export function describeExportError(error: ExportError): string {
  switch (error.__kind__) {
    case "unauthorized":
      return "You are not authorized to export backups. Sign in as an admin or roster contributor and try again.";
    case "unknownSession":
      return `The export session (${error.unknownSession.sessionId}) is no longer valid. Start the export again.`;
    case "invalidChunk":
      return `A piece of the export was rejected: ${error.invalidChunk.detail}. Try the export again.`;
    case "serializeFailed": {
      // The backend names the failing content area in `detail` as a full phrase
      // (for example "the War Threads section could not be serialized"). Surface
      // it verbatim after "because" so the admin learns which area failed
      // instead of seeing a generic message.
      const detail = error.serializeFailed.detail.trim();
      return detail
        ? `Export failed because ${detail}.`
        : "Export failed because a content area could not be serialized. Try the export again; if it keeps failing, the site content may need to be checked.";
    }
    default:
      return "The backup could not be exported.";
  }
}

/**
 * Map a non-Result export failure — a canister trap, an ingress rejection, a
 * network failure, or an unavailable actor — to a specific, human-readable
 * reason. These errors never carry an `ExportError`, so they are classified
 * from the thrown error itself instead of falling back to a generic message.
 */
export function describeExportFailure(error: unknown): string {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  const lower = message.toLowerCase();

  if (lower.includes("actor not available")) {
    return "The backend is not connected yet. Wait a moment, then try the export again.";
  }

  if (
    error instanceof TypeError ||
    lower.includes("failed to fetch") ||
    lower.includes("networkerror") ||
    lower.includes("network error") ||
    lower.includes("load failed")
  ) {
    return "The export could not reach the server. Check your connection and try again.";
  }

  if (lower.includes("reject code") || lower.includes("rejected")) {
    if (lower.includes("ic0503") || lower.includes("trapped")) {
      return "The server stopped while building the backup before it could name the failing content area. Try the export again; if it keeps failing, the site content may need to be checked.";
    }
    if (lower.includes("ic0504") || lower.includes("canister is stopped")) {
      return "The server is temporarily unavailable. Try the export again in a moment.";
    }
    if (lower.includes("ic0406") || lower.includes("canister not found")) {
      return "The server could not be found. Reload the page and try the export again.";
    }
    return `The server rejected the export: ${message}. Try the export again.`;
  }

  if (lower.includes("timeout") || lower.includes("timed out")) {
    return "The export timed out before it finished. Try the export again.";
  }

  if (lower.includes("ingress") || lower.includes("queue full")) {
    return "The export request was rejected before it reached the server. Try the export again.";
  }

  if (message) {
    return `The export failed: ${message}`;
  }
  return "The export failed unexpectedly. Reload the page and try again.";
}

/** Human-readable label for a static page key in the restore summary. */
const PAGE_LABELS: Record<string, string> = {
  baseRules: "Base Rules",
  supportPage: "Support",
  aboutPage: "About",
};

/** Build the "what changed" lines from a successful restore summary. */
function summaryLines(outcome: RestoreOutcome): string[] {
  const { summary } = outcome;
  const lines: string[] = [];
  const collections: Array<[string, bigint]> = [
    ["War Threads entries", summary.warThreads],
    ["ZTE Frank entries", summary.zteFrank],
    ["Healing Forums entries", summary.healingForums],
    ["Dragon Wind entries", summary.dragonWind],
    ["Ticker entries", summary.ticker],
    ["Contributors", summary.contributors],
  ];
  for (const [label, count] of collections) {
    lines.push(`${count} ${label}`);
  }
  if (summary.pagesSet.length > 0) {
    const names = summary.pagesSet.map((key) => PAGE_LABELS[key] ?? key);
    lines.push(`Static pages set: ${names.join(", ")}`);
  } else {
    lines.push("No static pages were set");
  }
  return lines;
}

/**
 * Admin-only Backup & Restore page.
 *
 * Exports all site content as a downloadable JSON backup, and restores from a
 * previously saved file. Restore is destructive, so it requires an explicit
 * confirmation step before the red Restore button is applied. Large backups are
 * uploaded in chunks; small ones use a single call.
 */
export function BackupRestorePage() {
  const { isLoading } = useAuth();
  const { data: status, isLoading: statusLoading } = useBackupStatus();
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(
    null,
  );
  const [exportFailure, setExportFailure] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  const exportBackup = useExportBackup(setExportProgress);
  const singleShotRestore = useSingleShotRestore();
  const [progress, setProgress] = useState<RestoreProgress | null>(null);
  const chunkedRestore = useChunkedRestore(setProgress);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [pendingBlob, setPendingBlob] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [failureReason, setFailureReason] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<RestoreOutcome | null>(null);
  // True once a restore has been confirmed at least once. A restore that cannot
  // start or is abandoned must never leave the page claiming nothing happened,
  // so the "Most Recent Restore" panel stops showing its empty state after this.
  const [restoreAttempted, setRestoreAttempted] = useState(false);

  const isRestoring = singleShotRestore.isPending || chunkedRestore.isPending;

  useEffect(() => {
    document.title = "Backup & Restore — Dragon Wind";
  }, []);

  const lastBackup = formatTimestamp(status?.lastBackupAt);
  const lastRestore = formatTimestamp(status?.lastRestoreAt);

  const handleExport = () => {
    setExportFailure(null);
    setExportSuccess(null);
    setExportProgress(null);
    exportBackup.mutate(undefined, {
      onSuccess: (result) => {
        setExportProgress(null);
        if (!result.blob) {
          setExportFailure(
            "The export finished but returned no data. Try the export again.",
          );
          return;
        }
        const url = URL.createObjectURL(
          new Blob([result.blob], { type: "application/json" }),
        );
        const a = document.createElement("a");
        a.href = url;
        a.download = `dragon-wind-backup-${new Date()
          .toISOString()
          .slice(0, 10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        setExportSuccess(
          `Backup downloaded as ${a.download}. It contains every content area and restores through the Restore panel.`,
        );
        toast.success("Backup exported successfully.");
      },
      onError: (error) => {
        // A Result error carries a specific backend reason; anything else
        // (trap, ingress rejection, network failure, unavailable actor) is
        // classified from the thrown error so the admin never sees only a
        // generic message.
        const reason =
          error instanceof ExportFailure
            ? describeExportError(error.exportError)
            : describeExportFailure(error);
        setExportProgress(null);
        setExportSuccess(null);
        setExportFailure(reason);
        toast.error(reason);
      },
    });
  };

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      if (!text.trim()) {
        toast.error("The selected file is empty.");
        return;
      }
      setFailureReason(null);
      setOutcome(null);
      setPendingFile(file);
      setPendingBlob(text);
      setConfirmOpen(true);
    };
    reader.onerror = () => toast.error("Could not read the selected file.");
    reader.readAsText(file);
  };

  const handleRestoreSuccess = (result: RestoreOutcome) => {
    setOutcome(result);
    setFailureReason(null);
    setPendingFile(null);
    setPendingBlob(null);
    setConfirmOpen(false);
    setProgress(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    toast.success("Site content restored successfully.");
  };

  const handleRestoreError = (error: unknown) => {
    // A Result error carries a specific backend reason; anything else (trap,
    // ingress rejection, network failure, unavailable actor) is classified
    // from the thrown error so the admin never sees only a generic message.
    const reason =
      error instanceof RestoreFailure
        ? describeRestoreError(error.restoreError)
        : describeRestoreFailure(error);
    setFailureReason(reason);
    setOutcome(null);
    setConfirmOpen(false);
    setProgress(null);
  };

  const handleConfirmRestore = () => {
    if (pendingBlob === null) return;
    setFailureReason(null);
    setOutcome(null);
    setRestoreAttempted(true);
    // Large snapshots exceed the single update-call ingress limit, so they are
    // uploaded in chunks; small files keep the single-shot path. The decision
    // uses the file's real UTF-8 byte size, not its JavaScript string length,
    // so a non-ASCII file near the threshold still takes the correct path.
    const useChunks = utf8ByteLength(pendingBlob) > RESTORE_CHUNK_SIZE;
    const mutation = useChunks ? chunkedRestore : singleShotRestore;
    mutation.mutate(pendingBlob, {
      onSuccess: handleRestoreSuccess,
      onError: handleRestoreError,
    });
  };

  const handleCancelRestore = () => {
    setConfirmOpen(false);
    setPendingFile(null);
    setPendingBlob(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  if (isLoading) {
    return (
      <div className="container py-12">
        <div className="flex flex-col gap-4">
          <div className="h-8 w-1/3 animate-pulse rounded bg-muted" />
          <div className="h-40 w-full animate-pulse rounded-lg bg-muted" />
        </div>
      </div>
    );
  }

  return (
    <ProtectedRoute requireAdmin>
      <div className="container py-8" data-ocid="backup_restore.page">
        <div className="mb-6">
          <h1 className="flex items-center gap-3 font-display text-3xl font-semibold text-foreground">
            <DatabaseBackup className="size-7 text-accent" />
            Backup &amp; Restore
          </h1>
          <p className="mt-1 text-muted-foreground">
            Export all site content as a downloadable backup, or restore from a
            previously saved file.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* ── Export ── */}
          <section
            className="panel-admin p-6"
            data-ocid="backup_restore.export_section"
          >
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-foreground">
              <Download className="size-5 text-accent" />
              Export Backup
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Download a single JSON file containing every blog area, the base
              rules, support and about pages, the ticker, and contributors.
            </p>

            <div
              className="mt-5 flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 px-4 py-3"
              data-ocid="backup_restore.last_backup"
            >
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Most Recent Backup
                </p>
                <p className="mt-1 font-mono text-sm text-gold">
                  {statusLoading
                    ? "Loading…"
                    : (lastBackup ?? "No backup has been created yet")}
                </p>
              </div>
              {lastBackup ? (
                <CheckCircle2 className="size-5 shrink-0 text-success" />
              ) : null}
            </div>

            <Button
              type="button"
              className="mt-5 w-full"
              onClick={handleExport}
              disabled={exportBackup.isPending}
              data-ocid="backup_restore.export_button"
            >
              {exportBackup.isPending ? (
                <Loader2 className="mr-2 size-4 animate-spin" />
              ) : (
                <Download className="mr-2 size-4" />
              )}
              {exportBackup.isPending ? "Exporting…" : "Export Backup"}
            </Button>

            {exportBackup.isPending ? (
              <div
                className="mt-4 rounded-lg border border-border bg-muted/30 p-4"
                data-ocid="backup_restore.export_progress_state"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <Loader2 className="size-4 animate-spin text-accent" />
                    Preparing backup…
                  </p>
                  {exportProgress && exportProgress.totalChunks > 0 ? (
                    <p className="font-mono text-sm text-muted-foreground">
                      {exportProgress.step} / {exportProgress.totalChunks}{" "}
                      pieces
                    </p>
                  ) : null}
                </div>
                {exportProgress && exportProgress.totalChunks > 0 ? (
                  <progress
                    aria-label="Export progress"
                    value={exportProgress.step}
                    max={exportProgress.totalChunks}
                    className="mt-3 h-2 w-full overflow-hidden rounded-full accent-accent"
                  />
                ) : null}
              </div>
            ) : null}

            {exportSuccess ? (
              <div
                className="mt-4 flex items-start gap-3 rounded-lg border border-success/40 bg-success/10 p-4"
                data-ocid="backup_restore.export_success_state"
              >
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-foreground">Export complete</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {exportSuccess}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setExportSuccess(null)}
                  aria-label="Dismiss export confirmation"
                  className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-success/20 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  data-ocid="backup_restore.export_success_dismiss_button"
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : null}

            {exportFailure ? (
              <div
                role="alert"
                className="mt-4 flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4"
                data-ocid="backup_restore.export_error_state"
              >
                <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-foreground">Export Failed</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {exportFailure}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setExportFailure(null)}
                  aria-label="Dismiss export error"
                  className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-destructive/20 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  data-ocid="backup_restore.export_error_dismiss_button"
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : null}
          </section>

          {/* ── Restore ── */}
          <section
            className="panel-admin p-6"
            data-ocid="backup_restore.restore_section"
          >
            <h2 className="flex items-center gap-2 font-display text-xl font-semibold text-foreground">
              <FileUp className="size-5 text-accent" />
              Restore from Backup
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Upload a previously exported backup file to replace all current
              site content. This is destructive and cannot be undone.
            </p>

            <div
              className="mt-5 flex items-center justify-between gap-4 rounded-lg border border-border bg-muted/30 px-4 py-3"
              data-ocid="backup_restore.last_restore"
            >
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wide text-muted-foreground">
                  Most Recent Restore
                </p>
                <p className="mt-1 font-mono text-sm text-gold">
                  {statusLoading
                    ? "Loading…"
                    : (lastRestore ??
                      (restoreAttempted
                        ? "Restore attempted — see the reason below"
                        : "No restore has been performed yet"))}
                </p>
              </div>
              {lastRestore ? (
                <CheckCircle2 className="size-5 shrink-0 text-success" />
              ) : null}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
              data-ocid="backup_restore.file_input"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isRestoring}
              className="dropzone-restore mt-5 flex w-full flex-col items-center justify-center gap-2 px-6 py-10 text-center hover:border-accent hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
              data-ocid="backup_restore.dropzone"
            >
              <UploadCloud className="size-8 text-accent" />
              <span className="text-sm font-medium text-foreground">
                Click to choose a backup file
              </span>
              <span className="text-xs text-muted-foreground">
                JSON files exported from this page
              </span>
            </button>

            {pendingFile && confirmOpen ? (
              <div
                className="mt-5 rounded-lg border border-destructive/40 bg-destructive/10 p-4"
                data-ocid="backup_restore.confirm"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">
                      Confirm destructive restore
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Restoring{" "}
                      <span className="font-mono text-foreground">
                        {pendingFile.name}
                      </span>{" "}
                      will replace all current site content. This action cannot
                      be undone.
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancelRestore}
                    disabled={isRestoring}
                    data-ocid="backup_restore.cancel_button"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleConfirmRestore}
                    disabled={isRestoring}
                    data-ocid="backup_restore.confirm_button"
                  >
                    {isRestoring ? (
                      <Loader2 className="mr-2 size-4 animate-spin" />
                    ) : (
                      <AlertTriangle className="mr-2 size-4" />
                    )}
                    {isRestoring ? "Restoring…" : "Restore"}
                  </Button>
                </div>
              </div>
            ) : null}

            {chunkedRestore.isPending && progress ? (
              <div
                className="mt-5 rounded-lg border border-border bg-muted/30 p-4"
                data-ocid="backup_restore.progress_state"
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <Loader2 className="size-4 animate-spin text-accent" />
                    Uploading backup…
                  </p>
                  <p className="font-mono text-sm text-muted-foreground">
                    {progress.uploaded} / {progress.total} chunks
                  </p>
                </div>
                <progress
                  aria-label="Restore upload progress"
                  value={progress.uploaded}
                  max={progress.total}
                  className="mt-3 h-2 w-full overflow-hidden rounded-full accent-accent"
                />
              </div>
            ) : null}

            {failureReason ? (
              <div
                role="alert"
                className="mt-5 flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4"
                data-ocid="backup_restore.error_state"
              >
                <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-foreground">Restore failed</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {failureReason}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Your current site content was not changed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFailureReason(null)}
                  aria-label="Dismiss restore error"
                  className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-destructive/20 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  data-ocid="backup_restore.error_dismiss_button"
                >
                  <X className="size-4" />
                </button>
              </div>
            ) : null}

            {outcome ? (
              <div
                className="mt-5 rounded-lg border border-success/40 bg-success/10 p-4"
                data-ocid="backup_restore.success_state"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-foreground">
                      Restore complete
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      The following content was found in the file and applied:
                    </p>
                    <ul className="mt-2 space-y-1 text-sm text-foreground">
                      {summaryLines(outcome).map((line) => (
                        <li key={line} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-1.5 size-1.5 shrink-0 rounded-full bg-success"
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOutcome(null)}
                    aria-label="Dismiss restore summary"
                    className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-success/20 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    data-ocid="backup_restore.success_dismiss_button"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </ProtectedRoute>
  );
}
