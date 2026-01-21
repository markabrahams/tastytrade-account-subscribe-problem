/**
 * Shared utilities and types for the tastytrade MRE tests
 */

import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

export interface Config {
    username: string;
    password: string;
    accountId: string;
    environment: 'production' | 'sandbox';
}

export function getConfig(): Config {
    const username = process.env.TASTYTRADE_USERNAME;
    const password = process.env.TASTYTRADE_PASSWORD;
    const accountId = process.env.TASTYTRADE_ACCOUNT_ID;
    const environment = (process.env.TASTYTRADE_ENVIRONMENT || 'production') as 'production' | 'sandbox';

    if (!username || !password || !accountId) {
        throw new Error('Missing required environment variables: TASTYTRADE_USERNAME, TASTYTRADE_PASSWORD, TASTYTRADE_ACCOUNT_ID');
    }

    return { username, password, accountId, environment };
}

/**
 * Creates a timeout promise that rejects after the specified duration
 */
export function timeoutPromise<T>(promise: Promise<T>, timeoutMs: number, message: string): Promise<T> {
    return Promise.race([
        promise,
        new Promise<T>((_, reject) => {
            setTimeout(() => {
                reject(new Error(`${message} (timeout after ${timeoutMs}ms)`));
            }, timeoutMs);
        })
    ]);
}

export function getBaseUrl(environment: 'production' | 'sandbox'): string {
    return environment === 'sandbox' 
        ? 'https://api.cert.tastyworks.com'
        : 'https://api.tastyworks.com';
}

export function getStreamerUrl(environment: 'production' | 'sandbox'): string {
    return environment === 'sandbox'
        ? 'wss://streamer.cert.tastyworks.com'
        : 'wss://streamer.tastyworks.com';
}

/**
 * Attempts to stop/disconnect the account streamer gracefully
 */
export async function stopAccountStreamer(accountStreamer: any): Promise<void> {
    try {
        // Try different methods that might exist to stop the streamer
        if (typeof accountStreamer.stop === 'function') {
            await accountStreamer.stop();
        } else if (typeof accountStreamer.disconnect === 'function') {
            await accountStreamer.disconnect();
        } else if (typeof accountStreamer.close === 'function') {
            await accountStreamer.close();
        } else if (typeof (accountStreamer as any).ws?.close === 'function') {
            (accountStreamer as any).ws.close();
        } else if (typeof (accountStreamer as any).websocket?.close === 'function') {
            (accountStreamer as any).websocket.close();
        } else {
            // If no explicit stop method, try to find and close the underlying WebSocket
            const streamerAny = accountStreamer as any;
            for (const key in streamerAny) {
                if (streamerAny[key] && typeof streamerAny[key].close === 'function') {
                    try {
                        streamerAny[key].close();
                        break;
                    } catch (e) {
                        // Ignore errors
                    }
                }
            }
        }
    } catch (e) {
        // Ignore cleanup errors - we're just trying to stop the streamer
        console.log('  Note: Could not gracefully stop streamer (this is okay)');
    }
}
