# BMCD Claude Plugin

An enterprise-grade development engine for [Claude Code](https://claude.com/claude-code) that orchestrates multi-agent workflows to deliver production-quality software.

**One command to go from idea to shippable code** — with TDD, code review, security analysis, and E2E testing built in.

## Why This Plugin?

Most AI coding tools help you write code. This plugin helps you **ship production-grade software** by encoding the full development lifecycle:

- **Test-Driven Development** — tests are written before implementation, always
- **4-Layer Code Review** — automated checks, logic review, design review, security review
- **Security by Default** — OWASP Top 10 + STRIDE threat modeling on every feature
- **E2E Testing** — Playwright-powered browser testing for user-facing features
- **Quality Gates** — cannot ship code that fails tests, coverage, or security checks
- **Scale-Adaptive** — quick fixes get fast pipelines, complex features get full design reviews

## Installation

```bash
# Install from GitHub
claude plugin install AndrushaShor/bmcd-claude-plugin

# Or load locally for development
claude --plugin-dir ./bmcd-claude-plugin
```

## Quick Start

### Ship a Feature (Full Pipeline)
```
/ship-feature Add user authentication with email/password login
```
This orchestrates: planning → architecture → TDD implementation → code review → E2E testing

### Fix a Bug (Fast Track)
```
/quick-fix Login form shows 500 error when email contains a plus sign
```
This runs: diagnose → regression test → fix → verify

### Plan Before Building
```
/plan-feature Real-time notification system with WebSocket support
```
This produces: requirements → architecture → story breakdown → readiness check

### Review Code Quality
```
/code-review src/auth/
```
This runs: automated checks → logic review → design review → security review

## Commands

| Command | Description | When to Use |
|---------|------------|-------------|
| `/ship-feature <desc>` | Full pipeline: idea → shippable code | New features, significant changes |
| `/quick-fix <desc>` | Fast bug fix with regression test | Small, isolated bugs |
| `/plan-feature <desc>` | Structured feature planning | Before starting complex work |
| `/tdd` | TDD workflow enforcement | When writing any code |
| `/code-review [path]` | 4-layer adversarial review | Before merging or committing |
| `/security-audit [path]` | OWASP + STRIDE analysis | Before deployment, sensitive code |
| `/e2e-test <desc>` | Playwright E2E testing | User-facing features |
| `/estimate <desc>` | PERT estimation with risk analysis | Sprint planning, sizing |
| `/tech-debt [audit]` | Debt tracking and prioritization | Maintenance, refactoring planning |

## Architecture

### Multi-Agent System

The plugin uses 5 specialized agents coordinated by an orchestrator:

```
                    ┌─────────────┐
                    │ Orchestrator│ ← classifies tasks, routes pipelines, enforces gates
                    │   (skill)   │
                    └──────┬──────┘
           ┌───────┬───────┼───────┬──────────┐
           ▼       ▼       ▼       ▼          ▼
      ┌────────┐┌───────┐┌─────┐┌──────┐┌─────────┐
      │Architect││Developer││ QA  ││DevOps││E2E Tester│
      │ (opus) ││(sonnet)││(son)││(son) ││ (sonnet) │
      └────────┘└───────┘└─────┘└──────┘└─────────┘
```

| Agent | Model | Responsibility |
|-------|-------|---------------|
| **architect** | opus | System design, ADRs, API contracts, data models |
| **developer** | sonnet | TDD implementation (Python, JS/TS, Go, Rust) |
| **qa-reviewer** | sonnet | 4-layer code review, security analysis |
| **devops** | sonnet | CI/CD, Docker, Kubernetes, observability |
| **e2e-tester** | sonnet | Playwright browser automation and E2E tests |

### Quality Gates

Every pipeline enforces quality gates that **cannot be skipped**:

| Gate | Threshold | Enforced By |
|------|-----------|-------------|
| Tests | 100% passing | developer, qa-reviewer |
| Coverage | Line >= 80%, Branch >= 70% | developer |
| Security | Zero critical/high findings | qa-reviewer |
| Code Quality | No TODO/FIXME/HACK | qa-reviewer |
| Review | Approved status | qa-reviewer |

### Scale-Adaptive Pipelines

The orchestrator selects the right pipeline based on task scope:

| Scope | Pipeline | Steps |
|-------|---------|-------|
| Bug fix (< 50 lines) | QUICK-FIX | diagnose → test → fix → quick review |
| Simple feature (< 200 lines) | SIMPLE-FEATURE | implement (TDD) → full review |
| Complex feature (>= 200 lines) | FULL-FEATURE | design → implement → review → E2E → deploy |
| Architecture decision | ARCHITECTURE | analyze → design → document |
| Code review | REVIEW | 4-layer adversarial review |
| Deployment | DEPLOY | infrastructure configuration |

### Hooks — Production-Grade Enforcement

8 hooks with proper Node.js JSON parsing (no fragile grep), covering security, quality, and compliance:

#### Security Hooks (PreToolUse — block before execution)

| Hook | Matcher | What It Does |
|------|---------|-------------|
| **Secret Scanner** | Write/Edit | Blocks writes containing API keys, tokens, passwords, private keys (AWS, GitHub, Stripe, Slack, OpenAI, Anthropic, JWTs, connection strings) |
| **Protected Path Guard** | Write/Edit | Blocks writes to `.env`, credentials, private keys, cloud configs. Warns on CI/CD, auth modules, migrations, Dockerfiles |
| **Dangerous Command Blocker** | Bash | Blocks: `--no-verify`, force push, `git reset --hard`, `rm -rf /`, `curl\|sh`, `DROP TABLE`, `chmod 777`, data exfiltration patterns |
| **Branch Protection** | Bash | Blocks force push to main/master/production. Warns on direct commits to protected branches |

#### Quality Hooks (PostToolUse — check after execution)

| Hook | Matcher | What It Does |
|------|---------|-------------|
| **Auto-Format** | Write/Edit | Runs project formatter (prettier, biome, black, ruff, gofmt, rustfmt) automatically after writes |
| **Debug Detector** | Write/Edit | Language-aware detection: `console.log`, `debugger`, `breakpoint()`, `pdb`, `dbg!`, `@ts-ignore`, `# noqa` |
| **File Size Guard** | Write/Edit | Warns at 400+ lines, strongly warns at 800+ lines (source files only, skips generated/vendor) |

#### Compliance Hooks

| Hook | Matcher | What It Does |
|------|---------|-------------|
| **Audit Logger** | All tools (async) | JSONL audit trail of all tool invocations with timestamps, redacted commands, file paths |
| **Session Guard** | Stop | Checks: uncommitted changes, missing tests for changed code, debug statements, branch safety |

### Playwright MCP Integration

The plugin includes Playwright MCP configuration for E2E testing:

- Headless browser automation
- Testing capability (assertions, locator generation)
- Network mocking capability
- Isolated browser sessions (no state leakage)

## Plugin Structure

```
bmcd-claude-plugin/
├── .claude-plugin/
│   ├── plugin.json              # Plugin manifest
│   └── marketplace.json         # Marketplace listing
├── agents/
│   ├── architect.md             # System design (opus)
│   ├── developer.md             # TDD implementation (sonnet)
│   ├── qa-reviewer.md           # Code review + security (sonnet)
│   ├── devops.md                # Infrastructure (sonnet)
│   └── e2e-tester.md            # Playwright E2E (sonnet)
├── skills/
│   ├── orchestrator/SKILL.md    # Task routing and pipeline management
│   ├── ship-feature/SKILL.md    # Full feature delivery pipeline
│   ├── plan-feature/SKILL.md    # Structured feature planning
│   ├── tdd/SKILL.md             # TDD workflow enforcement
│   ├── code-review/SKILL.md     # 4-layer adversarial review
│   ├── security-audit/SKILL.md  # OWASP + STRIDE analysis
│   ├── e2e-test/SKILL.md        # Playwright E2E testing
│   ├── estimate/SKILL.md        # PERT estimation
│   ├── quick-fix/SKILL.md       # Fast bug fix pipeline
│   └── tech-debt/SKILL.md       # Debt tracking
├── hooks/
│   └── hooks.json               # Hook configuration (wires events to scripts)
├── scripts/
│   └── hooks/
│       ├── secret-scanner.js    # Blocks secrets in file writes
│       ├── dangerous-cmd-blocker.js  # Blocks destructive commands
│       ├── protected-paths.js   # Guards sensitive file paths
│       ├── branch-protection.js # Protects main/master branches
│       ├── auto-format.js       # Runs formatter after writes
│       ├── debug-detector.js    # Finds debug statements
│       ├── file-size-guard.js   # Warns on large files
│       ├── session-guard.js     # End-of-response quality checks
│       └── audit-logger.js      # JSONL audit trail (async)
├── .mcp.json                    # Playwright MCP server config
├── settings.json                # Default agent config
├── CLAUDE.md                    # Plugin instructions
├── LICENSE                      # MIT
└── README.md                    # This file
```

## Inspired By

This plugin synthesizes best practices from:

- [unicorn-team](https://github.com/aj-geddes/unicorn-team) — Multi-agent orchestration patterns, composable skills, quality gate architecture
- [everything-claude-code](https://github.com/affaan-m/everything-claude-code) — Hook profiles, continuous learning, multi-language support, strategic compaction
- [BMAD-METHOD](https://github.com/bmad-code-org/BMAD-METHOD) — Phase-gated workflows, story-as-context, scale-adaptive planning, adversarial reviews
- [Playwright MCP](https://github.com/microsoft/playwright-mcp) — Browser automation for E2E testing
- [Claude Code Plugin Docs](https://code.claude.com/docs/en/plugins) — Plugin structure, skills format, agent format

## Development

### Testing Locally

```bash
# Load the plugin for testing
claude --plugin-dir .

# Validate plugin structure
claude plugin validate .

# Reload after changes (inside Claude Code)
/reload-plugins
```

### Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run `claude plugin validate .` to verify structure
5. Submit a pull request

## License

MIT
