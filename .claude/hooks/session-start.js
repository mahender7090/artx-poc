#!/usr/bin/env node
/*
 * SessionStart hook: bring the repo up to date (fast-forward only) and catch up on any work
 * that was saved locally but not shared because the last session ended abruptly.
 * Always exits 0. What it prints becomes the agent's context, so problems are reported, not hidden.
 */
'use strict';
const L = require('./lib');
const { share } = require('./share');

function syncRepo() {
  const lines = [];
  let warn = false;
  const W = (t) => { lines.push(`WARNING ${t}`); warn = true; };

  const branch = L.branchOf();
  if (!branch) { W('detached HEAD, not pulled'); return { lines, warn }; }

  const fetched = L.git(L.ROOT, ['fetch', 'origin'], { auth: true });
  if (!fetched.ok) { W(`cannot reach GitHub (${fetched.err.split('\n')[0]}); working from the local copy`); return { lines, warn }; }

  if (!L.git(L.ROOT, ['rev-parse', '--abbrev-ref', '@{u}']).ok) {
    lines.push(`OK      ${branch}: no upstream yet, nothing to pull`);
  } else {
    const p = L.git(L.ROOT, ['pull', '--ff-only'], { auth: true });
    if (!p.ok) W(`(${branch}) pull failed: ${p.err.split('\n').pop()}`);
    else lines.push(`OK      ${branch}: ${/Already up to date/i.test(p.out) ? 'up to date' : 'updated to latest'}`);
  }

  if (!L.isProtected(branch) && L.hasRef(`origin/${L.BASE}`)) {
    const behind = L.count(`HEAD..origin/${L.BASE}`);
    if (behind > 0) lines.push(`NOTE    ${branch}: ${behind} commit(s) behind ${L.BASE}; run "node .claude/hooks/workspace.js update" before the pull request`);
  }
  return { lines, warn };
}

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

  const { name, role } = L.identity();
  const report = ['Session start sync (hook):'];
  const notes = [];

  // Catch up on work left over from a session that ended without sharing.
  if (name && L.TOKEN && L.epicOf(L.branchOf())) {
    const caught = await share();
    if (caught) report.push(`CATCH-UP ${caught}`);
  }

  const res = syncRepo();
  report.push(...res.lines);

  if (res.warn) notes.push('Tell the user about every WARNING line before doing anything else. Do not start work on stale code.');
  if (!L.TOKEN) {
    notes.push(
      'ARTX_GITHUB_TOKEN is NOT set, so work cannot be shared yet. At a natural moment tell the user in plain language: ' +
      '"Your access key for the team repository is missing. Ask the facilitator for it, run this once in a terminal, then restart me: setx ARTX_GITHUB_TOKEN \\"<key>\\"". ' +
      'Never ask them to paste the key into this chat or into any file.'
    );
  }
  if (!name) {
    notes.push(
      'This person is not registered yet. Before anything else ask for their full name and role (Product Owner, Solution Architect, IT Architect, Analyst, UX Designer, Developer, ...), ' +
      'run: node .claude/hooks/workspace.js set-user "<full name>" "<role>", and suggest the matching bmad agent.'
    );
  } else {
    notes.push(`Contributor: ${name}${role ? ` (${role})` : ''}.`);
  }

  notes.push(
    'BEFORE changing any file, make sure you are on an epic branch (epic/<id>). Look in initiative-store/ for existing epics. ' +
    'If the work belongs to an existing epic use its id (E12, E12-store-finder). Analysts, PMs, UX and architects often work BEFORE the Product Owner has created epics: ' +
    'do not ask them for an epic number; use E0-<short-topic> (for example E0-store-finder-prd), also for shared workspace files such as AGENTS.md, hooks or _bmad. ' +
    'Only ask the user if you cannot tell which applies. Then run: node .claude/hooks/workspace.js epic <id>. ' +
    'Work is committed locally after every reply. It is shared with the team (pushed, pull request opened) when the session ends, ' +
    'so when the user says they are done, run "node .claude/hooks/workspace.js share" and tell them it is saved and shared. ' +
    'Never mention git to non-technical users unless something fails.'
  );

  L.emitContext(`${report.join('\n')}\n${notes.join('\n')}`);
}

main().catch((e) => {
  L.emitContext(`ARTX workspace sync failed unexpectedly (${L.redact(e.message)}). Tell the user to contact the facilitator; continue helping with their work.`);
}).finally(() => process.exit(0));
