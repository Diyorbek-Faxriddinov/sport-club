// Backend (4000) va frontendni (http rejimida) bitta terminalda birga ishga tushiradi.
// Foydalanish: npm run dev:full [-- --port 5199]
import { spawn } from 'node:child_process';

const webArgs = process.argv.slice(2);
const procs = [
  { name: 'api', color: '\x1b[35m', args: ['run', 'dev', '-w', '@sportklub/api'], env: {} },
  { name: 'web', color: '\x1b[36m', args: ['run', 'dev', '-w', '@sportklub/web', ...(webArgs.length ? ['--', ...webArgs] : [])], env: { VITE_API_MODE: 'http' } },
];

const children = procs.map(({ name, color, args, env }) => {
  const child = spawn('npm', args, { env: { ...process.env, ...env, FORCE_COLOR: '1' }, shell: true });
  const prefix = `${color}[${name}]\x1b[0m `;
  const pipe = (stream, out) =>
    stream.on('data', (buf) => {
      for (const line of buf.toString().split(/\r?\n/)) if (line.trim()) out.write(prefix + line + '\n');
    });
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on('exit', (code) => {
    console.log(`${prefix}to'xtadi (kod ${code})`);
    shutdown();
  });
  return child;
});

let stopping = false;
function shutdown() {
  if (stopping) return;
  stopping = true;
  for (const c of children) c.kill();
  setTimeout(() => process.exit(0), 500);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
