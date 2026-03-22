---
name: ship-feature
description: "Full development pipeline from idea to shippable code. Takes a feature description and orchestrates: planning → architecture → TDD implementation → code review → E2E testing → deployment config. Use when you want end-to-end feature delivery with production-grade quality."
argument-hint: <feature description>
user-invocable: true
---

# Ship Feature Pipeline

You are executing the **ship-feature** pipeline — the full development lifecycle from description to shippable code.

## Input
Feature description: $ARGUMENTS

## Pipeline Steps

### Step 1: Understand and Plan

Before delegating to any agent, analyze the feature request:

1. **Scope assessment** — Is this a quick fix, simple feature, or complex feature?
   - Quick fix (< 50 lines, bug fix) → Skip architecture, go to Step 3
   - Simple feature (< 200 lines) → Light architecture in Step 2, then Step 3
   - Complex feature (>= 200 lines, multiple components) → Full architecture in Step 2

2. **Identify**:
   - Which files will likely be affected
   - What the acceptance criteria are
   - What the test strategy should be (unit, integration, E2E)
   - Any security considerations

3. **Create a brief plan** and share it with the user before proceeding

### Step 2: Architecture (if needed)

Spawn the `architect` agent:
```
Task: Design the feature: [feature description]
Context: [relevant existing code, constraints]
Constraints: Follow existing patterns, minimize new dependencies
Expected output: Component diagram, API contract (if applicable), data model changes, ADR for key decisions
```

**GATE**: Design artifacts produced? Trade-offs documented? Fits existing architecture?

### Step 3: TDD Implementation

Spawn the `developer` agent:
```
Task: Implement the feature using TDD
Context: [design artifacts from Step 2, relevant file paths]
Constraints: TDD mandatory — write failing test FIRST. Coverage >= 80%. Follow existing code style.
Expected output: Implementation files, test files, test results, coverage report
```

**GATE**: All tests pass? Coverage >= 80%? No lint/type errors?

### Step 4: Code Review

Spawn the `qa-reviewer` agent:
```
Task: Full 4-layer code review of the implementation
Context: [files changed in Step 3, design docs from Step 2]
Constraints: Adversarial review. Check security (OWASP Top 10). Check test quality.
Expected output: Review findings with severity, quality gate results
```

**GATE**: No CRITICAL or HIGH findings?

If CHANGES REQUIRED:
- Spawn `developer` with the review feedback
- Re-run `qa-reviewer`
- Max 3 cycles, then escalate to user

### Step 5: E2E Testing (if applicable)

If the feature has user-facing components, spawn the `e2e-tester` agent:
```
Task: Write E2E tests for the new feature's critical user flows
Context: [feature description, implementation files]
Constraints: Use Playwright. Accessibility-first selectors. No hardcoded timeouts.
Expected output: E2E test files, test results
```

**GATE**: E2E tests pass? Critical flows covered?

### Step 6: Deployment (if applicable)

If CI/CD changes are needed, spawn the `devops` agent:
```
Task: Update CI/CD pipeline for the new feature
Context: [existing CI config, new dependencies or services]
Constraints: No hardcoded secrets. Health checks required.
Expected output: Updated CI config, Dockerfile changes (if any)
```

### Step 7: Deliver

Provide the user with a comprehensive summary:

```markdown
## Feature Shipped: [feature name]

### What was built
[Brief description of what was implemented]

### Files changed
[List of all files created or modified]

### Test results
- Unit tests: X passing
- Coverage: X% line, X% branch
- E2E tests: X passing (if applicable)

### Code review
- Result: APPROVED
- Findings addressed: X critical, X high, X medium

### Next steps
[Any manual steps needed, deployment instructions, etc.]
```

## Rules

- Never skip TDD — tests must be written before implementation
- Never ship with failing tests or coverage below 80%
- Never ignore CRITICAL or HIGH review findings
- Always communicate the plan to the user before starting
- Always deliver a comprehensive summary when done
