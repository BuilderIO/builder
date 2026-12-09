import { execSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const { workspaces } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const excluded = workspaces.filter(w => w.startsWith('!')).map(w => new RegExp(`^${w.slice(1).replace('*', '.*')}$`));

const run = (cmd, cwd) => execSync(cmd, { cwd, stdio: 'inherit' });
const isPublished = (name, version) => {
  try {
    return execSync(`npm view ${name}@${version} version`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() === version;
  } catch {
    return false;
  }
};

for (const dir of readdirSync(root).sort()) {
  const cwd = join(root, dir);
  if (!existsSync(join(cwd, 'package.json')) || excluded.some(re => re.test(dir))) continue;
  const { name, version, private: isPrivate } = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8'));
  // Prereleases are published manually on the "dev" tag, never as latest.
  if (isPrivate || version.includes('-') || isPublished(name, version)) continue;

  console.log(`Publishing ${name}@${version}`);
  run(existsSync(join(cwd, 'package-lock.json')) ? 'npm ci --workspaces=false' : 'npm install --workspaces=false', cwd);
  run('npm run build', cwd);
  run('npm publish --access public', cwd);
  run(`git tag ${name}@${version}`, root);
  console.log(`New tag: ${name}@${version}`);
}
