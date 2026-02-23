import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DocStore } from '../store/docStore.js';
import { DependencyGraph } from '../analyzer/dependencyGraph.js';
import { createDocsRoutes } from './routes/docsRoutes.js';
import { createSearchRoutes } from './routes/searchRoutes.js';
import { createGraphRoutes } from './routes/graphRoutes.js';
import { createAnalyticsRoutes } from './routes/analyticsRoutes.js';

/**
 * Creates and configures the Express application with all API routes
 * and static file serving for the dashboard.
 */
export function createApp(
  store: DocStore,
  depGraph: DependencyGraph,
  projectRoot: string
): express.Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // API routes
  app.use('/api/docs', createDocsRoutes(store, projectRoot));
  app.use('/api/search', createSearchRoutes(store));
  app.use('/api/graph', createGraphRoutes(depGraph, projectRoot));
  app.use('/api/analytics', createAnalyticsRoutes(store));

  // Serve the built dashboard
  const dashboardDir = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    '../../dist/dashboard'
  );
  app.use(express.static(dashboardDir));

  // SPA fallback
  app.get('*', (_req, res) => {
    res.sendFile(path.join(dashboardDir, 'index.html'));
  });

  return app;
}
