import { Router } from 'express';
import path from 'node:path';
/**
 * Creates API routes for the dependency graph visualization.
 * Returns D3-compatible graph data and node details.
 */
export function createGraphRoutes(depGraph, projectRoot) {
    const router = Router();
    /** GET /api/graph — Full dependency graph in D3 format */
    router.get('/', (_req, res) => {
        try {
            const d3Data = depGraph.toD3Data();
            // Convert absolute paths to relative
            const nodes = d3Data.nodes.map((n) => ({
                id: path.relative(projectRoot, n.id),
            }));
            const links = d3Data.links.map((l) => ({
                source: path.relative(projectRoot, l.source),
                target: path.relative(projectRoot, l.target),
                type: l.type,
            }));
            res.json({ nodes, links });
        }
        catch (err) {
            res.status(500).json({ error: 'Failed to load dependency graph' });
        }
    });
    /** GET /api/graph/node?path=<relPath> — Dependencies for a specific file */
    router.get('/node', (req, res) => {
        try {
            const filePath = req.query.path;
            if (!filePath) {
                return res.status(400).json({ error: 'Missing path parameter' });
            }
            const absPath = path.resolve(projectRoot, filePath);
            const dependsOn = depGraph.getDependencies(absPath).map((d) => path.relative(projectRoot, d));
            const dependedBy = depGraph.getDependents(absPath).map((d) => path.relative(projectRoot, d));
            const transitive = [...depGraph.getTransitiveDependents(absPath)].map((d) => path.relative(projectRoot, d));
            res.json({ path: filePath, dependsOn, dependedBy, transitiveImpact: transitive });
        }
        catch (err) {
            res.status(500).json({ error: 'Failed to load node details' });
        }
    });
    return router;
}
//# sourceMappingURL=graphRoutes.js.map