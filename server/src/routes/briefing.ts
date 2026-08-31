import Anthropic from '@anthropic-ai/sdk';
import { Router } from 'express';
import {
  ARTICLE_PRESETS,
  SCOPE_PRESETS,
  SYSTEM_PROMPT,
  buildArticleContext,
  buildDigest,
  scopeLabel,
} from '../briefing.js';
import { config, hasAnthropicKey } from '../config.js';
import { deleteBriefing, listBriefings, saveBriefing } from '../history.js';
import { getArticle, getFeed, listArticles } from '../feeds.js';
import type { BriefingMessage, BriefingScope } from '../types.js';

export const briefingRouter = Router();

const client = hasAnthropicKey()
  ? new Anthropic({ apiKey: config.anthropicApiKey })
  : null;

// Report whether the pane is usable so the client can show a helpful message
// instead of failing requests, and hand it the prompt presets.
briefingRouter.get('/status', (_req, res) => {
  res.json({
    enabled: !!client,
    model: config.anthropicModel,
    presets: { scope: SCOPE_PRESETS, article: ARTICLE_PRESETS },
  });
});

// --- Saved briefings ------------------------------------------------------

briefingRouter.get('/saved', (_req, res) => {
  res.json({ briefings: listBriefings() });
});

briefingRouter.post('/saved', (req, res) => {
  const { title, scopeLabel: label, prompt, body, sources } = req.body ?? {};
  if (typeof body !== 'string' || !body.trim()) {
    return res.status(400).json({ error: 'body is required' });
  }
  const briefing = saveBriefing({
    title: typeof title === 'string' && title.trim() ? title : 'Briefing',
    scopeLabel: typeof label === 'string' ? label : '',
    prompt: typeof prompt === 'string' ? prompt : '',
    body,
    model: config.anthropicModel,
    sources: Array.isArray(sources) ? sources.filter((s) => typeof s === 'string') : [],
  });
  res.json({ briefing });
});

briefingRouter.delete('/saved/:id', (req, res) => {
  deleteBriefing(req.params.id);
  res.json({ ok: true });
});

// --- The briefing itself --------------------------------------------------

// Assemble the context the model reasons over: the full text for one article,
// a capped digest for anything broader. Also returns the source titles so a
// saved briefing records what it was built from.
function buildContext(scope: BriefingScope): {
  label: string;
  text: string;
  sources: string[];
} {
  if (scope.type === 'article') {
    const article = getArticle(scope.articleId);
    if (!article) {
      return {
        label: 'a missing article',
        text: 'The selected article is no longer in the cache. Say so.',
        sources: [],
      };
    }
    return {
      label: scopeLabel(scope, { articleTitle: article.title }),
      text: buildArticleContext(article),
      sources: [article.title],
    };
  }

  const articles = listArticles({
    feedId: scope.type === 'feed' ? scope.feedId : undefined,
    category: scope.type === 'category' ? scope.category : undefined,
    unreadOnly: true,
    limit: config.maxContextArticles,
  });
  const label = scopeLabel(scope, {
    feedTitle: scope.type === 'feed' ? getFeed(scope.feedId)?.title : undefined,
  });
  return {
    label,
    text: buildDigest(articles, label, config.maxContextArticles),
    sources: articles.map((a) => a.title),
  };
}

briefingRouter.post('/', async (req, res) => {
  if (!client) {
    return res.status(503).json({
      error:
        'The briefing pane is not configured. Set ANTHROPIC_API_KEY in .env and restart the server.',
    });
  }

  const scope = req.body?.scope as BriefingScope | undefined;
  const messages = (req.body?.messages as BriefingMessage[] | undefined) ?? [];
  if (!scope || messages.length === 0) {
    return res.status(400).json({ error: 'scope and messages are required' });
  }

  const context = buildContext(scope);

  // Server-Sent Events back to the browser.
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  const send = (obj: unknown) => res.write(`data: ${JSON.stringify(obj)}\n\n`);
  send({ type: 'meta', scopeLabel: context.label, sources: context.sources });

  try {
    const stream = client.messages.stream({
      model: config.anthropicModel,
      max_tokens: 4096,
      system: [
        { type: 'text', text: SYSTEM_PROMPT },
        {
          // The context block is the largest, most reusable part of the prompt.
          // Caching it makes follow-up questions on the same view cheap — keep
          // anything volatile *after* this block or the cache never hits.
          type: 'text',
          text: `Current focus: ${context.label}.\n\n${context.text}`,
          cache_control: { type: 'ephemeral' },
        },
      ],
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
    });

    stream.on('text', (delta) => send({ type: 'delta', text: delta }));

    // Stop generating if the client disconnects mid-stream. Watch the response
    // (not the request): for a POST, `req`'s "close" fires as soon as the upload
    // body is received, which would abort immediately.
    res.on('close', () => {
      if (!res.writableEnded) stream.abort();
    });

    const final = await stream.finalMessage();
    send({ type: 'done', usage: final.usage });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    send({ type: 'error', error: message });
  } finally {
    res.end();
  }
});
