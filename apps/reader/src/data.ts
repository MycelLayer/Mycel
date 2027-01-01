import { fixedRoute } from './links'
import { outline } from './outline'
import { z } from 'zod'

const id = z.string().min(1)
const envelope = z.object({ schema: z.literal(1), dataset: id.regex(/^[\w-]+$/) })
const record = z.object({
  id, source_id: id, view: id,
  git_commit: z.string().regex(/^[a-f0-9]{40}$/).nullable(),
  git_path: z.enum([
    'PROTOCOL.md', 'protocol.md', 'PROTOCOL.en.md', 'README.md', 'docs/protocol/PROTOCOL.en.md',
  ]).optional(),
  git_subject: id.optional(),
})
const sourceRecord = z.object({ id, label: id, origin: id, rights: id, transcription: id })
const wiki = z.string().regex(/^https:\/\/zh\.wikisource\.org\/w\/index\.php\?oldid=\d+$/)
const edition = sourceRecord.extend({
  url: wiki, notes_url: wiki, upstream_url: wiki.optional(), page_url: wiki.optional(),
  credit: id, license_url: z.literal('https://creativecommons.org/licenses/by-sa/4.0/'),
  segment_scalars: z.array(z.number().int().positive()), utf8_bytes: z.number().int().positive(),
  text_sha256: z.string().regex(/^[0-9a-f]{64}$/),
})
const manifest = envelope.extend({
  collections: z.array(z.object({
    id, title: id, sources: z.array(sourceRecord.passthrough()),
    documents: z.array(z.object({
      doc_id: id, revisions: z.array(record).min(1),
      profiles: z.array(z.object({ id, label: id, result: id })),
    })),
  })),
})
const selection = envelope.extend({
  doc_id: id, profile_id: id, outcome: z.literal('selected'), selected_revision_id: id,
  rules: id, reason: id, effective_selection_time: z.string().regex(/^\d+$/),
})
const block = z.object({
  block_id: id, block_type: id, content: z.string(),
  get children(): z.ZodArray<typeof block> { return z.array(block) },
})
const identity = envelope.extend({ doc_id: id, revision_id: id })
const view = identity.extend({ blocks: z.array(block), state_hash: id, evidence: id })
const evidence = identity.extend({ objects: z.array(z.object({ id, path: id })).min(2).max(128) })
const replay = z.object({
  revision_id: id, recomputed_state_hash: id,
  state: z.object({
    doc_id: id, blocks: z.array(block),
    metadata: z.object({
      git_commit: id.optional(), git_path: id.optional(), git_subject: id.optional(),
      source: edition.optional(),
    }).optional(),
  }),
})

export class ReaderError extends Error {}

async function get(path: string, dataset?: string) {
  if (dataset && (!path.startsWith('v1/' + dataset + '/') ||
      path.split('/').some(s => !/^[\w.-]+$/.test(s) || s === '.' || s === '..'))) {
    throw new ReaderError('資料路徑無效。')
  }
  const response = await fetch(import.meta.env.BASE_URL + path, {
    cache: dataset ? 'default' : 'no-cache', redirect: 'error', credentials: 'omit',
  })
  if (!response.ok) throw new ReaderError('無法讀取資料檔案。')
  return response
}

function orderedBlocks(nodes: z.infer<typeof block>[], cid: string, doc: string, rid: string) {
  const seen = new Set<string>()
  const ordered: { block: z.infer<typeof block>, depth: number, route: string }[] = []
  function visit(items: typeof nodes, depth: number) {
    for (const item of items) {
      if (seen.has(item.block_id)) throw new ReaderError('同一版本含有重複的區塊識別碼。')
      seen.add(item.block_id)
      ordered.push({ block: item, depth, route: fixedRoute(cid, doc, rid, item.block_id) })
      visit(item.children, depth + 1)
    }
  }
  visit(nodes, 0)
  return ordered
}

function unique<T>(items: T[], matches: (item: T) => boolean, missing?: string): T {
  const found = items.filter(matches)
  if (!found.length && missing) throw new ReaderError(missing)
  if (found.length !== 1) throw new ReaderError('找不到唯一對應的版本或段落。')
  return found[0]
}

export async function readManifest() {
  return manifest.parse(await (await get('v1/manifest.json')).json())
}

type Manifest = z.infer<typeof manifest>
export type Transcription = z.infer<typeof edition>

export function collectionIndex(catalog: Manifest) {
  const chapter = unique(catalog.collections, c => c.id === 'daodejing')
  const protocol = unique(catalog.collections, c => c.id === 'protocol')
  const readings = unique(chapter.documents, d => d.doc_id === 'doc:daodejing-01')
  const history = unique(protocol.documents, d => d.doc_id === 'doc:mycel-protocol')
  const editions = readings.revisions.map(r => ({
    source: edition.parse(unique(chapter.sources, s => s.id === r.source_id)),
    route: fixedRoute(chapter.id, readings.doc_id, r.id, 'blk:source'),
  }))
  const git = unique(protocol.sources, s => s.id === 'git')
  const revisions = history.revisions.map(r => {
    if (r.source_id !== git.id || !r.git_commit || !r.git_path || !r.git_subject) {
      throw new ReaderError('缺少原始 Git 提交紀錄。')
    }
    return {
      commit: r.git_commit, path: r.git_path, subject: r.git_subject,
      route: fixedRoute(protocol.id, history.doc_id, r.id, 'blk:source'),
    }
  })
  return {
    chapter: { title: chapter.title, editions },
    protocol: { title: protocol.title, source: git, revisions },
  }
}

