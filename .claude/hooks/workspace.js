#!/usr/bin/env node
/*
 * Commands the AI agent runs on behalf of the user (users never type these):
 *   node .claude/hooks/workspace.js set-user "<full name>" "<role>" "<team>"   register; creates feature/<team>/<user>
 *   node .claude/hooks/workspace.js update     pull in the latest main and your teammates' work
 *   node .claude/hooks/workspace.js share      commit and push your own branch now
 *   node .claude/hooks/workspace.js status
 */
'use strict';
const L = require('./lib');
const { share } = require('./share');

const die = (msg, code = 1) => { console.error(msg); process.exit(code); };

function setUser(name, role, team) {
  if (!name || !team) die('Usage: workspace.js set-user "<full name>" "<role>" "<team>"', 2);
  const teamSlug = L.slug(team);
  if (L.TEAMS.length && !L.TEAMS.includes(teamSlug)) {
    die(`Unknown team "${team}". Allowed teams: ${L.TEAMS.join(', ')}. Ask the user which one they belong to.`, 2);
  }
  const problem = L.ensureRepo();
  if (problem) die(problem);
  L.git(L.ROOT, ['config', '--local', 'artx.name', name]);
  L.git(L.ROOT, ['config', '--local', 'artx.role', role || '']);
  L.git(L.ROOT, ['config', '--local', 'artx.team', teamSlug]);

  L.git(L.ROOT, ['fetch', 'origin'], { auth: true });
  const own = L.ensureOwnBranch();
  if (!own.ok) die(`Registered, but could not create your branch (${own.error}). Stop and ask the user to contact the facilitator.`);
  const sync = L.syncTeam();
  console.log(`Registered ${name}${role ? ` (${role})` : ''}, team ${teamSlug}. Your branch: ${own.branch}.`);
  if (sync.merged.length) console.log(`Brought in: ${sync.merged.join(', ')}`);
  sync.notes.forEach((n) => console.log(n));
}

function update() {
  const id = L.identity();
  if (!L.registered(id)) die('Not registered yet. Run set-user first.');
  const own = L.ensureOwnBranch();
  if (!own.ok) die(`Could not switch to your branch (${own.error}). Stop and ask the user to contact the facilitator.`);
  L.git(L.ROOT, ['fetch', 'origin'], { auth: true });
  const sync = L.syncTeam();
  if (sync.merged.length) console.log(`Brought in: ${sync.merged.join(', ')}`);
  else if (!sync.notes.length) console.log('Already up to date with main and your team.');
  if (sync.notes.length) { sync.notes.forEach((n) => console.log(n)); process.exit(1); }
}

function status() {
  const id = L.identity();
  const b = L.branchOf() || '(detached)';
  console.log(
    `user=${id.name || '(none)'} role=${id.role || '(none)'} team=${id.team || '(none)'} token=${L.TOKEN ? 'set' : 'MISSING'} ` +
    `branch=${b} expected=${L.registered(id) ? L.ownBranch(id) : '(not registered)'} dirty=${L.isDirty()} protected=${L.isProtected(b)}`
  );
}

(async () => {
  const [cmd, a1, a2, a3] = process.argv.slice(2);
  try {
    if (cmd === 'set-user') setUser(a1, a2, a3);
    else if (cmd === 'update') update();
    else if (cmd === 'share') console.log((await share()) || 'Nothing to share.');
    else if (cmd === 'status') status();
    else die('Usage: workspace.js set-user "<name>" "<role>" "<team>" | update | share | status', 2);
  } catch (e) {
    die(L.redact(e.message));
  }
})();
