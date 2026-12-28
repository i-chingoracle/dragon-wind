import { BroadcastLogEntry, ContactSubmission, SortOrder } from "../backend";
import type { 
  BlogEntry,
  Contributor,
  PageRecord,
  RestoreSummary,
  Result,
  TickerEntry,
  UserRole,
  _ImmutableObjectStorageCreateCertificateResult,
  _ImmutableObjectStorageRefillInformation,
  _ImmutableObjectStorageRefillResult,
  backendInterface,
 } from "../backend";
import { Principal } from "@icp-sdk/core/principal";

const now = BigInt(Date.now()) * BigInt(1_000_000);

const sampleWarEntry: BlogEntry = {
  id: BigInt(1),
  title: "Alliance Council Declares Unified Defense Protocol",
  content: "<p>The Protector Alliance has formalized new defensive protocols following recent incursions near the Eastern Perimeter. Ambassador Thornveil addressed the assembly with renewed resolve, calling all Dragon Wing units to readiness...</p>",
  date: "2026-06-01",
  createdAt: now,
  draft: false,
  authorPrincipal: Principal.anonymous(),
};

const sampleWarEntry2: BlogEntry = {
  id: BigInt(2),
  title: "Dragon Wing Fleet Mobilizes at Sector Seven",
  content: "<p>Reports from the frontier confirm the Dragon Wing fleet has mobilized at Sector Seven following intelligence intercepts. Commander Azelith leads the convoy through the Emerald Pass...</p>",
  date: "2026-05-20",
  createdAt: now - BigInt(1_000_000_000),
  draft: false,
  authorPrincipal: Principal.anonymous(),
};

// Same display date as sampleWarEntry, created later — proves the newest-created
// entry of a same-day group sorts first (and last under oldest-first).
const sampleWarEntry3: BlogEntry = {
  id: BigInt(6),
  title: "Emerald Pass Secured After Dawn Skirmish",
  content: "<p>Dragon Wing scouts report the Emerald Pass is secured following a brief skirmish at dawn. No casualties were sustained, and supply lines to Sector Seven remain open...</p>",
  date: "2026-06-01",
  createdAt: now + BigInt(1_000_000_000),
  draft: false,
  authorPrincipal: Principal.anonymous(),
};

const sampleZTEEntry: BlogEntry = {
  id: BigInt(3),
  title: "ZTE Frank: The Nature of Sovereignty",
  content: "<p>Frank's discourse on sovereignty took an unexpected turn this week. His analysis of ancient star treaties revealed parallels to present-day alliances that few had considered...</p>",
  date: "2026-05-28",
  createdAt: now - BigInt(2_000_000_000),
  draft: false,
  authorPrincipal: Principal.anonymous(),
};

const sampleHealingEntry: BlogEntry = {
  id: BigInt(4),
  title: "Healing Frequencies: Recalibrating the Human Field",
  content: "<p>The Embassy healing forums discuss techniques for recalibrating the energetic field through resonance practices. Today's focus: dragon-fire breath patterns and their effects on the subtle body...</p>",
  date: "2026-05-25",
  createdAt: now - BigInt(3_000_000_000),
  draft: false,
  authorPrincipal: Principal.anonymous(),
};

const sampleDragonWindEntry: BlogEntry = {
  id: BigInt(5),
  title: "My Journey with the Dragon Wind Archives",
  content: "<p>Three years ago I stumbled upon The Embassy forums and my understanding of Earth's ascension path changed forever. Dragon Wind exists to preserve these transmissions...</p>",
  date: "2026-06-05",
  createdAt: now - BigInt(500_000_000),
  draft: false,
  authorPrincipal: Principal.anonymous(),
};

const sampleBaseRules: PageRecord = {
  content: "<h2>Base Rules of The Embassy</h2><p>The Protector Alliance's Embassy operates under a set of foundational protocols established by the Council of Dragon Winds. All members are expected to uphold these principles with integrity and cosmic awareness...</p><p>1. Sovereignty of all sentient beings is inviolable.<br/>2. Truth is the currency of the Alliance.<br/>3. Dragon Wind guides; it does not compel.</p>",
  updatedAt: now,
};

const sampleAboutPage: PageRecord = {
  content: "<h2>About Dragon Wind</h2><p>Dragon Wind is an unofficial archive of the Protector Alliance Forum known as The Embassy. This site preserves the content and discussions from that extraordinary community alongside personal reflections on the material.</p>",
  updatedAt: now,
};

