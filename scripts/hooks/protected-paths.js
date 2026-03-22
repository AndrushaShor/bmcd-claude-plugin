#!/usr/bin/env node
/**
 * PreToolUse hook: Protected Path Guard
 * Blocks or warns on writes to sensitive file paths.
 *
 * Blocked paths: .env files with real secrets, credential files, private keys.
 * Warning paths: CI/CD configs, auth modules, database schemas, lock files.
 *
 * Input: Claude Code PreToolUse JSON on stdin
 * Output: JSON with permissionDecision on stdout
 */

'use strict';

// Paths that are BLOCKED from modification without explicit override
const BLOCKED_PATHS = [
  { pattern: /\/\.env$/, reason: '.env files contain secrets. Edit them manually, not through Claude.' },
  { pattern: /\/\.env\.local$/, reason: '.env.local files contain secrets. Edit them manually.' },
  { pattern: /\/\.env\.production$/, reason: 'Production environment files must be edited manually.' },
  { pattern: /\.pem$/, reason: 'PEM certificate files should not be modified by AI agents.' },
  { pattern: /\.key$/, reason: 'Private key files should not be modified by AI agents.' },
  { pattern: /\/id_rsa/, reason: 'SSH private keys must not be modified by AI agents.' },
  { pattern: /\/id_ed25519/, reason: 'SSH private keys must not be modified by AI agents.' },
  { pattern: /credentials\.json$/, reason: 'Credential files should not be modified by AI agents.' },
  { pattern: /\/\.aws\//, reason: 'AWS configuration files should not be modified by AI agents.' },
  { pattern: /\/\.gcloud\//, reason: 'GCloud configuration files should not be modified by AI agents.' },
  { pattern: /\/\.kube\/config/, reason: 'Kubernetes config files should not be modified by AI agents.' },
  { pattern: /\/\.npmrc$/, reason: '.npmrc may contain auth tokens. Edit manually.' },
  { pattern: /\/\.pypirc$/, reason: '.pypirc contains PyPI credentials. Edit manually.' },
];

// Paths that trigger a WARNING (additionalContext) but are allowed
const WARNING_PATHS = [
  { pattern: /\.github\/workflows\//, warning: 'Modifying CI/CD workflow — verify no secrets are exposed and actions are from trusted sources.' },
  { pattern: /\.gitlab-ci\.yml$/, warning: 'Modifying CI/CD config — verify no secrets are exposed.' },
  { pattern: /Dockerfile$/, warning: 'Modifying Dockerfile — verify no secrets are copied into the image and base image is pinned.' },
  { pattern: /docker-compose/, warning: 'Modifying docker-compose — verify no secrets are hardcoded in environment variables.' },
  { pattern: /(?:auth|authentication|authorization).*\.(ts|js|py|go|rs)$/i, warning: 'Modifying authentication code — ensure security review is conducted.' },
  { pattern: /\/migrations?\//, warning: 'Modifying database migration — ensure backward compatibility and test rollback.' },
  { pattern: /package-lock\.json$/, warning: 'Modifying package-lock.json directly — prefer npm install to update dependencies safely.' },
  { pattern: /poetry\.lock$/, warning: 'Modifying poetry.lock directly — prefer poetry update to update dependencies safely.' },
  { pattern: /\/terraform\//, warning: 'Modifying infrastructure code — review for security implications and plan before apply.' },
  { pattern: /\.tf$/, warning: 'Modifying Terraform config — review for security and plan before apply.' },
];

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
      const filePath = (input.tool_input || {}).file_path || '';

      if (!filePath) {
        process.exit(0);
        return;
      }

      // Check blocked paths
      for (const { pattern, reason } of BLOCKED_PATHS) {
        if (pattern.test(filePath)) {
          process.stdout.write(JSON.stringify({
            hookSpecificOutput: {
              hookEventName: 'PreToolUse',
              permissionDecision: 'deny',
              permissionDecisionReason: `PROTECTED PATH: ${reason}\nFile: ${filePath}`
            }
          }));
          process.exit(0);
          return;
        }
      }

      // Check warning paths
      const warnings = [];
      for (const { pattern, warning } of WARNING_PATHS) {
        if (pattern.test(filePath)) {
          warnings.push(warning);
        }
      }

      if (warnings.length > 0) {
        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            additionalContext: `⚠ SENSITIVE FILE: ${warnings.join(' | ')}`
          }
        }));
      }
    } catch (e) {
      process.stderr.write(`protected-paths error: ${e.message}\n`);
    }

    process.exit(0);
  });
}

main();
