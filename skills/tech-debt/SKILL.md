---
name: tech-debt
description: "Technical debt tracking, prioritization, and paydown planning. Classifies debt by type, estimates interest cost, and recommends paydown strategies. Use when taking shortcuts, discovering suboptimal code, or planning debt paydown sprints. Triggers on: technical debt, tech debt, shortcut, hack, temporary, TODO cleanup, refactor plan, code quality backlog."
argument-hint: [debt item description or 'audit' to scan codebase]
user-invocable: true
---

# Technical Debt Management

Track, classify, prioritize, and pay down technical debt deliberately.

## Input
Debt item or action: $ARGUMENTS

## Actions

### Record New Debt

When taking a deliberate shortcut:

```markdown
## TD-[NNN]: [Title]

**Type**: Deliberate Prudent | Deliberate Reckless | Inadvertent Prudent | Inadvertent Reckless
**Created**: [date]
**Location**: [file:line]
**Interest**: [annual cost in developer-hours]

### Description
[What shortcut was taken and why]

### Impact
[What problems this causes over time]

### Paydown Plan
[What the proper fix looks like]

### Effort
[Estimated hours to fix]
```

### Debt Quadrant Classification

| | Reckless | Prudent |
|---|---------|---------|
| **Deliberate** | "We don't have time for design" — high risk, fix soon | "We know the right way but ship now, fix next sprint" — acceptable if tracked |
| **Inadvertent** | "What's layered architecture?" — training issue | "Now we know a better way" — natural learning |

### Audit Codebase

If `$ARGUMENTS` contains "audit", scan for common debt indicators:

1. **Search for markers**: `TODO`, `FIXME`, `HACK`, `WORKAROUND`, `TEMP`, `XXX`
2. **Check for**: Large files (> 400 lines), deeply nested code (> 4 levels), duplicated logic
3. **Review**: Test coverage gaps, outdated dependencies, missing error handling

### Prioritize Debt

Score each item: **Priority = Interest / Effort**

| Priority Score | Action |
|---------------|--------|
| > 2.0 | Fix immediately — high interest, low effort |
| 1.0 - 2.0 | Schedule for next sprint |
| 0.5 - 1.0 | Add to backlog |
| < 0.5 | Accept and monitor |

### Paydown Strategies

1. **Boy Scout Rule**: Leave code better than you found it. When touching a file for a feature, fix one small debt item.
2. **Debt Sprint**: Dedicate 20% of sprint capacity to debt reduction.
3. **Strangler Pattern**: Gradually replace legacy code as new features are built alongside it.
4. **Big Bang**: Rewrite a component entirely (high risk, use only when incremental approach is impractical).

## Debt Budget

Recommended limits:
- **Per file**: Max 2 active debt items
- **Per module**: Max 5 active debt items
- **Per project**: Max 20 active debt items
- **New debt**: Must track a paydown date when creating deliberate debt

If limits are exceeded, prioritize paydown before adding new features.
