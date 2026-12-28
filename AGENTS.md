# Project Guidance

## User Preferences

- Admin Backup & Restore must restore a file exported by its own Export Backup button
- Restore should tolerate extra or unknown top-level fields and missing optional fields
- Restore failures must show a specific, human-readable reason rather than a generic message
- Ticker entries are HTML-compatible text capped at 300 characters
- The scrolling ticker shows its messages in randomized order
- Profile page follows the existing editorial card styling and works in light and dark themes
- Export failures must show a specific, human-readable reason rather than a generic message
- Do not raise the canister's Wasm memory limit; fix memory problems in code.
- Keep all data in stable variables so it survives canister upgrades.
- Keep existing routes, admin structure, restore flow and backup file format unchanged unless explicitly asked.

## Accepted Requirements

- Restore a manually exported backup file from the admin Backup & Restore page
- Show a clear, specific reason when a backup file cannot be restored instead of a generic failure message
- Restore a large (1.68 MB) snapshot via chunked upload
- Update the restore status and make restored data appear on the site after a successful restore
- Fix the admin Backup & Restore commitRestore path so restoring a large (~1.68 MB) backup no longer exceeds the 40B per-message instruction limit, by splitting the commit work across multiple messages (stage parsed records in bounded batches, then commit in bounded batches)
- Preserve existing restore behavior, error reporting, and admin gating
- No seed/default ticker text added
- Ticker messages shown in randomized order
- Add 10 more items to the scrolling ticker
- A signed-in user profile page showing only the Internet Identity principal ID
- Contributors gain admin capability across all content areas and pages
- Contributor admin capability is surfaced on their profile page
- Only users on the contributor roster get this capability
- Same-day posts order newest-created first without manual date edits
- War Threads section displays again on home, archive, and post pages
- Admin and Contributor have identical functionality in parallel
- Fix the failing Export Backup action so a full backup of the site's content downloads reliably
- Show a specific reason when an export fails instead of a generic message

## Verified Commands

- **typecheck**: `mops check && pnpm typecheck`
- **fix**: `mops check --fix && pnpm fix`
- **build**: `mops build && pnpm build`

## Learnings

- ExportError variants are unauthorized, unknownSession, invalidChunk and serializeFailed; the Backup & Restore page maps each plus transport failures to a specific reason via describeExportError and describeExportFailure.
- core@2.7.1 List is a record type; List ops are module functions (List.size/at/add), not methods, and a switch over heterogeneous List<T> instantiations collapses to their common record fields, so branch per section instead.
- Chunked JSON export: let the footer close the last array; emit ']' only at each section transition, never for the final section, or the document ends with an extra bracket.
- When splitting a record across export pieces, advance the resume offset by the same unit (chars) used by drop/take so the split stays consistent.
- commitExport returns totalChunks emitted so far; a bounded step must grow it or finish, so guard the export loop against a non-advancing stall.
- Throw a plain Error with a specific message for non-Result export failures; describeExportFailure surfaces it as 'The export failed: <message>'.
- A migration's NewExportSession must declare chunks/pending/pendingOffset as var to match the actor's ExportSession type, or M0149 fires.
- commitExport legitimately returns done=false with unchanged totalChunks when flushing a piece mid-batch; the frontend export loop must keep committing until done and only treat many non-advancing steps as a stall, or a healthy export aborts silently with no download and no error.
- A silent export revert with no download and no error means the mutation threw before onSuccess; check the commit loop's stall guard first.
- exportStep returns a Result and maps a per-record serialization failure to #serializeFailed naming the content area via exportSectionLabel; commitExport must switch on that Result and return #err(e) so describeExportError shows the specific area.
- Motoko `try { } catch (_) { }` in a let binding raises M0039 misplaced try; Json.stringify is total here, so call it directly.
- Export success needs a persistent on-page confirmation panel (not only a toast) plus invalidation of the backup-status query, so Most Recent Backup updates without a reload.
- commitExport returns done=true immediately once phase==1, so the frontend commit loop terminates cleanly; a mid-batch flush keeps done=false with unchanged totalChunks.
- Export and restore both resolve content areas by top-level key name, so section index order need not match between the two paths.
- The Backup & Restore page heading is 'Backup & Restore' but the page title text is not matched by a text check right after sign-in; check header text such as 'Admin' instead.
- The Restore dropzone is a button wrapping a hidden file input, so an e2e upload step cannot target it as an HTMLInputElement.
- Json.stringify builds a right-nested Text rope (Buffer.foldLeft acc#part) whose depth is O(chars); a large content field overflows the stack, so render export records into a flat [Char] buffer instead.
- Cut export pieces at UTF-8 byte boundaries via Char.toNat32 width and resume oversized records at a char offset into their rendered buffer, so each record is rendered once.
- exportStep emits ']' only at section transitions and lets exportFooter close the last array, so the document ends with exactly one closing bracket.
- ExportError.serializeFailed.detail is a full phrase naming the content area; describeExportError surfaces it verbatim rather than prefixing an area label.
- commitExport guards against a non-advancing bounded step and returns #serializeFailed naming the content area via exportSectionLabel.
- Chunked backup export must be a resumable generator: ExportSession keeps only cursor state plus the last piece, never a List of every piece, or peak Wasm memory exceeds the canister limit on large snapshots.
- In the chunked export, emit a section's closing ']' only when a next section follows; the footer ']}' closes the final array, so an unconditional ']' yields invalid ']]}' JSON.
- The frontend drives the export with beginExport then a commitExport loop collecting each returned piece until done; getExportChunk only serves the last index.
- ExportError.serializeFailed carries a detail phrase naming the failing content area, rendered as 'Export failed because <detail>.'
