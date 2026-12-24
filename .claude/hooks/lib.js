'use strict';
/*
 * Shared helpers for the workspace hooks (Node 18+, cross-platform).
 * Credentials: ARTX_GITHUB_TOKEN env var only. It is passed to git per command
 * and never written to disk, git config, a remote URL, or any output.
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'repos.json'), 'utf8'));
const BASE = CFG.defaultBranch || 'main';
const PROTECTED = CFG.protectedBranches || ['main', 'master'];
const TOKEN = process.env.ARTX_GITHUB_TOKEN || '';
const OFF = process.env.ARTX_GIT_AUTOSYNC === 'off';
// Epic ids look like E12, E12-store-finder, E12-S3-search. E0-<topic> is for shared workspace files.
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

/** Run git in `dir`. Never throws; returns {ok, out, err}. */
function git(dir, args, { auth = false, extra = [] } = {}) {
  try {
    const out = execFileSync('git', [...extra, ...(auth ? authArgs() : []), ...args], {
      cwd: dir,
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

/** Generic repo first, then the code repos. `dir` is where each lives. */
function repos() {
  return [
    { name: 'generic', dir: ROOT, url: CFG.generic.url, optional: false, generic: true },
    ...(CFG.codeRepos || []).map((r) => ({
      name: r.name, dir: path.join(ROOT, r.name), url: r.url || '', optional: !!r.optional, generic: false,
    })),
  ];
}

const isRepo = (dir) => fs.existsSync(path.join(dir, '.git'));
const branchOf = (dir) => git(dir, ['branch', '--show-current']).out; // '' when detached
const isDirty = (dir) => git(dir, ['status', '--porcelain']).out.length > 0;
const hasRef = (dir, ref) => git(dir, ['rev-parse', '--verify', '--quiet', ref]).ok;
const isProtected = (b) => PROTECTED.includes(b);
const epicOf = (branch) => (branch.startsWith('epic/') ? branch.slice(5) : '');
const count = (dir, range) => parseInt(git(dir, ['rev-list', '--count', range]).out, 10) || 0;

function slug(name) {
  return String(name).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'contributor';
}

/** Who is working. Stored once in the generic repo's local git config. */
function identity() {
  const get = (k) => { const r = git(ROOT, ['config', '--local', '--get', k]); return r.ok ? r.out : ''; };
  return { name: get('artx.name'), role: get('artx.role') };
}

function commitAll(dir, message) {
  const { name } = identity();
  git(dir, ['add', '-A']);
  if (git(dir, ['diff', '--cached', '--quiet']).ok) return false; // nothing staged
  const who = ['-c', `user.name=${name || 'ARTX Contributor'}`, '-c', `user.email=${slug(name || 'contributor')}@users.noreply.github.com`];
  return git(dir, ['commit', '-m', message], { extra: who }).ok;
}

function parseGithub(dir) {
  const url = git(dir, ['remote', 'get-url', 'origin']).out;
  const m = /github\.com[:/]+([^/]+)\/([^/]+?)(?:\.git)?\/?$/.exec(url);
  return m ? { owner: m[1], repo: m[2] } : null;
}

/** Make the generic repo a git repo even if the folder came from a ZIP download. */
function ensureGeneric() {
  if (!git(ROOT, ['rev-parse', '--is-inside-work-tree']).ok) {
    if (!git(ROOT, ['init', '-b', BASE]).ok) return 'could not initialise git';
  }
  if (!git(ROOT, ['remote', 'get-url', 'origin']).ok) git(ROOT, ['remote', 'add', 'origin', CFG.generic.url]);
  if (!hasRef(ROOT, 'HEAD')) {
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
  redact, git, repos, isRepo, branchOf, isDirty, hasRef, isProtected, epicOf, count,
  slug, identity, commitAll, parseGithub, ensureGeneric, emitContext, emitMessage,
};
