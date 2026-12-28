#!/usr/bin/env node
/*
 * Commands the AI agent runs on behalf of the user (users never type these):
 *   node .claude/hooks/workspace.js set-user "<full name>" "<role>" "<team>" [own|<branch>]
 *       register; joins the branch the first teammate created (or creates feature/<team>/<user>); "own" = a branch of your own
 *   node .claude/hooks/workspace.js update     pull in the latest main and your teammates' work
 *   node .claude/hooks/workspace.js share      commit and push your own branch now
 *   node .claude/hooks/workspace.js status
 */
'use strict';
const L = require('./lib');
const { share } = require('./share');

const die = (msg, code = 1) => { console.error(msg); process.exit(code); };

function setUser(name, role, team, choice) {
  if (!name || !team) die('Usage: workspace.js set-user "<full name>" "<role>" "<team>" [own|<branch-name>]', 2);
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

  // Which branch? Default: join the branch the first teammate created. "own" = a branch of their own.
  const mine = L.defaultBranch({ name, team: teamSlug });
  const existing = L.teamBranches(teamSlug);
  let target;
  let how;
  if (choice === 'own') { target = mine; how = 'your own branch'; }
  else if (choice) {
    target = choice.includes('/') ? choice : `${L.teamBranchPrefix(teamSlug)}${L.slug(choice)}`;
    if (!existing.includes(target) && target !== mine) die(`Branch ${target} does not exist. Existing team branches: ${existing.join(', ') || '(none)'}.`, 2);
    how = target === mine ? 'your own branch' : 'your team\'s shared branch';
  } else if (existing.includes(mine)) { target = mine; how = 'your own branch'; }
  else if (existing.length === 1) { target = existing[0]; how = "your team's shared branch"; }
  else if (existing.length === 0) { target = mine; how = 'your team\'s new branch (teammates will join it)'; }
  else {
    console.log(`Several branches already exist for team ${teamSlug}: ${existing.join(', ')}.`);
    console.log('Ask the user which one their team is working on (or whether they want their own branch), then rerun set-user with that branch name, or "own", as the 4th argument.');
    process.exit(3);
  }

  L.git(L.ROOT, ['config', '--local', 'artx.branch', target]);
  const own = L.ensureWorkBranch();
  if (!own.ok) {
    L.git(L.ROOT, ['config', '--local', '--unset', 'artx.branch']);
    die(`Registered, but could not switch to ${target} (${own.error}). Stop and ask the user to contact the facilitator.`);
  }
  const sync = L.syncTeam();
  console.log(`Registered ${name}${role ? ` (${role})` : ''}, team ${teamSlug}. You are on ${own.branch} (${how}).`);
  if (sync.merged.length) console.log(`Brought in: ${sync.merged.join(', ')}`);
  sync.notes.forEach((n) => console.log(n));
}

function update() {
  const id = L.identity();
  if (!L.registered(id)) die('Not registered yet. Run set-user first.');
  const own = L.ensureWorkBranch();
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
    `branch=${b} expected=${L.registered(id) ? L.workBranch(id) : '(not registered)'} dirty=${L.isDirty()} protected=${L.isProtected(b)}`
  );
}

(async () => {
  const [cmd, a1, a2, a3, a4] = process.argv.slice(2);
  try {
    if (cmd === 'set-user') setUser(a1, a2, a3, a4);
    else if (cmd === 'update') update();
    else if (cmd === 'share') console.log((await share()) || 'Nothing to share.');
    else if (cmd === 'status') status();
    else die('Usage: workspace.js set-user "<name>" "<role>" "<team>" [own|<branch>] | update | share | status', 2);
  } catch (e) {
    die(L.redact(e.message));
  }
})();
