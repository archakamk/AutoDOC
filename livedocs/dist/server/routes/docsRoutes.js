import { Router } from 'express';
/**
 * Creates API routes for fetching documentation.
 * Provides endpoints for file tree, file docs, and changelog.
 */
export function createDocsRoutes(store, projectRoot) {
    const router = Router();
    /** GET /api/docs/tree — File tree with documentation status */
    router.get('/tree', (_req, res) => {
        try {
            const tree = store.getFileTree();
            const structured = buildTreeStructure(tree);
            res.json(structured);
        }
        catch (err) {
            res.status(500).json({ error: 'Failed to load file tree' });
        }
    });
    /** GET /api/docs/files — List all documented files */
    router.get('/files', (_req, res) => {
        try {
            const files = store.getAllFiles();
            res.json(files);
        }
        catch (err) {
            res.status(500).json({ error: 'Failed to load files' });
        }
    });
    /** GET /api/docs/file?path=<relPath> — Get all docs for a specific file */
    router.get('/file', (req, res) => {
        try {
            const filePath = req.query.path;
            if (!filePath) {
                return res.status(400).json({ error: 'Missing path parameter' });
            }
            const docs = store.getDocsByRelPath(filePath);
            const file = store.getAllFiles().find((f) => f.path === filePath);
            res.json({ file, docs });
        }
        catch (err) {
            res.status(500).json({ error: 'Failed to load file documentation' });
        }
    });
    /** GET /api/docs/changelog — Get recent changelog entries */
    router.get('/changelog', (req, res) => {
        try {
            const limit = parseInt(req.query.limit) || 50;
            const entries = store.getChangelog(limit);
            res.json(entries);
        }
        catch (err) {
            res.status(500).json({ error: 'Failed to load changelog' });
        }
    });
    return router;
}
function buildTreeStructure(files) {
    const root = {
        name: '',
        path: '',
        type: 'directory',
        children: [],
    };
    for (const file of files) {
        const parts = file.path.split('/');
        let current = root;
        for (let i = 0; i < parts.length; i++) {
            const part = parts[i];
            const isFile = i === parts.length - 1;
            const currentPath = parts.slice(0, i + 1).join('/');
            if (isFile) {
                current.children.push({
                    name: part,
                    path: currentPath,
                    type: 'file',
                    language: file.language,
                    hasDoc: !!file.hasDoc,
                });
            }
            else {
                let child = current.children.find((c) => c.name === part && c.type === 'directory');
                if (!child) {
                    child = {
                        name: part,
                        path: currentPath,
                        type: 'directory',
                        children: [],
                    };
                    current.children.push(child);
                }
                current = child;
            }
        }
    }
    // Calculate directory coverage
    function calcCoverage(node) {
        if (node.type === 'file')
            return node.hasDoc ? 100 : 0;
        if (!node.children || node.children.length === 0)
            return 0;
        const coverages = node.children.map(calcCoverage);
        node.docCoverage = coverages.reduce((a, b) => a + b, 0) / coverages.length;
        return node.docCoverage;
    }
    calcCoverage(root);
    return root.children ?? [];
}
//# sourceMappingURL=docsRoutes.js.map