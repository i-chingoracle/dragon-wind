import { BroadcastLogEntry, ContactSubmission, PagedResult } from "@/backend";
import type { RestoreSummary } from "@/backend";
import type { Principal } from "@icp-sdk/core/principal";

export type {
  BlogEntry,
  PageRecord,
  TickerEntry,
  Contributor,
} from "@/backend";

export interface AuthState {
  principal: Principal | null;
  /** True for admins and for contributors granted admin capability. */
  isAdmin: boolean;
  /** True for admins and for roster contributors. */
  isContributor: boolean;
  /** True only for a signed-in principal on the contributor roster. */
  isRosterContributor: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
}

/** Route section identifier — maps to URL prefixes and backend methods */
export type BlogSection =
  | "war-threads"
  | "healing-forums"
  | "dragon-wind-blog"
  | "zte-frank";

export interface BlogEntryFormData {
  title: string;
  content: string;
  date: string;
  /** Draft entries are excluded from public lists; defaults to false (published). */
  draft: boolean;
}

/** Only content — no order param (backend manages order by id) */
export interface TickerFormData {
  content: string;
}

export interface ContributorFormData {
  principal: string;
  displayName: string;
}

/**
 * Timestamps (nanosecond bigints) of the most recent backup and restore
 * activity, re-exported from the generated bindings so pages and hooks share
 * one source of truth. An absent field means no backup/restore has happened yet.
 */
export type { BackupStatus } from "@/backend";

export type { PagedResult } from "@/backend";

/** Discriminated union matching generated Result variants */
export type ApiResult<T> =
  | { __kind__: "ok"; ok: T }
  | { __kind__: "err"; err: string };

/**
 * Restore contract re-exported from the generated bindings so pages and hooks
 * share one source of truth for the chunked/single-shot restore surface.
 * `RestoreResult` carries the bounded-commit `done` flag and the final summary.
 */
export type {
  RestoreError,
  RestoreResult,
  RestoreSessionId,
  RestoreSummary,
} from "@/backend";

/** Outcome of a completed restore, surfaced to the page for its summary panel. */
export interface RestoreOutcome {
  summary: RestoreSummary;
  /** True when the payload was uploaded in chunks rather than in one call. */
  chunked: boolean;
}

/**
 * Export contract re-exported from the generated bindings so pages and hooks
 * share one source of truth for the chunked export surface. `ExportResult`
 * carries the bounded-commit `done` flag and the final chunk count.
 */
export type { ExportError, ExportResult, ExportSessionId } from "@/backend";

/** Outcome of a completed export: the assembled backup text and its chunk count. */
export interface ExportOutcome {
  /** The full JSON backup document, ready to download. */
  blob: string;
  /** Number of pieces the backend emitted for this export. */
  totalChunks: number;
}

/** Progress of an in-flight chunked export, for the page's progress display. */
export interface ExportProgress {
  /** Pieces received from `commitExport` so far. */
  step: number;
  /** Total pieces the export will emit (0 until the first commit reports it). */
  totalChunks: number;
}
