# Extending the BMCD Claude Plugin

A practical guide to adding agents, skills, hooks, and MCP servers to this plugin. Covers what each component is, how it gets loaded into Claude's context, and how to build production-grade extensions.

## Table of Contents

1. [How Claude Code Plugins Work](#how-claude-code-plugins-work)
2. [Plugin Architecture](#plugin-architecture)
3. [Adding Agents](#adding-agents)
4. [Adding Skills](#adding-skills)
5. [Adding Hooks](#adding-hooks)
6. [Adding MCP Servers](#adding-mcp-servers)
7. [Testing Your Changes](#testing-your-changes)
8. [Best Practices](#best-practices)

---

## How Claude Code Plugins Work

A Claude Code plugin is a directory containing markdown files, JSON configs, and scripts. When the plugin is loaded, Claude Code discovers each component type and integrates it into the session.

### What Gets Loaded Into Context (and When)

| Component | When Loaded | How It Affects Claude | Size Impact |
|-----------|------------|----------------------|-------------|
| **CLAUDE.md** | Session start | Injected into Claude's system context. Claude reads and follows these instructions. | Always loaded — keep under 500 lines |
| **Agents** | On demand (when spawned via Agent tool) | Each agent gets a **fresh 200K context window** with its `.md` content as the system prompt. The agent's tools, skills, and model are set by its frontmatter. | Only loaded when spawned — can be detailed |
| **Skills** | On demand (when invoked by user or auto-triggered) | Skill content is injected into the **current conversation** context. Auto-triggered skills consume context even when not explicitly invoked. | Loaded into main context — keep under 500 lines |
| **Hooks** | Every matching tool call | Hooks run as **external processes** (Node.js scripts, HTTP calls). They do NOT consume Claude's context window. They communicate via JSON stdin/stdout. | Zero context impact (external processes) |
| **MCP Servers** | Session start | MCP tools are registered as available tools. Tool descriptions consume context. Tool calls happen externally. | Tool descriptions use ~50-200 tokens each |
| **Settings** | Session start | `settings.json` configures defaults (e.g., which agent to activate). | Minimal |

### The Context Window Budget

Claude Code has a ~200K token context window. Here's how it fills up:

```
System prompt (Claude Code itself)     ~5K tokens
CLAUDE.md files (all levels)           ~2-5K tokens
Active skill content                   ~1-3K tokens per skill
Conversation history                   grows over time
Tool results                           grows over time
────────────────────────────────────────────────
Available for work                     ~180K tokens (initially)
```

**Key insight**: Agents get their OWN 200K context window when spawned. Skills share the MAIN context window. This is why the orchestrator is a skill (it needs to coordinate in the main context) while the developer, architect, etc. are agents (they need deep, isolated context for implementation work).

---

## Plugin Architecture

```
.claude-plugin/
  plugin.json          ← Plugin identity (name, version, author)
  marketplace.json     ← For distribution via Claude Code marketplace

agents/                ← Subagent definitions (spawned on demand)
  *.md                 ← Each file = one agent (YAML frontmatter + markdown body)

skills/                ← Skills (injected into context on demand)
  <name>/SKILL.md      ← Each directory = one skill (YAML frontmatter + markdown body)
  <name>/reference.md  ← Optional supporting files
  <name>/scripts/      ← Optional helper scripts

hooks/
  hooks.json           ← Hook configuration (maps events to scripts)

scripts/hooks/         ← Hook scripts (external processes)
  *.js                 ← Node.js scripts that read JSON stdin, write JSON stdout

.mcp.json              ← MCP server configuration
settings.json          ← Plugin settings
CLAUDE.md              ← Instructions loaded into every session
```

### Component Registration

Claude Code auto-discovers components in standard directories. The `plugin.json` can override paths:

```json
{
  "name": "bmcd-claude-plugin",
  "agents": "./agents/",      // default
  "skills": "./skills/",      // default
  "hooks": "./hooks/hooks.json" // default
}
```

### Plugin Namespacing

All plugin components are namespaced: `bmcd-claude-plugin:agent-name`, `bmcd-claude-plugin:skill-name`. This prevents conflicts with other plugins or user-defined components.

---

## Adding Agents

Agents are markdown files with YAML frontmatter in the `agents/` directory. Each agent runs as a **subagent with its own 200K context window**.

### Agent File Format

```markdown
---
name: my-agent
description: "One-line description. Claude uses this to decide when to delegate to this agent."
model: sonnet          # sonnet (fast), opus (deep reasoning), haiku (lightweight)
tools: Read, Write, Edit, Bash, Grep, Glob   # which tools the agent can use
skills:                # skills loaded into the agent's context at startup
  - design-system
  - tdd
---

You are a [role description]. You [core behavior].

## Prime Directives
1. [Most important rule]
2. [Second most important rule]

## Process
[Step-by-step instructions for how the agent should work]

## Quality Checklist
[What to verify before returning results]
```

### Frontmatter Fields

| Field | Required | Description |
|-------|----------|-------------|
| `name` | Yes | Unique identifier (lowercase, hyphens). Used as `bmcd-claude-plugin:name` |
| `description` | Yes | When Claude should delegate to this agent. Be specific — Claude uses this for auto-routing. |
| `model` | No | `sonnet` (default, fast), `opus` (deep reasoning), `haiku` (lightweight). Use opus for architecture and planning. |
| `tools` | No | Allowlist of tools. Omit to inherit all. Use `Read, Grep, Glob` for read-only agents. |
| `disallowedTools` | No | Denylist. Use to prevent agents from writing code (e.g., architect shouldn't edit files). |
| `skills` | No | Skills loaded into agent context at startup. Reference by skill name. |
| `maxTurns` | No | Maximum agentic turns before stopping. Default: unlimited. |
| `background` | No | `true` to always run as a background task. |
| `isolation` | No | `"worktree"` to run in an isolated git worktree. |

### Agent Design Guidelines

1. **One responsibility** — each agent should do one thing well
2. **Restrict tools** — an architect shouldn't have Write/Edit (it should design, not implement). A reviewer shouldn't have Write (it should find issues, not fix them)
3. **Use opus for reasoning** — architecture, planning, security analysis benefit from deeper reasoning
4. **Use sonnet for execution** — implementation, formatting, testing are execution tasks
5. **Load relevant skills** — the developer agent loads `tdd` and `code-review`; the ui-engineer loads `design-system`
6. **Keep the body focused** — the agent's markdown body is its system prompt. Include: role, process, quality checklist. Don't include: general coding advice that's already in the skills.

### Example: Adding a Database Agent

```markdown
---
name: db-engineer
description: "Database design and optimization specialist. Use for schema design, query optimization, migration planning, and data modeling."
model: opus
tools: Read, Grep, Glob, Bash
skills:
  - security-audit
---

You are a senior database engineer specializing in PostgreSQL, MySQL, and Redis.

## Process
1. Understand the data access patterns before designing schemas
2. Normalize to 3NF, then denormalize only with measured justification
3. Design indexes based on query patterns, not intuition
4. Always produce a migration plan with rollback strategy

## Quality Checklist
- [ ] Indexes cover all WHERE and JOIN columns
- [ ] No N+1 query patterns in the schema design
- [ ] Migration is reversible
- [ ] Foreign keys have ON DELETE behavior specified
```

---

## Adding Skills

Skills are directories under `skills/` containing a `SKILL.md` file. Skills are loaded into the **main conversation context** when invoked.

### Skill File Format

```markdown
---
name: my-skill
description: "Description including trigger phrases. Claude uses this to auto-invoke the skill. Include keywords that should trigger it."
argument-hint: <optional arguments hint>
user-invocable: true         # appears in / menu
disable-model-invocation: false  # true = only user can invoke
allowed-tools: Read, Grep, Glob  # restrict tools while skill is active
model: sonnet                # override model while active
---

# Skill Title

Instructions that Claude follows when this skill is active.

## Input
Feature description: $ARGUMENTS

## Process
[Step-by-step instructions]
```

### Frontmatter Fields

| Field | Required | Description |
|-------|----------|-------------|
| `name` | No | Display name. Defaults to directory name. |
| `description` | Recommended | What the skill does. Include trigger phrases like "Use when..." and "Triggers on: keyword1, keyword2". |
| `argument-hint` | No | Shown during autocomplete (e.g., `<feature description>`). |
| `user-invocable` | No | `true` (default) = appears in `/` menu. `false` = hidden, only Claude can invoke. |
| `disable-model-invocation` | No | `true` = only the user can invoke (e.g., for dangerous operations). |
| `allowed-tools` | No | Restrict tools while skill is active. |
| `model` | No | Override model while skill is active. |
| `context` | No | `fork` to run in a subagent context (isolated). |

### String Substitutions

| Variable | Description |
|----------|-------------|
| `$ARGUMENTS` | All arguments passed by the user |
| `$1`, `$2` | Individual arguments by index |
| `${CLAUDE_SKILL_DIR}` | Directory containing this SKILL.md |
| `` !`command` `` | Dynamic: runs a shell command and injects output |

### Skill Design Guidelines

1. **Under 500 lines** — skills share the main context window. Use supporting files for reference material.
2. **Include trigger phrases** in the description — Claude auto-invokes skills based on description matching
3. **Use `$ARGUMENTS`** to accept user input
4. **Delegate to agents** for heavy work — skills orchestrate, agents implement
5. **Include process steps** — Claude follows numbered steps more reliably than prose

---

## Adding Hooks

Hooks are the **only enforced component** — they run as real processes outside Claude's control. Claude cannot skip, ignore, or bypass a hook.

### How Hooks Work

```
User request → Claude decides to use a tool
                        ↓
              PreToolUse hooks fire ──→ Hook script reads JSON from stdin
                        ↓                        ↓
              Hook returns decision ←── Script writes JSON to stdout
                        ↓
              allow: tool executes       deny: tool is blocked
                        ↓                        ↓
              PostToolUse hooks fire     Claude sees denial reason
                        ↓
              Hook provides feedback
```

### hooks.json Format

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Write|Edit",
        "hooks": [
          {
            "type": "command",
            "command": "node \"${CLAUDE_PLUGIN_ROOT}/scripts/hooks/my-hook.js\"",
            "statusMessage": "Running my check...",
            "timeout": 10
          }
        ],
        "description": "Human-readable description of what this hook does."
      }
    ],
    "PostToolUse": [
      {
        "matcher": ".*",
        "hooks": [
          {
            "type": "command",
            "command": "node \"${CLAUDE_PLUGIN_ROOT}/scripts/hooks/my-hook.js\"",
            "async": true,
            "timeout": 5
          }
        ]
      }
    ]
  }
}
```

### Hook Events

| Event | Matcher On | Can Block? | When to Use |
|-------|-----------|-----------|-------------|
| `PreToolUse` | Tool name regex | Yes (`permissionDecision: "deny"`) | Block dangerous operations before they happen |
| `PostToolUse` | Tool name regex | No (feedback only) | Format code, check quality, log activity |
| `Stop` | (no matcher) | Yes (`decision: "block"`) | End-of-response checks |
| `SessionStart` | Start type | No | Environment setup |

### Writing a Hook Script

Every hook script follows this pattern:

```javascript
#!/usr/bin/env node
'use strict';

function main() {
  let raw = '';
  process.stdin.setEncoding('utf8');

  // 1. Read JSON from stdin (capped at 1MB)
  process.stdin.on('data', chunk => {
    if (raw.length < 1024 * 1024) {
      raw += chunk.substring(0, 1024 * 1024 - raw.length);
    }
  });

  process.stdin.on('end', () => {
    try {
      const input = JSON.parse(raw);

      // 2. Extract relevant fields
      const toolInput = input.tool_input || {};
      const filePath = toolInput.file_path || '';
      const command = toolInput.command || '';
      const content = toolInput.content || '';

      // 3. Apply your check
      if (shouldBlock(content)) {
        // BLOCK: return deny decision
        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            permissionDecision: 'deny',
            permissionDecisionReason: 'Why this was blocked'
          }
        }));
      } else if (shouldWarn(content)) {
        // WARN: return additional context
        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            additionalContext: 'Warning message Claude will see'
          }
        }));
      }
      // ALLOW: output nothing, exit 0
    } catch (e) {
      process.stderr.write(`hook error: ${e.message}\n`);
    }

    process.exit(0);
  });
}

