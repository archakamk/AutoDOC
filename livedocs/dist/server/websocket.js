import { WebSocket, WebSocketServer as WSServer } from 'ws';
import { createLogger } from '../utils/logger.js';
const log = createLogger('websocket');
/**
 * WebSocket server that pushes real-time documentation updates to connected dashboard clients.
 */
export class WebSocketServer {
    wss;
    clients = new Set();
    constructor(server) {
        this.wss = new WSServer({ server, path: '/ws' });
        this.wss.on('connection', (ws) => {
            this.clients.add(ws);
            log.debug('Client connected', { clients: this.clients.size });
            // Send initial status
            ws.send(JSON.stringify({
                type: 'connected',
                timestamp: new Date().toISOString(),
            }));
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
    broadcast(data) {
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
    get clientCount() {
        return this.clients.size;
    }
    /** Closes the WebSocket server */
    close() {
        for (const client of this.clients) {
            client.close();
        }
        this.clients.clear();
        this.wss.close();
        log.info('WebSocket server closed');
    }
}
//# sourceMappingURL=websocket.js.map