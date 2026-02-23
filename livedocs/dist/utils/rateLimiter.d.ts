/** Token bucket rate limiter with exponential backoff retry */
export declare class RateLimiter {
    private tokens;
    private readonly maxTokens;
    private readonly refillRate;
    private lastRefill;
    private queue;
    private processing;
    /**
     * @param maxCallsPerMinute Maximum number of API calls per minute
     */
    constructor(maxCallsPerMinute: number);
    /** Refills tokens based on elapsed time */
    private refill;
    /** Acquires a token, waiting if necessary */
    acquire(): Promise<void>;
    /** Processes the waiting queue */
    private processQueue;
    /**
     * Executes a function with rate limiting and exponential backoff retry.
     * @param fn The async function to execute
     * @param maxRetries Maximum number of retries on failure
     * @returns The result of the function
     */
    execute<T>(fn: () => Promise<T>, maxRetries?: number): Promise<T>;
    /** Returns the current number of available tokens */
    get availableTokens(): number;
    /** Returns the number of items waiting in the queue */
    get queueSize(): number;
}
//# sourceMappingURL=rateLimiter.d.ts.map