export type CollectionIndex = ReturnType<typeof collectionIndex>

export async function readPassage(hash: string, catalog: Manifest, previous?: z.infer<typeof view>) {
  const sample = hash === '#/demo'
  let route = hash
  const chapter = hash === '#/daodejing'
  if (hash === '#/protocol' || sample || chapter) {
    const initial = sample ? 'demo' : chapter ? 'daodejing' : 'protocol'
    const group = unique(catalog.collections, c => c.id === initial)
    const doc = group.documents[0]
    const start = sample || chapter ? doc.revisions[0] : doc.revisions[doc.revisions.length - 1]
    route = fixedRoute(group.id, doc.doc_id, start.id, sample ? 'blk:line' : 'blk:source')
  }
  const parts = route.split('/')
  const byProfile = parts[1] === 'profile' && parts.length === 5
  if (!byProfile && !(parts[1] === 'read' && parts.length === 6)) {
    throw new ReaderError('段落連結無效。')
  }
  const [cid, doc, target, blockId] = parts.slice(2).map(decodeURIComponent)
  const collection = unique(catalog.collections, c => c.id === cid)
  const document = unique(collection.documents, d => d.doc_id === doc)
  const profiles = document.profiles.map(p => ({
    ...p, route: '#/profile/' + [cid, doc, p.id].map(encodeURIComponent).join('/'),
  }))
  let decision
  if (byProfile) {
    const profile = unique(profiles, p => p.id === target)
    const result = selection.parse(await (await get(profile.result, catalog.dataset)).json())
    if (result.dataset !== catalog.dataset || result.doc_id !== doc || result.profile_id !== target) {
      throw new ReaderError('團體選擇與指定資料不符。')
    }
    decision = { ...result, label: profile.label }
  }
  const rid = decision?.selected_revision_id ?? target
  const bid = decision ? 'blk:line' : blockId
  const revision = unique(document.revisions, r => r.id === rid,
    '這個文集沒有你指定的版本。')
  const pinned = fixedRoute(cid, doc, rid, bid)
  const source = unique(collection.sources, s => s.id === revision.source_id)
  const transcription = cid === 'daodejing' ? edition.parse(source) : undefined
  const data = previous?.revision_id === rid && previous.doc_id === doc
    ? previous : view.parse(await (await get(revision.view, catalog.dataset)).json())
  if (data.dataset !== catalog.dataset || data.doc_id !== doc || data.revision_id !== rid) {
    throw new ReaderError('資料與指定版本不符。')
  }
  const blocks = orderedBlocks(data.blocks, cid, doc, rid)
  const selected = unique(blocks, item => item.block.block_id === bid).block
  if (cid === 'protocol' && (!revision.git_commit || !revision.git_subject || !revision.git_path)) {
    throw new ReaderError('缺少原始 Git 提交紀錄。')
  }
  const versions = document.revisions.map(item => ({
    ...item, label: unique(collection.sources, s => s.id === item.source_id).label,
    route: fixedRoute(cid, doc, item.id, bid),
  }))
  const stops = cid !== 'demo' && selected.block_id === 'blk:source'
    ? outline(selected.content, revision.source_id) : []
  return { cid, blocks, stops, transcription, route, pinned, profiles, decision, source, data, selected, revision, versions }
}

export type Passage = Awaited<ReturnType<typeof readPassage>>

export async function checkPassage({ data, revision, transcription }: Passage) {
  const index = evidence.parse(await (await get(data.evidence, data.dataset)).json())
  if (index.dataset !== data.dataset || index.revision_id !== data.revision_id ||
      index.doc_id !== data.doc_id) throw new ReaderError('驗證資料與版本不符。')
  if (index.objects[0].id !== data.revision_id) throw new ReaderError('證據順序錯誤。')
  const read = async (object: { id: string, path: string }) => {
    const raw = await (await get(object.path, data.dataset)).arrayBuffer()
    if (raw.byteLength > 65536) throw new ReaderError('驗證資料超過容量上限。')
    return [object.id, new TextDecoder('utf-8', { fatal: true }).decode(raw)]
  }
  const [entries, core] = await Promise.all([
    Promise.all(index.objects.map(read)), import('./wasm/reader_export'),
  ])
  await core.default()
  // Keep original object text intact. Rust parses protocol numbers and checks the full chain.
  const result = replay.parse(JSON.parse(core.verify(JSON.stringify(entries))))
  if (JSON.stringify(result.state.metadata?.source) !== JSON.stringify(transcription)) {
    throw new ReaderError('轉錄來源與簽章紀錄不符。')
  }
  const git = result.state.metadata
  if (revision.git_commit && (git?.git_commit !== revision.git_commit ||
      git.git_path !== revision.git_path || git.git_subject !== revision.git_subject)) {
    throw new ReaderError('Git 來源與簽章紀錄不符。')
  }
  if (result.revision_id !== data.revision_id || result.state.doc_id !== data.doc_id ||
      result.recomputed_state_hash !== data.state_hash ||
      JSON.stringify(result.state.blocks) !== JSON.stringify(data.blocks)) {
    throw new ReaderError('重播結果與顯示的版本不符。')
  }
  return result
}
