# Tastytrade Account Subscribe Problem - Minimal Reproducible Example

This repository demonstrates the hanging issue that occurs when calling `accountStreamer.subscribeToAccounts()` in the tastytrade production environment. The issue occurs approximately 80% of the time in production but does not occur in the test/sandbox environment.

## Problem Description

When calling `accountStreamer.subscribeToAccounts([accountId])` after starting the account streamer, the call hangs indefinitely approximately 80% of the time in production. This does not occur in the sandbox/test environment.

The problematic code pattern:
```typescript
await accountStreamer.start();
await accountStreamer.subscribeToAccounts([accountId]); // Hangs here ~80% of the time in production
```

## Tests Included

This MRE includes **two tests** to demonstrate the issue:

1. **Test 1: Verbose Test (Observers Added Before Start)**
   - Mirrors the pattern used in the shakazulu codebase
   - Adds observers before starting the streamer
   - Waits 500ms after starting before subscribing
   - Uses a single account ID from environment variables

2. **Test 2: Example Docs Pattern (Following Official Example)**
   - Mirrors the exact pattern from tastytrade example documentation
   - Uses `baseUrl` and `accountStreamerUrl` directly (not ProdConfig/SandboxConfig)
   - Calls `getCustomerAccounts()` to retrieve account numbers
   - Starts streamer, then subscribes, then adds observers (in that order)
   - Uses lodash to extract account numbers from the accounts response

Both tests demonstrate the same hanging issue, showing it occurs regardless of the initialization pattern used.

## Reproduction Steps

1. **Set up environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your tastytrade production credentials
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Run the tests:**
   
   You can run tests individually or together:
   ```bash
   # Run Test 1 only
   npm run test1
   
   # Run Test 2 only
   npm run test2
   
   # Run both tests sequentially
   npm run test:all
   
   # Run Test 1 (default)
   npm start
   ```

4. **Observe the behavior:**
   - Each test will attempt to connect to tastytrade production API
   - Each test will start the account streamer and attempt to subscribe to accounts
   - **Expected (80% of the time):** The `subscribeToAccounts()` call will hang indefinitely
   - **Expected (20% of the time):** The test will complete successfully
   - When successful, tests will observe messages for 3 seconds, then stop the streamer and exit

5. **The script includes a timeout** (30 seconds) to demonstrate the hang. If it hangs, you'll see:
   ```
   ERROR: subscribeToAccounts() call timed out after 30 seconds
   ```

6. **Each test will exit cleanly** after completion (success or failure), stopping the streamer to prevent hanging on heartbeat messages.

## Environment Variables

Create a `.env` file with the following variables:

```env
TASTYTRADE_USERNAME=your_username
TASTYTRADE_PASSWORD=your_password
TASTYTRADE_ACCOUNT_ID=your_account_id
TASTYTRADE_ENVIRONMENT=production
```

For sandbox/testing:
```env
TASTYTRADE_USERNAME=your_username
TASTYTRADE_PASSWORD=your_password
TASTYTRADE_ACCOUNT_ID=your_account_id
TASTYTRADE_ENVIRONMENT=sandbox
```

**Note:** The `.env` file is included in `.gitignore` for security.

## Files in This MRE

- `package.json` - Project configuration with `@tastytrade/api` and `lodash` dependencies
- `tsconfig.json` - TypeScript configuration
- `src/shared.ts` - Shared utilities and types used by both tests
- `src/test1.ts` - Test 1: Verbose test with observers added before starting
- `src/test2.ts` - Test 2: Example docs pattern following official tastytrade documentation
- `.env.example` - Template for environment variables
- `.gitignore` - Git ignore rules (includes `.env`)
- `README.md` - This file

## Expected Behavior

### Production Environment
- **80% of the time:** `subscribeToAccounts()` hangs indefinitely (test times out after 30 seconds)
- **20% of the time:** Test completes successfully, observes messages for 3 seconds, then stops streamer and exits cleanly

### Sandbox/Test Environment
- **100% of the time:** Tests complete successfully, observe messages for 3 seconds, then stop streamer and exit cleanly

**Note:** Both test patterns (verbose with early observers, and example docs pattern) exhibit the same hanging behavior, demonstrating that the issue is not pattern-specific. Tests are designed to exit cleanly after completion to avoid hanging on heartbeat messages.

## Investigation Notes

The issue appears to be specific to the production environment. Possible causes:
- Network/connectivity issues with production WebSocket endpoint
- Race condition in the tastytrade SDK
- Production server-side issue with account subscription handling
- Timing issue between `start()` and `subscribeToAccounts()` calls

## Workaround

Currently, there is no known workaround. The issue needs to be reported to tastytrade support or investigated further in the `@tastytrade/api` SDK.
