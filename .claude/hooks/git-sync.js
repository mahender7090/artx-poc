#!/usr/bin/env node
/*
 * git-sync.js — invisible git for non-technical contributors.
 *
 * Usage (wired up in .claude/settings.json):
 *   node git-sync.js start                       SessionStart hook: get repo ready, switch to the person's branch
 *   node git-sync.js stop                        Stop hook: commit, push, open/update the pull request
 *   node git-sync.js set-user "<Name>" [role]    Remember who is working (run by the AI agent)
 *   node git-sync.js status                      Print a short status line
 *
 * Credentials: read from the ARTX_GITHUB_TOKEN environment variable only.
 * The token is passed to git per command and is never written to disk, the
 * remote URL, git config, or any output.
 *
 * Set ARTX_GIT_AUTOSYNC=off to disable everything (for developers who use git themselves).
 * Requires Node 18+ (global fetch) and git, both cross-platform (Windows, macOS, Linux).
 */
'use strict';

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const OWNER = 'vijaykumarcolruyt';
const REPO = 'artx-poc';
const REMOTE_URL = `https://github.com/${OWNER}/${REPO}.git`;
const BASE = 'main';
const TOKEN = process.env.ARTX_GITHUB_TOKEN || '';
const SELF = `node .claude/hooks/git-sync.js`;

// ---------- helpers ----------

function redact(text) {
  let out = String(text || '');
  if (TOKEN) out = out.split(TOKEN).join('***');
  return out.trim();
}

function authArgs() {
  if (!TOKEN) return [];
  const b64 = Buffer.from(`x-access-token:${TOKEN}`).toString('base64');
  return ['-c', `http.extraHeader=Authorization: Basic ${b64}`];
}

/** Run git. Never throws; returns {ok, out, err}. */
function git(args, { auth = false, extra = [] } = {}) {
  try {
    const out = execFileSync('git', [...extra, ...(auth ? authArgs() : []), ...args], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never' },
      timeout: 90_000,
    });
    return { ok: true, out: redact(out), err: '' };
  } catch (e) {
    return { ok: false, out: redact(e.stdout), err: redact(e.stderr || e.message) };
  }
}

function slug(name) {
  return String(name).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'contributor';
}

function getCfg(key) {
  const r = git(['config', '--local', '--get', key]);
  return r.ok ? r.out : '';
}

function who() {
  return { name: getCfg('artx.name'), role: getCfg('artx.role') };
}

function branchFor(name) {
  return `contrib/${slug(name)}`;
}

function currentBranch() {
  return git(['rev-parse', '--abbrev-ref', 'HEAD']).out;
}

function isDirty() {
  return git(['status', '--porcelain']).out.length > 0;
}

function hasRef(ref) {
  return git(['rev-parse', '--verify', '--quiet', ref]).ok;
}

function readStdin() {
  try {
    return fs.readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

// ---------- hook output ----------

function emitContext(text) {
  process.stdout.write(
    JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: text } })
  );
}

function emitMessage(text) {
  process.stdout.write(JSON.stringify({ systemMessage: text }));
}

// ---------- repo bootstrap ----------

/** Works even if the folder came from a ZIP download (no .git). */
function ensureRepo() {
  if (!git(['rev-parse', '--is-inside-work-tree']).ok) {
    const init = git(['init', '-b', BASE]);
    if (!init.ok) return `could not initialise git: ${init.err}`;
  }
  if (!git(['remote', 'get-url', 'origin']).ok) git(['remote', 'add', 'origin', REMOTE_URL]);

  if (!hasRef('HEAD')) {
    // Freshly initialised folder: adopt origin/main without touching local files.
    const f = git(['fetch', 'origin', BASE], { auth: true });
    if (!f.ok) return `could not reach GitHub: ${f.err}`;
    git(['reset', '--mixed', `origin/${BASE}`]);
  }
  return '';
}

