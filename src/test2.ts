/**
 * Test 2: Following tastytrade example docs pattern exactly
 * This mirrors the pattern from the official tastytrade documentation
 * 
 * Note: This test will hang if subscribeToAccounts() hangs (no timeout handling)
 */

import TastytradeApi from '@tastytrade/api';
const TastytradeClient = (TastytradeApi as any).default || TastytradeApi;
import _ from 'lodash';
import { getConfig, getBaseUrl, getStreamerUrl } from './shared.js';

function handleStreamerMessage(json: any) {
    console.log('streamer message received: ', json);
}

function handleStreamerStateChange(streamerState: any) {
    console.log('streamer state changed: ', streamerState);
}

async function main() {
    const config = getConfig();
    const baseUrl = getBaseUrl(config.environment);
    const accountStreamerUrl = getStreamerUrl(config.environment);

    console.log('='.repeat(60));
    console.log('TEST 2: Example Docs Pattern (Exact Mirror)');
    console.log('='.repeat(60));
    console.log(`Environment: ${config.environment}`);
    console.log(`baseUrl: ${baseUrl}`);
    console.log(`accountStreamerUrl: ${accountStreamerUrl}`);
    console.log('='.repeat(60));
    console.log();

    console.log('Creating TastytradeClient...');
    const tastytradeClient = new TastytradeClient(baseUrl, accountStreamerUrl);
    console.log('✓ TastytradeClient created');
    console.log();

    console.log('Getting accountStreamer...');
    const accountStreamer = tastytradeClient.accountStreamer;
    console.log('✓ accountStreamer obtained');
    console.log();

    console.log('Logging in...');
    const loginResponse = await tastytradeClient.sessionService.login(config.username, config.password);
    console.log('✓ Login successful');
    console.log();

    console.log('Getting customer accounts...');
    const accounts = await tastytradeClient.accountsAndCustomersService.getCustomerAccounts();
    console.log(`✓ Retrieved ${accounts.length} account(s)`);
    console.log();

    console.log('Extracting account numbers...');
    const accountNumbers = _.map(accounts, account => _.get(account, 'account.account-number'));
    console.log(`✓ Account numbers: ${accountNumbers.join(', ')}`);
    console.log();

    console.log('Starting account streamer...');
    await accountStreamer.start();
    console.log('✓ Account streamer started');
    console.log();

    console.log('Subscribing to accounts...');
    console.log('  ⚠️  This is where the hang occurs ~80% of the time in production');
    console.log('  ⚠️  If it hangs, this process will hang indefinitely (no timeout)');
    console.log();
    await accountStreamer.subscribeToAccounts(accountNumbers);
    console.log('✓ Successfully subscribed to accounts');
    console.log();

    console.log('Adding message observer...');
    accountStreamer.addMessageObserver(handleStreamerMessage);
    console.log('✓ Message observer added');
    console.log();

    console.log('Adding state observer...');
    accountStreamer.addStreamerStateObserver(handleStreamerStateChange);
    console.log('✓ State observer added');
    console.log();

    console.log('✅ Test 2 setup complete - streamer is now active');
    console.log('   (Process will continue running to receive streamer messages)');
    console.log('   (Press Ctrl+C to exit)');
    console.log();
}

main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
});
