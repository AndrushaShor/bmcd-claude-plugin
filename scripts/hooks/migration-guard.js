#!/usr/bin/env node
/**
 * PreToolUse hook: Migration Safety Guard
 * Detects database migration files and warns/blocks destructive schema changes.
 *
 * Blocks: DROP TABLE, DROP COLUMN without backup plan
 * Warns: NOT NULL without default, RENAME operations, data migrations mixed
 *        with schema changes, missing down/rollback migration
 *
 * Input: Claude Code PreToolUse JSON on stdin (Write/Edit)
 * Output: JSON with permissionDecision or additionalContext on stdout
 */

'use strict';

const path = require('path');

// Patterns that identify migration files
const MIGRATION_PATH_PATTERNS = [
  /\/migrations?\//i,
  /\/alembic\//i,
  /\/flyway\//i,
  /\/liquibase\//i,
  /\/knex\/migrations\//i,
  /\/prisma\/migrations\//i,
  /\/drizzle\//i,
  /\/db\/migrate\//i,
  /\/sequelize\/migrations\//i,
  /\.migration\.(ts|js|py|sql)$/i,
  /\/migrate_.*\.(py|sql)$/i,
  /\/\d{4,}_.*\.(up|down)\.(sql)$/i,
];

// Destructive operations that should be BLOCKED
const BLOCKED_OPERATIONS = [
  {
    pattern: /DROP\s+TABLE\s+(?!IF\s+EXISTS)/i,
    reason: 'DROP TABLE without IF EXISTS. This will fail if the table is already gone and is irreversible. Use a data backup strategy.'
  },
  {
    pattern: /DROP\s+DATABASE\b/i,
    reason: 'DROP DATABASE in a migration is extremely dangerous. This should never be automated.'
  },
  {
    pattern: /TRUNCATE\s+TABLE\b/i,
    reason: 'TRUNCATE in a migration permanently deletes all data. Use DELETE with conditions or backup first.'
  },
];

// Operations that should trigger WARNINGS
const WARNING_OPERATIONS = [
  {
    pattern: /DROP\s+TABLE\s+IF\s+EXISTS/i,
    warning: 'DROP TABLE IF EXISTS detected. Ensure data has been backed up or migrated before running this.'
  },
  {
    pattern: /DROP\s+COLUMN\b/i,
    warning: 'DROP COLUMN is irreversible. Ensure: (1) no code reads this column, (2) data has been backed up, (3) rollback migration adds the column back with data restoration.'
  },
  {
    pattern: /ALTER\s+TABLE\s+\w+\s+(?:ALTER|MODIFY)\s+COLUMN\s+\w+\s+.*NOT\s+NULL(?!\s+DEFAULT)/i,
    warning: 'Adding NOT NULL constraint without a DEFAULT value. Existing rows with NULL will cause this migration to fail. Add a DEFAULT or backfill data first.'
  },
  {
    pattern: /ADD\s+(?:COLUMN\s+)?\w+\s+\w+(?:\([^)]*\))?\s+NOT\s+NULL(?!\s+DEFAULT)/i,
    warning: 'Adding a NOT NULL column without DEFAULT. This will fail on tables with existing data. Add a DEFAULT value or make it nullable first, then backfill.'
  },
  {
    pattern: /RENAME\s+(?:TABLE|COLUMN)\b/i,
    warning: 'RENAME operation detected. Ensure all application code has been updated to use the new name. Consider a two-phase approach: (1) add new name, (2) migrate references, (3) drop old name.'
  },
  {
    pattern: /ALTER\s+TABLE\s+\w+\s+ALTER\s+COLUMN\s+\w+\s+TYPE\b/i,
    warning: 'Column type change detected. This may require a table rewrite for large tables (locking the table). Consider creating a new column, backfilling, then swapping.'
  },
  {
    pattern: /CREATE\s+(?:UNIQUE\s+)?INDEX(?!\s+CONCURRENTLY)/i,
    warning: 'CREATE INDEX without CONCURRENTLY. For large tables, this will lock the table. Use CREATE INDEX CONCURRENTLY (PostgreSQL) or equivalent.'
  },
  {
    pattern: /INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM/i,
    warning: 'Data manipulation in a schema migration. Consider separating data migrations from schema migrations for safer rollback.'
  },
];

function isMigrationFile(filePath) {
  return MIGRATION_PATH_PATTERNS.some(p => p.test(filePath));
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
      const content = toolInput.content || toolInput.new_string || '';

      // Only check migration files
      if (!filePath || !isMigrationFile(filePath)) {
        process.exit(0);
        return;
      }

      if (!content) {
        // Even without content, warn that a migration file is being touched
        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            additionalContext:
              '⚠ MIGRATION FILE: You are modifying a database migration. ' +
              'Ensure: (1) migration is reversible, (2) backward-compatible with running code, ' +
              '(3) tested against a copy of production data.'
          }
        }));
        process.exit(0);
        return;
      }

      // Check for blocked operations
      for (const { pattern, reason } of BLOCKED_OPERATIONS) {
        if (pattern.test(content)) {
          process.stdout.write(JSON.stringify({
            hookSpecificOutput: {
              hookEventName: 'PreToolUse',
              permissionDecision: 'deny',
              permissionDecisionReason:
                `MIGRATION BLOCKED: ${reason}\nFile: ${path.basename(filePath)}`
            }
          }));
          process.exit(0);
          return;
        }
      }

      // Check for warning operations
      const warnings = [];
      for (const { pattern, warning } of WARNING_OPERATIONS) {
        if (pattern.test(content)) {
          warnings.push(warning);
        }
      }

      if (warnings.length > 0) {
        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            additionalContext:
              `⚠ MIGRATION SAFETY — ${path.basename(filePath)}:\n` +
              warnings.map(w => `• ${w}`).join('\n')
          }
        }));
      } else {
        // Generic migration reminder
        process.stdout.write(JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            additionalContext:
              `Migration file detected: ${path.basename(filePath)}. ` +
              'Ensure this migration is reversible and has been tested against production-like data.'
          }
        }));
      }
    } catch (e) {
      process.stderr.write(`migration-guard error: ${e.message}\n`);
    }

    process.exit(0);
  });
}

main();
