#!/usr/bin/env node
/*
 * Stop hook (after each reply): NO commit, NO push. Work stays as plain files on disk.
 * Committing and pushing happen only when the session ends (session-end.js / workspace.js share).
 * This hook only makes sure changes are not left on main: if there are changes but no epic
 * branch yet, it asks the agent (once) to choose the epic.
 */
'use strict';
const fs = require('node:fs');
const L = require('./lib');

function main() {
  if (L.OFF || !L.isRepo()) return;
  let input = {};
  try { input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { /* no payload */ }

  if (!L.identity().name) return;
  if (L.epicOf(L.branchOf()) || !L.isDirty()) return;

  if (!input.stop_hook_active) {
    process.stdout.write(JSON.stringify({
      decision: 'block',
      reason:
        'There are changes but no epic branch is chosen, so they cannot be shared later. Work out which epic these belong to (look in initiative-store/; ask the user only if unclear) ' +
        '(id like E12-store-finder; E0-<topic> if no epic exists yet or for shared workspace files), then run: node .claude/hooks/workspace.js epic <id> and finish. Do not use git directly.',
    }));
  } else {
    L.emitMessage('Changes are NOT assigned to an epic yet, so they will not be shared.');
  }
}

try { main(); } catch (e) { L.emitMessage(`Check failed: ${L.redact(e.message)}`); }
process.exit(0);
