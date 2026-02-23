import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { useGraph } from '../hooks/useDocs';

interface DependencyGraphProps {
  highlightFile: string | null;
  onSelectFile: (path: string) => void;
}

interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
}

interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  type: string;
}

export default function DependencyGraph({ highlightFile, onSelectFile }: DependencyGraphProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const { graph, loading } = useGraph();
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  useEffect(() => {
    if (!graph || !svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = svgRef.current.clientWidth;
    const height = svgRef.current.clientHeight;

    // Build D3 simulation
    const nodes: GraphNode[] = graph.nodes.map((n) => ({ ...n }));
    const links: GraphLink[] = graph.links.map((l) => ({ ...l }));

    const simulation = d3
      .forceSimulation(nodes)
      .force('link', d3.forceLink<GraphNode, GraphLink>(links).id((d) => d.id).distance(80))
      .force('charge', d3.forceManyBody().strength(-200))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(20));

    // Zoom behavior
    const g = svg.append('g');
    svg.call(
      d3.zoom<SVGSVGElement, unknown>()
        .scaleExtent([0.1, 4])
        .on('zoom', (event) => {
          g.attr('transform', event.transform);
        }) as any
    );

    // Arrow marker
    svg.append('defs').append('marker')
      .attr('id', 'arrowhead')
      .attr('viewBox', '0 -5 10 10')
      .attr('refX', 20)
      .attr('refY', 0)
      .attr('markerWidth', 6)
      .attr('markerHeight', 6)
      .attr('orient', 'auto')
      .append('path')
      .attr('d', 'M0,-5L10,0L0,5')
      .attr('fill', '#475569');

    // Links
    const link = g.append('g')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', '#334155')
      .attr('stroke-width', 1)
      .attr('marker-end', 'url(#arrowhead)');

    // Node groups
    const node = g.append('g')
      .selectAll<SVGGElement, GraphNode>('g')
      .data(nodes)
      .join('g')
      .call(
        d3.drag<SVGGElement, GraphNode>()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on('drag', (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          })
      )
      .on('click', (_event, d) => {
        onSelectFile(d.id);
      })
      .on('mouseenter', (_event, d) => {
        setHoveredNode(d.id);
      })
      .on('mouseleave', () => {
        setHoveredNode(null);
      });

    // Node circles
    node.append('circle')
      .attr('r', 8)
      .attr('fill', (d) => {
        if (d.id === highlightFile) return '#6366f1';
        return '#475569';
      })
      .attr('stroke', (d) => {
        if (d.id === highlightFile) return '#818cf8';
        return '#64748b';
      })
      .attr('stroke-width', 1.5)
      .attr('class', 'cursor-pointer transition-colors');

    // Node labels
    node.append('text')
      .text((d) => getFileName(d.id))
      .attr('dx', 12)
      .attr('dy', 4)
      .attr('fill', '#94a3b8')
      .attr('font-size', '10px')
      .attr('font-family', 'monospace');

    // Update positions on tick
    simulation.on('tick', () => {
      link
        .attr('x1', (d: any) => d.source.x)
        .attr('y1', (d: any) => d.source.y)
        .attr('x2', (d: any) => d.target.x)
        .attr('y2', (d: any) => d.target.y);

      node.attr('transform', (d) => `translate(${d.x},${d.y})`);
    });

    return () => {
      simulation.stop();
    };
  }, [graph, highlightFile, onSelectFile]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-surface-500">
        Loading dependency graph...
      </div>
    );
  }

  if (!graph || graph.nodes.length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-surface-500">
        No dependency data available. Run <code className="text-accent">livedocs init</code> first.
      </div>
    );
  }

  return (
    <div className="relative h-full">
      <svg ref={svgRef} className="w-full h-full bg-surface-950" />

      {/* Legend */}
      <div className="absolute top-4 left-4 bg-surface-900/90 border border-surface-700 rounded-lg p-3 text-xs text-surface-400">
        <div className="font-medium text-surface-200 mb-2">Dependency Graph</div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-accent inline-block" />
            Selected file
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-surface-600 inline-block" />
            Other files
          </div>
          <div className="flex items-center gap-2">
            <span className="w-6 h-px bg-surface-500 inline-block" />
            Import relationship
          </div>
        </div>
        <div className="mt-2 text-surface-500">
          Drag to move nodes. Scroll to zoom. Click to view docs.
        </div>
      </div>

      {/* Hover info */}
      {hoveredNode && (
        <div className="absolute top-4 right-4 bg-surface-900/90 border border-surface-700 rounded-lg p-3 text-xs">
          <div className="font-mono text-surface-200">{hoveredNode}</div>
        </div>
      )}
    </div>
  );
}

function getFileName(path: string): string {
  const parts = path.split('/');
  return parts[parts.length - 1] || path;
}
