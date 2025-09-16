// Simple dev script to start Express server with Vite
const { spawn } = require('child_process');

// Use the intermediate script to avoid tsx processing vite.config.ts
const serverProcess = spawn('node', ['start-server.js'], {
  stdio: 'inherit',
  env: { 
    ...process.env,
    NODE_ENV: process.env.NODE_ENV || 'development'
  }
});

serverProcess.on('exit', (code) => {
  console.log(`Server exited with code ${code}`);
});