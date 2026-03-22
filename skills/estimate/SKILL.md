---
name: estimate
description: "PERT-based task estimation with risk analysis. Decomposes work into estimable units, applies three-point estimates, and calculates expected duration with risk buffers. Use when estimating effort, sizing features, or planning timelines. Triggers on: estimate, how long, effort, sizing, timeline, how many hours, story points."
argument-hint: <task or feature to estimate>
user-invocable: true
---

# PERT-Based Estimation

Systematic estimation using decomposition, three-point estimates, and risk analysis.

## Input
Task to estimate: $ARGUMENTS

## Process

### Step 1: Decompose

Break the task into sub-tasks where each is:
- **< 8 hours** of work
- **Independent enough** to estimate separately
- **Concrete enough** to reason about implementation

### Step 2: Identify Unknowns

For each sub-task, categorize unknowns:

| Type | Example | Impact |
|------|---------|--------|
| Technical | "Never used this API before" | Increases pessimistic estimate |
| Domain | "Need to understand business rules" | Increases realistic estimate |
| External | "Waiting on third-party API access" | Adds blocking risk |
| Resource | "Shared database, may have contention" | Adds variability |

### Step 3: Three-Point Estimate

For each sub-task, estimate three scenarios:

| Scenario | Definition |
|----------|-----------|
| **Optimistic (O)** | Everything goes right, no surprises |
| **Realistic (R)** | Normal pace, typical minor issues |
| **Pessimistic (P)** | Major unexpected issues, learning curves |

### Step 4: Calculate PERT Expected Duration

```
Expected = (O + 4*R + P) / 6
Standard Deviation = (P - O) / 6
```

### Step 5: Apply Risk Multipliers

| Risk Level | Multiplier | When to Apply |
|------------|-----------|---------------|
| Low | 1.0 - 1.2x | Well-understood domain, familiar tech |
| Medium | 1.2 - 1.5x | Some unknowns, partially familiar |
| High | 1.5 - 2.0x | New technology, unclear requirements |
| Critical | 2.0 - 3.0x | Completely new domain, external dependencies |

### Step 6: Add Integration Buffer

Always add **20-30%** on top of the sum for:
- Integration between components
- Code review and revision cycles
- Testing and debugging
- Documentation

## Output Format

```markdown
## Estimate: [Task Name]

### Decomposition
| Sub-task | O | R | P | Expected | Risk | Adjusted |
|----------|---|---|---|----------|------|----------|
| Task 1   | 2h | 4h | 8h | 4.3h | Low (1.1x) | 4.7h |
| Task 2   | 1h | 2h | 6h | 2.5h | Med (1.3x) | 3.3h |
| Task 3   | 4h | 8h | 16h | 8.7h | High (1.5x) | 13.0h |

### Summary
- **Subtotal**: [sum of adjusted] hours
- **Integration buffer (25%)**: [buffer] hours
- **Total estimate**: [total] hours
- **Confidence level**: Low | Medium | High
- **Calendar time**: [total / productive hours per day] days

### Assumptions
- [Assumption 1]
- [Assumption 2]

### Risks
| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|-----------|
| [Risk 1] | High | High | [Mitigation] |

### Dependencies
- [Dependency 1 — blocking/non-blocking]
```

## Estimation Anti-Patterns

- **Round numbers** — "about 2 weeks" is not an estimate, it's a guess
- **Single-point estimates** — always provide a range
- **Ignoring unknowns** — unknown unknowns are the biggest risk
- **Anchoring** — don't let someone else's estimate bias yours
- **Planning fallacy** — compare with similar past work, not optimistic projection