main();
```

### Hook Output Reference

**PreToolUse — block a tool call:**
```json
{
  "hookSpecificOutput": {
    "hookEventName": "PreToolUse",
    "permissionDecision": "deny",
    "permissionDecisionReason": "Explanation shown to Claude"
  }
}
```

**PreToolUse — warn but allow:**
```json
{
  "hookSpecificOutput": {
    "hookEventName": "PreToolUse",
    "additionalContext": "Warning message added to Claude's context"
  }
}
```

**PostToolUse — provide feedback:**
```json
{
  "hookSpecificOutput": {
    "hookEventName": "PostToolUse",
    "additionalContext": "Feedback message for Claude"
  }
}
```

**Stop — force Claude to continue:**
```json
{
  "decision": "block",
  "reason": "Why Claude should not stop yet"
}
```

### Exit Codes

| Code | Meaning |
|------|---------|
| `0` | Success. stdout is parsed for JSON decisions. |
| `2` | Hard block. stderr is shown to Claude as an error. |
| Other | Non-blocking error. stderr shown in verbose mode only. |

### Hook Design Guidelines

1. **Always use `JSON.parse()`** — never grep/regex for JSON fields (breaks on whitespace)
2. **Cap stdin at 1MB** — prevents memory issues on large tool inputs
3. **Use `async: true`** for logging/telemetry hooks — don't block tool execution
4. **Keep timeouts short** (5-10s) — hooks run on every matching tool call
5. **Make scripts executable** (`chmod +x`)
6. **Use `${CLAUDE_PLUGIN_ROOT}`** for all file paths in hooks.json
7. **Write tests** — security hooks that silently fail create false confidence
8. **Handle errors gracefully** — a crashing hook should not block legitimate work

---

## Adding MCP Servers

MCP (Model Context Protocol) servers expose external tools to Claude. They run as separate processes and communicate via stdio or HTTP.

### .mcp.json Format

```json
{
  "mcpServers": {
    "server-name": {
      "command": "npx",
      "args": ["@some/mcp-server@latest", "--flag", "value"],
      "env": {
        "API_KEY": "${MY_API_KEY}"
      }
    }
  }
}
```

### Transport Types

| Type | Format | Use When |
|------|--------|----------|
| stdio | `"command": "npx", "args": [...]` | Local tools, CLIs |
| HTTP | `"type": "http", "url": "..."` | Remote services |
| SSE | `"type": "sse", "url": "..."` | Event streaming |

### When to Use MCP vs Hooks vs Skills

| Need | Use |
|------|-----|
| Block or modify tool calls | **Hook** (PreToolUse) |
| Add new tools Claude can call | **MCP server** |
| Add knowledge/process Claude follows | **Skill** |
| Add a delegatable specialist | **Agent** |
| Run checks after tool calls | **Hook** (PostToolUse) |

---

## Testing Your Changes

### Validate Plugin Structure

```bash
claude plugin validate .
```

### Test Hooks

```bash
# Run the full test suite
node tests/hooks.test.js

