// Build script for production deployment
const { spawn } = require('child_process');
const path = require('path');

console.log('🏗️  Building application for deployment...');

// Build frontend with Vite
const buildProcess = spawn('npx', ['vite', 'build'], {
  stdio: 'inherit',
  cwd: process.cwd(),
  env: { 
    ...process.env,
    NODE_ENV: 'production'
  }
});

buildProcess.on('exit', (code) => {
  if (code === 0) {
    console.log('✅ Build completed successfully!');
    console.log('📦 Production files are in dist/public/');
    process.exit(0);
  } else {
    console.error('❌ Build failed with code:', code);
    process.exit(code);
  }
});

buildProcess.on('error', (error) => {
  console.error('❌ Build process error:', error);
  process.exit(1);
});