import type { Server } from 'node:http';
/**
 * WebSocket server that pushes real-time documentation updates to connected dashboard clients.
 */
export declare class WebSocketServer {
    private wss;
    private clients;
    constructor(server: Server);
    /** Broadcasts a message to all connected clients */
    broadcast(data: Record<string, unknown>): void;
    /** Returns the number of connected clients */
    get clientCount(): number;
    /** Closes the WebSocket server */
    close(): void;
}
//# sourceMappingURL=websocket.d.ts.map