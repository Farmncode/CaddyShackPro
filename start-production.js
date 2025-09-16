// Enhanced production server start script
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

// Configuration
const CONFIG = {
  buildDir: path.resolve(__dirname, 'dist', 'public'),
  serverScript: path.resolve(__dirname, 'start-server.js'),
  serverIndex: path.resolve(__dirname, 'server', 'index.ts'),
  port: process.env.PORT || 5000,
  requiredEnvVars: ['DATABASE_URL', 'SESSION_SECRET', 'REPL_ID', 'REPLIT_DOMAINS']
};

// Utility functions
function validateEnvironment() {
  console.log('🔍 Validating environment variables...');
  const missing = CONFIG.requiredEnvVars.filter(envVar => !process.env[envVar]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
  
  console.log('✅ Environment variables validated');
}

function validateBuildFiles() {
  console.log('🔍 Validating build files...');
  
  if (!fs.existsSync(CONFIG.buildDir)) {
    throw new Error('Build directory not found. Run build script first: node build.js');
  }
  
  const indexHtml = path.join(CONFIG.buildDir, 'index.html');
  if (!fs.existsSync(indexHtml)) {
    throw new Error('index.html not found in build directory');
  }
  
  const assetsDir = path.join(CONFIG.buildDir, 'assets');
  if (!fs.existsSync(assetsDir)) {
    throw new Error('Assets directory not found in build directory');
  }
  
  console.log('✅ Build files validated');
}

function validateServerFiles() {
  console.log('🔍 Validating server files...');
  
  if (!fs.existsSync(CONFIG.serverScript)) {
    throw new Error(`Server script not found: ${CONFIG.serverScript}`);
  }
  
  if (!fs.existsSync(CONFIG.serverIndex)) {
    throw new Error(`Server index file not found: ${CONFIG.serverIndex}`);
  }
  
  console.log('✅ Server files validated');
}

async function startProductionServer() {
  console.log('🚀 Starting production server...');
  console.log(`📍 Server will run on port: ${CONFIG.port}`);
  console.log(`📁 Serving static files from: ${CONFIG.buildDir}`);
  
  const productionEnv = {
    ...process.env,
    NODE_ENV: 'production',
    PORT: CONFIG.port,
    SERVE_STATIC: 'true'
  };
  
  return new Promise((resolve, reject) => {
    const serverProcess = spawn('node', [CONFIG.serverScript], {
      stdio: 'inherit',
      env: productionEnv
    });
    
    let hasExited = false;
    
    serverProcess.on('exit', (code) => {
      if (hasExited) return;
      hasExited = true;
      
      if (code === 0) {
        console.log('✅ Production server stopped gracefully');
        resolve(0);
      } else {
        console.error(`❌ Production server exited with code: ${code}`);
        reject(code);
      }
    });
    
    serverProcess.on('error', (error) => {
      if (hasExited) return;
      hasExited = true;
      console.error('❌ Production server error:', error.message);
      reject(1);
    });
    
    // Handle graceful shutdown
    process.on('SIGINT', () => {
      if (!hasExited) {
        console.log('\n🛑 Shutting down production server...');
        serverProcess.kill('SIGINT');
      }
    });
    
    process.on('SIGTERM', () => {
      if (!hasExited) {
        console.log('\n🛑 Shutting down production server...');
        serverProcess.kill('SIGTERM');
      }
    });
    
    // Production mode verification
    setTimeout(async () => {
      if (!hasExited) {
        console.log(`\n🎯 Production server should be running at: http://0.0.0.0:${CONFIG.port}`);
        console.log('🔬 Verifying production mode...');
        
        try {
          // Check if server is responding
          const response = await fetch(`http://localhost:${CONFIG.port}/api/auth/user`);
          if (response.status === 401 || response.status === 200) {
            console.log('✅ Server is responding to API requests');
          }
          
          // Check if static assets are being served
          const assetFiles = require('fs').readdirSync(path.join(CONFIG.buildDir, 'assets'));
          if (assetFiles.length > 0) {
            const firstAsset = assetFiles[0];
            const assetResponse = await fetch(`http://localhost:${CONFIG.port}/assets/${firstAsset}`);
            if (assetResponse.ok) {
              console.log('✅ Static assets are being served correctly');
              console.log('🎉 Production mode verification successful!');
            } else {
              console.warn('⚠️  Static assets may not be serving correctly');
            }
          }
        } catch (error) {
          console.warn('⚠️  Production verification failed:', error.message);
          console.warn('📋 Check if the server started correctly');
        }
        
        console.log('📊 Check logs above for any startup errors');
        console.log('🔄 Press Ctrl+C to stop the server');
      }
    }, 5000);
  });
}

async function main() {
  try {
    console.log('🎯 Starting production deployment...');
    
    // Pre-flight checks
    validateEnvironment();
    validateBuildFiles();
    validateServerFiles();
    
    console.log('✅ All pre-flight checks passed');
    
    // Start the production server
    await startProductionServer();
    
  } catch (error) {
    console.error('❌ Production startup failed:', error.message);
    console.error('💡 Make sure to run "node build.js" first to build the application');
    process.exit(1);
  }
}

// Run the production server
main()
  .catch((code) => process.exit(code || 1));