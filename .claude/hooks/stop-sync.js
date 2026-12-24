#!/usr/bin/env node
/*
 * Stop hook (after each reply): local checkpoint only. No network, no push.
 * Pushing and the pull request happen when the session ends (session-end.js).
 * If there are changes but no epic branch yet, ask the agent (once) to choose the epic.
 */
'use strict';
const fs = require('node:fs');
const L = require('./lib');
const { checkpoint } = require('./share');

function main() {
  if (L.OFF || !L.isRepo()) return;
  let input = {};
  try { input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { /* no payload */ }

  const who = L.identity();
  if (!who.name) return;

  if (checkpoint(who)) return; // on an epic branch: committed locally, done

  if (L.isDirty() && !input.stop_hook_active) {
    process.stdout.write(JSON.stringify({
      decision: 'block',
      reason:
        'There are unsaved changes but no epic branch is chosen, so they cannot be saved yet. Ask the user (plain language) which epic these belong to ' +
        '(id like E12-store-finder; E0-<topic> for shared workspace files), then run: node .claude/hooks/workspace.js epic <id> and finish. Do not use git directly.',
    }));
  } else if (L.isDirty()) {
    L.emitMessage('Changes are NOT saved yet: no epic chosen.');
  }
}

try { main(); } catch (e) { L.emitMessage(`Saving is temporarily unavailable: ${L.redact(e.message)}`); }
process.exit(0);