# Test a single hook manually
echo '{"tool_input":{"file_path":"test.ts","content":"secret"}}' | \
  node scripts/hooks/secret-scanner.js
```

### Test Skills

Load the plugin and invoke the skill:
```bash
claude --plugin-dir .
# Then inside Claude Code:
/my-new-skill test arguments
```

### Test Agents

```bash
claude --plugin-dir .
# Then ask Claude to delegate to your agent:
# "Use the db-engineer agent to design a schema for..."
```

### Reload After Changes

Inside Claude Code, run `/reload-plugins` to pick up changes without restarting.

---

## Best Practices

### General

- **Start small** — add one agent/skill/hook, test it, then expand
- **Keep skills under 500 lines** — they consume the main context window
- **Agent bodies can be longer** — they get isolated 200K context windows
- **Use `${CLAUDE_PLUGIN_ROOT}`** for all paths — plugins are installed to unpredictable locations
- **Version in plugin.json** — bump version before distributing (unchanged versions skip updates due to caching)

### For Enterprise

- **Test security hooks** — a secret scanner that doesn't work is worse than none
- **Use async for logging** — don't slow down the developer experience
- **Customize the design system** — replace placeholder tokens with your organization's values
- **Audit trail** — the audit logger writes to `${CLAUDE_PLUGIN_DATA}/audit/` which persists across plugin updates
- **Review hook scripts** like production code — they're your security boundary

### Common Pitfalls

| Pitfall | Solution |
|---------|----------|
| Components inside `.claude-plugin/` | Only `plugin.json` goes there. Everything else at plugin root. |
| Relative paths in hooks.json | Use `${CLAUDE_PLUGIN_ROOT}/scripts/...` |
| Skill too large (500+ lines) | Split into SKILL.md + reference files |
| Hook crashes silently | Always wrap in try/catch, write errors to stderr |
| Agent has too many tools | Restrict to what it actually needs |
| Hardcoded file paths | Use `${CLAUDE_PLUGIN_ROOT}` and `${CLAUDE_PLUGIN_DATA}` |
