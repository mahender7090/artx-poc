'use strict';
/*
 * Share the person's work with the team: commit anything left over, push epic/<id>,
 * open or update the GitHub pull request. Used at session end, at the next session start
 * (catch-up if the last session ended abruptly) and by "workspace.js share".
 */
const L = require('./lib');

async function openPullRequest(branch, epic, name, role) {
  const gh = L.parseGithub();
  if (!gh) throw new Error('origin is not a GitHub repository');
  const api = `https://api.github.com/repos/${gh.owner}/${gh.repo}`;
  const headers = {
    Authorization: `Bearer ${L.TOKEN}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'artx-workspace-hooks',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const found = await fetch(`${api}/pulls?state=open&head=${gh.owner}:${encodeURIComponent(branch)}`, { headers });
  if (!found.ok) throw new Error(`GitHub said ${found.status}`);
  const list = await found.json();
  if (list.length) return list[0].html_url;

  const created = await fetch(`${api}/pulls`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: `${epic}: ${name}${role ? ` (${role})` : ''}`,
      head: branch,
      base: L.BASE,
      body: 'Opened automatically by the workspace hooks. A maintainer reviews and merges; nobody merges their own PR.',
    }),
  });
  if (!created.ok) {
    if (created.status === 422 && /no commits between/i.test(L.redact(await created.text()))) return '';
    throw new Error(`GitHub said ${created.status}`);
  }
  return (await created.json()).html_url;
}

/** Commit leftovers (local only). Returns the current epic id, or '' if not on an epic branch. */
function checkpoint(who) {
  const epic = L.epicOf(L.branchOf());
  if (!epic) return '';
  const stamp = new Date().toISOString().replace('T', ' ').slice(0, 16);
  L.commitAll(`${epic}: update by ${who.name}${who.role ? ` (${who.role})` : ''} — ${stamp}`);
  return epic;
}

/** Number of commits not yet on GitHub for the current epic branch. */
function unpushed(branch) {
  if (L.hasRef(`origin/${branch}`)) return L.count(`origin/${branch}..HEAD`);
  return L.count(L.hasRef(`origin/${L.BASE}`) ? `origin/${L.BASE}..HEAD` : 'HEAD');
}

/** Returns a one-line human message, or '' if there was nothing to share. */
async function share() {
  const who = L.identity();
  if (!who.name || !L.isRepo()) return '';
  const branch = L.branchOf();
  const epic = checkpoint(who);
  if (!epic) return L.isDirty() ? 'Changes are NOT saved yet: no epic chosen.' : '';
  if (unpushed(branch) === 0) return '';

  if (!L.TOKEN) return `${epic}: saved on this computer, NOT shared yet (access key missing)`;
  const push = L.git(L.ROOT, ['push', '-u', 'origin', `HEAD:refs/heads/${branch}`], { auth: true });
  if (!push.ok) return `${epic}: saved on this computer, sharing failed (${push.err.split('\n').pop()})`;
  try {
    const url = await openPullRequest(branch, epic, who.name, who.role);
    return `${epic}: saved and shared with the team${url ? `. Review page: ${url}` : ''}`;
  } catch (e) {
    return `${epic}: shared, but the review request failed (${L.redact(e.message)})`;
  }
}

module.exports = { share, checkpoint, unpushed };
