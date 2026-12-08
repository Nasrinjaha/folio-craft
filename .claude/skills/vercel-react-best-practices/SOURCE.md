# Source

- Upstream: https://github.com/vercel-labs/agent-skills/tree/main/skills/react-best-practices
- Pinned commit: `dc8367e6f91c022d83361f03c3313fa05e848ee5` (2026-04-14)
- License: MIT (declared in the upstream `SKILL.md` frontmatter; the upstream repo has no LICENSE file). Author: Vercel Engineering.

## Local changes

- `SKILL.md`: `description` rewritten so Claude Code triggers it for this project's React + Vite code; added the "This project (read first)" section and adjusted "When to Apply" for a Vite SPA. Everything from "Rule Categories by Priority" down is upstream text.
- `rules/*.md` and `AGENTS.md`: unchanged upstream copies.
- Not copied: upstream `README.md`, `metadata.json` and build scripts (only used to compile `AGENTS.md`).

## Updating

Download the new `rules/` and `AGENTS.md` from upstream at a new commit, replace them here, update the pinned commit above, and re-check the "This project" table in `SKILL.md` against any new or renamed rules.
