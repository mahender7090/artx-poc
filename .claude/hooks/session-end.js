#!/usr/bin/env node
/*
 * SessionEnd hook: share the work. Commit leftovers and push the person's own branch (feature/<team>/<user>). No pull request.
 * Best effort: if the window is closed abruptly this may not run; the next session start catches up
 * (session-start.js), and the agent can also run "workspace.js share" on request.
 */
'use strict';
const L = require('./lib');
const { share } = require('./share');

(async () => {
  if (L.OFF) return;
  const msg = await share();
  if (msg) console.error(msg); // SessionEnd has no UI channel; stderr is the best available
})().catch((e) => console.error(`Sharing failed: ${L.redact(e.message)}`)).finally(() => process.exit(0));
