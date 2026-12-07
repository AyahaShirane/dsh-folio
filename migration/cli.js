#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { migrate } from './migrate.js';

try {
  const options = {};
  const args = process.argv.slice(2);
  for (let i=0; i<args.length; i++) {
    const arg = args[i];
    if (arg === '--dry-run') options.dryRun = true;
    else if (['--source','--dest','--aliases'].includes(arg) && args[i+1] && !args[i+1].startsWith('--')) {
      const value = args[++i];
      if (arg === '--aliases') options.aliases = JSON.parse(readFileSync(value, 'utf8'));
      else options[arg.slice(2)] = value;
    } else throw Error(`invalid argument: ${arg}`);
  }
  const report = migrate(options);
  console.log(JSON.stringify(report, null, 2));
  if (report.conflicts) process.exitCode = 2;
} catch (error) {
  console.error(`migration: ${error.message}`);
  process.exitCode = 1;
}
