#!/usr/bin/env node
/*
 * PreToolUse hook for Bash. Exit 2 = block; stderr is shown to the agent, which explains it to the user.
 * A guardrail for non-developers, not security. Real enforcement is branch protection on main in GitHub.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const L = require('./lib');

const block = (why) => { process.stderr.write(`BLOCKED by workspace hook: ${why}\n`); process.exit(2); };

function tokenize(s) {
  const out = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m;
  while ((m = re.exec(s))) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

const real = (p) => { try { return fs.realpathSync(p); } catch { return path.resolve(p); } };
const exists = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };

function check(cmd, startCwd) {
  const codeRepos = (L.CFG.codeRepos || []).map((r) => r.name);
  let cur = startCwd;

  // Each command of a chained line (&&, ||, ;, |, newline) is looked at on its own.
  for (let seg of cmd.split(/&&|\|\||;|\||\n/)) {
    seg = seg.trim();
    if (!seg) continue;
    const t = tokenize(seg);

    if (t[0] === 'cd' && t[1]) { // follow "cd x && git ..."
      const next = path.resolve(cur, t[1]);
      if (exists(next)) cur = next;
      continue;
    }
    if (t[0] !== 'git') continue;

    // git [-C dir] [-c k=v] [--opt] <sub> args...
    let i = 1;
    let dir = cur;
    while (i < t.length) {
      if (t[i] === '-C' && t[i + 1]) { dir = path.resolve(dir, t[i + 1]); i += 2; }
      else if (t[i] === '-c' && t[i + 1]) i += 2;
      else if (t[i].startsWith('--')) i += 1;
      else break;
    }
    const sub = t[i];
    const args = t.slice(i + 1);
    if (!sub) continue;
    if (!exists(dir)) dir = cur;

    const branch = L.branchOf(dir);
    const flag = (re) => args.some((a) => re.test(a));

    // 1. No history-writing commands on a protected branch.
    if (['commit', 'push', 'merge', 'rebase', 'cherry-pick', 'revert', 'am'].includes(sub) && L.isProtected(branch)) {
      block(`you are on '${branch}'. Switch to your epic branch first: node .claude/hooks/workspace.js epic <id> [repo ...] (ask the user which epic). Normally you do not need git at all; saving is automatic.`);
    }

    if (sub === 'push') {
      // 2. No force-push, no pushing to or deleting protected branches, no mass pushes.
      if (flag(/^--force(-with-lease|-if-includes)?(=.*)?$/) || flag(/^-[a-zA-Z]*f[a-zA-Z]*$/) || flag(/^\+/)) {
        block('force-push is not allowed. If a push is rejected, stop and ask the user.');
      }
      if (flag(/^--(all|mirror|delete|prune)$/) || flag(/^-d$/) || flag(/^:/)) {
        block('pushing all branches, or deleting remote branches, is not allowed.');
      }
      for (const p of L.PROTECTED) {
        if (args.some((a) => a === p || a.endsWith(`:${p}`) || a === `refs/heads/${p}`)) {
          block(`pushing to '${p}' is not allowed. Work on your epic branch; the pull request is opened automatically.`);
        }
      }
    }

    // 3. Never destroy work.
    if (sub === 'branch' && flag(/^(-d|-D|--delete)$/)) block('deleting branches is not allowed.');
    if (sub === 'reset' && flag(/^--hard$/)) block('"git reset --hard" would discard work and is not allowed. Ask the user.');
    if (sub === 'clean' && flag(/^-[a-zA-Z]*f/)) block('"git clean -f" would delete files and is not allowed. Ask the user.');
    if (sub === 'checkout' && (args.includes('--') || args.includes('.'))) block('discarding changes with checkout is not allowed. Ask the user.');
    if (sub === 'restore' && !flag(/^--staged$/)) block('"git restore" would discard changes and is not allowed. Ask the user.');

    // 4. Generic repo: never add the separate code repos.
    if (sub === 'add') {
      let top = L.git(dir, ['rev-parse', '--show-toplevel']).out;
      top = top ? real(top) : '';
      if (top && top === real(L.ROOT)) {
        if (flag(/^(-f|--force)$/)) block("'git add --force' is not allowed in the generic repo (it would add the gitignored code repos).");
        for (const r of codeRepos) {
          if (args.some((a) => new RegExp(`^(\\./)?${r}(/.*)?$`).test(a))) {
            block(`'${r}' is its own repo and is gitignored here. Commit inside '${r}/' instead, never add it to the generic repo.`);
          }
        }
      }
    }
  }
}

let input = {};
try { input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { process.exit(0); }
const cmd = (input.tool_input && input.tool_input.command) || '';
if (cmd && !L.OFF) {
  try { check(cmd, input.cwd || process.cwd()); } catch { /* a guardrail must never break the session */ }
}
process.exit(0);
