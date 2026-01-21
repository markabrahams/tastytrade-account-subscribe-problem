/**
 * Test 1: Verbose test with observers added before starting
 * This mirrors the pattern used in the shakazulu codebase
 */

import TastytradeApi from '@tastytrade/api';
const TastytradeClient = (TastytradeApi as any).default || TastytradeApi;
import { getConfig, timeoutPromise, stopAccountStreamer, Config } from './shared.js';

async function runTest1(config: Config) {
    console.log('='.repeat(60));
    console.log('TEST 1: Verbose Test (Observers Added Before Start)');
    console.log('='.repeat(60));
    console.log(`Environment: ${config.environment}`);
    console.log(`Account ID: ${config.accountId}`);
    console.log(`Username: ${config.username}`);
    console.log('='.repeat(60));
    console.log();

    // Initialize client based on environment
    // version 6
    // const baseConfig = config.environment === 'sandbox' 
    //     ? TastytradeClient.SandboxConfig
    //     : TastytradeClient.ProdConfig;

    // version 5 
    let baseConfig;
    if ( config.environment === 'sandbox' ) {
        baseConfig = {
            baseUrl: 'https://api.cert.tastyworks.com',
            accountStreamerUrl: 'wss://streamer.cert.tastyworks.com'
        }
    } else {
        baseConfig = {
            baseUrl: 'https://api.tastyworks.com',
            accountStreamerUrl: 'wss://streamer.tastyworks.com'
        }
    }


    const tastyClient = new TastytradeClient(
        baseConfig.baseUrl,
        baseConfig.accountStreamerUrl
    );

    let accountStreamer: any = null;

    try {
        console.log('Step 1: Logging in...');
        const loginResponse = await tastyClient.sessionService.login(config.username, config.password);
        console.log('✓ Login successful');
        console.log(`  Session token: ${loginResponse['session-token'].substring(0, 20)}...`);
        console.log();

        // Get account streamer
        accountStreamer = tastyClient.accountStreamer;

        // Track if we've received any non-heartbeat messages
        let receivedNonHeartbeatMessage = false;

        // Add message observer to see what's happening
        accountStreamer.addMessageObserver((message: any) => {
            // Filter out heartbeat messages to reduce noise
            const messageStr = JSON.stringify(message);
            const isHeartbeat = messageStr.includes('"action":"heartbeat"') || 
                               messageStr.includes('"action": "heartbeat"') ||
                               (message as any)?.action === 'heartbeat';
            
            if (!isHeartbeat) {
                receivedNonHeartbeatMessage = true;
                console.log('📨 Streamer message:', JSON.stringify(message, null, 2));
            }
        });

        // Add state observer to track streamer state
        accountStreamer.addStreamerStateObserver((state: any) => {
            console.log(`🔄 Streamer state changed: ${state}`);
        });

        console.log('Step 2: Starting account streamer...');
        const startPromise = accountStreamer.start();
        await timeoutPromise(startPromise, 30000, 'accountStreamer.start()');
        console.log('✓ Account streamer started');
        console.log();

        // Wait a bit to ensure WebSocket is fully open
        console.log('Step 3: Waiting 500ms for WebSocket to stabilize...');
        await new Promise(resolve => setTimeout(resolve, 500));
        console.log('✓ Wait complete');
        console.log();

        console.log('Step 4: Subscribing to accounts...');
        console.log(`  Account ID: ${config.accountId}`);
        console.log('  ⚠️  This is where the hang occurs ~80% of the time in production');
        console.log();

        const subscribePromise = accountStreamer.subscribeToAccounts([config.accountId]);
        
        // Set a timeout to demonstrate the hang
        const timeoutMs = 30000; // 30 seconds
        console.log(`  Setting timeout of ${timeoutMs}ms to detect hangs...`);
        
        try {
            await timeoutPromise(subscribePromise, timeoutMs, 'subscribeToAccounts()');
            console.log('✓ Successfully subscribed to accounts');
            console.log();
        } catch (error: any) {
            if (error.message.includes('timeout')) {
                console.error('❌ ERROR: subscribeToAccounts() call timed out');
                console.error('   This demonstrates the hanging issue that occurs ~80% of the time in production');
                console.error();
                console.error('The call never returned, indicating a hang in the tastytrade SDK.');
                throw error;
            } else {
                throw error;
            }
        }

        // If we get here, the subscription worked
        console.log('Step 5: Observing streamer messages for 3 seconds...');
        console.log('  (Heartbeat messages are filtered out to reduce noise)');
        await new Promise(resolve => setTimeout(resolve, 3000));
        
        if (receivedNonHeartbeatMessage) {
            console.log('✓ Received non-heartbeat messages from streamer');
        } else {
            console.log('✓ Observation period complete (only heartbeat messages received)');
        }
        console.log();

        console.log('Step 6: Stopping account streamer...');
        await stopAccountStreamer(accountStreamer);
        console.log('✓ Streamer stopped');
        console.log();

        console.log('✅ Test 1 completed successfully (this happens ~20% of the time in production)');
        console.log();

    } catch (error: any) {
        console.error('❌ Test 1 Error occurred:');
        console.error('   Message:', error.message);
        console.error('   Stack:', error.stack);
        
        // Try to stop streamer even on error
        if (accountStreamer) {
            try {
                await stopAccountStreamer(accountStreamer);
            } catch (e) {
                // Ignore cleanup errors
            }
        }
        
        throw error;
    }
}

async function main() {
    const config = getConfig();
    
    try {
        await runTest1(config);
        console.log('='.repeat(60));
        console.log('TEST 1: ✅ PASSED');
        console.log('='.repeat(60));
        process.exit(0);
    } catch (error: any) {
        console.log();
        console.log('='.repeat(60));
        console.log('TEST 1: ❌ FAILED');
        console.log('='.repeat(60));
        process.exit(1);
    }
}

main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});
