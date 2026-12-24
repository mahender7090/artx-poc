'use strict';
/*
 * Shared helpers for the workspace hooks (Node 18+, cross-platform). Single (mono) repo.
 * Credentials: ARTX_GITHUB_TOKEN env var only. It is passed to git per command
 * and never written to disk, git config, a remote URL, or any output.
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
const BASE = CFG.defaultBranch || 'main';
const PROTECTED = CFG.protectedBranches || ['main', 'master'];
const TOKEN = process.env.ARTX_GITHUB_TOKEN || '';
const OFF = process.env.ARTX_GIT_AUTOSYNC === 'off';
// Epic ids look like E12, E12-store-finder, E12-S3-search. E0-<topic> means "no epic yet": discovery, PRD, UX,
// architecture before the Product Owner slices epics, and shared workspace files.
const EPIC_RE = /^E\d+(?:-[A-Za-z0-9]+)*$/;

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

/** Run git in `dir` (default: the repo root). Never throws; returns {ok, out, err}. */
function git(dir, args, { auth = false, extra = [] } = {}) {
  try {
    const out = execFileSync('git', [...extra, ...(auth ? authArgs() : []), ...args], {
      cwd: dir || ROOT,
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

const isRepo = () => fs.existsSync(path.join(ROOT, '.git'));
const branchOf = (dir) => git(dir, ['branch', '--show-current']).out; // '' when detached
const isDirty = () => git(ROOT, ['status', '--porcelain']).out.length > 0;
const hasRef = (ref) => git(ROOT, ['rev-parse', '--verify', '--quiet', ref]).ok;
const isProtected = (b) => PROTECTED.includes(b);
const epicOf = (branch) => (branch.startsWith('epic/') ? branch.slice(5) : '');
const count = (range) => parseInt(git(ROOT, ['rev-list', '--count', range]).out, 10) || 0;

function slug(name) {
  return String(name).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'contributor';
}

/** Who is working. Stored once in the repo's local git config. */
function identity() {
  const get = (k) => { const r = git(ROOT, ['config', '--local', '--get', k]); return r.ok ? r.out : ''; };
  return { name: get('artx.name'), role: get('artx.role') };
}

function authorArgs() {
  const { name } = identity();
  return ['-c', `user.name=${name || 'ARTX Contributor'}`, '-c', `user.email=${slug(name || 'contributor')}@users.noreply.github.com`];
}

function commitAll(message) {
  git(ROOT, ['add', '-A']);
  if (git(ROOT, ['diff', '--cached', '--quiet']).ok) return false; // nothing staged
  return git(ROOT, ['commit', '-m', message], { extra: authorArgs() }).ok;
}

function parseGithub() {
  const url = git(ROOT, ['remote', 'get-url', 'origin']).out;
  const m = /github\.com[:/]+([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(url);
  return m ? { owner: m[1], repo: m[2] } : null;
}

/** Make the folder a git repo even if it came from a ZIP download. */
function ensureRepo() {
  if (!git(ROOT, ['rev-parse', '--is-inside-work-tree']).ok) {
    if (!git(ROOT, ['init', '-b', BASE]).ok) return 'could not initialise git';
  }
  if (!git(ROOT, ['remote', 'get-url', 'origin']).ok) git(ROOT, ['remote', 'add', 'origin', CFG.repoUrl]);
  if (!hasRef('HEAD')) {
    const f = git(ROOT, ['fetch', 'origin', BASE], { auth: true });
    if (!f.ok) return `could not reach GitHub: ${f.err.split('\n')[0]}`;
    git(ROOT, ['reset', '--mixed', `origin/${BASE}`]);
  }
  return '';
}

function emitContext(text) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: text } }));
}
const emitMessage = (text) => process.stdout.write(JSON.stringify({ systemMessage: text }));

module.exports = {
  ROOT, CFG, BASE, PROTECTED, TOKEN, OFF, EPIC_RE,
  redact, git, isRepo, branchOf, isDirty, hasRef, isProtected, epicOf, count,
  slug, identity, authorArgs, commitAll, parseGithub, ensureRepo, emitContext, emitMessage,
};
