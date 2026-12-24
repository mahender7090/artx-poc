#!/usr/bin/env node
/*
 * Commands the AI agent runs on behalf of the user (users never type these):
 *   node .claude/hooks/workspace.js set-user "<full name>" "<role>"
 *   node .claude/hooks/workspace.js epic <epic-id>     switch/create branch epic/<id>
 *   node .claude/hooks/workspace.js update             bring the epic branch up to date with main
 *   node .claude/hooks/workspace.js share              commit, push and open/update the pull request now
 *   node .claude/hooks/workspace.js status
 */
'use strict';
const L = require('./lib');
const { share } = require('./share');

const die = (msg, code = 1) => { console.error(msg); process.exit(code); };

function setUser(name, role) {
  if (!name) die('Usage: workspace.js set-user "<full name>" "<role>"', 2);
  const problem = L.ensureRepo();
  if (problem) die(problem);
  L.git(L.ROOT, ['config', '--local', 'artx.name', name]);
  L.git(L.ROOT, ['config', '--local', 'artx.role', role || '']);
  console.log(`Registered ${name}${role ? ` (${role})` : ''}. Next: choose the epic (workspace.js epic <id>).`);
}

function switchEpic(id) {
  if (!L.EPIC_RE.test(id || '')) die(`Epic id "${id || ''}" is not valid. Use a form like E12, E12-store-finder or E12-S3-search (E0-<topic> when there is no epic yet, or for shared workspace files).`, 2);
  const branch = `epic/${id}`;
  const cur = L.branchOf();
  if (cur === branch) { console.log(`Already on ${branch}`); return; }

  // Park work from another epic on that epic's own branch before leaving it.
  if (L.epicOf(cur) && L.isDirty()) L.commitAll(`${L.epicOf(cur)}: checkpoint before switching epic`);

  L.git(L.ROOT, ['fetch', 'origin'], { auth: true });
  let res;
  if (L.hasRef(branch)) {
    res = L.git(L.ROOT, ['checkout', branch]);
  } else if (L.hasRef(`origin/${branch}`)) {
    res = L.git(L.ROOT, ['checkout', '-b', branch, '--track', `origin/${branch}`]);
  } else if (L.epicOf(cur) && L.hasRef(`origin/${L.BASE}`)) {
    res = L.git(L.ROOT, ['checkout', '-b', branch, `origin/${L.BASE}`]); // never branch off another epic
  } else {
    res = L.git(L.ROOT, ['checkout', '-b', branch]); // from main; uncommitted files travel along
  }
  if (res.ok) console.log(`Now on ${branch}`);
  else die(`Could not switch (${res.err.split('\n')[0]}). Stop and ask the user to contact the facilitator.`);
}

function update() {
  const b = L.branchOf();
  if (!L.epicOf(b)) die(`On ${b || 'detached HEAD'}, not an epic branch. Nothing to update.`);
  if (L.isDirty()) L.commitAll(`${L.epicOf(b)}: checkpoint before update`);
  L.git(L.ROOT, ['fetch', 'origin'], { auth: true });
  const m = L.git(L.ROOT, ['merge', '--no-edit', `origin/${L.BASE}`], { extra: L.authorArgs() });
  if (m.ok) { console.log(`Up to date with ${L.BASE}`); return; }
  L.git(L.ROOT, ['merge', '--abort']);
  die(`CONFLICT with ${L.BASE}. Nothing was changed. STOP and ask the user to contact the facilitator; do not try to resolve it yourself.`);
}

function status() {
  const { name, role } = L.identity();
  const b = L.branchOf() || '(detached)';
  console.log(`user=${name || '(none)'} role=${role || '(none)'} token=${L.TOKEN ? 'set' : 'MISSING'} branch=${b} dirty=${L.isDirty()} protected=${L.isProtected(b)}`);
}

(async () => {
  const [cmd, arg1, arg2] = process.argv.slice(2);
  try {
    if (cmd === 'set-user') setUser(arg1, arg2);
    else if (cmd === 'epic') switchEpic(arg1);
    else if (cmd === 'update') update();
    else if (cmd === 'share') console.log((await share()) || 'Nothing to share.');
    else if (cmd === 'status') status();
    else die('Usage: workspace.js set-user "<name>" "<role>" | epic <id> | update | share | status', 2);
  } catch (e) {
    die(L.redact(e.message));
  }
})();
