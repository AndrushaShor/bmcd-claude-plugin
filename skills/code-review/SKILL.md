---
name: code-review
description: "4-layer adversarial code review. Checks automated quality, logic correctness, design quality, and security. Use when reviewing code, checking PRs, or validating code quality before merge. Triggers on: review, check code, code quality, before merge, PR review."
argument-hint: [file or directory to review]
user-invocable: true
---

# Code Review

Run an adversarial 4-layer code review. Assume problems exist and search until you find them.

## What to Review

If arguments provided: Review `$ARGUMENTS`
If no arguments: Review all uncommitted changes (`git diff HEAD`)

## Process

Spawn the `qa-reviewer` agent with the following delegation:

```
Task: Perform a full 4-layer code review
Context: [files to review — use git diff or specified paths]
Constraints:
  - Adversarial approach: assume bugs exist, find them
  - Minimum 5 findings expected
  - Check OWASP Top 10 for any code handling user input
  - Verify test coverage >= 80%
Expected output:
  - Review result (APPROVED / CHANGES REQUIRED)
  - Findings by severity (CRITICAL, HIGH, MEDIUM, LOW)
  - Quality gate results (tests, coverage, security, code quality)
  - Specific file:line references and fix suggestions for each finding
```

## Quality Gates

All must pass for APPROVED status:

| Gate | Threshold |
|------|-----------|
| Tests | 100% passing |
| Coverage | Line >= 80%, Branch >= 70% |
| Security | Zero critical/high vulnerabilities |
| Code Quality | No TODO/FIXME/HACK in new code |

## After Review

If CHANGES REQUIRED:
1. Present findings to the user organized by severity
2. Offer to spawn the `developer` agent to fix CRITICAL and HIGH issues
3. Re-run review after fixes

If APPROVED:
1. Confirm the code is ready to merge/commit
2. Note any LOW/MEDIUM findings as optional improvements
