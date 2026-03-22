# BMCD Claude Plugin

Enterprise-grade development engine for Claude Code.

## Quick Start

| Command | What It Does |
|---------|-------------|
| `/ship-feature <description>` | Full pipeline: plan → design → TDD → review → E2E → ship |
| `/quick-fix <bug description>` | Fast bug fix: diagnose → test → fix → verify |
| `/plan-feature <description>` | Structured feature planning with scope assessment |
| `/tdd` | Enforce TDD workflow on current task |
| `/code-review [files]` | 4-layer adversarial code review |
| `/security-audit [files]` | OWASP + STRIDE security analysis |
| `/e2e-test <feature>` | E2E testing with Playwright |
| `/estimate <task>` | PERT-based estimation with risk analysis |
| `/tech-debt [audit]` | Track and prioritize technical debt |

## How It Works

The **orchestrator** classifies your task and routes it through the appropriate pipeline with quality gates:

- **architect** (opus) — system design, ADRs, API contracts
- **developer** (sonnet) — TDD implementation across Python, JS/TS, Go, Rust
- **qa-reviewer** (sonnet) — 4-layer code review + security
- **devops** (sonnet) — CI/CD, Docker, Kubernetes
- **e2e-tester** (sonnet) — Playwright browser automation

## Quality Gates (Cannot Be Skipped)

| Gate | Threshold |
|------|-----------|
| Tests | 100% passing |
| Coverage | Line >= 80% |
| Security | Zero critical/high findings |
| Review | Approved by qa-reviewer |

## Scale-Adaptive Pipelines

| Scope | Pipeline |
|-------|---------|
| Bug fix (< 50 lines) | QUICK-FIX: test → fix → quick review |
| Simple feature (< 200 lines) | SIMPLE-FEATURE: implement → review |
| Complex feature (>= 200 lines) | FULL-FEATURE: design → implement → review → E2E |
