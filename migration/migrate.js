import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { statSync } from 'node:fs';
import { openStore } from '../store.js';
import { scanSensitive } from '../vendor/sensitive-scan.js';

const digest = s => createHash('sha256').update(s).digest('hex');
const exists = (db, name) => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name);
const all = (db, name) => exists(db, name) ? db.prepare(`SELECT * FROM "${name}"`).all() : [];
const globalScope = v => v === '*' || v === 'global';
const validPath = v => typeof v === 'string' && path.isAbsolute(v) && path.normalize(v) === v;

function scopeFor(row, aliases) {
  const agent = row.agent_scope ?? row.agent_key;
  if (agent && !globalScope(agent)) return ':agent-' + digest(String(agent)).slice(0, 24);
  const scope = row.workspace_scope;
  if (globalScope(scope)) return '*';
  if (validPath(scope)) return scope;
  if (scope && Object.hasOwn(aliases, scope)) return aliases[scope];
  // Missing scope is not evidence of a globally intended memory.
  return ':unassigned';
}
function stateFor(row, scope) {
  if (row.forgotten) return 'hidden';
  if (row.archived || row.superseded_by || row.status === 'archived') return 'archived';
  if (row.status && row.status !== 'active') return 'review';
  return scope.startsWith(':') ? 'review' : 'active';
}
function checkAliases(aliases) {
  if (!aliases || typeof aliases !== 'object' || Array.isArray(aliases)) throw Error('aliases must be an object');
  for (const [key, value] of Object.entries(aliases)) if (!key || !validPath(value)) throw Error('alias values must be normalized absolute paths');
}
function rawRows(db) {
  const rows = [];
  for (const r of all(db, 'memories')) rows.push({table:'memories', key:String(r.id), row:r});
  for (const r of all(db, 'profile_facts')) rows.push({table:'profile_facts', key:String(r.id), row:r});
  if (exists(db, 'user_settings')) {
    for (const r of db.prepare("SELECT key,value FROM user_settings WHERE key IN ('profile','rules')").all()) {
      if (r.key === 'profile' && typeof r.value === 'string' && r.value.trim()) rows.push({table:'profile',key:'profile',row:{content:r.value}});
      if (r.key === 'rules') {
        let rules; try { rules = JSON.parse(r.value); } catch { throw Error('invalid rules JSON'); }
        if (!Array.isArray(rules) || rules.some(x => typeof x !== 'string')) throw Error('invalid rules array');
        rules.forEach((content, i) => { if (content.trim()) rows.push({table:'rules',key:String(i),row:{content}}); });
      }
    }
  }
  return rows;
}
function convert(item, aliases, evidence, paused) {
  const {table, key, row:r} = item;
  if (table === 'memories' && (r.type === 'document' || r.doc_path)) return { excluded:'document' };
  // Preserve original textual metadata and history, but never copy derived embeddings.
  const metadata = {};
  for (const [k,v] of Object.entries(r)) if (k !== 'embedding') metadata[k] = v;
  const sensitive = value => typeof value === 'string' && !!scanSensitive(value);
  if (r.sensitivity || Object.values(metadata).some(sensitive) || evidence.some(e => Object.values(e).some(sensitive))) return {excluded:'sensitive'};
  const scope = table === 'rules' || table === 'profile' || (table === 'profile_facts' && !r.agent_key) ? '*' : scopeFor(r, aliases);
  const id = table === 'memories' || table === 'profile_facts' ? key : `mneme:${table}:${key}`;
  const gated = table === 'memories' && paused.some(g => g.state === 'paused' && ((g.dimension === 'workspace' && (g.scope_value === '*' || g.scope_value === r.workspace_scope)) || (g.dimension === 'agent' && (g.scope_value === '*' || g.scope_value === r.agent_scope))));
  const note = {id,scope,kind:table === 'memories' ? String(r.type ?? 'memory') : table === 'profile_facts' || table === 'profile' ? 'profile' : 'rule',title:table === 'memories' ? String(r.title ?? '') : table === 'rules' ? `Rule ${Number(key)+1}` : 'Profile',body:String(r.content ?? ''),state:gated ? 'hidden' : stateFor(r,scope),source:`mneme:${table}`,rev:1,updated:String(r.updated_at ?? r.created_at ?? '1970-01-01T00:00:00.000Z'),priority:Number.isInteger(r.importance) ? r.importance : 3};
  return {note, metadata:JSON.stringify({table,key,original:metadata,evidence,pausedScopes:gated ? paused.filter(g => g.state === 'paused' && ((g.dimension === 'workspace' && (g.scope_value === '*' || g.scope_value === r.workspace_scope)) || (g.dimension === 'agent' && (g.scope_value === '*' || g.scope_value === r.agent_scope)))) : []})};
}

