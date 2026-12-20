# tmux windows

The user works in tmux and likes long-running output in its own window. Use `float` to manage windows for them:

- `float run NAME "COMMAND"` starts a command in a new window and shows it
- `float show NAME`, `float hide NAME`, `float toggle NAME`, `float hide-all`, `float list`

Start long jobs (builds, downloads, servers) this way instead of blocking on them. Write their output to a log file as well, so you can read it later.
Do not close windows you did not create.
