import { createHmac } from 'node:crypto';
import os from 'node:os';
import express from 'express';
import type { Config } from './config';
import type { VisitStore } from './db';

const VERSION = '1.0.0';

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function createApp(config: Config, store?: VisitStore) {
  const app = express();
  app.disable('x-powered-by');
  // Behind a reverse proxy on the same machine: trust its X-Forwarded-* headers.
  app.set('trust proxy', 'loopback, uniquelocal');
  const startedAt = Date.now();
  // Proves APP_SECRET is set and stable without revealing it.
  const fingerprint = createHmac('sha256', config.appSecret).update('deployment').digest('hex').slice(0, 12);

  app.use((req, res, next) => {
    const start = process.hrtime.bigint();
    res.on('finish', () => {
      const ms = Number(process.hrtime.bigint() - start) / 1e6;
      console.log(JSON.stringify({
        time: new Date().toISOString(), method: req.method, path: req.path,
        status: res.statusCode, ms: Math.round(ms), ip: req.ip, protocol: req.protocol,
      }));
    });
    next();
  });

  app.get('/health', async (_req, res) => {
    if (!store) {
      res.json({ status: 'ok', version: VERSION, database: 'not configured' });
      return;
    }
    try {
      await store.check();
      res.json({ status: 'ok', version: VERSION, database: 'connected' });
    } catch {
      res.status(503).json({ status: 'error', version: VERSION, database: 'unreachable' });
    }
  });

  app.get('/', async (req, res) => {
    let visits = 'database not configured';
    if (store) {
      try {
        visits = String(await store.recordVisit());
      } catch {
        visits = 'database unreachable';
      }
    }
    const rows: Array<[string, string]> = [
      ['Version', VERSION],
      ['Environment', config.appEnv],
      ['Server', os.hostname()],
      ['Uptime', `${Math.round((Date.now() - startedAt) / 1000)} s`],
      ['Served over', req.protocol.toUpperCase()],
      ['Your address', req.ip ?? 'unknown'],
      ['Visits', visits],
      ['Secret fingerprint', fingerprint],
    ];
    res.type('html').send(`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Assessment app</title>
<style>body{font-family:system-ui,sans-serif;max-width:40rem;margin:3rem auto;padding:0 1rem;color:#222}
table{border-collapse:collapse;width:100%}td{padding:.4rem .6rem;border-bottom:1px solid #ddd}td:first-child{color:#666;width:40%}</style>
</head><body><h1>The app is running</h1><table>
${rows.map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`).join('\n')}
</table></body></html>`);
  });

  return app;
}
