# localbin — user-local tooling (`~/.local/bin`)

Stow target: `$HOME`, so `localbin/.local/bin/<tool>` → `~/.local/bin/<tool>`.

Contents are tools that have no installer of their own and are not packaged
by the distribution. Tools whose own installers self-manage (uv, tmux builds,
claude, …) are deliberately **not** listed here — they stay user-managed.

Current member: `float` (tmux floating-window helper; needs tmux ≥ 3.8).

Adopted 2026-12-27 (owner-approved; see home_ansible `docs/rebuild-plan.md`
P4). When adding a tool: drop the executable at
`localbin/.local/bin/<name>`, commit, push, and add `localbin` to the
target host's `dotfiles_packages` if it isn't there yet.