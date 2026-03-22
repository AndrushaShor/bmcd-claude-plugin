---
name: pr
description: "Pull request workflow automation. Creates PRs with auto-generated descriptions from diffs and commit history, fills PR templates, links issues, and suggests reviewers. Use when ready to create a PR, submit changes, or open a pull request. Triggers on: create PR, pull request, submit PR, open PR, merge request."
argument-hint: [optional: base branch or PR title]
user-invocable: true
---

# Pull Request Workflow

Automates PR creation with comprehensive descriptions, template compliance, and reviewer suggestions.

## Input
Optional arguments: $ARGUMENTS

## Process

### Step 1: Gather Context

Run these commands to understand the full scope of changes:

```bash
# Current branch and tracking
git branch --show-current
git rev-parse --abbrev-ref @{upstream} 2>/dev/null

# Determine base branch (default: main, fallback: master)
git rev-parse --verify main >/dev/null 2>&1 && echo "main" || echo "master"

# Full diff against base
git diff <base>...HEAD --stat
git diff <base>...HEAD

# All commits on this branch
git log <base>...HEAD --oneline

# Check for uncommitted changes
git status --porcelain
```

If there are uncommitted changes, warn the user and ask whether to commit first.

### Step 2: Detect PR Template

Check for PR template files:
```bash
# Common template locations
cat .github/PULL_REQUEST_TEMPLATE.md 2>/dev/null || \
cat .github/pull_request_template.md 2>/dev/null || \
cat docs/pull_request_template.md 2>/dev/null
```

If a template exists, fill it in based on the changes. If not, use the default format below.

### Step 3: Detect Related Issues

Look for issue references in:
- Commit messages (`#123`, `fixes #123`, `closes #123`)
- Branch name (e.g., `feature/PROJ-123-add-auth`)
- Recent user messages mentioning tickets

### Step 4: Suggest Reviewers

Check for a `CODEOWNERS` file:
```bash
cat .github/CODEOWNERS 2>/dev/null
```

Match changed file paths against CODEOWNERS patterns to suggest reviewers.

### Step 5: Create the PR

Push the branch and create the PR:

```bash
# Push with upstream tracking
git push -u origin $(git branch --show-current)

# Create PR
gh pr create \
  --title "<concise title under 70 chars>" \
  --body "$(cat <<'EOF'
## Summary
<1-3 bullet points describing WHAT changed and WHY>

## Changes
<Grouped list of changes by area>

## Test Plan
- [ ] <How to verify this works>
- [ ] <Edge cases tested>

## Checklist
- [ ] Tests pass
- [ ] No new warnings
- [ ] Accessibility verified (if UI changes)
- [ ] Documentation updated (if API changes)

## Related Issues
<Closes #NNN or Relates to #NNN>
EOF
)"
```

### PR Title Guidelines

- Under 70 characters
- Start with type: `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`
- Describe the WHAT, not the HOW
- No issue numbers in the title (put them in the body)

Examples:
- `feat: add project status dashboard with real-time updates`
- `fix: prevent duplicate submissions on asset creation form`
- `refactor: extract shared auth middleware into reusable module`

### PR Description Guidelines

- **Summary**: What changed and why (not how — the diff shows how)
- **Changes**: Grouped by area (frontend, backend, database, config)
- **Test Plan**: Specific, verifiable steps someone can follow
- **Breaking Changes**: Call out anything that affects other teams
- **Screenshots**: Include before/after for UI changes

## After Creation

Report back to the user:
- PR URL
- Title and summary
- Suggested reviewers (from CODEOWNERS)
- Any warnings (large diff, missing tests, uncommitted changes)
