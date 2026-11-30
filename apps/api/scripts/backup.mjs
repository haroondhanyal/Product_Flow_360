import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';

const source = resolve(process.env.LOCAL_DATA_FILE ?? '.data/pf360.json');
const destinationArg = process.argv[2];

function validateStore(raw) {
  const value = JSON.parse(raw);
  if (value?.version !== 1 || !Array.isArray(value.users) || !Array.isArray(value.workspaces) || !Array.isArray(value.memberships) || !Array.isArray(value.records) || !Array.isArray(value.audits)) {
    throw new Error('File is not a supported PF360 local data store (version 1 with users, workspaces, memberships, records and audits arrays required).');
  }
  return value;
}

if (!destinationArg) throw new Error('Usage: npm run backup -- <new-backup-file.json>');
const destination = resolve(destinationArg);
if (source === destination) throw new Error('Backup destination must not overwrite the live data file.');
const content = await readFile(source, 'utf8');
validateStore(content);
await mkdir(dirname(destination), { recursive: true });
await writeFile(destination, content, { flag: 'wx' });
console.log(`Validated PF360 backup created: ${destination}`);
