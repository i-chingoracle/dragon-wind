import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export type BackupBlob = string;
export interface BackupStatus {
    lastBackupAt?: Timestamp;
    lastRestoreAt?: Timestamp;
}
export interface BlogEntry {
    id: EntryId;
    title: string;
    content: RichText;
    date: string;
    createdAt: Timestamp;
    draft: boolean;
    authorPrincipal: Principal;
}
export interface BroadcastLogEntry {
    id: EntryId;
    subject: string;
    sentAt: Timestamp;
    recipientCount: bigint;
}
export interface CallerCapabilities {
    isContributor: boolean;
    hasAdminCapability: boolean;
    isAdmin: boolean;
}
export interface Cell {
    value: Value;
    name: string;
}
export interface ContactSubmission {
    id: EntryId;
    submittedAt: Timestamp;
    email: string;
    message: string;
    optedIn: boolean;
    firstName: string;
}
export interface Contributor {
    principal: Principal;
    displayName: string;
    addedAt: Timestamp;
}
export type EntryId = bigint;
export type Error_ = {
    __kind__: "FrontendOriginsNotConfigured";
    FrontendOriginsNotConfigured: null;
} | {
    __kind__: "MixedSsoSources";
    MixedSsoSources: {
        otherKeys: Array<string>;
        ssoKeys: Array<string>;
    };
} | {
    __kind__: "Stale";
    Stale: {
        ageNs: bigint;
    };
} | {
    __kind__: "MalformedCandid";
    MalformedCandid: null;
} | {
    __kind__: "AmbiguousAttribute";
    AmbiguousAttribute: {
        field: string;
        sources: Array<string>;
    };
} | {
    __kind__: "NoAttributes";
    NoAttributes: null;
} | {
    __kind__: "UnknownNonce";
    UnknownNonce: null;
} | {
    __kind__: "UntrustedSsoSource";
    UntrustedSsoSource: {
        domain: string;
    };
} | {
    __kind__: "MissingField";
    MissingField: string;
} | {
    __kind__: "FrontendOriginMismatch";
    FrontendOriginMismatch: {
        got: string;
        expected: Array<string>;
    };
};
export type ExportError = {
    __kind__: "serializeFailed";
    serializeFailed: {
        detail: string;
    };
} | {
    __kind__: "unknownSession";
    unknownSession: {
        sessionId: ExportSessionId;
    };
} | {
    __kind__: "unauthorized";
    unauthorized: null;
} | {
    __kind__: "invalidChunk";
    invalidChunk: {
        detail: string;
    };
};
export interface ExportResult {
    done: boolean;
    totalChunks: bigint;
    piece: string;
}
export type ExportSessionId = bigint;
export type HeaderField = [string, string];
export interface HttpRequest {
    url: string;
    method: string;
    body: Uint8Array;
    headers: Array<HeaderField>;
}
export interface HttpResponse {
    body: Uint8Array;
    headers: Array<HeaderField>;
    status_code: number;
}
export interface PageRecord {
    content: RichText;
    updatedAt: Timestamp;
}
export interface PagedResult {
    totalCount: bigint;
    entries: Array<BlogEntry>;
    totalPages: bigint;
}
export type RestoreError = {
    __kind__: "incompleteUpload";
    incompleteUpload: {
        expected: bigint;
        received: bigint;
    };
} | {
    __kind__: "unknownSession";
    unknownSession: {
        sessionId: RestoreSessionId;
    };
} | {
    __kind__: "tooLarge";
    tooLarge: {
        actualBytes: bigint;
        limitBytes: bigint;
    };
} | {
    __kind__: "invalidField";
    invalidField: {
        path: string;
        detail: string;
    };
} | {
    __kind__: "invalidJson";
    invalidJson: {
        detail: string;
    };
} | {
    __kind__: "unauthorized";
    unauthorized: null;
} | {
    __kind__: "unsupportedVersion";
    unsupportedVersion: {
        found?: string;
    };
} | {
    __kind__: "invalidChunk";
    invalidChunk: {
        detail: string;
    };
};
export interface RestoreResult {
    done: boolean;
    summary: RestoreSummary;
}
export type RestoreSessionId = bigint;
export interface RestoreSummary {
    zteFrank: bigint;
    ticker: bigint;
    healingForums: bigint;
    dragonWind: bigint;
    pagesSet: Array<string>;
    contributors: bigint;
    warThreads: bigint;
}
export type Result = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: RestoreError;
};
export type Result_1 = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: string;
};
export type Result_10 = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: Error_;
};
export type Result_2 = {
    __kind__: "ok";
    ok: ContactSubmission;
} | {
    __kind__: "err";
    err: string;
};
export type Result_3 = {
    __kind__: "ok";
    ok: RestoreResult;
} | {
    __kind__: "err";
    err: RestoreError;
};
export type Result_4 = {
    __kind__: "ok";
    ok: string;
} | {
    __kind__: "err";
    err: ExportError;
};
export type Result_5 = {
    __kind__: "ok";
    ok: ExportResult;
} | {
    __kind__: "err";
    err: ExportError;
};
export type Result_6 = {
    __kind__: "ok";
    ok: RestoreSessionId;
} | {
    __kind__: "err";
    err: RestoreError;
};
export type Result_7 = {
    __kind__: "ok";
    ok: ExportSessionId;
} | {
    __kind__: "err";
    err: ExportError;
};
export type Result_8 = {
    __kind__: "ok";
    ok: bigint;
} | {
    __kind__: "err";
    err: string;
};
export type Result_9 = {
    __kind__: "ok";
    ok: null;
} | {
    __kind__: "err";
    err: ExportError;
};
export interface Result__1 {
    hasMore: boolean;
    rows: Array<Array<Cell>>;
}
export type RichText = string;
export interface TickerEntry {
    id: EntryId;
    content: string;
    order: bigint;
}
export type Timestamp = bigint;
export type Value = {
    __kind__: "int";
    int: bigint;
} | {
    __kind__: "nat";
    nat: bigint;
} | {
    __kind__: "float";
    float: number;
} | {
    __kind__: "bool";
    bool: boolean;
} | {
    __kind__: "null";
    null: null;
} | {
    __kind__: "text";
    text: string;
};
export enum SortOrder {
    newest = "newest",
    oldest = "oldest"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    /**
     * / Admin-only. Discard an export session without downloading it.
     */
    abortExport(sessionId: ExportSessionId): Promise<Result_9>;
    /**
     * / Admin-only. Discard an in-progress restore session without applying it.
     */
    abortRestore(sessionId: RestoreSessionId): Promise<Result>;
    addContributor(principal: Principal, displayName: string): Promise<Result_1>;
    addDragonWindEntry(title: string, content: string, date: string, draft: boolean): Promise<Result_8>;
    addHealingForumsEntry(title: string, content: string, date: string, draft: boolean): Promise<Result_8>;
    /**
     * / Record a media URL after a successful object-storage upload.
     * / Only Admin or Contributor may call this.
     */
    addMediaUrl(url: string): Promise<void>;
    addTickerEntry(content: string): Promise<Result_8>;
    addWarThreadsEntry(title: string, content: string, date: string, draft: boolean): Promise<Result_8>;
    addZTEFrankEntry(title: string, content: string, date: string, draft: boolean): Promise<Result_8>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    /**
     * / Admin-only. Open a chunked export download and return its session id.
     */
    beginExport(): Promise<Result_7>;
    /**
     * / Admin-only. Open a chunked restore upload and return its session id.
     */
    beginRestore(totalChunks: bigint, totalBytes: bigint): Promise<Result_6>;
    /**
     * / Admin-only. Perform one bounded unit of export work. Returns `done = false`
     * / while work remains; repeat until `done = true`. Each call renders the next
     * / bounded piece from the stable data and returns it in `piece`; the caller
     * / appends the pieces in order to assemble the document. The session retains
     * / only its cursor state and the most recent piece, never the whole document,
     * / so peak Wasm memory stays bounded regardless of snapshot size.
     */
    commitExport(sessionId: ExportSessionId): Promise<Result_5>;
    /**
     * / Admin-only. Finish a completed chunked restore in bounded steps.
     * /
     * / A large snapshot cannot be parsed and applied in a single message without
     * / exceeding the per-message instruction limit, so this method performs one
     * / bounded unit of work per call and reports progress through `done`:
     * /
     * /   1. assemble the uploaded chunks and validate the version/pages (phase 0),
     * /   2. stage the parsed records in bounded batches (phase 1),
     * /   3. apply the staged records to live content in bounded batches (phase 2).
     * /
     * / The payload is never parsed as one JSON document: each record is sliced
     * / out of the raw text and parsed on its own, so no single message's cost
     * / grows with the size of the snapshot. Each call returns `done = false`
     * / while work remains; the caller repeats `commitRestore` until it returns
     * / `done = true` with the restore summary. The session is discarded only on
     * / the final step. On any failure the current site content is left unchanged
     * / and the session is kept so the caller may retry or abort.
     */
    commitRestore(sessionId: RestoreSessionId): Promise<Result_3>;
    /**
     * / Admin-only: delete a contact submission by id
     * / Admin-only: delete a contact submission by id
     */
    deleteContactSubmission(id: bigint): Promise<Result_1>;
    deleteDragonWindEntry(id: EntryId): Promise<Result_1>;
    deleteHealingForumsEntry(id: EntryId): Promise<Result_1>;
    deleteTickerEntry(id: EntryId): Promise<Result_1>;
    deleteWarThreadsEntry(id: EntryId): Promise<Result_1>;
    deleteZTEFrankEntry(id: EntryId): Promise<Result_1>;
    execute(qJson: string): Promise<Result__1>;
    /**
     * / Admin-only. Serialize all site content into a single downloadable text
     * / blob and record the backup timestamp.
     */
    exportBackup(): Promise<BackupBlob>;
    getAboutPage(): Promise<PageRecord>;
    getApiDoc(): Promise<string>;
    /**
     * / Report the timestamps of the most recent backup and restore.
     */
    getBackupStatus(): Promise<BackupStatus>;
    getBaseRules(): Promise<PageRecord>;
    /**
     * / Admin-only: view broadcast log
     * / Admin-only: view broadcast log
     */
    getBroadcastLog(): Promise<Array<BroadcastLogEntry>>;
    /**
     * / Effective capability summary for the caller, so the frontend can tell
     * / whether the signed-in user has admin capability and whether that
     * / capability comes from the contributor roster.
     */
    getCallerCapabilities(): Promise<CallerCapabilities>;
    getCallerUserRole(): Promise<UserRole>;
    /**
     * / Admin-only: view all contact form submissions
     * / Admin-only: view all contact form submissions
     */
    getContactSubmissions(): Promise<Array<ContactSubmission>>;
    getContributors(): Promise<Array<Contributor>>;
    getDragonWindAllEntries(): Promise<Array<BlogEntry>>;
    getDragonWindEntries(): Promise<Array<BlogEntry>>;
    getDragonWindEntriesPaginated(page: bigint, pageSize: bigint, searchQuery: string, sort: SortOrder | null): Promise<PagedResult>;
    getDragonWindEntry(id: EntryId): Promise<BlogEntry | null>;
    getDragonWindEntryAdmin(id: EntryId): Promise<BlogEntry | null>;
    /**
     * / Admin-only. Return one emitted piece of a finished export by index.
     * /
     * / The export is a generator that does not retain the whole document, so only
     * / the most recently emitted piece (`index = totalChunks - 1`) can be re-served
     * / from the session. The frontend assembles the document from the `piece`
     * / returned by each `commitExport` call; this method exists for the final
     * / piece and for compatibility.
     */
    getExportChunk(sessionId: ExportSessionId, index: bigint): Promise<Result_4>;
    getHealingForumsAllEntries(): Promise<Array<BlogEntry>>;
    getHealingForumsEntries(): Promise<Array<BlogEntry>>;
    getHealingForumsEntriesPaginated(page: bigint, pageSize: bigint, searchQuery: string, sort: SortOrder | null): Promise<PagedResult>;
    getHealingForumsEntry(id: EntryId): Promise<BlogEntry | null>;
    getHealingForumsEntryAdmin(id: EntryId): Promise<BlogEntry | null>;
    /**
     * / Return all tracked media URLs. Query — free to call.
     */
    getMediaUrls(): Promise<Array<string>>;
    getSupportPage(): Promise<PageRecord>;
    getTicker(): Promise<Array<TickerEntry>>;
    getWarThreadsAllEntries(): Promise<Array<BlogEntry>>;
    getWarThreadsEntries(): Promise<Array<BlogEntry>>;
    getWarThreadsEntriesPaginated(page: bigint, pageSize: bigint, searchQuery: string, sort: SortOrder | null): Promise<PagedResult>;
    getWarThreadsEntry(id: EntryId): Promise<BlogEntry | null>;
    getWarThreadsEntryAdmin(id: EntryId): Promise<BlogEntry | null>;
    getZTEFrankAllEntries(): Promise<Array<BlogEntry>>;
    getZTEFrankEntries(): Promise<Array<BlogEntry>>;
    getZTEFrankEntriesPaginated(page: bigint, pageSize: bigint, searchQuery: string, sort: SortOrder | null): Promise<PagedResult>;
    getZTEFrankEntry(id: EntryId): Promise<BlogEntry | null>;
    getZTEFrankEntryAdmin(id: EntryId): Promise<BlogEntry | null>;
    http_request(request: HttpRequest): Promise<HttpResponse>;
    isCallerAdmin(): Promise<boolean>;
    removeContributor(principal: Principal): Promise<Result_1>;
    /**
     * / Remove a media URL (Admin only).
     */
    removeMediaUrl(url: string): Promise<void>;
    /**
     * / Admin-only. Restore all site content from a single backup blob,
     * / overwriting the current data (destructive). Records the restore timestamp
     * / on success. Returns a machine-readable error on failure.
     */
    restoreBackup(blob: BackupBlob): Promise<Result_3>;
    schema(): Promise<string>;
    /**
     * / Admin-only: send broadcast email individually to each opted-in contact
     * / Admin-only: send broadcast email individually to each opted-in contact
     */
    sendBroadcast(subject: string, richTextBody: string): Promise<Result_1>;
    setAboutPage(content: string): Promise<Result_1>;
    setBaseRules(content: string): Promise<Result_1>;
    setDragonWindDraftStatus(id: EntryId, draft: boolean): Promise<Result_1>;
    setHealingForumsDraftStatus(id: EntryId, draft: boolean): Promise<Result_1>;
    setSupportPage(content: string): Promise<Result_1>;
    setWarThreadsDraftStatus(id: EntryId, draft: boolean): Promise<Result_1>;
    setZTEFrankDraftStatus(id: EntryId, draft: boolean): Promise<Result_1>;
    /**
     * / Public: any visitor can submit a contact form
     * / Public: any visitor can submit a contact form
     */
    submitContact(firstName: string, email: string, message: string, optedIn: boolean): Promise<Result_2>;
    updateContributor(principal: Principal, displayName: string): Promise<Result_1>;
    updateDragonWindEntry(id: EntryId, title: string, content: string, date: string, draft: boolean): Promise<Result_1>;
    updateHealingForumsEntry(id: EntryId, title: string, content: string, date: string, draft: boolean): Promise<Result_1>;
    updateTickerEntry(id: EntryId, content: string): Promise<Result_1>;
    updateWarThreadsEntry(id: EntryId, title: string, content: string, date: string, draft: boolean): Promise<Result_1>;
    updateZTEFrankEntry(id: EntryId, title: string, content: string, date: string, draft: boolean): Promise<Result_1>;
    /**
     * / Admin-only. Upload one chunk of a restore payload by index.
     */
    uploadRestoreChunk(sessionId: RestoreSessionId, index: bigint, chunk: string): Promise<Result>;
}
