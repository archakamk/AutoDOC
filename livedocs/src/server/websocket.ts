import { WebSocket, WebSocketServer as WSServer } from 'ws';
import type { Server } from 'node:http';
import { createLogger } from '../utils/logger.js';

const log = createLogger('websocket');

/**
 * WebSocket server that pushes real-time documentation updates to connected dashboard clients.
 */
export class WebSocketServer {
  private wss: WSServer;
  private clients: Set<WebSocket> = new Set();

  constructor(server: Server) {
    this.wss = new WSServer({ server, path: '/ws' });

    this.wss.on('connection', (ws) => {
      this.clients.add(ws);
      log.debug('Client connected', { clients: this.clients.size });

      // Send initial status
      ws.send(
        JSON.stringify({
          type: 'connected',
          timestamp: new Date().toISOString(),
        })
      );

      ws.on('close', () => {
        this.clients.delete(ws);
        log.debug('Client disconnected', { clients: this.clients.size });
      });

      ws.on('error', (err) => {
        log.error('WebSocket client error', { error: String(err) });
        this.clients.delete(ws);
      });
    });

    this.wss.on('error', (err) => {
      log.error('WebSocket server error', { error: String(err) });
    });

    log.info('WebSocket server started');
  }

  /** Broadcasts a message to all connected clients */
  broadcast(data: Record<string, unknown>): void {
    const message = JSON.stringify(data);
    let sent = 0;

    for (const client of this.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
        sent++;
      }
    }

    log.debug(`Broadcast sent to ${sent} clients`);
  }

  /** Returns the number of connected clients */
  get clientCount(): number {
    return this.clients.size;
  }

  /** Closes the WebSocket server */
  close(): void {
    for (const client of this.clients) {
      client.close();
    }
    this.clients.clear();
    this.wss.close();
    log.info('WebSocket server closed');
  }
}
