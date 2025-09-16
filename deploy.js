// Complete deployment script - builds and starts production
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 CaddyShack Golf Platform - Complete Deployment');
console.log('================================================');

async function runScript(scriptName, description) {
  console.log(`\n🎯 ${description}...`);
  console.log(`📜 Running: node ${scriptName}`);
  
  return new Promise((resolve, reject) => {
    const process = spawn('node', [scriptName], {
      stdio: 'inherit',
      cwd: __dirname
    });
    
    process.on('exit', (code) => {
      if (code === 0) {
        console.log(`✅ ${description} completed successfully`);
        resolve(code);
      } else {
        console.error(`❌ ${description} failed with code: ${code}`);
        reject(code);
      }
    });
    
    process.on('error', (error) => {
      console.error(`❌ ${description} error:`, error.message);
      reject(1);
    });
  });
}

async function main() {
  try {
    console.log('📅 Started at:', new Date().toISOString());
    
    // Step 1: Build the application
    await runScript('build.js', 'Building application for production');
    
    // Step 2: Start production server
    console.log('\n🎉 Build completed! Starting production server...');
    console.log('💡 The server will run continuously. Press Ctrl+C to stop.');
    
    await runScript('start-production.js', 'Starting production server');
    
  } catch (code) {
    console.error('\n❌ Deployment failed!');
    console.error('📋 Check the error messages above for details');
    process.exit(code || 1);
  }
}

main();