import { readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const match = html.match(/<script>([\\s\\S]*?)<\\/script>/i);
if (!match) throw new Error('INLINE_SCRIPT_NOT_FOUND');
const file = join(tmpdir(), 'nexo-inline-check-' + process.pid + '.js');
try {
  writeFileSync(file, match[1], 'utf8');
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    process.stderr.write(result.stderr || result.stdout);
    process.exit(result.status || 1);
  }
  process.stdout.write('Inline browser script syntax: OK\\n');
} finally {
  try { unlinkSync(file); } catch {}
}
