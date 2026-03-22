---
name: plan-feature
description: "Feature planning workflow inspired by BMAD methodology. Facilitates structured discovery of requirements, architecture decisions, and implementation strategy. Produces a comprehensive plan document. Use when starting a new feature, project, or significant change."
argument-hint: <feature or project description>
user-invocable: true
---

# Plan Feature

A structured planning workflow that takes you from idea to implementation-ready plan.

## Input
Feature/project description: $ARGUMENTS

## Planning Tracks

Choose the appropriate track based on scope:

### Quick Track (< 15 stories, simple feature)
1. Requirements summary (what and why)
2. Technical approach (how)
3. Task breakdown with estimates
4. Acceptance criteria
→ Output: Plan document

### Standard Track (15-50 stories, product feature)
1. Requirements discovery
2. Architecture design
3. Epic and story breakdown
4. Implementation readiness check
→ Output: Plan document + ADRs

### Enterprise Track (50+ stories, platform/system)
1. Requirements discovery with stakeholder analysis
2. Architecture design with security review
3. Epic and story breakdown with dependency mapping
4. Risk assessment and mitigation plan
5. Implementation readiness check
→ Output: Plan document + ADRs + Risk register

## Phase 1: Requirements Discovery

Facilitate discovery through questions, not templates:

1. **Problem**: What problem does this solve? Who has this problem?
2. **Success**: How will we know this works? What metrics matter?
3. **Scope**: What's in scope? What's explicitly out of scope?
4. **Constraints**: Timeline? Technology? Compatibility? Budget?
5. **Risks**: What could go wrong? What's unknown?

Capture as:
```markdown
## Requirements

### Problem Statement
[Clear, specific problem description]

### Success Criteria
- [ ] [Measurable criterion 1]
- [ ] [Measurable criterion 2]

### Scope
**In scope**: [list]
**Out of scope**: [list]

### Constraints
- [Constraint 1]
- [Constraint 2]

### Risks
| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|-----------|
| ... | High/Med/Low | High/Med/Low | ... |
```

## Phase 2: Architecture Design

Spawn the `architect` agent for Standard and Enterprise tracks:
```
Task: Design the architecture for: [feature description]
Context: [requirements from Phase 1]
Expected output: Component design, API contracts, data model, ADRs
```

For Quick Track, include a brief technical approach section:
```markdown
## Technical Approach

### Components Affected
- [Component 1]: [what changes]
- [Component 2]: [what changes]

### Key Decisions
- [Decision 1]: [chosen approach] because [reason]
```

## Phase 3: Story Breakdown

Break the feature into implementable stories:

```markdown
## Stories

### Epic: [Epic Name]

#### Story 1: [Story Title]
**As a** [user type]
**I want** [capability]
**So that** [benefit]

**Acceptance Criteria:**
- Given [context], when [action], then [expected result]
- Given [context], when [action], then [expected result]

**Tasks:**
- [ ] Write failing tests for [criteria]
- [ ] Implement [component]
- [ ] Update [documentation]

**Estimate:** [S/M/L or hours]
```

## Phase 4: Implementation Readiness Check

Before marking the plan complete, verify:

- [ ] All stories have clear acceptance criteria
- [ ] Stories are small enough to implement in one session (< 200 lines)
- [ ] Dependencies between stories are identified and ordered
- [ ] Technical approach covers all stories
- [ ] Test strategy is clear for each story
- [ ] No ambiguous requirements remain
- [ ] Security considerations are addressed

## Output Format

Save the plan document using the Write tool:

```markdown
# Plan: [Feature Name]
Date: [today]
Track: Quick | Standard | Enterprise
Status: Draft | Ready | In Progress | Complete

## Requirements
[From Phase 1]

## Architecture
[From Phase 2]

## Stories
[From Phase 3]

## Implementation Order
1. [Story X] — foundation, no dependencies
2. [Story Y] — depends on Story X
3. [Story Z] — depends on Story Y

## Readiness Check
[From Phase 4]
```
