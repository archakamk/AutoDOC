import { createLogger } from './logger.js';
const log = createLogger('rate-limiter');
/** Token bucket rate limiter with exponential backoff retry */
export class RateLimiter {
    tokens;
    maxTokens;
    refillRate; // tokens per ms
    lastRefill;
    queue = [];
    processing = false;
    /**
     * @param maxCallsPerMinute Maximum number of API calls per minute
     */
    constructor(maxCallsPerMinute) {
        this.maxTokens = maxCallsPerMinute;
        this.tokens = maxCallsPerMinute;
        this.refillRate = maxCallsPerMinute / 60000; // per ms
        this.lastRefill = Date.now();
    }
    /** Refills tokens based on elapsed time */
    refill() {
        const now = Date.now();
        const elapsed = now - this.lastRefill;
        this.tokens = Math.min(this.maxTokens, this.tokens + elapsed * this.refillRate);
        this.lastRefill = now;
    }
    /** Acquires a token, waiting if necessary */
    async acquire() {
        this.refill();
        if (this.tokens >= 1) {
            this.tokens -= 1;
            return;
        }
        // Wait in queue
        return new Promise((resolve, reject) => {
            this.queue.push({ resolve, reject });
            this.processQueue();
        });
    }
    /** Processes the waiting queue */
    async processQueue() {
        if (this.processing)
            return;
        this.processing = true;
        while (this.queue.length > 0) {
            this.refill();
            if (this.tokens >= 1) {
                this.tokens -= 1;
                const item = this.queue.shift();
                item.resolve();
            }
            else {
                // Wait until a token is available
                const waitMs = Math.ceil((1 - this.tokens) / this.refillRate);
                log.debug(`Rate limited, waiting ${waitMs}ms`, { queueSize: this.queue.length });
                await sleep(waitMs);
            }
        }
        this.processing = false;
    }
    /**
     * Executes a function with rate limiting and exponential backoff retry.
     * @param fn The async function to execute
     * @param maxRetries Maximum number of retries on failure
     * @returns The result of the function
     */
    async execute(fn, maxRetries = 3) {
        await this.acquire();
        let lastError;
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                return await fn();
            }
            catch (err) {
                lastError = err instanceof Error ? err : new Error(String(err));
                // Check for rate limit errors (429)
                const isRateLimit = lastError.message.includes('429') || lastError.message.includes('rate_limit');
                if (attempt < maxRetries) {
                    const backoffMs = isRateLimit
                        ? Math.min(60000, 1000 * Math.pow(2, attempt + 2)) // Longer backoff for 429
                        : Math.min(30000, 1000 * Math.pow(2, attempt));
                    log.warn(`Retry ${attempt + 1}/${maxRetries} after ${backoffMs}ms`, {
                        error: lastError.message,
                    });
                    await sleep(backoffMs);
                    if (isRateLimit) {
                        await this.acquire(); // Re-acquire token
                    }
                }
            }
        }
        throw lastError;
    }
    /** Returns the current number of available tokens */
    get availableTokens() {
        this.refill();
        return Math.floor(this.tokens);
    }
    /** Returns the number of items waiting in the queue */
    get queueSize() {
        return this.queue.length;
    }
}
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
//# sourceMappingURL=rateLimiter.js.map