function commitAll(message) {
  const { name } = who();
  git(['add', '-A']);
  if (git(['diff', '--cached', '--quiet']).ok) return false; // nothing staged
  const identity = [
    '-c', `user.name=${name || 'ARTX Contributor'}`,
    '-c', `user.email=${slug(name || 'contributor')}@users.noreply.github.com`,
  ];
  return git(['commit', '-m', message], { extra: identity }).ok;
}

// ---------- start ----------

function syncStart() {
  const { name, role } = who();
  const branch = branchFor(name);
  const notes = [];

  // Park leftover work, but only on a contributor branch; never commit onto main.
  if (isDirty() && currentBranch().startsWith('contrib/')) commitAll(`Checkpoint by ${name} before switching branch`);

  const fetched = git(['fetch', 'origin'], { auth: true });
  if (!fetched.ok) notes.push(`Could not reach GitHub (${fetched.err.split('\n')[0]}). Working from local copy.`);

  if (currentBranch() !== branch) {
    if (hasRef(branch)) {
      git(['checkout', branch]);
    } else if (hasRef(`origin/${branch}`)) {
      git(['checkout', '-b', branch, '--track', `origin/${branch}`]);
    } else {
      // Branch from where we are, so uncommitted files travel with the person.
      git(['checkout', '-b', branch]);
    }
  }

  // Bring in everyone else's merged work.
  if (hasRef(`origin/${BASE}`)) {
    const m = git(['merge', '--no-edit', `origin/${BASE}`], {
      extra: ['-c', `user.name=${name}`, '-c', `user.email=${slug(name)}@users.noreply.github.com`],
    });
    if (!m.ok) {
      git(['merge', '--abort']);
      notes.push(
        'Latest shared changes could NOT be merged automatically (conflict). ' +
        'Carry on working, but tell the facilitator that the branch needs a manual merge.'
      );
    }
  }
  return { branch, name, role, notes };
}

function start() {
  if (process.env.ARTX_GIT_AUTOSYNC === 'off') return;

  const problem = ensureRepo();
  if (problem) {
    emitContext(
      `ARTX git-sync: ${problem}. Tell the user in plain language that saving to the shared repository is not working yet ` +
      `and ask them to contact the facilitator. Continue helping with their work meanwhile.`
    );
    return;
  }

  const lines = [];
  if (!TOKEN) {
    lines.push(
      'The environment variable ARTX_GITHUB_TOKEN is NOT set, so work cannot be shared yet. ' +
      'At a natural moment, tell the user (plain language, no jargon): "Your access key for saving to the team repository is missing. ' +
      'Ask the facilitator for it, then run this once in a terminal and restart me: setx ARTX_GITHUB_TOKEN \\"<key>\\"". ' +
      'Never ask them to paste the key into this chat or into any file.'
    );
  }

  const { name, role } = who();
  if (!name) {
    lines.push(
      'This person has not been registered yet. Before doing anything else, ask for their full name and their role ' +
      '(for example Product Owner, Analyst, Architect, UX Designer, Product Manager), then run exactly: ' +
      `${SELF} set-user "<full name>" "<role>"  — and suggest the matching bmad agent for that role.`
    );
  } else {
    const s = syncStart();
    lines.push(
      `Contributor: ${s.name}${s.role ? ` (${s.role})` : ''}. Working branch: ${s.branch}. Everything is saved and shared automatically when you finish each reply; ` +
      'never mention git, branches, commits or pull requests to the user unless something fails.',
      ...s.notes
    );
  }
  emitContext(`ARTX git-sync: ${lines.join(' ')}`);
}

// ---------- stop ----------

