#!/usr/bin/env node
/*
 * Stop hook: after each agent reply, save the work for the person.
 * For every repo on an epic/<id> branch: commit, push, open or update the GitHub pull request.
 * If a repo has changes but is NOT on an epic branch, ask the agent (once) to choose the epic first.
 */
'use strict';
const fs = require('node:fs');
const L = require('./lib');

async function openPullRequest(dir, branch, epic, name, role) {
  const gh = L.parseGithub(dir);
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

async function saveRepo(r, who, stamp) {
  const branch = L.branchOf(r.dir);
  const epic = L.epicOf(branch);
  L.commitAll(r.dir, `${epic}: update by ${who.name}${who.role ? ` (${who.role})` : ''} — ${stamp}`);

  const baseRef = `origin/${L.BASE}`;
  const ahead = L.hasRef(r.dir, `origin/${branch}`)
    ? L.count(r.dir, `origin/${branch}..HEAD`)
    : L.count(r.dir, L.hasRef(r.dir, baseRef) ? `${baseRef}..HEAD` : 'HEAD');
  if (ahead === 0) return '';

  if (!L.TOKEN) return `${r.name}: saved on this computer, NOT shared yet (access key missing)`;
  const push = L.git(r.dir, ['push', '-u', 'origin', `HEAD:refs/heads/${branch}`], { auth: true });
  if (!push.ok) return `${r.name}: saved on this computer, sharing failed (${push.err.split('\n').pop()})`;
  try {
    const url = await openPullRequest(r.dir, branch, epic, who.name, who.role);
    return `${r.name} (${epic}): saved and shared${url ? `. Review page: ${url}` : ''}`;
  } catch (e) {
    return `${r.name} (${epic}): shared, but the review request failed (${L.redact(e.message)})`;
  }
}

async function main() {
  if (L.OFF) return;
  let input = {};
  try { input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { /* no payload */ }

  const who = L.identity();
  if (!who.name || !L.isRepo(L.ROOT)) return;

  const stamp = new Date().toISOString().replace('T', ' ').slice(0, 16);
  const messages = [];
  const needEpic = [];

  for (const r of L.repos()) {
    if (!L.isRepo(r.dir)) continue;
    const branch = L.branchOf(r.dir);
    if (!L.epicOf(branch)) {
      if (L.isDirty(r.dir)) needEpic.push(r.name);
      continue;
    }
    const m = await saveRepo(r, who, stamp);
    if (m) messages.push(m);
  }

  if (needEpic.length && !input.stop_hook_active) {
    process.stdout.write(JSON.stringify({
      decision: 'block',
      reason:
        `Unsaved changes in: ${needEpic.join(', ')}. They are not on an epic branch, so they cannot be saved yet. ` +
        'Ask the user (plain language) which epic these belong to (id like E12-store-finder; E0-<topic> for shared workspace files), then run: ' +
        `node .claude/hooks/workspace.js epic <id> ${needEpic.map((n) => (n === 'generic' ? '' : n)).join(' ').trim()}`.trim() +
        ' and finish. Do not use git directly.',
    }));
    return;
  }
  if (needEpic.length) messages.push(`${needEpic.join(', ')}: changes are NOT saved yet (no epic chosen)`);
  if (messages.length) L.emitMessage(messages.join('\n'));
}

main().catch((e) => L.emitMessage(`Sharing is temporarily unavailable: ${L.redact(e.message)}`)).finally(() => process.exit(0));
