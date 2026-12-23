// Type-checks the project with tsc-rs. tsc-rs cannot read .astro files, so each one is
// converted to TSX with Astro's own converter (the one `astro check` uses) and checked
// next to the real sources; errors are mapped back to the .astro line and column.
import { convertToTsx, ExtractedScriptType } from '@astrojs/astro2tsx';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const outDir = join(root, '.astro', 'check');
const generated = new Map();

const astroFiles = readdirSync(join(root, 'src'), { recursive: true })
  .filter((file) => file.endsWith('.astro'))
  .map((file) => join('src', file));

rmSync(outDir, { recursive: true, force: true });
let failed = false;

const write = (file, code, source, offset = 0, mappings = null) => {
  const target = join(outDir, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, code);
  generated.set(target, { source, code, offset, mappings });
};

for (const file of astroFiles) {
  const source = readFileSync(join(root, file), 'utf8');
  const tsx = convertToTsx(source, { filename: file, ambientTypes: true });
  for (const diagnostic of tsx.diagnostics) {
    if (diagnostic.severity !== 1) continue;
    console.error(`${file}${position(source, diagnostic.position.start)}: error: ${diagnostic.message}`);
    failed = true;
  }
  write(`${file}.tsx`, tsx.code, { file, text: source }, 0, tsx.mappings);
  // Bundled <script> blocks are TypeScript modules of their own, as in `astro check`.
  tsx.scripts
    .filter((script) => script.type === ExtractedScriptType.ProcessedModule)
    .forEach((script, index) => write(`${file}.${index}.mts`, script.content, { file, text: source }, script.position.start));
}

writeFileSync(join(outDir, 'tsconfig.json'), JSON.stringify({
  extends: '../../tsconfig.json',
  // rootDirs lets relative imports in the generated files resolve against the real tree.
  compilerOptions: { noEmit: true, rootDirs: ['../..', '.'] },
  include: ['../types.d.ts', '../../**/*', './**/*', '../../node_modules/astro/env.d.ts', '../../node_modules/astro/astro-jsx.d.ts'],
  exclude: ['../../dist', '../../node_modules']
}, null, 2));

const run = spawnSync(join(root, 'node_modules', '.bin', 'tsc-rs'), ['-p', join(outDir, 'tsconfig.json'), '--pretty', 'false'], { encoding: 'utf8' });
if (run.error) throw run.error;

for (const line of `${run.stdout}${run.stderr}`.split('\n').filter(Boolean)) {
  failed = true;
  const match = line.match(/^(.+?)\((\d+),(\d+)\): (.*)$/);
  const entry = match && generated.get(resolve(root, match[1]));
  if (!entry) { console.error(line); continue; }
  const original = toOriginal(entry, offsetOf(entry.code, Number(match[2]), Number(match[3])));
  console.error(`${entry.source.file}${original === null ? '' : position(entry.source.text, original)}: ${match[4]}`);
}

const checked = astroFiles.length;
console.log(failed ? `Type check failed (${checked} .astro files).` : `Type check passed: ${checked} .astro files and project sources.`);
process.exit(failed ? 1 : 0);

function offsetOf(text, line, column) {
  let offset = 0;
  for (let current = 1; current < line; current++) offset = text.indexOf('\n', offset) + 1;
  return offset + column - 1;
}

function toOriginal({ offset, mappings }, generatedOffset) {
  if (!mappings) return offset + generatedOffset;
  const span = mappings.find(([start, length]) => generatedOffset >= start && generatedOffset < start + Math.max(length, 1));
  return span ? span[2] + Math.min(generatedOffset - span[0], span[3]) : null;
}

function position(text, offset) {
  const before = text.slice(0, offset).split('\n');
  return `(${before.length},${before.at(-1).length + 1})`;
}
