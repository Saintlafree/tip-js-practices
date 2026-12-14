import { Router } from 'express';

export function createHealthRouter({ store, releaseVersion = '0.0.0-local' } = {}) {
  const router = Router({ caseSensitive: true });

  router.get('/live', (req, res) => {
    res.json({ status: 'ok' });
  });

  router.get('/ready', async (req, res) => {
    try {
      await store.ping();
      res.json({ status: 'ready', version: releaseVersion });
    } catch {
      res.status(503).json({ status: 'not_ready', version: releaseVersion });
    }
  });

  router.get('/version', (req, res) => {
    res.json({ status: 'ok', version: releaseVersion });
  });

  return router;
}