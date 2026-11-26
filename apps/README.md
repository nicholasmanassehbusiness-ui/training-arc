# apps/

Empty on purpose. The applications are built by the tasks in
[../docs/TASK_BOARD.md](../docs/TASK_BOARD.md), each by a specific free AI tool:

| Folder | Built by | Task |
|---|---|---|
| `web/` | Google Antigravity | T05, then T15-T29 |
| `mobile/` | Google Antigravity | T31, then T32 |
| `desktop/` | Copilot / Antigravity (optional) | P19 |

Target layout for each is in [../docs/ARCHITECTURE.md §2](../docs/ARCHITECTURE.md).
Shared logic already exists in [`../packages/core`](../packages/core) — the apps
consume it, they never re-implement it.
