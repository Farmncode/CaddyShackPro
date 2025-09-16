// Enhanced build script for production deployment
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

// Configuration
const CONFIG = {
  buildDir: path.resolve(__dirname, 'dist', 'public'),
  clientDir: path.resolve(__dirname, 'client'),
  viteConfig: path.resolve(__dirname, 'vite.config.js'),
  requiredFiles: ['client/src/main.tsx', 'client/src/App.tsx', 'vite.config.js']
};

// Utility functions
function checkFile(filePath) {
  const fullPath = path.resolve(__dirname, filePath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`Required file missing: ${filePath}`);
  }
  return fullPath;
}

function cleanBuildDir() {
  if (fs.existsSync(CONFIG.buildDir)) {
    console.log('🧹 Cleaning previous build...');
    fs.rmSync(CONFIG.buildDir, { recursive: true, force: true });
  }
}

function validateBuildOutput() {
  const indexHtml = path.join(CONFIG.buildDir, 'index.html');
  const assetsDir = path.join(CONFIG.buildDir, 'assets');
  
  if (!fs.existsSync(indexHtml)) {
    throw new Error('Build validation failed: index.html not created');
  }
  
  if (!fs.existsSync(assetsDir)) {
    throw new Error('Build validation failed: assets directory not created');
  }
  
  const assets = fs.readdirSync(assetsDir);
  if (assets.length === 0) {
    throw new Error('Build validation failed: no assets generated');
  }
  
  console.log(`✅ Build validation passed - ${assets.length} assets generated`);
  return true;
}

async function main() {
  try {
    console.log('🏗️  Starting comprehensive build process...');
    
    // Pre-build validation
    console.log('🔍 Validating required files...');
    CONFIG.requiredFiles.forEach(checkFile);
    
    // Clean previous build
    cleanBuildDir();
    
    // Set production environment
    const buildEnv = {
      ...process.env,
      NODE_ENV: 'production',
      VITE_BUILD_TIME: new Date().toISOString()
    };
    
    console.log('🚀 Building frontend with Vite...');
    
    return new Promise((resolve, reject) => {
      const buildProcess = spawn('npx', ['vite', 'build'], {
        stdio: 'inherit',
        cwd: process.cwd(),
        env: buildEnv
      });
      
      let hasExited = false;
      
      buildProcess.on('exit', (code) => {
        if (hasExited) return;
        hasExited = true;
        
        if (code === 0) {
          try {
            // Validate build output
            validateBuildOutput();
            
            // Display build info
            const stats = fs.statSync(CONFIG.buildDir);
            console.log('✅ Build completed successfully!');
            console.log(`📦 Production files created in: ${CONFIG.buildDir}`);
            console.log(`📊 Build completed at: ${stats.mtime.toISOString()}`);
            console.log('🎯 Ready for deployment!');
            
            resolve(0);
          } catch (validationError) {
            console.error('❌ Build validation failed:', validationError.message);
            reject(1);
          }
        } else {
          console.error(`❌ Build failed with exit code: ${code}`);
          reject(code);
        }
      });
      
      buildProcess.on('error', (error) => {
        if (hasExited) return;
        hasExited = true;
        console.error('❌ Build process error:', error.message);
        reject(1);
      });
      
      // Timeout protection
      setTimeout(() => {
        if (!hasExited) {
          hasExited = true;
          console.error('❌ Build timeout after 5 minutes');
          buildProcess.kill('SIGTERM');
          reject(1);
        }
      }, 300000); // 5 minutes
    });
    
  } catch (error) {
    console.error('❌ Build setup failed:', error.message);
    process.exit(1);
  }
}

// Run the build process
main()
  .then((code) => process.exit(code))
  .catch((code) => process.exit(code || 1));