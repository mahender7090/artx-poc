#!/usr/bin/env node
/*
 * Commands the AI agent runs on behalf of the user (users never type these):
 *   node .claude/hooks/workspace.js set-user "<full name>" "<role>"
 *   node .claude/hooks/workspace.js epic <epic-id> [repo ...]   switch/create branch epic/<id> (default repo: generic)
 *   node .claude/hooks/workspace.js update [repo ...]           bring the epic branch up to date with main
 *   node .claude/hooks/workspace.js status
 * Repo names: "generic" (this folder) or a code repo from .claude/hooks/repos.json.
 */
'use strict';
const L = require('./lib');

const die = (msg, code = 1) => { console.error(msg); process.exit(code); };

function pick(names) {
  const all = L.repos();
  if (!names.length) return [all[0]];
  return names.map((n) => all.find((r) => r.name === n) || die(`Unknown repo "${n}". Known: ${all.map((r) => r.name).join(', ')}`, 2));
}

function setUser(name, role) {
  if (!name) die('Usage: workspace.js set-user "<full name>" "<role>"', 2);
  const problem = L.ensureGeneric();
  if (problem) die(problem);
  L.git(L.ROOT, ['config', '--local', 'artx.name', name]);
  L.git(L.ROOT, ['config', '--local', 'artx.role', role || '']);
  console.log(`Registered ${name}${role ? ` (${role})` : ''}. Next: choose the epic (workspace.js epic <id>).`);
}

function switchEpic(id, names) {
  if (!L.EPIC_RE.test(id || '')) die(`Epic id "${id || ''}" is not valid. Use a form like E12, E12-store-finder or E12-S3-search (E0-<topic> for shared workspace files).`, 2);
  const branch = `epic/${id}`;
  let failed = false;

  for (const r of pick(names)) {
    if (!L.isRepo(r.dir)) { console.log(`${r.name}: not cloned, skipped`); failed = true; continue; }
    const cur = L.branchOf(r.dir);
    if (cur === branch) { console.log(`${r.name}: already on ${branch}`); continue; }

    // Park work from another epic on that epic's own branch before leaving it.
    if (L.epicOf(cur) && L.isDirty(r.dir)) L.commitAll(r.dir, `${L.epicOf(cur)}: checkpoint before switching epic`);

    L.git(r.dir, ['fetch', 'origin'], { auth: true });
    let res;
    if (L.hasRef(r.dir, branch)) {
      res = L.git(r.dir, ['checkout', branch]);
    } else if (L.hasRef(r.dir, `origin/${branch}`)) {
      res = L.git(r.dir, ['checkout', '-b', branch, '--track', `origin/${branch}`]);
    } else if (L.epicOf(cur) && L.hasRef(r.dir, `origin/${L.BASE}`)) {
      res = L.git(r.dir, ['checkout', '-b', branch, `origin/${L.BASE}`]); // never branch off another epic
    } else {
      res = L.git(r.dir, ['checkout', '-b', branch]); // from main; uncommitted files travel along
    }
    if (res.ok) console.log(`${r.name}: now on ${branch}`);
    else { console.log(`${r.name}: could not switch (${res.err.split('\n')[0]})`); failed = true; }
  }
  if (failed) process.exit(1);
}

function update(names) {
  const targets = names.length ? pick(names) : L.repos().filter((r) => L.isRepo(r.dir) && L.epicOf(L.branchOf(r.dir)));
  if (!targets.length) { console.log('Nothing to update: no repo is on an epic branch.'); return; }
  const { name } = L.identity();
  const who = ['-c', `user.name=${name || 'ARTX Contributor'}`, '-c', `user.email=${L.slug(name || 'contributor')}@users.noreply.github.com`];
  let failed = false;
  for (const r of targets) {
    const b = L.branchOf(r.dir);
    if (!L.epicOf(b)) { console.log(`${r.name}: on ${b || 'detached HEAD'}, not an epic branch, skipped`); continue; }
    if (L.isDirty(r.dir)) L.commitAll(r.dir, `${L.epicOf(b)}: checkpoint before update`);
    L.git(r.dir, ['fetch', 'origin'], { auth: true });
    const m = L.git(r.dir, ['merge', '--no-edit', `origin/${L.BASE}`], { extra: who });
    if (m.ok) console.log(`${r.name}: up to date with ${L.BASE}`);
    else {
      L.git(r.dir, ['merge', '--abort']);
      console.log(`${r.name}: CONFLICT with ${L.BASE}. Nothing was changed. STOP and ask the user to contact the facilitator; do not try to resolve it yourself.`);
      failed = true;
    }
  }
  if (failed) process.exit(1);
}

function status() {
  const { name, role } = L.identity();
  console.log(`user=${name || '(none)'} role=${role || '(none)'} token=${L.TOKEN ? 'set' : 'MISSING'}`);
  for (const r of L.repos()) {
    if (!L.isRepo(r.dir)) { console.log(`${r.name}: not cloned`); continue; }
    const b = L.branchOf(r.dir) || '(detached)';
    console.log(`${r.name}: branch=${b} dirty=${L.isDirty(r.dir)} protected=${L.isProtected(b)}`);
  }
}

const [cmd, ...args] = process.argv.slice(2);
try {
  if (cmd === 'set-user') setUser(args[0], args[1]);
  else if (cmd === 'epic') switchEpic(args[0], args.slice(1));
  else if (cmd === 'update') update(args);
  else if (cmd === 'status') status();
  else die('Usage: workspace.js set-user "<name>" "<role>" | epic <id> [repo ...] | update [repo ...] | status', 2);
} catch (e) {
  die(L.redact(e.message));
}
