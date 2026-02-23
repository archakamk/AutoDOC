import { Router } from 'express';
/**
 * Creates API routes for full-text search across documentation.
 * Powered by SQLite FTS5.
 */
export function createSearchRoutes(store) {
    const router = Router();
    /** GET /api/search?q=<query>&limit=<n> — Search docs */
    router.get('/', (req, res) => {
        try {
            const query = req.query.q;
            if (!query || query.trim().length === 0) {
                return res.status(400).json({ error: 'Missing search query' });
            }
            const limit = parseInt(req.query.limit) || 20;
            const results = store.search(query, limit);
            res.json({ query, results, total: results.length });
        }
        catch (err) {
            // FTS5 can throw on malformed queries
            res.status(400).json({
                error: 'Search failed',
                message: err instanceof Error ? err.message : 'Invalid query',
            });
        }
    });
    return router;
}
//# sourceMappingURL=searchRoutes.js.map