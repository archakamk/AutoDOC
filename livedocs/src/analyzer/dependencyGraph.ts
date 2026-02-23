/** An edge in the dependency graph */
export interface DependencyEdge {
  source: string;
  target: string;
  relationship: string; // 'imports', 'exports', 'extends', etc.
}

/** A node in the dependency graph with its connections */
export interface GraphNode {
  path: string;
  dependsOn: Set<string>;   // files this node imports from
  dependedBy: Set<string>;  // files that import this node
}

/**
 * Directed graph tracking import/export relationships between files.
 * Nodes are file paths, edges represent dependencies.
 */
export class DependencyGraph {
  private nodes: Map<string, GraphNode> = new Map();
  private edges: DependencyEdge[] = [];

  /** Adds or updates a file in the graph with its import relationships */
  addFile(filePath: string, imports: Array<{ source: string; specifiers: string[] }>): void {
    // Ensure node exists
    if (!this.nodes.has(filePath)) {
      this.nodes.set(filePath, {
        path: filePath,
        dependsOn: new Set(),
        dependedBy: new Set(),
      });
    }

    const node = this.nodes.get(filePath)!;

    // Clear old outgoing edges
    for (const dep of node.dependsOn) {
      const depNode = this.nodes.get(dep);
      if (depNode) depNode.dependedBy.delete(filePath);
    }
    node.dependsOn.clear();

    // Remove old edges from this file
    this.edges = this.edges.filter((e) => e.source !== filePath);

    // Add new edges
    for (const imp of imports) {
      const resolvedTarget = imp.source; // Already resolved by caller
      node.dependsOn.add(resolvedTarget);

      // Ensure target node exists
      if (!this.nodes.has(resolvedTarget)) {
        this.nodes.set(resolvedTarget, {
          path: resolvedTarget,
          dependsOn: new Set(),
          dependedBy: new Set(),
        });
      }
      this.nodes.get(resolvedTarget)!.dependedBy.add(filePath);

      this.edges.push({
        source: filePath,
        target: resolvedTarget,
        relationship: 'imports',
      });
    }
  }

  /** Removes a file and all its edges from the graph */
  removeFile(filePath: string): void {
    const node = this.nodes.get(filePath);
    if (!node) return;

    // Remove this file from all dependedBy sets
    for (const dep of node.dependsOn) {
      const depNode = this.nodes.get(dep);
      if (depNode) depNode.dependedBy.delete(filePath);
    }

    // Remove this file from all dependsOn sets
    for (const dep of node.dependedBy) {
      const depNode = this.nodes.get(dep);
      if (depNode) depNode.dependsOn.delete(filePath);
    }

    this.nodes.delete(filePath);
    this.edges = this.edges.filter((e) => e.source !== filePath && e.target !== filePath);
  }

  /** Gets all files that directly depend on the given file */
  getDependents(filePath: string): string[] {
    return [...(this.nodes.get(filePath)?.dependedBy ?? [])];
  }

  /** Gets all files that the given file depends on */
  getDependencies(filePath: string): string[] {
    return [...(this.nodes.get(filePath)?.dependsOn ?? [])];
  }

  /** Gets all files transitively affected by a change in the given file */
  getTransitiveDependents(filePath: string, maxDepth = 3): Set<string> {
    const visited = new Set<string>();
    const queue: Array<{ path: string; depth: number }> = [{ path: filePath, depth: 0 }];

    while (queue.length > 0) {
      const { path, depth } = queue.shift()!;
      if (visited.has(path) || depth > maxDepth) continue;
      visited.add(path);

      const dependents = this.getDependents(path);
      for (const dep of dependents) {
        if (!visited.has(dep)) {
          queue.push({ path: dep, depth: depth + 1 });
        }
      }
    }

    visited.delete(filePath); // Don't include the source file
    return visited;
  }

  /** Returns all edges in the graph */
  getAllEdges(): DependencyEdge[] {
    return [...this.edges];
  }

  /** Returns all nodes in the graph */
  getAllNodes(): string[] {
    return [...this.nodes.keys()];
  }

  /** Returns the node data for a file */
  getNode(filePath: string): GraphNode | undefined {
    return this.nodes.get(filePath);
  }

  /** Loads the graph from stored edges */
  loadFromEdges(edges: DependencyEdge[]): void {
    this.nodes.clear();
    this.edges = [];

    for (const edge of edges) {
      if (!this.nodes.has(edge.source)) {
        this.nodes.set(edge.source, {
          path: edge.source,
          dependsOn: new Set(),
          dependedBy: new Set(),
        });
      }
      if (!this.nodes.has(edge.target)) {
        this.nodes.set(edge.target, {
          path: edge.target,
          dependsOn: new Set(),
          dependedBy: new Set(),
        });
      }

      this.nodes.get(edge.source)!.dependsOn.add(edge.target);
      this.nodes.get(edge.target)!.dependedBy.add(edge.source);
      this.edges.push(edge);
    }
  }

  /** Number of nodes in the graph */
  get nodeCount(): number {
    return this.nodes.size;
  }

  /** Number of edges in the graph */
  get edgeCount(): number {
    return this.edges.length;
  }

  /** Returns graph data suitable for D3 visualization */
  toD3Data(): { nodes: Array<{ id: string }>; links: Array<{ source: string; target: string; type: string }> } {
    return {
      nodes: [...this.nodes.keys()].map((id) => ({ id })),
      links: this.edges.map((e) => ({ source: e.source, target: e.target, type: e.relationship })),
    };
  }
}
