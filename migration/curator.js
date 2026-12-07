// Operator-only provisioning. No plugin tool can create grants or change allowed destinations.
import { realpathSync,statSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { openStore } from '../store.js';
const [mode,cwd,...targets]=process.argv.slice(2);
if(!['--bind','--clear'].includes(mode)||mode==='--bind'&&!cwd)throw Error('Usage: node curator.js --bind /maintenance/workspace [/target ...] | --clear');
const dir=s=>{if(!isAbsolute(s)||!statSync(s).isDirectory())throw Error('expected absolute existing directory');return realpathSync(s)};
const owner=mode==='--bind'?dir(cwd):null;const allow=owner?[...new Set([owner,...targets.map(dir)])]:[];
const s=openStore();try{s.db.exec('BEGIN IMMEDIATE; DELETE FROM curator_grant; DELETE FROM curator_target');if(owner)s.db.prepare('INSERT INTO curator_grant VALUES(?)').run(owner);for(const path of allow)s.db.prepare('INSERT INTO curator_target VALUES(?)').run(path);s.db.exec('COMMIT');console.log({owner,filingTargets:allow})}finally{s.close()}