/** Source is opened read-only; dryRun does not open or modify a destination. */
export function migrate({source, dest, aliases = {}, dryRun = false}) {
  checkAliases(aliases);
  if (!source || (!dryRun && !dest)) throw Error('source and destination required');
  if (dest && !dryRun) {
    if (path.resolve(source) === path.resolve(dest)) throw Error('source and destination must differ');
    let targetStat; try { targetStat = statSync(dest); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    const sourceStat = statSync(source);
    if (targetStat && sourceStat.dev === targetStat.dev && sourceStat.ino === targetStat.ino) throw Error('source and destination must differ');
  }
  const src = new DatabaseSync(source, {readOnly:true});
  let store;
  try {
    src.exec('BEGIN');
    if (!exists(src,'memories')) throw Error('source memories table missing');
    const provenance = new Map();
    for (const table of ['memory_provenance','memory_mints','pinned_memories','scope_changes']) for (const r of all(src,table)) {
      const id = r.memory_id; if (id == null) continue;
      if (!provenance.has(id)) provenance.set(id,[]); provenance.get(id).push({table,...r});
    }
    const rows = rawRows(src);
    const paused = all(src,'scope_state').map(({dimension,scope_value,state}) => ({dimension,scope_value,state}));
    const result = {source:rows.length,eligible:0,inserted:0,unchanged:0,conflicts:0,excluded:{},byTable:{}};
    if (!dryRun) {
      store = openStore(dest);
      store.db.exec(`CREATE TABLE IF NOT EXISTS migration_receipts (source_table TEXT NOT NULL, source_key TEXT NOT NULL, note_id TEXT NOT NULL, digest TEXT NOT NULL, metadata TEXT NOT NULL, PRIMARY KEY(source_table,source_key));`);
      store.db.exec('BEGIN IMMEDIATE');
    }
    try {
      const seen = new Set();
      const supports = new Map(); // memory rows precede profile_facts; never widen an observation beyond its sources.
      for (const item of rows) {
        seen.add(JSON.stringify([item.table,item.key]));
        result.byTable[item.table] = (result.byTable[item.table] ?? 0)+1;
        const converted = convert(item,aliases,provenance.get(item.key) ?? [],paused);
        if(item.table==='memories')supports.set(item.key,converted);
        if(item.table==='profile_facts'&&converted.note){
          const n=converted.note;
          n.title=n.body.split(/[：:\n]/u)[0].trim().slice(0,64)||`观察 ${n.id}`;
          if(!n.scope.startsWith(':agent-')){
            let ids;try{ids=JSON.parse(item.row.source_memory_ids||'[]')}catch{ids=[]}
            const refs=(Array.isArray(ids)?ids:[]).map(i=>supports.get(i));
            const scopes=new Set(refs.map(x=>x?.note?.scope));
            const restricted=refs.some(x=>x?.excluded||x?.note?.state==='hidden'||x?.note?.scope.startsWith(':agent-'));
            n.scope=scopes.size===1&&[...scopes][0]?[...scopes][0]:':unassigned';
            if(restricted)n.state='hidden';else if(n.scope===':unassigned'&&n.state==='active')n.state='review';
          }
        }
        if (converted.excluded) {
          result.excluded[converted.excluded] = (result.excluded[converted.excluded] ?? 0)+1;
          if (!dryRun && store.db.prepare('SELECT 1 FROM migration_receipts WHERE source_table=? AND source_key=?').get(item.table,item.key)) result.conflicts++;
          continue;
        }
        result.eligible++;
        if (dryRun) continue;
        const {note,metadata} = converted;
        const hash = digest(JSON.stringify({note,metadata}));
        const receipt = store.db.prepare('SELECT note_id,digest,metadata FROM migration_receipts WHERE source_table=? AND source_key=?').get(item.table,item.key);
        if (receipt) {
          // A recall updates mneme's access telemetry, not the fact. Retain the first observation
          // and recompute the entire digest; all content, scope, policy and evidence must still match.
          const next=JSON.parse(metadata), prior=JSON.parse(receipt.metadata);
          if('last_accessed_at' in prior.original)next.original.last_accessed_at=prior.original.last_accessed_at;
          const withoutAccessDrift=digest(JSON.stringify({note,metadata:JSON.stringify(next)}));
          if(receipt.note_id===note.id&&(receipt.digest===hash||receipt.digest===withoutAccessDrift)&&store.db.prepare('SELECT 1 FROM notes WHERE id=?').get(note.id))result.unchanged++;else result.conflicts++;
          continue;
        }
        if (store.db.prepare('SELECT 1 FROM notes WHERE id=?').get(note.id)) { result.conflicts++; continue; }
        store.db.prepare('INSERT INTO notes(id,scope,kind,title,body,state,source,rev,updated,priority) VALUES(?,?,?,?,?,?,?,?,?,?)').run(...Object.values(note));
        store.db.prepare('INSERT INTO migration_receipts VALUES(?,?,?,?,?)').run(item.table,item.key,note.id,hash,metadata);
        result.inserted++;
      }
      if (!dryRun) {
        for (const receipt of store.db.prepare('SELECT source_table,source_key FROM migration_receipts').all()) {
          if (!seen.has(JSON.stringify([receipt.source_table,receipt.source_key]))) result.conflicts++;
        }
        if (result.conflicts) { store.db.exec('ROLLBACK'); result.rolledBack = true; result.inserted = 0; }
        else store.db.exec('COMMIT');
      }
    } catch (e) { if (!dryRun) store.db.exec('ROLLBACK'); throw e; }
    src.exec('COMMIT');
    return result;
  } finally { store?.close(); src.close(); }
}
