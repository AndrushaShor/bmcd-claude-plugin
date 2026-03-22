---
name: security-audit
description: "Security analysis using OWASP Top 10 and STRIDE threat modeling. Reviews code for vulnerabilities, checks authentication/authorization, validates input handling, and identifies data exposure risks. Use when reviewing security, before deployment, or when handling sensitive data. Triggers on: security, vulnerability, auth, OWASP, threat model, secrets."
argument-hint: [file, directory, or feature to audit]
user-invocable: true
---

# Security Audit

Comprehensive security analysis combining OWASP Top 10 checks with STRIDE threat modeling.

## What to Audit

If arguments provided: Audit `$ARGUMENTS`
If no arguments: Audit all uncommitted changes

## Six Security Questions (Ask for Every Feature)

1. **Who can access this?** — Is authentication required and enforced?
2. **Are they allowed to?** — Is authorization checked (not just authentication)?
3. **Can they see more than they should?** — Are responses filtered to authorized data only?
4. **Can they do more than they should?** — Is privilege escalation prevented?
5. **Can they break it for others?** — Are rate limits and resource constraints in place?
6. **Will we know if they do?** — Is audit logging capturing security-relevant events?

## OWASP Top 10 Checklist

| # | Category | What to Check |
|---|----------|--------------|
| A01 | Broken Access Control | Missing auth checks, IDOR, path traversal, CORS misconfiguration |
| A02 | Cryptographic Failures | Weak algorithms, plaintext secrets, missing encryption at rest/transit |
| A03 | Injection | SQL injection, XSS, command injection, LDAP injection |
| A04 | Insecure Design | Missing threat model, no defense in depth, trust boundary violations |
| A05 | Security Misconfiguration | Default credentials, verbose errors, unnecessary features enabled |
| A06 | Vulnerable Components | Outdated dependencies, known CVEs, unpatched libraries |
| A07 | Auth Failures | Weak passwords allowed, missing MFA, session fixation |
| A08 | Data Integrity Failures | Missing integrity checks, insecure deserialization, unsigned updates |
| A09 | Logging Failures | Missing audit logs, log injection, sensitive data in logs |
| A10 | SSRF | Unvalidated URLs, internal service access, cloud metadata exposure |

## STRIDE Threat Model

For each component or data flow, evaluate:

| Threat | Question | Mitigation |
|--------|----------|-----------|
| **S**poofing | Can someone pretend to be someone else? | Strong authentication |
| **T**ampering | Can data be modified in transit/storage? | Integrity checks, signing |
| **R**epudiation | Can actions be denied? | Audit logging |
| **I**nformation Disclosure | Can unauthorized data be accessed? | Encryption, access control |
| **D**enial of Service | Can the system be made unavailable? | Rate limiting, resource caps |
| **E**levation of Privilege | Can users gain unauthorized access? | Least privilege, authorization |

## Process

Spawn the `qa-reviewer` agent with security focus:

```
Task: Security audit of [target]
Context: [files, feature description, data flow]
Constraints:
  - Apply all 6 security questions
  - Check OWASP Top 10 categories
  - Run STRIDE threat model on key components
  - Check for hardcoded secrets (API keys, passwords, tokens)
  - Verify input validation on all system boundaries
Expected output:
  - Threat model summary
  - Vulnerability findings by severity
  - Specific file:line references
  - Concrete remediation for each finding
```

## Output Format

```markdown
## Security Audit Results

### Threat Model
[STRIDE analysis of key components]

### Findings

#### CRITICAL
- **[file:line]** [OWASP category] — [description] → [remediation]

#### HIGH
- **[file:line]** [OWASP category] — [description] → [remediation]

#### MEDIUM / LOW
- ...

### Recommendations
[Prioritized list of security improvements]
```

## Automatic Checks

These can be run automatically (no LLM needed):
- `grep -rn "password\|secret\|api_key\|token" --include="*.py" --include="*.ts" --include="*.js" --include="*.go"` — hardcoded secrets
- `npm audit` / `pip-audit` / `cargo audit` — dependency vulnerabilities
- `bandit` (Python) / `gosec` (Go) — static analysis
