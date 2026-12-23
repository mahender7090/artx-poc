# sdd

ArtX proof of concept (POC).

## Facilitator setup

Contributors need Git for Windows, Node 18+ and Claude Code. Give each of them the `ARTX_GITHUB_TOKEN` access key out-of-band (never commit it): a fine-grained PAT restricted to this repo with Contents and Pull requests read/write, with a short expiry. They set it once with `setx ARTX_GITHUB_TOKEN "<key>"` and restart. Hooks in `.claude/hooks/git-sync.js` then handle branches, commits, pushes and PRs for them; you review and merge the PRs.
