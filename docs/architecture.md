# Architecture

`herdr-plugin.toml` registers the repository actions and the dock start/stop actions. `src/extend/index.py` runs the Git actions against the repository configured in `repo.txt`; the push path checks whether the current branch has an upstream and prints setup guidance instead of pushing if it does not.

The optional dock host in `src/extend/dock.py` runs in a pane in the shared `herdr-dock` workspace. Start asks `ensure_dock_pane` for its pane, which reuses the pane it already holds or takes an empty pane or splits the grid. The host reports repository count and status to herdr while a background `RepoScanner` discovers repositories and checks their status, so scanning does not block pane input.

Repository status is collected with `git status --porcelain=v1 -b -z`. `src/core/gitstatus.py` parses the branch header and NUL-delimited changes; for rename and copy records it skips the separate old-path token. The dock does not fetch, so ahead counts reflect the upstream information recorded locally by Git, not a live remote check.

See [Dock agent](dock.md) for pane behavior, limits, and display details, and [Development](development.md) for the source layout and test commands.
