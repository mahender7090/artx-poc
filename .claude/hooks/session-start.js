#!/usr/bin/env node
/*
 * SessionStart hook: bring the generic repo and every code repo up to date (fast-forward only).
 * Always exits 0. What it prints becomes the agent's context, so problems are reported, not hidden.
 */
'use strict';
const L = require('./lib');

function syncRepo(r) {
  const lines = [];
  let warn = false;
  const W = (t) => { lines.push(`WARNING ${r.name}: ${t}`); warn = true; };

  if (!L.isRepo(r.dir)) {
    if (!r.url) {
      if (!r.optional) lines.push(`NOTE    ${r.name}: no URL configured in .claude/hooks/repos.json, skipped`);
      return { lines, warn };
    }
    const c = L.git(L.ROOT, ['clone', r.url, r.dir], { auth: true });
    if (!c.ok) W(`not cloned and cloning failed (${c.err.split('\n').pop()})`);
    else lines.push(`OK      ${r.name}: cloned`);
    return { lines, warn };
  }

  const branch = L.branchOf(r.dir);
  if (!branch) { W('detached HEAD, not pulled'); return { lines, warn }; }

  const fetched = L.git(r.dir, ['fetch', 'origin'], { auth: true });
  if (!fetched.ok) { W(`cannot reach GitHub (${fetched.err.split('\n')[0]}); working from the local copy`); return { lines, warn }; }

  const hasUpstream = L.git(r.dir, ['rev-parse', '--abbrev-ref', '@{u}']).ok;
  if (!hasUpstream) {
    lines.push(`OK      ${r.name} (${branch}): no upstream yet, nothing to pull`);
  } else {
    const p = L.git(r.dir, ['pull', '--ff-only'], { auth: true });
    if (!p.ok) W(`(${branch}) pull failed: ${p.err.split('\n').pop()}`);
    else lines.push(`OK      ${r.name} (${branch}): ${/Already up to date/i.test(p.out) ? 'up to date' : 'updated to latest'}`);
  }

  if (!L.isProtected(branch) && L.hasRef(r.dir, `origin/${L.BASE}`)) {
    const behind = L.count(r.dir, `HEAD..origin/${L.BASE}`);
    if (behind > 0) {
      const cmd = `node .claude/hooks/workspace.js update${r.generic ? '' : ` ${r.name}`}`;
      lines.push(`NOTE    ${r.name} (${branch}): ${behind} commit(s) behind ${L.BASE}; run "${cmd}" before the pull request`);
    }
  }
  return { lines, warn };
}

function main() {
  if (L.OFF) return;

  const problem = L.ensureGeneric();
  if (problem) {
    L.emitContext(
      `ARTX workspace: ${problem}. Tell the user in plain language that sharing with the team is not working yet and to contact the facilitator. ` +
      'Keep helping with their work meanwhile.'
    );
    return;
  }

  const report = ['Session start sync (hook):'];
  let warn = false;
  for (const r of L.repos()) {
    const res = syncRepo(r);
    report.push(...res.lines);
    warn = warn || res.warn;
  }

  const notes = [];
  if (warn) notes.push('Tell the user about every WARNING line before doing anything else. Do not start work on stale or missing code.');
  if (!L.TOKEN) {
    notes.push(
      'ARTX_GITHUB_TOKEN is NOT set, so work cannot be shared yet. At a natural moment tell the user in plain language: ' +
      '"Your access key for the team repository is missing. Ask the facilitator for it, run this once in a terminal, then restart me: setx ARTX_GITHUB_TOKEN \\"<key>\\"". ' +
      'Never ask them to paste the key into this chat or into any file.'
    );
  }

  const { name, role } = L.identity();
  if (!name) {
    notes.push(
      'This person is not registered yet. Before anything else ask for their full name and role (Product Owner, Solution Architect, IT Architect, Analyst, UX Designer, Developer, ...), ' +
      'run: node .claude/hooks/workspace.js set-user "<full name>" "<role>", and suggest the matching bmad agent.'
    );
  } else {
    notes.push(`Contributor: ${name}${role ? ` (${role})` : ''}.`);
  }

  notes.push(
    'BEFORE changing any file: every repo you will change must be on an epic branch (epic/<id>). Ask the user which epic (id like E12-store-finder; ' +
    'use E0-<topic> for shared workspace files such as AGENTS.md, hooks or _bmad), then run: node .claude/hooks/workspace.js epic <id> [repo ...]. ' +
    'No repo names = the generic repo (planning work in initiative-store/). Developers list the code repos they will change, for example: epic E12-S3-search bff backend. ' +
    'Saving, pushing and the pull request are automatic when you finish each reply. Never mention git to non-technical users unless something fails.'
  );

  L.emitContext(`${report.join('\n')}\n${notes.join('\n')}`);
}

try { main(); } catch (e) {
  L.emitContext(`ARTX workspace sync failed unexpectedly (${L.redact(e.message)}). Tell the user to contact the facilitator; continue helping with their work.`);
}
process.exit(0);
