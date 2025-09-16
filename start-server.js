// Intermediate script to start the server without tsx processing vite.config.ts
const { spawn } = require('child_process');
const path = require('path');

// Set NODE_ENV to development only if not already set
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'development';
}

// Use tsx to run only the server file with specific working directory
const serverPath = path.resolve(__dirname, 'server', 'index.ts');
const serverProcess = spawn('npx', ['tsx', serverPath], {
  stdio: 'inherit',
  env: { ...process.env },
  cwd: __dirname
});

serverProcess.on('exit', (code) => {
  console.log(`Server exited with code ${code}`);
  process.exit(code);
});

// Handle process termination gracefully
process.on('SIGINT', () => {
  serverProcess.kill('SIGINT');
});

process.on('SIGTERM', () => {
  serverProcess.kill('SIGTERM');
});