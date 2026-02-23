import { Router } from 'express';
import { DocStore } from '../../store/docStore.js';

/**
 * Creates API routes for documentation analytics and coverage stats.
 */
export function createAnalyticsRoutes(store: DocStore): Router {
  const router = Router();

  /** GET /api/analytics/stats — Overall project statistics */
  router.get('/stats', (_req, res) => {
    try {
      const stats = store.getStats();
      const tokenStats = store.getTokenStats();
      res.json({ ...stats, ...tokenStats });
    } catch (err) {
      res.status(500).json({ error: 'Failed to load stats' });
    }
  });

  /** GET /api/analytics/coverage — Per-file coverage data */
  router.get('/coverage', (_req, res) => {
    try {
      const coverage = store.getCoverageData();
      res.json(coverage);
    } catch (err) {
      res.status(500).json({ error: 'Failed to load coverage data' });
    }
  });

  /** GET /api/analytics/tokens — Token usage breakdown */
  router.get('/tokens', (_req, res) => {
    try {
      const stats = store.getTokenStats();
      res.json(stats);
    } catch (err) {
      res.status(500).json({ error: 'Failed to load token stats' });
    }
  });

  return router;
}
