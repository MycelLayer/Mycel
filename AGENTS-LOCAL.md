# AGENTS-LOCAL.md

Status: active repo-local overlay for communication and GitHub identity

This file augments `AGENTS.md` with repo-local or user-local overlays only.
Keep shared workflow rules in `AGENTS.md`.

## Communication

- Respond to the user in Traditional Chinese (`zh-TW`) in private chat unless the user requests another language. Follow the [English review guidelines](./AGENTS.md#review-guidelines) on GitHub.

## GitHub

- Use `Mycel-agent` for authorized writes to `MycelLayer/Mycel`. Verify the authenticated account for the selected connection before writing. A Git author, session UID or local config cannot establish the publisher's identity.
- Use any verified route in the [environment guide](docs/AGENT-ENVIRONMENT.md) for the same account. The GitHub connector, GitHub CLI, Git HTTPS and SSH are supported. No shell profile, token variable or particular development host is required across all routes.
- Never fall back to a personal account, ambient workspace token or another connector login. An exception requires explicit user direction for that work. Keep credentials out of chat, logs, reports and commits.
- Use the existing authorization when the account and scope match. If no route can publish safely, return a private patch with its base, verification and pending status. This policy grants no additional permission to post comments or change other GitHub resources.
