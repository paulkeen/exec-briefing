import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Project root is two levels up from server/src.
const root = path.resolve(__dirname, '..', '..');

// Load the .env from the repo root explicitly. The server runs with its CWD at
// server/ (via `npm run dev --workspace server`), so the default dotenv lookup
// would miss the root .env — resolve it from `root` instead. Fall back to a
// CWD-relative .env if the root one isn't present.
dotenv.config({ path: path.resolve(root, '.env') });
dotenv.config();

function resolveFromRoot(p: string): string {
  return path.isAbsolute(p) ? p : path.resolve(root, p);
}

export const config = {
  root,
  port: Number(process.env.PORT ?? 4700),
  anthropicApiKey: process.env.ANTHROPIC_API_KEY ?? '',
  anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-opus-5',
  refreshIntervalMs:
    Number(process.env.REFRESH_INTERVAL_MINUTES ?? 20) * 60 * 1000,
  articleTtlMs: Number(process.env.ARTICLE_TTL_HOURS ?? 72) * 60 * 60 * 1000,
  databasePath: resolveFromRoot(process.env.DATABASE_PATH || './data/briefing.db'),
  opmlSeedPath: resolveFromRoot(
    process.env.OPML_SEED_PATH || './assets/Briefing_Feeds.opml',
  ),
  // When set (production), the server also serves the built web UI from this
  // directory so everything runs on one port.
  webDistPath: resolveFromRoot(process.env.WEB_DIST_PATH || './web/dist'),
  // Cap on how many articles we hand the model when the briefing scope is broad,
  // so we stay well inside the context window and keep responses fast. This is
  // the single knob that trades briefing breadth against cost and latency.
  maxContextArticles: 160,
  // Where the alert topics (Culture Amp, competitors, keywords) are seeded from
  // on first run. Alerts are Google News keyword searches, not subscriptions.
  alertSeedPath: resolveFromRoot(
    process.env.ALERT_SEED_PATH || './assets/Briefing_Alerts.json',
  ),
  // Escape hatch for corporate networks that intercept TLS with a CA Node
  // cannot read. Insecure by design — see env.example.
  allowInsecureTls: String(process.env.ALLOW_INSECURE_TLS).toLowerCase() === 'true',
} as const;

export const hasAnthropicKey = () => config.anthropicApiKey.trim().length > 0;
