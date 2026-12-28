mixin () {
  public query func getApiDoc() : async Text {
    "# Dragon Wind Backend API\n" #
    "\n" #
    "The Dragon Wind backend is an Internet Computer canister that powers the Dragon Wind site: four blog sections (War Threads, ZTE Frank, Healing Forums, Dragon Wind), static pages (Base Rules, Support, About), a scrolling ticker, a contributor roster, a contact form with email broadcasts, a media URL library, and an admin Backup & Restore feature. It also exposes its structured data to the Caffeine Data Intelligence agent through OQL (`schema` / `execute`).\n" #
    "\n" #
    "## Authentication & Authorization\n" #
    "\n" #
    "The app uses Internet Identity with role-based access control. Roles are `#admin`, `#user`, and `#guest` (anonymous). Registration happens only when a caller signs in through the app's own frontend: the first signed-in caller to call `_initialize_access_control` (or complete an II sign-in) becomes `#admin`; every later caller becomes `#user`. A principal that never signed in through the frontend is unregistered and is treated as `#guest`, even if it belongs to the app's owner — a signed-in caller derived against a different origin is a different principal than the one the frontend registered.\n" #
    "\n" #
    "The frontend pins an Internet Identity derivation origin, published at `/.well-known/ii-derivation-origin` when available. An agent already holding the user's Internet Identity authorization derives the correct per-app principal against that origin (for example `icp identity link web <name> --app <host>`). Such a delegation acts with the user's full authority in this app until it expires.\n" #
    "\n" #
    "Authorization is enforced on the backend for every guarded method. An **anonymous** caller is `#guest`, so every admin/contributor guard fails and traps with `\"Unauthorized: Admin only\"` or `\"Unauthorized: Admin or Contributor only\"`. A **signed-in but unregistered** caller (one that never completed sign-in through the frontend) is not in the role map, so `getUserRole` traps with `\"User is not registered\"` on any guarded endpoint. See Errors.\n" #
    "\n" #
    "### Role boundaries\n" #
    "\n" #
    "- **Public (no sign-in required):** all `get*Entries`, `get*Entry`, `get*AllEntries`, `get*EntryAdmin`, `get*EntriesPaginated`, `getBaseRules`, `getSupportPage`, `getAboutPage`, `getTicker`, `getContributors`, `getCallerCapabilities`, `submitContact`, `getMediaUrls`, `getBackupStatus`, `http_request`, `schema`, `execute`, `getCallerUserRole`, `isCallerAdmin`.\n" #
    "- **Admin or Contributor (admin capability):** every admin-gated method is available to an admin OR a principal on the contributor roster. This covers `exportBackup`, `restoreBackup`, `beginRestore`, `uploadRestoreChunk`, `commitRestore`, `abortRestore`, `setSupportPage`, `setAboutPage`, `addTickerEntry`, `updateTickerEntry`, `deleteTickerEntry`, `addContributor`, `updateContributor`, `removeContributor`, `getContactSubmissions`, `deleteContactSubmission`, `sendBroadcast`, `getBroadcastLog`, every `delete*Entry` blog method, `add*Entry`, `update*Entry`, `set*DraftStatus` for all four blog sections, `setBaseRules`, `addMediaUrl`, and `removeMediaUrl`. A caller who is neither admin nor contributor is rejected with the same trap/`#err` the method used before.\n" #
    "- **`getCallerCapabilities`** reports `{ isAdmin; isContributor; hasAdminCapability }` for the caller; `hasAdminCapability` is true for admins and roster contributors.\n" #
    "\n" #
    "## Units & Encodings\n" #
    "\n" #
    "- **Timestamps** (`createdAt`, `updatedAt`, `addedAt`, `submittedAt`, `sentAt`, `lastBackupAt`, `lastRestoreAt`) are `Int` nanoseconds since the Unix epoch, as returned by `Time.now()`.\n" #
    "- **Blog `date`** is a user-set display date, an ISO-8601 string (e.g. `2026-01-01`). It is used for display and for chronological sorting (lexicographic order of ISO-8601 strings is chronological).\n" #
    "- **Blog ordering:** every `get*Entries` / `get*AllEntries` list and every `get*EntriesPaginated` page is ordered by display `date` descending, then `createdAt` descending, so same-day posts show newest-created first. `get*EntriesPaginated` accepts an optional `sort : ?SortOrder`; `#newest` (or `null`) keeps that default and `#oldest` reverses it exactly (date ascending, then `createdAt` ascending). `page` is 1-based; `totalCount` / `totalPages` count only published entries.\n" #
    "- **Identifiers** (`id`) are `Nat`, assigned sequentially per collection by a `nextId` counter. Blog entries share one counter across all four sections; ticker entries and contact submissions have their own counters.\n" #
    "- **`authorPrincipal`** is a `Principal` (the caller who created the entry).\n" #
    "- **`draft : Bool`** on blog entries hides an entry from the public `get*Entries` / `get*Entry` / `get*EntriesPaginated` endpoints and from the public OQL entities. Admin/contributor write methods accept a `draft` flag.\n" #
    "- **`BackupBlob`** is a `Text` containing a JSON document (see Backup & Restore).\n" #
    "- **`BackupStatus`** is `{ lastBackupAt : ?Int; lastRestoreAt : ?Int }`; each field is `null` until the first backup/restore.\n" #
    "- **`RestoreSessionId`** is a `Nat` identifying an in-progress chunked restore upload.\n" #
    "- **`ExportSessionId`** is a `Nat` identifying an in-progress chunked export download.\n" #
    "- **`ExportResult`** is `{ done : Bool; totalChunks : Nat; piece : Text }`. `done` is `false` while a chunked export still has bounded work remaining and `true` on the final step; `totalChunks` is the number of pieces emitted so far; `piece` is the piece emitted by this step (empty when the step only advanced the cursor). The caller appends each `piece` in order to assemble the document.\n" #
    "- **`ExportError`** is the machine-readable failure variant returned by the chunked export methods: `#unauthorized`, `#unknownSession({ sessionId : ExportSessionId })`, `#invalidChunk({ detail : Text })`, `#serializeFailed({ detail : Text })`. `#serializeFailed.detail` names the content area that could not be serialized.\n" #
    "- **`RestoreResult`** is `{ summary : RestoreSummary; done : Bool }`. `done` is `false` while a chunked commit still has bounded work remaining and `true` on the final step; the single-shot `restoreBackup` always returns `done = true`. `RestoreSummary` is `{ warThreads : Nat; zteFrank : Nat; healingForums : Nat; dragonWind : Nat; ticker : Nat; contributors : Nat; pagesSet : [Text] }` — the counts of records restored per area and the names of the static pages that were set (`\"baseRules\"`, `\"supportPage\"`, `\"aboutPage\"`). Intermediate steps return a zeroed summary.\n" #
    "- **`RestoreError`** is the machine-readable failure variant returned by the restore methods: `#invalidJson({ detail : Text })`, `#unsupportedVersion({ found : ?Text })`, `#invalidField({ path : Text; detail : Text })`, `#tooLarge({ limitBytes : Nat; actualBytes : Nat })`, `#unauthorized`, `#unknownSession({ sessionId : RestoreSessionId })`, `#invalidChunk({ detail : Text })`, `#incompleteUpload({ received : Nat; expected : Nat })`.\n" #
    "- **`PageRecord`** is `{ content : Text; updatedAt : Int }`. `content` is rich-text HTML.\n" #
    "- **`UserRole`** is the variant `{ #admin; #user; #guest }`.\n" #
    "\n" #
    "## Lifecycle & Polling\n" #
    "\n" #
    "There are no long-running background jobs. All methods are synchronous request/response. `sendBroadcast` sends one service email per opted-in contact sequentially and awaits each send before returning; it can take longer than a single query and should be called as an update. There is no polling contract.\n" #
    "\n" #
    "### Chunked restore lifecycle\n" #
    "\n" #
    "A large backup (for example a ~1.68 MB snapshot) exceeds the single-message ingress limit, so it is uploaded in chunks:\n" #
    "\n" #
    "1. `beginRestore(totalChunks, totalBytes)` opens a session and returns its `RestoreSessionId`. `totalChunks` must be at least 1 and `totalBytes` must not exceed the 4,000,000-byte limit.\n" #
    "2. `uploadRestoreChunk(sessionId, index, chunk)` uploads one chunk by zero-based `index`. Each index may be uploaded exactly once; an out-of-range or duplicate index returns `#invalidChunk`.\n" #
    "3. `commitRestore(sessionId)` finishes the restore in bounded steps. A large snapshot cannot be parsed and applied in a single message without exceeding the 40,000,000,000-instruction per-message limit, so each call performs one bounded unit of work and reports progress through `done`:\n" #
    "   - **assemble + parse** — join the uploaded chunks and parse the payload (validating `version` and the static pages);\n" #
    "   - **stage** — parse the records into the session in bounded batches;\n" #
    "   - **apply** — copy the staged records into live content in bounded batches.\n" #
    "   Each call returns `#ok({ summary; done = false })` while work remains; the caller repeats `commitRestore` until it returns `#ok({ summary; done = true })` with the completed restore summary. The session is discarded only on the final step, which also records `lastRestoreAt`. It returns `#incompleteUpload` if any chunk is still missing.\n" #
    "4. `abortRestore(sessionId)` discards a session without applying it.\n" #
    "\n" #
    "Sessions are held in canister state and are not time-limited; a session that is never committed or aborted remains until the canister is upgraded. There is no polling contract — each call returns its result synchronously, and the caller drives the bounded commit loop itself.\n" #
    "\n" #
    "### Chunked export lifecycle\n" #
    "\n" #
    "A large snapshot cannot be serialized into one reply, so the export is a deterministic, resumable generator that never holds the whole document in canister memory:\n" #
    "\n" #
    "1. `beginExport()` opens a session and returns its `ExportSessionId`.\n" #
    "2. `commitExport(sessionId)` performs one bounded unit of work and returns `#ok({ done; totalChunks; piece })`. Append each returned `piece` in order to assemble the document; repeat until `done = true`. The final step records `lastBackupAt`. The session retains only its cursor state and the most recent piece, so peak Wasm memory stays bounded regardless of snapshot size.\n" #
    "3. `getExportChunk(sessionId, index)` re-serves the most recently emitted piece (`index = totalChunks - 1`); any other index returns `#invalidChunk`. The document is assembled from the `piece` values returned by `commitExport`, not by re-fetching every piece.\n" #
    "4. `abortExport(sessionId)` discards a session without downloading it.\n" #
    "\n" #
    "Concatenating every `piece` in order yields the complete backup JSON document, identical to the single-shot `exportBackup` output.\n" #
    "\n" #
    "Export sessions are held in canister state and are not time-limited; a session that is never aborted remains until the canister is upgraded.\n" #
    "\n" #
    "## Mutation Retry Safety, Idempotency & Destructive Effects\n" #
    "\n" #
    "- **`restoreBackup` is destructive.** It overwrites all four blog lists, the three static pages, the ticker, and the contributors with the contents of the supplied blob, and resets the id counters so future inserts do not collide with restored ids. It is not idempotent: calling it twice with the same blob yields the same content, but any content added between calls is lost. The frontend must confirm before invoking it. It returns `Result<RestoreResult, RestoreError>` and never traps on a bad payload.\n" #
    "- **Repeated record ids are resolved, not rejected.** A backup file may contain the same `id` more than once (for example a snapshot with 300 war threads but only 297 distinct ids). Restore keeps every record: the first occurrence of an id is preserved and each later repeat is assigned a fresh id above the current maximum. The result is deterministic — restoring the same file twice yields identical ids — and the id counters are reset past the highest restored id. No record is dropped.\n" #
    "- **`exportBackup` emits unique ids.** A freshly exported file never contains a repeated record id; ids that are already unique are preserved unchanged.\n" #
    "- **`commitRestore` is destructive** in the same way as `restoreBackup`: it applies the assembled chunks and overwrites all content. It is a bounded, resumable loop — call it repeatedly until `done = true`. Each call advances the session's cursor, so a retried call resumes from where the previous one stopped rather than restarting. All parsing and validation complete before any live content is touched, so a failure during staging leaves the site unchanged and the session resumable; the session is discarded only on the final step. On failure the session is kept so the caller may retry or abort. `uploadRestoreChunk` is idempotent only in the sense that a repeated index is rejected (`#invalidChunk`) rather than overwriting; re-uploading a chunk requires aborting and starting a new session.\n" #
    "- **`beginRestore` / `abortRestore`** are safe to call repeatedly; `abortRestore` on an unknown session returns `#unknownSession`.\n" #
    "- **`exportBackup`** is a read of all content serialized to JSON; it is safe to call repeatedly and records `lastBackupAt`.\n" #
    "- **`commitExport`** is a bounded, resumable generator loop — call it repeatedly until `done = true`, appending each returned `piece` in order. Each call advances the session's cursor, so a retried call resumes from where the previous one stopped rather than restarting. `getExportChunk` re-serves only the most recent piece and is safe to call repeatedly. `beginExport` / `abortExport` are safe to call repeatedly; `abortExport` on an unknown session returns `#unknownSession`.\n" #
    "- **`addMediaUrl`** de-duplicates: adding an already-present URL is a no-op.\n" #
    "- **`submitContact`** appends a new submission each call; it is not idempotent (a retried form submit creates a duplicate).\n" #
    "- **`add*Entry` / `addTickerEntry` / `addContributor`** append new records each call; retries create duplicates.\n" #
    "- **`update*Entry`, `set*DraftStatus`, `updateTickerEntry`, `updateContributor`** are idempotent with respect to the same arguments.\n" #
    "- **`delete*Entry`, `deleteTickerEntry`, `removeContributor`, `deleteContactSubmission`** are idempotent: deleting an already-absent id is a no-op (blog/ticker deletes return `#err(\"Entry not found\")`; contributor removal returns `#err(\"Contributor not found\")`).\n" #
    "\n" #
    "## Errors, Traps, Limits & Gotchas\n" #
    "\n" #
    "- **Authorization failures on the add-post flow settle as a `Result` error, never a hang.** Each `add*Entry` method returns `#err(\"Unauthorized: Admin or Contributor only\")` when the caller is neither admin nor contributor, so the add-post call always resolves to a settled success/failure outcome and the editor dialog never sticks on \"Saving...\". Other guarded write methods (`update*Entry`, `set*DraftStatus`, `delete*Entry`, and the other admin-gated methods) still trap with `Runtime.trap` (e.g. `\"Unauthorized: Admin only\"`, `\"Unauthorized: Admin or Contributor only\"`). A signed-in but unregistered caller traps with `\"User is not registered\"`. A trap rolls back the whole message and reaches the caller as an opaque reject.\n" #
    "- **Ticker limits:** at most 30 ticker entries; each entry's `content` is limited to 300 characters. Exceeding either traps (`\"Ticker already has 30 entries (maximum)\"`, `\"Ticker content exceeds 300 character limit\"`).\n" #
    "- **Contributor limit:** at most 3 contributors (`\"Maximum of 3 contributors allowed\"`).\n" #
    "- **`restoreBackup` returns a specific `RestoreError`** instead of trapping: `#invalidJson` for unparseable text, `#unsupportedVersion` when `version` is missing or not `1`, `#invalidField` for a missing or wrongly-typed required field, `#tooLarge` when the payload exceeds 4,000,000 bytes, and `#unauthorized` for a caller who is neither admin nor contributor. On any error the current site content is left completely unchanged. The chunked path adds `#unknownSession`, `#invalidChunk`, and `#incompleteUpload`, and reports bounded-commit progress through `done`.\n" #
    "- **The chunked export returns a specific `ExportError`** instead of trapping: `#unauthorized` for a caller who is neither admin nor contributor, `#unknownSession` for a missing session, `#invalidChunk` for an out-of-range piece index, and `#serializeFailed({ detail })` when a content area cannot be serialized — `detail` is a phrase naming the failing area (for example `\"the War Threads section could not be serialized\"`) so the admin sees which area failed rather than a generic message. Records are rendered directly into the piece's flat character buffer and cut at a UTF-8 byte boundary, so a very large blog or page content field is split across pieces without overflowing the canister stack or re-serializing the whole field on each resume.\n" #
    "- **Restore tolerates extra or unknown top-level fields** (for example an `exportedAt` timestamp) and **missing optional fields**: absent static pages restore as unset and absent or empty list fields restore as empty lists. The `version` field is still required and must equal `1`.\n" #
    "- **Draft exposure gotcha:** the public `get*AllEntries` and `get*EntryAdmin` endpoints return ALL entries including drafts with no auth guard. Only `get*Entries`, `get*Entry`, and `get*EntriesPaginated` filter drafts out. The public OQL entities also filter drafts out.\n" #
    "- **`get*Entry` returns `null`** for a draft entry or a missing id, so direct URL access to a draft yields not-found.\n" #
    "- **`getBaseRules` / `getSupportPage` / `getAboutPage`** return an empty `PageRecord` (`{ content = \"\"; updatedAt = 0 }`) when the page has not been set.\n" #
    "- **`sendBroadcast`** sends to the opted-in contact emails and appends a `BroadcastLogEntry`; it requires an admin or contributor caller.\n" #
    "- **`http_request`** serves `robots.txt` and `sitemap.xml`; any other path returns 404.\n" #
    "- **OQL (`schema` / `execute`)** exposes the persisted collections as queryable entities. Blog entities are world-readable but draft-filtered; contact submissions, broadcast log, and contributors are controller-only; ticker, media URLs, and static pages are world-readable.\n" #
    "- **Backup scope:** the backup blob covers the four blog lists (including draft status), Base Rules, Support, About, the ticker, and contributors. It does NOT include contact submissions, the broadcast log, or the media URL library.\n"
  };
};
