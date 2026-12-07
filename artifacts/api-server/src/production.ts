import express, { type Express } from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';

// Only the built public directory is served; researcher files stay outside it.
export function serveProduction(app: Express, publicDir: string) {
  const root = path.resolve(publicDir);
  if (!existsSync(path.join(root, 'index.html'))) throw Error('Build the frontend before starting production');
  app.use('/api', (_req, res) => { res.status(404).json({ error: 'not_found' }); });
  app.use((_req, res, next) => {
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });
  app.use(express.static(root, { dotfiles: 'deny', index: false, maxAge: 0 }));
  app.get(['/', '/trial'], (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(path.join(root, 'index.html'));
  });
  app.use((_req, res) => { res.status(404).send('Not found'); });
}
