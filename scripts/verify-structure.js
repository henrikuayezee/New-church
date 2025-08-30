#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔍 Verifying Next.js App Directory Structure\n');

const requiredFiles = [
  'app/layout.tsx',
  'app/page.tsx', 
  'app/globals.css',
  'package.json',
  'next.config.ts'
];

const requiredDirs = [
  'app',
  'app/api',
  'app/dashboard',
  'components',
  'lib'
];

let allGood = true;

console.log('📁 Checking required directories:');
requiredDirs.forEach(dir => {
  if (fs.existsSync(dir)) {
    console.log(`  ✅ ${dir}`);
  } else {
    console.log(`  ❌ ${dir} (MISSING)`);
    allGood = false;
  }
});

console.log('\n📄 Checking required files:');
requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`  ✅ ${file}`);
  } else {
    console.log(`  ❌ ${file} (MISSING)`);
    allGood = false;
  }
});

console.log('\n🔍 Checking package.json scripts:');
const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const requiredScripts = ['dev', 'build', 'start'];
requiredScripts.forEach(script => {
  if (packageJson.scripts[script]) {
    console.log(`  ✅ ${script}: ${packageJson.scripts[script]}`);
  } else {
    console.log(`  ❌ ${script} (MISSING)`);
    allGood = false;
  }
});

console.log('\n🔧 Checking Next.js config:');
if (fs.existsSync('next.config.ts')) {
  console.log('  ✅ next.config.ts exists');
} else if (fs.existsSync('next.config.js')) {
  console.log('  ✅ next.config.js exists');
} else {
  console.log('  ❌ No Next.js config found');
  allGood = false;
}

console.log('\n📦 App directory contents:');
if (fs.existsSync('app')) {
  const appContents = fs.readdirSync('app');
  appContents.forEach(item => {
    const itemPath = path.join('app', item);
    const isDir = fs.statSync(itemPath).isDirectory();
    console.log(`  ${isDir ? '📁' : '📄'} app/${item}`);
  });
} else {
  console.log('  ❌ app directory does not exist!');
  allGood = false;
}

console.log('\n' + '='.repeat(50));

if (allGood) {
  console.log('✅ Structure looks good! Should work with Vercel deployment.');
  console.log('\nIf deployment still fails, check:');
  console.log('1. GitHub repository has same structure');
  console.log('2. Vercel project root directory setting');
  console.log('3. All files are committed to git');
} else {
  console.log('❌ Structure issues found! Fix the missing items above.');
  process.exit(1);
}

console.log('\n' + '='.repeat(50));