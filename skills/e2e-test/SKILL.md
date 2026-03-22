---
name: e2e-test
description: "End-to-end testing with Playwright MCP. Navigates real browsers, tests user flows, generates test scripts, and validates UI behavior. Use when testing user-facing features, verifying UI flows, or creating E2E test suites. Triggers on: e2e, end to end, browser test, playwright, UI test, user flow test."
argument-hint: <feature or flow to test>
user-invocable: true
---

# E2E Testing with Playwright

Create and run end-to-end tests using the Playwright MCP server.

## Input
Feature or flow to test: $ARGUMENTS

## Testing Modes

### Mode 1: Interactive Exploration
Use Playwright MCP tools directly to explore and verify a running application:

1. `browser_navigate` to the application URL
2. `browser_snapshot` to see the page structure
3. Interact with elements using their `ref` identifiers
4. `browser_verify_*` to assert expected states

### Mode 2: Test Script Generation
Generate Playwright test scripts that can run in CI:

1. Explore the application interactively (Mode 1)
2. Record the interaction pattern
3. Generate a `.spec.ts` file with proper test structure
4. Verify the generated test runs successfully

### Mode 3: Regression Testing
Run existing E2E tests and report results:

1. Identify existing test files
2. Run via `npx playwright test`
3. Report results with screenshots of failures

## Process

Spawn the `e2e-tester` agent:

```
Task: Create E2E tests for: [feature/flow description]
Context: [application URL, relevant pages, user credentials if needed]
Constraints:
  - Use accessibility-first selectors (roles, labels, text)
  - No hardcoded timeouts — use explicit waits
  - Each test must be independent
  - Cover both happy path and error states
Expected output:
  - Test files (.spec.ts)
  - Test results (pass/fail)
  - Coverage of critical user flows
```

## Critical User Flows to Test

Prioritize testing these flows (when applicable):

| Priority | Flow | Why |
|----------|------|-----|
| P0 | Authentication (login/logout) | Blocking if broken |
| P0 | Core feature happy path | Primary value proposition |
| P1 | Error handling (invalid input, network failure) | User experience |
| P1 | Navigation between key pages | Basic usability |
| P2 | Edge cases (empty states, max data) | Robustness |
| P2 | Responsive behavior | Cross-device support |

## Playwright Config Template

```typescript
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 30000,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
  ],
});
```

## Network Mocking

When testing against unavailable or unreliable APIs:

```
browser_route({
  pattern: "**/api/users",
  status: 200,
  body: '{"users": [{"id": 1, "name": "Test User"}]}',
  contentType: "application/json"
})
```

Use mocking for:
- Error state testing (500 responses, timeouts)
- Offline mode testing
- Testing with specific data shapes
- Isolating frontend from backend issues
