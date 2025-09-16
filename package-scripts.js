// Alternative to package.json scripts - complete npm-like workflow
const { spawn } = require('child_process');

const SCRIPTS = {
  'dev': 'node dev.js',
  'build': 'node build.js',
  'start': 'node start-production.js',
  'validate': 'node validate.js',
  'deploy': 'node deploy.js',
  'test-build': 'node build.js && echo "✅ Build test completed"',
  'clean': 'rm -rf dist && echo "✅ Cleaned build directory"',
  'help': 'echo "Available scripts: dev, build, start, validate, deploy, test-build, clean, help"'
};

function runScript(scriptName, args = []) {
  const command = SCRIPTS[scriptName];
  if (!command) {
    console.error(`❌ Unknown script: ${scriptName}`);
    console.log('📋 Available scripts:', Object.keys(SCRIPTS).join(', '));
    process.exit(1);
  }

  console.log(`🎯 Running: ${command}`);
  
  // Parse command and arguments
  const [cmd, ...cmdArgs] = command.split(' ');
  const allArgs = [...cmdArgs, ...args];
  
  const childProcess = spawn(cmd, allArgs, {
    stdio: 'inherit',
    shell: true
  });
  
  childProcess.on('exit', (code) => {
    process.exit(code);
  });
  
  childProcess.on('error', (error) => {
    console.error('❌ Script error:', error.message);
    process.exit(1);
  });
}

// Get script name from command line arguments
const scriptName = process.argv[2];
const scriptArgs = process.argv.slice(3);

if (!scriptName) {
  console.log('🚀 CaddyShack Golf Platform - Script Runner');
  console.log('==========================================');
  console.log('📋 Available scripts:');
  Object.entries(SCRIPTS).forEach(([name, command]) => {
    console.log(`  ${name.padEnd(12)} - ${command}`);
  });
  console.log('\n💡 Usage: node package-scripts.js <script-name>');
  console.log('🌟 Example: node package-scripts.js dev');
  process.exit(0);
}

runScript(scriptName, scriptArgs);