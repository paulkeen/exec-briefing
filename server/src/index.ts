import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { config, hasAnthropicKey } from './config.js';
import './db.js';
import { refreshAll, seedAlertsIfEmpty, seedFromOpmlIfEmpty } from './feeds.js';
import { adminRouter } from './routes/admin.js';
import { articlesRouter } from './routes/articles.js';
import { briefingRouter } from './routes/briefing.js';
import { feedsRouter } from './routes/feeds.js';

// Some corporate networks re-sign TLS with a CA that Node does not trust, which
// makes every feed fetch fail. Opt-in escape hatch, loudly announced.
if (config.allowInsecureTls) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  console.warn(
    '[tls] ALLOW_INSECURE_TLS=true — certificate verification is OFF for this process.',
  );
}

const app = express();
// No CORS by design: in dev the Vite server proxies /api here, and in production
// this process serves the built UI too — always same-origin.
app.use(express.json({ limit: '4mb' }));

app.get('/api/health', (_req, res) =>
  res.json({ ok: true, aiEnabled: hasAnthropicKey() }),
);

app.use('/api/feeds', feedsRouter);
app.use('/api/articles', articlesRouter);
app.use('/api/admin', adminRouter);
app.use('/api/briefing', briefingRouter);

// In production serve the built web UI from the same origin, so the whole app
// runs on a single port. In dev this directory doesn't exist and Vite serves
// the UI instead.
const webDist = config.webDistPath;
const servingWeb = fs.existsSync(path.join(webDist, 'index.html'));
if (servingWeb) {
  app.use(express.static(webDist));
  // SPA fallback: any non-API GET returns index.html.
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(webDist, 'index.html'));
    }
    next();
  });
}

async function bootstrap() {
  seedFromOpmlIfEmpty();
  seedAlertsIfEmpty();

  app.listen(config.port, () => {
    console.log(`\n  Executive Briefing API on http://localhost:${config.port}`);
    console.log(`  Model: ${config.anthropicModel}`);
    console.log(
      `  Briefing pane: ${hasAnthropicKey() ? 'enabled' : 'disabled (set ANTHROPIC_API_KEY)'}`,
    );
    console.log(
      `  Web UI: ${servingWeb ? `served at http://localhost:${config.port}` : 'via Vite dev server'}\n`,
    );
  });

  // Initial fetch in the background so the server is responsive immediately.
  console.log('[feeds] Starting initial refresh...');
  refreshAll()
    .then(() => console.log('[feeds] Initial refresh complete.'))
    .catch((err) => console.error('[feeds] Initial refresh failed:', err));

  // Periodic background refresh.
  setInterval(() => {
    console.log('[feeds] Scheduled refresh...');
    refreshAll().catch((err) =>
      console.error('[feeds] Scheduled refresh failed:', err),
    );
  }, config.refreshIntervalMs);
}

bootstrap();
