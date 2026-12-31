/** Everything that has to pass before a push to main. Independent parts run side by side. */
import { spawn } from 'node:child_process';

interface Part {
  name: string;
  script: string;
  after?: string[];
}

const PARTS: Part[] = [
  { name: 'types', script: 'types' },
  { name: 'lint', script: 'lint' },
  { name: 'tests', script: 'test' },
  { name: 'build', script: 'build' },
  // Drawing in software needs the whole machine, so it goes last.
  { name: 'smoke', script: 'smoke', after: ['build', 'tests'] },
];

const started = Date.now();
const results = new Map<string, Promise<boolean>>();

function run(part: Part): Promise<boolean> {
  return new Promise((resolve) => {
    const child = spawn('npm', ['run', '--silent', part.script], { stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', (d: Buffer) => (output += d));
    child.stderr.on('data', (d: Buffer) => (output += d));
    child.on('close', (code) => {
      const seconds = ((Date.now() - started) / 1000).toFixed(0);
      console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${part.name.padEnd(8)} at ${seconds} s`);
      if (code !== 0) console.log(output.trimEnd().replace(/^/gm, '     '));
      resolve(code === 0);
    });
  });
}

for (const part of PARTS) {
  const before = Promise.all((part.after ?? []).map((name) => results.get(name)!)).then((all) => all.every(Boolean));
  results.set(part.name, before.then((ok) => ok && run(part)));
}
const passed = (await Promise.all(results.values())).every(Boolean);
console.log(passed ? 'All checks passed' : 'Checks failed');
process.exit(passed ? 0 : 1);
