# BMCD Claude Plugin

An enterprise-grade development engine for [Claude Code](https://claude.com/claude-code) that orchestrates multi-agent workflows to deliver production-quality software with enforced quality gates.

## What It Does

One command to go from idea to shippable code — with TDD, code review, security analysis, accessibility compliance, and E2E testing built in.

```
/ship-feature Add a project status dashboard with real-time updates
```

The orchestrator classifies your task, selects the right pipeline, delegates to specialized agents, enforces quality gates at every step, and delivers tested, reviewed, secure code.

## Installation

```bash
# Install from GitHub
claude plugin install AndrushaShor/bmcd-claude-plugin

# Or load locally for development
claude --plugin-dir ./bmcd-claude-plugin
```

## Commands

| Command | Description |
|---------|------------|
| `/ship-feature <desc>` | Full pipeline: plan → design → TDD → review → E2E |
| `/quick-fix <desc>` | Fast bug fix: diagnose → regression test → fix → verify |
| `/plan-feature <desc>` | Structured planning with scope assessment |
| `/pr [base branch]` | Create a PR with auto-generated description and template filling |
| `/tdd` | Enforce TDD workflow on current task |
| `/code-review [path]` | 4-layer adversarial code review |
| `/security-audit [path]` | OWASP Top 10 + STRIDE threat modeling |
| `/e2e-test <desc>` | E2E testing with Playwright |
| `/estimate <desc>` | PERT-based estimation with risk analysis |
| `/tech-debt [audit]` | Track and prioritize technical debt |
| `/design-system` | View/configure design system tokens |

## Agents

6 specialized agents, each with isolated context and tailored tools:

| Agent | Model | What It Does |
|-------|-------|-------------|
| **architect** | opus | System design, ADRs, API contracts, data models. Deep reasoning for architectural decisions. |
| **developer** | sonnet | TDD implementation across Python, JS/TS, Go, Rust. Strict RED-GREEN-REFACTOR discipline. |
| **ui-engineer** | sonnet | Enterprise frontend: design system compliance, WCAG 2.1 AA accessibility, responsive layout, component architecture. |
| **qa-reviewer** | sonnet | 4-layer review (automated → logic → design → security). Adversarial — assumes bugs exist. |
| **devops** | sonnet | CI/CD pipelines, Dockerfiles, Kubernetes configs, monitoring, deployment strategies. |
| **e2e-tester** | sonnet | Playwright browser automation. Snapshot-based testing, network mocking, accessibility verification. |

## Pipelines

The orchestrator automatically selects the right pipeline:

| Task Type | Pipeline | Steps |
|-----------|---------|-------|
| Bug fix (< 50 lines) | QUICK-FIX | diagnose → regression test → fix → review |
| Simple feature (< 200 lines) | SIMPLE-FEATURE | TDD implement → review |
| Complex feature (>= 200 lines) | FULL-FEATURE | design → implement → review → E2E |
| Frontend feature | FULL-FEATURE | design → ui-engineer + developer (parallel) → review → E2E |
| Architecture decision | ARCHITECTURE | analyze → design → document |
| Code review | REVIEW | 4-layer adversarial review |
| Deployment | DEPLOY | IaC configuration |
| Multiple tasks | PARALLEL | independent agents in parallel → collect → gate |

## Quality Gates

Every pipeline enforces gates that **cannot be skipped** — they run as real processes, not prompt suggestions:

| Gate | Threshold | Enforcement |
|------|-----------|-------------|
| Tests | 100% passing | Agent re-delegated on failure |
| Coverage | Line >= 80% | Agent re-delegated on failure |
| Security | Zero critical/high | Pipeline blocked |
| Review | Approved by qa-reviewer | Pipeline blocked |
| Retry cap | Max 3 attempts | Escalated to user |

## Hooks

10 production-grade hooks with Node.js JSON parsing and proper Claude Code hooks API integration.

### Security Hooks (PreToolUse — block before execution)

| Hook | What It Does |
|------|-------------|
| **Secret Scanner** | Blocks writes containing API keys, tokens, passwords, private keys. 20+ patterns: AWS, GitHub, Stripe, Slack, GCP, OpenAI, Anthropic, JWTs, connection strings, private keys. Allowlists test files and `.env.example`. |
| **Protected Path Guard** | Blocks writes to `.env`, credential files, private keys, cloud configs (`.aws/`, `.kube/`). Warns on CI/CD, Dockerfiles, auth modules, migrations, Terraform, lock files. |
| **Dangerous Command Blocker** | Blocks: `--no-verify`, `--no-gpg-sign`, `git push --force`, `git reset --hard`, `git clean -f`, `git checkout .`, `rm -rf /`, `curl\|sh`, `DROP TABLE`, `DELETE FROM` without WHERE, `chmod 777`, data exfiltration patterns. Warns on `--force-with-lease`, `sudo`, `npm publish`, `docker system prune`. |
| **Branch Protection** | Blocks force push to main/master/production/staging/release. Warns on direct commits or pushes to protected branches. |
| **Migration Guard** | Detects database migration files (Alembic, Flyway, Knex, Prisma, Drizzle, Sequelize, Rails). Blocks `DROP TABLE`, `DROP DATABASE`, `TRUNCATE`. Warns on `DROP COLUMN`, `NOT NULL` without default, `RENAME`, `CREATE INDEX` without `CONCURRENTLY`, data manipulation in schema migrations. |

### Quality Hooks (PostToolUse — check after execution)

| Hook | What It Does |
|------|-------------|
| **Auto-Format** | Detects and runs the project's formatter after every write. Supports: prettier, biome, black, ruff, gofmt, rustfmt. Prefers local binaries over global for speed. |
| **Debug Detector** | Language-aware detection per file extension. JS/TS: `console.log/debug/trace`, `debugger`, `@ts-ignore`, `@ts-nocheck`. Python: `breakpoint()`, `pdb`, `ipdb`, `# type: ignore`, `# noqa`. Go: debug prints, `//nolint`. Rust: `dbg!`, `#[allow(unused)]`. Skips test files. |
| **File Size Guard** | Warns at 400+ lines, strongly warns at 800+ lines. Only checks source files. Exempts lock files, generated code, vendor, migrations, `.min.js`. |

### Compliance Hooks

| Hook | What It Does |
|------|-------------|
| **Audit Logger** | Async JSONL audit trail of all tool invocations. Logs timestamp, session ID, tool name, file paths, and redacted commands. Stored at `${CLAUDE_PLUGIN_DATA}/audit/YYYY-MM-DD.jsonl`. |
| **Session Guard** | End-of-response checks: uncommitted source changes, modified source without corresponding test changes, debug statements in modified files, working directly on protected branches. |

### Hook Test Suite

30 tests validating all security-critical hooks:

```bash
node tests/hooks.test.js
```

Tests cover: secret pattern matching (GitHub PAT, AWS keys, Stripe, JWT, connection strings, private keys), allowlisting (test files, `.env.example`), command blocking (force push, `--no-verify`, `curl|sh`, DROP TABLE, chmod 777), path protection (.env, credentials, CI/CD), migration safety (DROP TABLE, NOT NULL, RENAME, CONCURRENTLY), and false positive avoidance.

## Design System

The plugin includes a customizable design system skill (`/design-system`) that the `ui-engineer` agent loads before writing any frontend code. It defines:

- **Color tokens**: brand, semantic, status, dark mode variants
- **Typography**: font stack, type scale with sizes/weights/line-heights
- **Spacing**: 4px base unit scale
- **Border radius and shadows**: consistent elevation system
- **Breakpoints**: mobile-first responsive breakpoints
- **Component conventions**: buttons, forms, data tables, dashboards, navigation, feedback
- **Anti-patterns**: what NOT to do (hardcoded colors, arbitrary Tailwind, `outline: none`, `div onClick`)

Customize by editing `skills/design-system/SKILL.md` with your organization's tokens.

## Playwright MCP Integration

Pre-configured Playwright MCP server for E2E testing:

- Headless browser automation
- Testing capability (built-in assertions: `browser_verify_*`)
- Network mocking capability (`browser_route` for API mocking)
- Isolated browser sessions (clean state per test)

## Plugin Structure

```
bmcd-claude-plugin/
├── .claude-plugin/
│   ├── plugin.json              # Plugin manifest (name, version, author)
│   └── marketplace.json         # Marketplace listing
├── agents/                      # 6 specialist agents
│   ├── architect.md             # System design (opus)
│   ├── developer.md             # TDD implementation (sonnet)
│   ├── ui-engineer.md           # Enterprise frontend (sonnet)
│   ├── qa-reviewer.md           # Code review + security (sonnet)
│   ├── devops.md                # Infrastructure (sonnet)
│   └── e2e-tester.md            # Playwright E2E (sonnet)
├── skills/                      # 12 composable skills
│   ├── orchestrator/SKILL.md    # Task routing and pipeline management
│   ├── ship-feature/SKILL.md    # Full feature delivery pipeline
│   ├── plan-feature/SKILL.md    # Structured feature planning
│   ├── tdd/SKILL.md             # TDD workflow enforcement
│   ├── code-review/SKILL.md     # 4-layer adversarial review
│   ├── security-audit/SKILL.md  # OWASP + STRIDE analysis
│   ├── e2e-test/SKILL.md        # Playwright E2E testing
│   ├── estimate/SKILL.md        # PERT estimation
│   ├── quick-fix/SKILL.md       # Fast bug fix pipeline
│   ├── tech-debt/SKILL.md       # Debt tracking
│   ├── design-system/SKILL.md   # Design tokens and UI conventions
│   └── pr/SKILL.md              # PR workflow automation
├── hooks/
│   └── hooks.json               # Hook configuration
├── scripts/hooks/               # 10 hook scripts
│   ├── secret-scanner.js        # Blocks secrets in file writes
│   ├── dangerous-cmd-blocker.js # Blocks destructive commands
│   ├── protected-paths.js       # Guards sensitive file paths
│   ├── branch-protection.js     # Protects main/master branches
│   ├── migration-guard.js       # Catches destructive schema changes
│   ├── auto-format.js           # Runs formatter after writes
│   ├── debug-detector.js        # Finds debug statements
│   ├── file-size-guard.js       # Warns on large files
│   ├── session-guard.js         # End-of-response quality checks
│   └── audit-logger.js          # JSONL audit trail (async)
├── tests/
│   └── hooks.test.js            # 30 tests for hook scripts
├── .mcp.json                    # Playwright MCP server config
├── settings.json                # Default agent config
├── CLAUDE.md                    # Plugin instructions for Claude
├── LICENSE                      # MIT
└── README.md
```

## Development

```bash
# Load locally
claude --plugin-dir .

# Validate structure
claude plugin validate .

# Run hook tests
node tests/hooks.test.js

# Reload after changes (inside Claude Code)
/reload-plugins
```

## License

MIT
