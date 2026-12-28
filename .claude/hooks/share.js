'use strict';
/*
 * Share the person's work with their team: put them on their work branch (feature/<team>/<user>,
 * possibly shared with teammates), commit anything left over, combine with teammates' latest
 * commits on that branch, push. No pull request: teammates pick the work up
 * from the branch at their next session start. Used at session end, at the next session
 * start (catch-up after an abrupt exit) and by "workspace.js share".
 */
const L = require('./lib');

/** Number of commits not yet on GitHub for this branch. */
function unpushed(branch) {
  if (L.hasRef(`origin/${branch}`)) return L.count(`origin/${branch}..HEAD`);
  return L.count(L.hasRef(`origin/${L.BASE}`) ? `origin/${L.BASE}..HEAD` : 'HEAD');
}

/** Combine with commits teammates pushed to this same branch. Returns '' or an error line. */
function integrate(branch) {
  L.git(L.ROOT, ['fetch', 'origin'], { auth: true });
  if (!L.hasRef(`origin/${branch}`) || L.count(`HEAD..origin/${branch}`) === 0) return '';
  const m = L.git(L.ROOT, ['merge', '--no-edit', `origin/${branch}`], { extra: L.authorArgs() });
  if (m.ok) return '';
  L.git(L.ROOT, ['merge', '--abort']);
  return 'A teammate changed the same part of the shared work, so it could not be combined automatically. Nothing was pushed and your files are safe on this computer. Ask the facilitator.';
}

/** Returns a one-line human message, or '' if there was nothing to share. */
async function share() {
  const who = L.identity();
  if (!L.registered(who) || !L.isRepo()) return '';

  const own = L.ensureWorkBranch();
  if (!own.ok) return `Could not switch to your branch (${own.error}). Your files are safe on this computer. Ask the facilitator.`;

  const stamp = new Date().toISOString().replace('T', ' ').slice(0, 16);
  L.commitAll(`Update by ${who.name}${who.role ? ` (${who.role})` : ''}, team ${who.team} — ${stamp}`);

  if (!L.TOKEN) return unpushed(own.branch) === 0 ? '' : 'Saved on this computer, NOT shared yet (access key missing).';

  for (let attempt = 0; attempt < 2; attempt++) {
    const problem = integrate(own.branch); // teammates may share this branch
    if (problem) return problem;
    if (unpushed(own.branch) === 0) return '';
    const push = L.git(L.ROOT, ['push', '-u', 'origin', `HEAD:refs/heads/${own.branch}`], { auth: true });
    if (push.ok) return `Saved and shared with your team (${own.branch}).`;
    if (attempt === 1) return `Saved on this computer, sharing failed (${push.err.split('\n').pop()}). Ask the facilitator.`;
    // rejected because a teammate pushed in the meantime: loop, combine again, retry once
  }
  return '';
}

module.exports = { share, unpushed };