const sampleSupportPage: PageRecord = {
  content: "<h2>Support Dragon Wind</h2><p>If you find this archive valuable, consider supporting its continued preservation. Your contribution helps keep the Dragon Wind archives accessible for all who seek the wisdom of The Embassy.</p>",
  updatedAt: now,
};

const sampleTicker: TickerEntry[] = [
  { id: BigInt(1), content: "⚔️ Alliance Council meets — new Dragon Wing protocols announced", order: BigInt(1) },
  { id: BigInt(2), content: "🌿 Healing Forums: Emerald resonance session tonight at 21:00 UTC", order: BigInt(2) },
  { id: BigInt(3), content: "📜 ZTE Frank releases new transmissions on sovereignty and ascension", order: BigInt(3) },
  { id: BigInt(4), content: "🐉 Dragon Wind archive updated with 47 new Embassy entries from 2019–2022", order: BigInt(4) },
];

const sampleWarEntries: BlogEntry[] = [
  sampleWarEntry,
  sampleWarEntry2,
  sampleWarEntry3,
];

/**
 * Mirror the real backend ordering: display date, then creation time, newest
 * first. `oldest` reverses the whole comparison so the earliest-created entry
 * of a same-day group comes first.
 */
function sortEntries(
  entries: BlogEntry[],
  sort: SortOrder | null,
): BlogEntry[] {
  const direction = sort === SortOrder.oldest ? 1 : -1;
  return [...entries].sort((a, b) => {
    const byDate = a.date.localeCompare(b.date);
    if (byDate !== 0) return byDate * direction;
    if (a.createdAt === b.createdAt) return 0;
    return (a.createdAt < b.createdAt ? -1 : 1) * direction;
  });
}

/** Summary the dev-preview restore reports, matching the real RestoreSummary. */const sampleRestoreSummary: RestoreSummary = {
  warThreads: BigInt(2),
  zteFrank: BigInt(1),
  healingForums: BigInt(1),
  dragonWind: BigInt(1),
  ticker: BigInt(4),
  contributors: BigInt(0),
  pagesSet: ["baseRules", "supportPage", "aboutPage"],
};

/** Cursor for the dev-preview chunked export, advanced by each commitExport. */
let mockExportStep = 0;

