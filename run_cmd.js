import { execSync } from 'child_process';

try {
  const cmd = process.argv[2] || 'git status';
  console.log(`Executing: ${cmd}`);
  const out = execSync(cmd, { encoding: 'utf-8' });
  console.log('OUTPUT:\n', out);
} catch (err) {
  console.error('ERROR:\n', err.message);
  if (err.stdout) console.log('STDOUT:\n', err.stdout);
  if (err.stderr) console.log('STDERR:\n', err.stderr);
}
