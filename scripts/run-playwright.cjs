const { spawn } = require('node:child_process');
const path = require('node:path');

const projectRoot = process.cwd();
const server = spawn(process.execPath, ['dist/app/server.js'], {
  cwd: projectRoot,
  stdio: ['ignore', 'pipe', 'pipe']
});

let serverOutput = '';
server.stdout.on('data', (chunk) => {
  serverOutput += chunk.toString();
});
server.stderr.on('data', (chunk) => {
  serverOutput += chunk.toString();
});

const waitForServer = async () => {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch('http://localhost:3000/api/test/reset', { method: 'POST' });
      if (response.ok) return;
    } catch (_error) {
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }
  throw new Error(`Timed out waiting for TestFlow Manager.\n${serverOutput}`);
};

const stopServer = () => {
  if (!server.killed) server.kill();
};

process.on('exit', stopServer);
process.on('SIGINT', () => {
  stopServer();
  process.exit(130);
});
process.on('SIGTERM', () => {
  stopServer();
  process.exit(143);
});

(async () => {
  await waitForServer();
  const executable = process.execPath;
  const cliPath = path.join(projectRoot, 'node_modules', 'playwright', 'cli.js');
  const args = [cliPath, 'test', ...process.argv.slice(2), '--reporter=list'];
  const testRun = spawn(executable, args, {
    cwd: projectRoot,
    stdio: 'inherit',
    env: { ...process.env, SKIP_WEB_SERVER: '1' }
  });

  testRun.on('exit', (code) => {
    stopServer();
    process.exit(code ?? 1);
  });
})().catch((error) => {
  stopServer();
  console.error(error);
  process.exit(1);
});
