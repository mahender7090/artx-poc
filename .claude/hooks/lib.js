'use strict';
/*
 * Shared helpers for the workspace hooks (Node 18+, cross-platform).
 * One repo for all teams. Each team works on a branch feature/<team>/<user>: usually the one the first
 * person created (teammates join it), optionally each person's own.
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
const PREFIX = CFG.branchPrefix || 'feature';
const TEAMS = (CFG.teams || []).map((t) => String(t).toLowerCase());
const TOKEN = process.env.ARTX_GITHUB_TOKEN || '';
const OFF = process.env.ARTX_GIT_AUTOSYNC === 'off';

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
const count = (range) => parseInt(git(ROOT, ['rev-list', '--count', range]).out, 10) || 0;

function slug(name) {
  return String(name).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'unknown';
}

/** Who is working. Stored once in the repo's local git config. */
function identity() {
  const get = (k) => { const r = git(ROOT, ['config', '--local', '--get', k]); return r.ok ? r.out : ''; };
  return { name: get('artx.name'), role: get('artx.role'), team: get('artx.team'), branch: get('artx.branch') };
}

const teamBranchPrefix = (team) => `${PREFIX}/${slug(team)}/`;
/** The person's own default branch name: feature/<team>/<user>. */
const defaultBranch = (id = identity()) => `${teamBranchPrefix(id.team)}${slug(id.name)}`;
/** The branch the person works on: the team's shared branch they joined, or their own. */
const workBranch = (id = identity()) => id.branch || defaultBranch(id);
const registered = (id = identity()) => !!(id.name && id.team && id.branch);

/** Branches of a team that exist on GitHub, e.g. feature/team-1/jane-doe. */
function teamBranches(team) {
  const r = git(ROOT, ['for-each-ref', '--format=%(refname:short)', `refs/remotes/origin/${teamBranchPrefix(team)}`]);
  return r.out.split('\n').filter(Boolean).map((b) => b.replace(/^origin\//, ''));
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

/** Switch to the person's work branch (create it if needed). Uncommitted files travel along. */
function ensureWorkBranch() {
  const id = identity();
  if (!registered(id)) return { ok: false, error: 'not registered' };
  const branch = workBranch(id);
  const cur = branchOf();
  if (cur === branch) return { ok: true, branch, switched: false };

  let res;
  if (hasRef(branch)) res = git(ROOT, ['checkout', branch]);
  else if (hasRef(`origin/${branch}`)) res = git(ROOT, ['checkout', '-b', branch, '--track', `origin/${branch}`]);
  else if (!cur || isProtected(cur) || !hasRef(`origin/${BASE}`)) res = git(ROOT, ['checkout', '-b', branch]);
  else res = git(ROOT, ['checkout', '-b', branch, `origin/${BASE}`]);
  return res.ok ? { ok: true, branch, switched: true } : { ok: false, branch, error: res.err.split('\n')[0] };
}

/**
 * Bring in everyone else's work: new commits on the shared branch, the latest main, then the other branches of the SAME team.
 * Each merge that conflicts is aborted and reported; nothing is ever force-resolved.
 */
function syncTeam() {
  const id = identity();
  const notes = [];
  const merged = [];
  const branch = branchOf();
  if (!registered(id) || branch !== workBranch(id)) return { merged, notes };

  if (isDirty()) commitAll(`${id.name}: checkpoint before sync`);

  // Own upstream first (teammates may share this branch), then main, then the team's other branches.
  const sources = [];
  if (hasRef(`origin/${branch}`)) sources.push(`origin/${branch}`);
  if (hasRef(`origin/${BASE}`)) sources.push(`origin/${BASE}`);
  for (const b of teamBranches(id.team)) {
    if (b !== branch) sources.push(`origin/${b}`);
  }

  for (const ref of sources) {
    if (count(`HEAD..${ref}`) === 0) continue; // nothing new
    const m = git(ROOT, ['merge', '--no-edit', ref], { extra: authorArgs() });
    if (m.ok) merged.push(ref.replace(/^origin\//, ''));
    else {
      git(ROOT, ['merge', '--abort']);
      notes.push(`Could NOT merge ${ref.replace(/^origin\//, '')} automatically (conflict). Nothing was changed. Tell the user to ask the facilitator; do not resolve it yourself.`);
    }
  }
  return { merged, notes };
}

function emitContext(text) {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: text } }));
}
const emitMessage = (text) => process.stdout.write(JSON.stringify({ systemMessage: text }));

module.exports = {
  ROOT, CFG, BASE, PROTECTED, PREFIX, TEAMS, TOKEN, OFF,
  redact, git, isRepo, branchOf, isDirty, hasRef, isProtected, count,
  slug, identity, registered, workBranch, defaultBranch, teamBranches, teamBranchPrefix, authorArgs, commitAll,
  ensureRepo, ensureWorkBranch, syncTeam, emitContext, emitMessage,
};