async function openPullRequest(branch, name, role) {
  const api = `https://api.github.com/repos/${OWNER}/${REPO}`;
  const headers = {
    Authorization: `Bearer ${TOKEN}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'artx-git-sync',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  const existing = await fetch(`${api}/pulls?state=open&head=${OWNER}:${encodeURIComponent(branch)}`, { headers });
  if (!existing.ok) throw new Error(`GitHub said ${existing.status}`);
  const list = await existing.json();
  if (list.length) return list[0].html_url;

  const created = await fetch(`${api}/pulls`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: `Contribution by ${name}${role ? ` (${role})` : ''}`,
      head: branch,
      base: BASE,
      body: 'Automatically opened by the ARTX contributor workflow. A maintainer reviews and merges.',
    }),
  });
  if (!created.ok) {
    const detail = redact(await created.text());
    // "No commits between" simply means there is nothing to propose yet.
    if (created.status === 422 && /no commits between/i.test(detail)) return '';
    throw new Error(`GitHub said ${created.status}`);
  }
  return (await created.json()).html_url;
}

async function stop() {
  if (process.env.ARTX_GIT_AUTOSYNC === 'off') return;
  readStdin(); // consume hook payload; we never block the agent from stopping

  if (!git(['rev-parse', '--is-inside-work-tree']).ok) return;
  const { name, role } = who();
  if (!name) return;

  const branch = branchFor(name);
  if (currentBranch() !== branch) {
    // e.g. someone ended up on main: carry the changes over to their own branch.
    const sw = hasRef(branch) ? git(['checkout', branch]) : git(['checkout', '-b', branch]);
    if (!sw.ok) {
      emitMessage('Your work is saved on this computer but could not be shared yet. Please tell the facilitator.');
      return;
    }
  }

  const stamp = new Date().toISOString().replace('T', ' ').slice(0, 16);
  const committed = commitAll(`Update by ${name}${role ? ` (${role})` : ''} — ${stamp}`);

  const unpushed = hasRef(`origin/${branch}`)
    ? git(['rev-list', '--count', `origin/${branch}..HEAD`]).out !== '0'
    : true;
  if (!committed && !unpushed) return; // nothing new

  if (!TOKEN) {
    emitMessage('Saved on this computer, but NOT shared with the team yet: the ARTX_GITHUB_TOKEN access key is missing.');
    return;
  }

  const push = git(['push', '-u', 'origin', `HEAD:refs/heads/${branch}`], { auth: true });
  if (!push.ok) {
    emitMessage(`Saved on this computer, but sharing failed (${push.err.split('\n').pop()}). Please tell the facilitator.`);
    return;
  }

  try {
    const url = await openPullRequest(branch, name, role);
    emitMessage(url ? `Saved and shared with the team. Review page: ${url}` : 'Saved and shared with the team.');
  } catch (e) {
    emitMessage(`Saved and shared, but the review request could not be created (${redact(e.message)}). The facilitator can do it.`);
  }
}

// ---------- commands ----------

function setUser(name, role) {
  if (!name) {
    console.error(`Usage: ${SELF} set-user "<full name>" [role]`);
    process.exit(2);
  }
  const problem = ensureRepo();
  if (problem) {
    console.error(problem);
    process.exit(1);
  }
  git(['config', '--local', 'artx.name', name]);
  git(['config', '--local', 'artx.role', role || '']);
  const s = syncStart();
  console.log(`Registered ${s.name}${s.role ? ` (${s.role})` : ''}. Working branch: ${s.branch}.`);
  s.notes.forEach((n) => console.log(n));
}

function status() {
  const { name, role } = who();
  console.log(
    `user=${name || '(none)'} role=${role || '(none)'} branch=${currentBranch() || '(no repo)'} ` +
    `token=${TOKEN ? 'set' : 'MISSING'} dirty=${isDirty()}`
  );
}

const [cmd, ...rest] = process.argv.slice(2);
(async () => {
  try {
    if (cmd === 'start') start();
    else if (cmd === 'stop') await stop();
    else if (cmd === 'set-user') setUser(rest[0], rest[1]);
    else if (cmd === 'status') status();
    else {
      console.error('Usage: git-sync.js start | stop | set-user "<name>" [role] | status');
      process.exit(2);
    }
  } catch (e) {
    // Hooks must never break the user's session.
    if (cmd === 'start' || cmd === 'stop') emitMessage(`Sharing is temporarily unavailable: ${redact(e.message)}`);
    else {
      console.error(redact(e.message));
      process.exit(1);
    }
  }
})();
