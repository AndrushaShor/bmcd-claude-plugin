#!/usr/bin/env node
/**
 * PostToolUse hook: Audit Logger
 * Logs all tool invocations to a session audit file for compliance tracking.
 *
 * Creates a JSONL audit trail at ${CLAUDE_PLUGIN_DATA}/audit/<date>.jsonl
 * Each entry includes: timestamp, tool name, file paths, commands, and outcomes.
 *
 * Runs async so it never blocks tool execution.
 *
 * Input: Claude Code PostToolUse JSON on stdin
 * Output: None (writes to audit file)
 */

'use strict';

const fs = require('fs');
const path = require('path');

function getAuditDir() {
  const pluginData = process.env.CLAUDE_PLUGIN_DATA;
  if (pluginData) {
    return path.join(pluginData, 'audit');
  }
  // Fallback: project-local
  return path.join(process.cwd(), '.claude', 'audit');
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

      const auditDir = getAuditDir();
      fs.mkdirSync(auditDir, { recursive: true });

      const date = new Date().toISOString().split('T')[0];
      const auditFile = path.join(auditDir, `${date}.jsonl`);

      // Build a minimal audit entry (avoid logging full file contents)
      const entry = {
        timestamp: new Date().toISOString(),
        session_id: input.session_id || 'unknown',
        tool: input.tool_name || input.hook_event_name || 'unknown',
        event: input.hook_event_name || 'PostToolUse',
      };

      // Extract relevant info without logging sensitive content
      const toolInput = input.tool_input || {};

      if (toolInput.file_path) {
        entry.file = toolInput.file_path;
      }
      if (toolInput.command) {
        // Log command but redact potential secrets
        const sanitizedCmd = toolInput.command
          .replace(/(?:password|token|secret|key|auth)\s*[=:]\s*\S+/gi, '[REDACTED]')
          .replace(/ghp_[A-Za-z0-9]+/g, '[GITHUB_TOKEN]')
          .replace(/sk-[A-Za-z0-9]+/g, '[API_KEY]')
          .replace(/Bearer\s+\S+/g, 'Bearer [REDACTED]');
        entry.command = sanitizedCmd.substring(0, 500);
      }
      if (toolInput.pattern) {
        entry.pattern = toolInput.pattern;
      }

      // Log tool response status (not content)
      const toolResponse = input.tool_response || {};
      if (toolResponse.success !== undefined) {
        entry.success = toolResponse.success;
      }
      if (toolResponse.filePath) {
        entry.resultFile = toolResponse.filePath;
      }

      fs.appendFileSync(auditFile, JSON.stringify(entry) + '\n');
    } catch (e) {
      // Audit logging should never fail visibly
      process.stderr.write(`audit-logger error: ${e.message}\n`);
    }

    process.exit(0);
  });
}

main();
