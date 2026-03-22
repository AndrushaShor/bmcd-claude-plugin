#!/usr/bin/env node
/**
 * PreToolUse hook: Secret Scanner
 * Blocks Write/Edit operations that would embed secrets into files.
 *
 * Scans file content for known secret patterns (API keys, tokens, passwords,
 * private keys, connection strings). Returns permissionDecision: "deny" if
 * any secrets are detected.
 *
 * Input: Claude Code PreToolUse JSON on stdin
 * Output: JSON with permissionDecision on stdout
 */

'use strict';

const SECRET_PATTERNS = [
  // AWS
  { name: 'AWS Access Key', pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'AWS Secret Key', pattern: /(?:aws_secret_access_key|secret_key)\s*[=:]\s*['"]?[A-Za-z0-9/+=]{40}\b/i },

  // GitHub
  { name: 'GitHub PAT (classic)', pattern: /\bghp_[A-Za-z0-9]{36,}\b/ },
  { name: 'GitHub PAT (fine-grained)', pattern: /\bgithub_pat_[A-Za-z0-9_]{82,}\b/ },
  { name: 'GitHub OAuth', pattern: /\bgho_[A-Za-z0-9]{36,}\b/ },
  { name: 'GitHub App Token', pattern: /\b(ghu|ghs)_[A-Za-z0-9]{36,}\b/ },

  // Google / GCP
  { name: 'Google API Key', pattern: /\bAIza[A-Za-z0-9_-]{35}\b/ },

  // Stripe
  { name: 'Stripe Secret Key', pattern: /\bsk_(live|test)_[A-Za-z0-9]{10,}\b/ },
  { name: 'Stripe Publishable Key', pattern: /\bpk_(live|test)_[A-Za-z0-9]{10,}\b/ },

  // Slack
  { name: 'Slack Token', pattern: /\bxox[bporas]-[A-Za-z0-9-]{10,}\b/ },
  { name: 'Slack Webhook', pattern: /hooks\.slack\.com\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[A-Za-z0-9]+/ },

  // Generic secrets
  { name: 'Private Key', pattern: /-----BEGIN\s+(RSA|DSA|EC|OPENSSH|PGP)?\s*PRIVATE KEY-----/ },
  { name: 'Generic API Key Assignment', pattern: /(?:api_key|apikey|api_secret|secret_key|access_token|auth_token)\s*[=:]\s*['"][A-Za-z0-9_\-/.+=]{20,}['"]/i },
  { name: 'Bearer Token', pattern: /['"]Bearer\s+[A-Za-z0-9_\-/.+=]{20,}['"]/ },
  { name: 'Connection String with Password', pattern: /(?:mongodb|postgres|mysql|redis|amqp):\/\/[^:]+:[^@\s]+@[^\s]+/ },
  { name: 'Password Assignment', pattern: /(?:password|passwd|pwd)\s*[=:]\s*['"][^'"]{8,}['"]/i },

  // Azure
  { name: 'Azure Storage Key', pattern: /\b[A-Za-z0-9/+=]{88}\b/ },

  // JWT
  { name: 'JWT Token', pattern: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/ },

  // npm
  { name: 'npm Token', pattern: /\bnpm_[A-Za-z0-9]{36}\b/ },

  // Anthropic / OpenAI
  { name: 'Anthropic API Key', pattern: /\bsk-ant-[A-Za-z0-9_-]{90,}\b/ },
  { name: 'OpenAI API Key', pattern: /\bsk-[A-Za-z0-9]{48,}\b/ },
];

// Files that are expected to contain secret-like patterns
const ALLOWLISTED_PATHS = [
  /\.env\.example$/,
  /\.env\.sample$/,
  /\.env\.template$/,
  /secret-scanner\.js$/,    // this file itself
  /hooks\.json$/,           // hook config
  /\.test\.(js|ts|py)$/,   // test files with mock secrets
  /\.spec\.(js|ts|py)$/,
  /test_.*\.py$/,
  /mock/i,
  /fixture/i,
  /\.md$/,                  // documentation
  /CHANGELOG/i,
];

function isAllowlisted(filePath) {
  return ALLOWLISTED_PATHS.some(pattern => pattern.test(filePath));
}

function scanForSecrets(content) {
  const findings = [];
  const lines = content.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // Skip comments
    if (/^\s*(#|\/\/|\/\*|\*|--)\s/.test(line)) continue;

    for (const { name, pattern } of SECRET_PATTERNS) {
      if (pattern.test(line)) {
        findings.push({ name, line: i + 1 });
      }
    }
  }

  return findings;
}

function main() {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', chunk => {
    if (raw.length < 1024 * 1024) {
      raw += chunk.substring(0, 1024 * 1024 - raw.length);
    }
  });

  process.stdin.on('end', () => {
    try {
      const input = JSON.parse(raw);
      const toolInput = input.tool_input || {};
      const filePath = toolInput.file_path || '';

      if (isAllowlisted(filePath)) {
        process.exit(0);
        return;
      }

      // For Write: scan the full content
      // For Edit: scan the new_string
      const contentToScan = toolInput.content || toolInput.new_string || '';

      if (!contentToScan) {
        process.exit(0);
        return;
      }

      const findings = scanForSecrets(contentToScan);

      if (findings.length > 0) {
        const summary = findings
          .map(f => `  - ${f.name} (line ${f.line})`)
          .join('\n');

        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            permissionDecision: 'deny',
            permissionDecisionReason:
              `SECRET DETECTED — blocking write to ${filePath}.\n` +
              `Found ${findings.length} potential secret(s):\n${summary}\n\n` +
              `Use environment variables or a secret manager instead of hardcoding secrets.`
          }
        }));
      }
    } catch (e) {
      process.stderr.write(`secret-scanner error: ${e.message}\n`);
    }

    process.exit(0);
  });
}

main();
