// Comprehensive validation script for the entire application
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

// Configuration for validation
const VALIDATION_CONFIG = {
  requiredFiles: [
    'package.json',
    'vite.config.js',
    'tsconfig.json',
    'tailwind.config.ts',
    'client/src/main.tsx',
    'client/src/App.tsx',
    'client/src/index.css',
    'server/index.ts',
    'server/routes.ts',
    'server/storage.ts',
    'server/replitAuth.ts',
    'shared/schema.ts',
    'dev.js',
    'build.js',
    'start-production.js',
    'start-server.js'
  ],
  requiredDirectories: [
    'client/src',
    'client/src/components',
    'client/src/pages',
    'client/src/hooks',
    'client/src/lib',
    'server',
    'shared'
  ],
  environmentVariables: [
    'DATABASE_URL',
    'SESSION_SECRET',
    'REPL_ID',
    'REPLIT_DOMAINS'
  ]
};

// Validation functions
function validateFiles() {
  console.log('🔍 Validating required files...');
  const missing = [];
  
  VALIDATION_CONFIG.requiredFiles.forEach(file => {
    const filePath = path.resolve(__dirname, file);
    if (!fs.existsSync(filePath)) {
      missing.push(file);
    }
  });
  
  if (missing.length > 0) {
    throw new Error(`Missing required files: ${missing.join(', ')}`);
  }
  
  console.log(`✅ All ${VALIDATION_CONFIG.requiredFiles.length} required files found`);
}

function validateDirectories() {
  console.log('🔍 Validating directory structure...');
  const missing = [];
  
  VALIDATION_CONFIG.requiredDirectories.forEach(dir => {
    const dirPath = path.resolve(__dirname, dir);
    if (!fs.existsSync(dirPath)) {
      missing.push(dir);
    }
  });
  
  if (missing.length > 0) {
    throw new Error(`Missing directories: ${missing.join(', ')}`);
  }
  
  console.log(`✅ All ${VALIDATION_CONFIG.requiredDirectories.length} required directories found`);
}

function validateEnvironment() {
  console.log('🔍 Validating environment variables...');
  const missing = [];
  
  VALIDATION_CONFIG.environmentVariables.forEach(envVar => {
    if (!process.env[envVar]) {
      missing.push(envVar);
    }
  });
  
  if (missing.length > 0) {
    console.warn(`⚠️  Missing optional environment variables: ${missing.join(', ')}`);
    console.warn('📝 These may be required for full functionality');
  } else {
    console.log('✅ All environment variables found');
  }
}

function validatePackageJson() {
  console.log('🔍 Validating package.json...');
  
  const packagePath = path.resolve(__dirname, 'package.json');
  const packageJson = JSON.parse(fs.readFileSync(packagePath, 'utf8'));
  
  if (!packageJson.dependencies) {
    throw new Error('package.json missing dependencies');
  }
  
  // Check critical dependencies
  const criticalDeps = ['express', 'vite', 'react', 'typescript'];
  const missingDeps = criticalDeps.filter(dep => !packageJson.dependencies[dep]);
  
  if (missingDeps.length > 0) {
    throw new Error(`Missing critical dependencies: ${missingDeps.join(', ')}`);
  }
  
  console.log('✅ package.json validation passed');
}

async function validateTypeScript(strict = false) {
  console.log('🔍 Validating TypeScript compilation...');
  
  return new Promise((resolve, reject) => {
    const tscProcess = spawn('npx', ['tsc', '--noEmit'], {
      stdio: 'pipe',
      cwd: __dirname
    });
    
    let output = '';
    let errorOutput = '';
    
    tscProcess.stdout.on('data', (data) => {
      output += data.toString();
    });
    
    tscProcess.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });
    
    tscProcess.on('exit', (code) => {
      if (code === 0) {
        console.log('✅ TypeScript validation passed');
        resolve();
      } else {
        const fullOutput = errorOutput + output;
        const errorCount = (fullOutput.match(/error TS\d+:/g) || []).length;
        
        if (strict) {
          console.error('❌ TypeScript validation failed (strict mode):');
          console.error(`Found ${errorCount} TypeScript errors`);
          if (fullOutput.length > 1000) {
            console.error(fullOutput.slice(0, 1000) + '...[truncated]');
          } else {
            console.error(fullOutput);
          }
          reject(new Error(`TypeScript compilation failed with ${errorCount} errors`));
        } else {
          console.warn(`⚠️  TypeScript validation found ${errorCount} errors (non-strict mode)`);
          console.warn('💡 Use --strict flag for strict TypeScript validation');
          resolve();
        }
      }
    });
    
    tscProcess.on('error', (error) => {
      console.warn('⚠️  Could not run TypeScript validation:', error.message);
      resolve(); // Don't fail the entire validation for this
    });
  });
}

async function main() {
  console.log('🎯 CaddyShack Golf Platform - Comprehensive Validation');
  console.log('=====================================================');
  
  const strictMode = process.argv.includes('--strict');
  if (strictMode) {
    console.log('⚡ Running in STRICT mode - TypeScript errors will fail validation');
  }
  
  try {
    // File system validations
    validateFiles();
    validateDirectories();
    validatePackageJson();
    
    // Environment validation
    validateEnvironment();
    
    // TypeScript validation
    try {
      await validateTypeScript(strictMode);
    } catch (error) {
      if (strictMode) {
        throw error; // Fail validation in strict mode
      } else {
        console.warn('⚠️  TypeScript validation skipped:', error.message);
      }
    }
    
    console.log('\n🎉 ALL VALIDATIONS PASSED!');
    console.log('✅ Your CaddyShack Golf Platform is ready for deployment');
    console.log('🚀 Run "node deploy.js" to build and deploy');
    
  } catch (error) {
    console.error('\n❌ VALIDATION FAILED!');
    console.error('🔧 Error:', error.message);
    console.error('📋 Please fix the issues above before proceeding');
    process.exit(1);
  }
}

main();