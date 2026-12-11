import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import pitchDialogueHandler from './api/pitch-dialogue.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

// API endpoint for dynamic pitch dialogue
app.all('/api/pitch-dialogue', pitchDialogueHandler);

// Prevent serving server-side or config files directly
const BLOCKED_PREFIXES = ['/api/', '/node_modules/', '/dist/', '/scripts/', '/.'];
const BLOCKED_FILES = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/bun.lock',
  '/metadata.json',
  '/vercel.json',
]);

app.use((req, res, next) => {
  if (
    BLOCKED_FILES.has(req.path) ||
    BLOCKED_PREFIXES.some((prefix) => req.path.startsWith(prefix))
  ) {
    return res.status(404).end();
  }
  next();
});

// Serve static frontend files from root
app.use(express.static(__dirname));

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

if (!process.env.VERCEL) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

export default app;
