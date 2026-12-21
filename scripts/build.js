import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

// 1. Validate core JS entrypoints & render modules
const renderFiles = fs
  .readdirSync(path.join(rootDir, 'src', 'render'))
  .filter((f) => f.endsWith('.js'))
  .map((f) => path.join('src', 'render', f));

for (const relPath of ['server.js', 'api/pitch-dialogue.js', 'src/main.js', ...renderFiles]) {
  execFileSync(process.execPath, ['--check', path.join(rootDir, relPath)], {
    stdio: 'inherit',
  });
}

// 2. Build clean static output in dist/ for Vercel & static hosts
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

const STATIC_ENTRIES = ['index.html', 'style.css', 'GameState.js', 'css', 'src'];

for (const entry of STATIC_ENTRIES) {
  const srcPath = path.join(rootDir, entry);
  if (!fs.existsSync(srcPath)) continue;
  const destPath = path.join(distDir, entry);
  fs.cpSync(srcPath, destPath, { recursive: true });
}

console.log('Build complete: static files emitted to dist/');
