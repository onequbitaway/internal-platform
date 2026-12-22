# Internal platform

A template for internal tools. One Next.js app holds many small apps (features) and integrations.

## Start

1. Install [mise](https://mise.jdx.dev) and Docker.
2. Run `cp .env.example .env`.
3. Run `mise run dev`.
4. Open http://localhost:3000 and select a mock user.

## Mock users

| User            | Roles                      |
| --------------- | -------------------------- |
| Riley Requester | requester                  |
| Avery Approver  | requester, approver        |
| Blake Approver  | requester, approver        |
| Ari Admin       | requester, approver, admin |

Read `AGENTS.md` for the rules.
