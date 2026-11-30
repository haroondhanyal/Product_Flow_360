import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

const source = resolve(process.env.LOCAL_DATA_FILE ?? '.data/pf360.json');
if (process.argv[2] !== '--confirm' || !process.argv[3]) throw new Error('Restore replaces the configured local store. Review the backup first, then run: npm run restore -- --confirm <backup-file.json>');
const backup = resolve(process.argv[3]);
if (source === backup) throw new Error('The live data file cannot be used as its own restore source.');

function validateStore(raw) {
  const value = JSON.parse(raw);
  if (value?.version !== 1 || !Array.isArray(value.users) || !Array.isArray(value.workspaces) || !Array.isArray(value.memberships) || !Array.isArray(value.records) || !Array.isArray(value.audits)) {
    throw new Error('Backup is not a supported PF360 local data store (version 1 required).');
  }
  return value;
}

const backupText = await readFile(backup, 'utf8');
validateStore(backupText);
await mkdir(dirname(source), { recursive: true });
let current;
try { current = await readFile(source, 'utf8'); validateStore(current); }
catch (error) { if (error?.code !== 'ENOENT') throw error; }
if (current) {
  const preRestore = `${source}.pre-restore-${new Date().toISOString().replaceAll(':', '-')}.json`;
  await writeFile(preRestore, current, { flag: 'wx' });
  console.log(`Current store preserved: ${preRestore}`);
}
const temporary = `${source}.${randomUUID()}.restore.tmp`;
try { await writeFile(temporary, backupText, { flag: 'wx' }); await rename(temporary, source); }
catch (error) { await import('node:fs/promises').then(({ unlink }) => unlink(temporary).catch(() => {})); throw error; }
console.log(`PF360 local store restored from validated backup: ${backup}`);
