import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const changed = execSync('git diff --name-only -- "*/package.json"', { cwd: root }).toString().split('\n').filter(Boolean);

const sections = [];
for (const file of changed.sort()) {
  const dir = join(root, file.replace(/^plugins\//, '').replace(/package\.json$/, ''));
  const { name, version } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const changelogPath = join(dir, 'CHANGELOG.md');
  const changelog = existsSync(changelogPath) ? readFileSync(changelogPath, 'utf8') : '';
  const start = changelog.indexOf(`## ${version}\n`);
  if (start === -1) continue;
  const rest = changelog.slice(start + `## ${version}\n`.length);
  const end = rest.search(/^(## |### \d)/m);
  sections.push(`## ${name}@${version}\n${(end === -1 ? rest : rest.slice(0, end)).trimEnd()}`);
}

console.log(`This PR was opened by the [Changesets release](https://github.com/changesets/action) GitHub action. When you're ready to do a release, you can merge this and the packages will be published to npm automatically. If you're not ready to do a release yet, that's fine, whenever you add more changesets to main, this PR will be updated.

# Releases
${sections.join('\n')}`);
