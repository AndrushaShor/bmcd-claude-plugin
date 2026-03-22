---
name: quick-fix
description: "Fast bug fix workflow with minimal overhead. Diagnose → write regression test → fix → verify. Skips architecture and planning phases. Use for small, isolated bugs where the fix is likely < 50 lines. Triggers on: quick fix, bug fix, hotfix, fix this, broken, not working."
argument-hint: <bug description or error message>
user-invocable: true
---

# Quick Fix

Fast-track bug fix pipeline: diagnose → test → fix → verify.

## Input
Bug description: $ARGUMENTS

## Pipeline

### Step 1: Diagnose

Spawn the `developer` agent:
```
Task: Diagnose this bug: [bug description]
Context: [error messages, logs, affected files if known]
Constraints: Do NOT fix yet. Only diagnose. Identify root cause and affected code.
Expected output: Root cause analysis, affected files, reproduction steps
```

**GATE**: Root cause identified? Can be reproduced?

### Step 2: Test + Fix

Spawn the `developer` agent:
```
Task: Fix the bug using TDD
Context: [root cause from Step 1, affected files]
Constraints:
  1. Write a regression test FIRST that reproduces the bug (RED)
  2. Run the test — confirm it FAILS (proving the bug exists)
  3. Fix the bug (GREEN)
  4. Run the test — confirm it PASSES
  5. Run the FULL test suite — confirm no regressions
Expected output: Test file, fix diff, test results, coverage report
```

**GATE**: Regression test exists and passes? Full suite passes? Coverage >= 80%?

### Step 3: Quick Review

Spawn the `qa-reviewer` agent:
```
Task: Quick review of this bug fix
Context: [changed files, root cause description]
Constraints: Focus on: (1) root cause actually addressed, (2) no new issues introduced, (3) test quality
Expected output: APPROVED or CHANGES REQUIRED with specific findings
```

**GATE**: Approved? No CRITICAL/HIGH findings?

### Step 4: Deliver

```markdown
## Bug Fixed: [brief description]

### Root Cause
[What caused the bug]

### Fix
[What was changed and why]

### Regression Test
[Test that prevents this bug from recurring]

### Test Results
- Regression test: PASS
- Full suite: X/X passing
- Coverage: X%
```

## When to Use Quick Fix vs Full Pipeline

| Condition | Use Quick Fix | Use Ship Feature |
|-----------|--------------|-----------------|
| Lines changed | < 50 | >= 50 |
| Files affected | 1-3 | 4+ |
| Root cause | Clear | Unclear |
| Architecture impact | None | Possible |
| New API surface | No | Yes |
