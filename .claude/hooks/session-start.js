#!/usr/bin/env node
/*
 * SessionStart hook: put the person on their own branch (feature/<team>/<user>), share anything
 * left over from a session that ended abruptly, and bring in the latest main plus the work of
 * their teammates. Always exits 0. What it prints becomes the agent's context.
 */
'use strict';
const L = require('./lib');
const { share } = require('./share');

async function main() {
  if (L.OFF) return;

  const problem = L.ensureRepo();
  if (problem) {
    L.emitContext(
      `ARTX workspace: ${problem}. Tell the user in plain language that sharing with the team is not working yet and to contact the facilitator. ` +
      'Keep helping with their work meanwhile.'
    );
    return;
  }

  const id = L.identity();
  const report = ['Session start sync (hook):'];
  const notes = [];
  let warn = false;

  const fetched = L.git(L.ROOT, ['fetch', 'origin'], { auth: true });
  if (!fetched.ok) {
    warn = true;
    report.push(`WARNING cannot reach GitHub (${fetched.err.split('\n')[0]}); working from the local copy`);
  }

  if (L.registered(id)) {
    const own = L.ensureOwnBranch();
    if (!own.ok) {
      warn = true;
      report.push(`WARNING could not switch to your branch ${L.ownBranch(id)} (${own.error})`);
    } else {
      if (own.switched) report.push(`OK      switched to your branch ${own.branch}`);

      // Catch up on work left over from a session that ended without sharing.
      if (L.TOKEN) {
        const caught = await share();
        if (caught) report.push(`CATCH-UP ${caught}`);
      }

      if (L.git(L.ROOT, ['rev-parse', '--abbrev-ref', '@{u}']).ok) {
        const p = L.git(L.ROOT, ['pull', '--ff-only'], { auth: true });
        if (!p.ok) { warn = true; report.push(`WARNING (${own.branch}) pull failed: ${p.err.split('\n').pop()}`); }
      }

      const sync = L.syncTeam();
      report.push(`OK      ${own.branch}: ${sync.merged.length ? `brought in ${sync.merged.join(', ')}` : 'up to date with main and your team'}`);
      for (const n of sync.notes) { warn = true; report.push(`WARNING ${n}`); }
    }
  } else {
    report.push(`OK      on ${L.branchOf() || 'detached HEAD'} (not registered yet)`);
  }

  if (warn) notes.push('Tell the user about every WARNING line before doing anything else.');

  if (!L.TOKEN) {
    notes.push(
      'ARTX_GITHUB_TOKEN is NOT set, so work cannot be shared yet. At a natural moment tell the user in plain language: ' +
      '"Your access key for the team repository is missing. Ask the facilitator for it, run this once in a terminal, then restart me: setx ARTX_GITHUB_TOKEN \\"<key>\\"". ' +
      'Never ask them to paste the key into this chat or into any file.'
    );
  }

  if (!L.registered(id)) {
    const teamHint = L.TEAMS.length ? ` Allowed teams: ${L.TEAMS.join(', ')}.` : '';
    notes.push(
      'This person is not registered yet. Before anything else ask for their full name, their role (Product Owner, Analyst, Product Manager, UX Designer, Architect, Developer, Tester) ' +
      `and their team name.${teamHint} Then run: node .claude/hooks/workspace.js set-user "<full name>" "<role>" "<team>". ` +
      'That creates their own branch feature/<team>/<user> automatically. Suggest the matching bmad agent for their role.'
    );
  } else {
    notes.push(
      `Contributor: ${id.name}${id.role ? ` (${id.role})` : ''}, team ${id.team}. Their own branch is ${L.ownBranch(id)}; you are already on it. ` +
      'There is nothing to choose or switch. Never create or switch branches yourself.'
    );
  }

  notes.push(
    'Work stays as plain files during the session. It is committed and pushed to the person\'s own branch only when the session ends, ' +
    'so when the user says they are done, run "node .claude/hooks/workspace.js share" and tell them it is saved and shared with their team. ' +
    'To pick up teammates\' new work during a session run "node .claude/hooks/workspace.js update". ' +
    'There are no pull requests and nobody pushes to main. Never mention git to non-technical users unless something fails.'
  );

  L.emitContext(`${report.join('\n')}\n${notes.join('\n')}`);
}

main().catch((e) => {
  L.emitContext(`ARTX workspace sync failed unexpectedly (${L.redact(e.message)}). Tell the user to contact the facilitator; continue helping with their work.`);
}).finally(() => process.exit(0));