export const mockBackend: backendInterface = {
  getApiDoc: async () => "",
  addContributor: async (_principal, _displayName) => ({ __kind__: 'ok' as const, ok: null }),
  addDragonWindEntry: async (_title, _content, _date, _draft) => ({ __kind__: 'ok' as const, ok: BigInt(99) }),
  addHealingForumsEntry: async (_title, _content, _date, _draft) => ({ __kind__: 'ok' as const, ok: BigInt(99) }),
  addTickerEntry: async (_content) => ({ __kind__: 'ok' as const, ok: BigInt(99) }),
  addWarThreadsEntry: async (_title, _content, _date, _draft) => ({ __kind__: 'ok' as const, ok: BigInt(99) }),
  addZTEFrankEntry: async (_title, _content, _date, _draft) => ({ __kind__: 'ok' as const, ok: BigInt(99) }),
  assignCallerUserRole: async () => undefined,
  deleteDragonWindEntry: async () => ({ __kind__: 'ok' as const, ok: null }),
  deleteHealingForumsEntry: async () => ({ __kind__: 'ok' as const, ok: null }),
  deleteTickerEntry: async () => ({ __kind__: 'ok' as const, ok: null }),
  deleteWarThreadsEntry: async () => ({ __kind__: 'ok' as const, ok: null }),
  deleteZTEFrankEntry: async () => ({ __kind__: 'ok' as const, ok: null }),
  getAboutPage: async () => sampleAboutPage,
  getBaseRules: async () => sampleBaseRules,
  getCallerUserRole: async () => "guest" as unknown as UserRole,
  // Dev preview has no signed-in roster, so the caller has no capability.
  getCallerCapabilities: async () => ({
    isAdmin: false,
    isContributor: false,
    hasAdminCapability: false,
  }),
  getContributors: async () => [],
  getDragonWindEntries: async () => [sampleDragonWindEntry],
  getDragonWindEntry: async () => sampleDragonWindEntry,
  getHealingForumsEntries: async () => [sampleHealingEntry],
  getHealingForumsEntry: async () => sampleHealingEntry,
  getSupportPage: async () => sampleSupportPage,
  getTicker: async () => sampleTicker,
  getWarThreadsEntries: async () => sortEntries(sampleWarEntries, null),
  getWarThreadsEntry: async (id) =>
    sampleWarEntries.find((e) => e.id === id) ?? null,
  getZTEFrankEntries: async () => [sampleZTEEntry],
  getZTEFrankEntry: async () => sampleZTEEntry,
  // sort is the Candid opt ?SortOrder: [] | ["newest" | "oldest"]. The backend
  // orders by display date then creation time before paginating, so the preview
  // demonstrates same-day ordering and the oldest-first reversal.
  getWarThreadsEntriesPaginated: async (_page, _pageSize, _searchQuery, sort) => {
    const sorted = sortEntries(sampleWarEntries, sort);
    return {
      entries: sorted,
      totalCount: BigInt(sorted.length),
      totalPages: BigInt(1),
    };
  },
  getHealingForumsEntriesPaginated: async (_page, _pageSize, _searchQuery, sort) => {
    const sorted = sortEntries([sampleHealingEntry], sort);
    return {
      entries: sorted,
      totalCount: BigInt(sorted.length),
      totalPages: BigInt(1),
    };
  },
  getDragonWindEntriesPaginated: async (_page, _pageSize, _searchQuery, sort) => {
    const sorted = sortEntries([sampleDragonWindEntry], sort);
    return {
      entries: sorted,
      totalCount: BigInt(sorted.length),
      totalPages: BigInt(1),
    };
  },
  getZTEFrankEntriesPaginated: async (_page, _pageSize, _searchQuery, sort) => {
    const sorted = sortEntries([sampleZTEEntry], sort);
    return {
      entries: sorted,
      totalCount: BigInt(sorted.length),
      totalPages: BigInt(1),
    };
  },
  http_request: async () => ({ body: new Uint8Array(), headers: [], status_code: 200 }),
  isCallerAdmin: async () => false,
  removeContributor: async () => ({ __kind__: 'ok' as const, ok: null }),
  setAboutPage: async () => ({ __kind__: 'ok' as const, ok: null }),
  setBaseRules: async () => ({ __kind__: 'ok' as const, ok: null }),
  setSupportPage: async () => ({ __kind__: 'ok' as const, ok: null }),
  updateContributor: async () => ({ __kind__: 'ok' as const, ok: null }),
  updateDragonWindEntry: async () => ({ __kind__: 'ok' as const, ok: null }),
  updateHealingForumsEntry: async () => ({ __kind__: 'ok' as const, ok: null }),
  updateTickerEntry: async () => ({ __kind__: 'ok' as const, ok: null }),
  updateWarThreadsEntry: async () => ({ __kind__: 'ok' as const, ok: null }),
  updateZTEFrankEntry: async () => ({ __kind__: 'ok' as const, ok: null }),
  _immutableObjectStorageBlobsAreLive: async (hashes) => hashes.map(() => true),
  _immutableObjectStorageBlobsToDelete: async () => [],
  _immutableObjectStorageConfirmBlobDeletion: async () => undefined,
  _immutableObjectStorageCreateCertificate: async (blobHash) => ({ method: "GET", blob_hash: blobHash }),
  _immutableObjectStorageRefillCashier: async () => ({ success: true, topped_up_amount: BigInt(0) }),
  _immutableObjectStorageUpdateGatewayPrincipals: async () => undefined,
  _initialize_access_control: async () => undefined,
  _internet_identity_sign_in_finish: async () => ({ __kind__: "ok", ok: null }),
  _internet_identity_sign_in_start: async () => new Uint8Array(),
  addMediaUrl: async () => undefined,
  getMediaUrls: async () => [],
  removeMediaUrl: async () => undefined,
  submitContact: async () => ({ __kind__: 'ok' as const, ok: { id: BigInt(1), firstName: 'Test', email: 'test@example.com', message: 'Hello', optedIn: true, submittedAt: now } as ContactSubmission }),
  getContactSubmissions: async () => [],
  deleteContactSubmission: async () => ({ __kind__: 'ok' as const, ok: null }),
  sendBroadcast: async () => ({ __kind__: 'ok' as const, ok: null }),
  getBroadcastLog: async () => [],
  // OQL methods — no-op stubs matching the backendInterface signature.
  execute: async () => ({ hasMore: false, rows: [] }),
  schema: async () => "",
  // Admin queries — return sample entries including drafts.
  getWarThreadsAllEntries: async () => sortEntries(sampleWarEntries, null),
  getWarThreadsEntryAdmin: async (id) =>
    sampleWarEntries.find((e) => e.id === id) ?? null,
  getZTEFrankAllEntries: async () => [sampleZTEEntry],
  getZTEFrankEntryAdmin: async (id) =>
    [sampleZTEEntry].find((e) => e.id === id) ?? null,
  getHealingForumsAllEntries: async () => [sampleHealingEntry],
  getHealingForumsEntryAdmin: async (id) =>
    [sampleHealingEntry].find((e) => e.id === id) ?? null,
  getDragonWindAllEntries: async () => [sampleDragonWindEntry],
  getDragonWindEntryAdmin: async (id) =>
    [sampleDragonWindEntry].find((e) => e.id === id) ?? null,
  // Draft status toggles — no-op stubs returning success.
  setWarThreadsDraftStatus: async () => ({ __kind__: 'ok' as const, ok: null }),
  setZTEFrankDraftStatus: async () => ({ __kind__: 'ok' as const, ok: null }),
  setHealingForumsDraftStatus: async () => ({ __kind__: 'ok' as const, ok: null }),
  setDragonWindDraftStatus: async () => ({ __kind__: 'ok' as const, ok: null }),
  // Backup & Restore — serialized site-content snapshot for the dev preview.
  // The shape mirrors the real backend export exactly: a `version` field plus
  // the four blog lists, the three static pages, the ticker, and contributors.
  // No extra top-level fields, so a file exported here restores cleanly.
  exportBackup: async () =>
    JSON.stringify(
      {
        version: 1,
        warThreads: sampleWarEntries,
        zteFrank: [sampleZTEEntry],
        healingForums: [sampleHealingEntry],
        dragonWind: [sampleDragonWindEntry],
        baseRules: sampleBaseRules,
        supportPage: sampleSupportPage,
        aboutPage: sampleAboutPage,
        ticker: sampleTicker,
        contributors: [],
      },
      null,
      2,
    ),
  restoreBackup: async (_blob) => ({
    __kind__: "ok" as const,
    ok: { done: true, summary: sampleRestoreSummary },
  }),
  // Chunked restore — the dev preview accepts any session and reports the
  // sample summary on commit. commitRestore is a bounded loop in the real
  // backend: each call does one batch and returns done = false until the final
  // step returns done = true with the summary. The preview completes in a
  // single step, so it returns done = true with the summary immediately.
  beginRestore: async (_totalChunks, _totalBytes) => ({
    __kind__: "ok" as const,
    ok: BigInt(1),
  }),
  uploadRestoreChunk: async (_sessionId, _index, _chunk) => ({
    __kind__: "ok" as const,
    ok: null,
  }),
  commitRestore: async (_sessionId) => ({
    __kind__: "ok" as const,
    ok: { done: true, summary: sampleRestoreSummary },
  }),
  abortRestore: async (_sessionId) => ({ __kind__: "ok" as const, ok: null }),
  getBackupStatus: async () => ({ lastBackupAt: now, lastRestoreAt: undefined }),
  // Chunked export — the dev preview emits the same JSON document as
  // exportBackup, split into a few pieces. Each commitExport call returns the
  // next bounded piece directly and reports done = true on the final step, so
  // the preview mirrors the real backend's bounded, memory-safe export.
  beginExport: async () => ({ __kind__: "ok" as const, ok: BigInt(1) }),
  commitExport: async (_sessionId) => {
    const doc = await mockBackend.exportBackup();
    const totalChunks = 3;
    const size = Math.ceil(doc.length / totalChunks);
    const index = mockExportStep;
    mockExportStep = (mockExportStep + 1) % totalChunks;
    const start = index * size;
    return {
      __kind__: "ok" as const,
      ok: {
        done: index === totalChunks - 1,
        totalChunks: BigInt(totalChunks),
        piece: doc.slice(start, start + size),
      },
    };
  },
  getExportChunk: async (_sessionId, index) => {
    const doc = await mockBackend.exportBackup();
    const size = Math.ceil(doc.length / 3);
    const start = Number(index) * size;
    return { __kind__: "ok" as const, ok: doc.slice(start, start + size) };
  },
  abortExport: async (_sessionId) => ({ __kind__: "ok" as const, ok: null }),
};
