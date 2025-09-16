// Production start script
const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting production server...');

// Start production server
const serverProcess = spawn('node', ['start-server.js'], {
  stdio: 'inherit',
  env: { 
    ...process.env,
    NODE_ENV: 'production'
  }
});

serverProcess.on('exit', (code) => {
  console.log(`Production server exited with code ${code}`);
});

serverProcess.on('error', (error) => {
  console.error('Production server error:', error);
});