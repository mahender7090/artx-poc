'use strict';
/*
 * Share the person's work with their team: put them on their own branch, commit anything
 * left over, push feature/<team>/<user>. No pull request: teammates pick the work up
 * from the branch at their next session start. Used at session end, at the next session
 * start (catch-up after an abrupt exit) and by "workspace.js share".
 */
const L = require('./lib');

/** Number of commits not yet on GitHub for this branch. */
function unpushed(branch) {
  if (L.hasRef(`origin/${branch}`)) return L.count(`origin/${branch}..HEAD`);
  return L.count(L.hasRef(`origin/${L.BASE}`) ? `origin/${L.BASE}..HEAD` : 'HEAD');
}

/** Returns a one-line human message, or '' if there was nothing to share. */
async function share() {
  const who = L.identity();
  if (!L.registered(who) || !L.isRepo()) return '';

  const own = L.ensureOwnBranch();
  if (!own.ok) return `Could not switch to your own branch (${own.error}). Your files are safe on this computer. Ask the facilitator.`;

  const stamp = new Date().toISOString().replace('T', ' ').slice(0, 16);
  L.commitAll(`Update by ${who.name}${who.role ? ` (${who.role})` : ''}, team ${who.team} — ${stamp}`);
  if (unpushed(own.branch) === 0) return '';

  if (!L.TOKEN) return 'Saved on this computer, NOT shared yet (access key missing).';
  const push = L.git(L.ROOT, ['push', '-u', 'origin', `HEAD:refs/heads/${own.branch}`], { auth: true });
  if (!push.ok) return `Saved on this computer, sharing failed (${push.err.split('\n').pop()}). Ask the facilitator.`;
  return `Saved and shared with your team (${own.branch}).`;
}

module.exports = { share, unpushed };
