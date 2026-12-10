# herdr-simple-git

[**English**](README.md) | [한국어](README.ko.md)

UI languages: English · Korean · Russian · French · Spanish · German · Japanese

Run `git pull`, `git commit`, and `git push` for a configured repository from inside herdr, without AI.

## Dashboard design

Agents sidebar:

```text
◐ 3 repos
```

Dock pane:

```text
╭────────────────────────────────────────────────────────╮
│              🐺  herdr-simple-git  🌕                  │
├────────────────────────────────────────────────────────┤
│ Folder: C:\work\app                                    │
│ herdr-talk               main           clean          │
│ herdr-timekit            main           1 changed      │
│ herdr-simple-git         main           1 ahead        │
├────────────────────────────────────────────────────────┤
│                                    Ctrl+H help         │
╰────────────────────────────────────────────────────────╯
```

Press `Ctrl+H` to open the help popup. Press `Esc` to close it. The popup lists the folder path, repo number + `u` (pull), Enter, `t` (theme), and `l` (language).

The optional dock agent lists repositories directly under a folder and shows local changes and commits ahead of each branch's locally recorded upstream state. It does not fetch. Starting it checks for its existing pane and reuses it when available; otherwise it reuses an empty dock pane or creates one. Repository scans run in the background, and `git status --porcelain=v1 -b -z` is parsed safely for paths that contain spaces, quotes, or newlines.

### Keys

| Key | Action |
| --- | --- |
| folder path + Enter | Choose the folder whose subfolders are repositories |
| number + Enter | Select a repository |
| `u` + Enter | Pull the selected repository (`--ff-only`) |
| Enter | Refresh now |
| `t` + Enter | Next theme: phosphor green → amber → terminal default (saved) |
| `l` + Enter | Next language: system → en → ko → ru → fr → es → de → ja → system (saved) |
| `Ctrl+H` | Open the help popup (Windows, when the input line is empty) |
| `Esc` | Close the help popup; with no popup open, clear the selected repo |
| `Ctrl+Q` | Quit the dock host (answer `y` to confirm). `Ctrl+C` does not quit it |

In the herdr-app window (GUI), Ctrl+Q and the ✕ button in the title line open the same "Close this window?" confirmation. Esc only closes the open repository modal; it never closes the window.

## Platforms

| OS | Dock actions | Git actions (update, commit, push, all) |
| --- | --- | --- |
| Windows | `python`; action IDs end with `-windows` | `python` |
| Linux, macOS | `python3` | `python` (as the manifest declares; not verified on Linux or macOS) |

The dock reads keys directly only on Windows, so Ctrl+H and Ctrl+Q work only in the Windows console. On Linux and macOS the dock reads whole lines, so those keys do not work there. Ctrl+C does not stop the dock on Windows. On Linux and macOS, Ctrl+C stops the host (checked in code, not verified in a real terminal). The code does not use Cmd, so Cmd shortcuts are not supported on macOS (not verified on a real Mac). The keys in the herdr-app window come from herdr-app; their behavior on macOS is not verified.

## Installation

```sh
herdr plugin install vrwolf1004/herdr-simple-git
```

## Actions

| Action | What it does |
| --- | --- |
| `herdr-simple-git.update` | Run `git pull --ff-only` |
| `herdr-simple-git.commit` | Stage all changes and commit |
| `herdr-simple-git.push` | Run `git push` |
| `herdr-simple-git.all` | Update, commit, then push; stop on the first failure |
| `dock-start` / `dock-stop` | Show or hide the repository dock agent |

Append `-windows` to the dock action IDs on Windows. Configure the repository before running Git actions. The current branch needs an upstream for `update`; see the [usage guide](docs/usage.md).
If `push` finds no upstream, it prints a `git push -u origin <branch>` setup command and does not push.

## Requirements

- herdr 0.9.0 or later
- Python 3.10 or later
- Git on `PATH`
- An existing Git repository; `update` requires an upstream branch

## Documentation

- [Usage (English)](docs/usage.md)
- [사용법 (한국어)](docs/usage.ko.md)
- [Setup](docs/setup.md)
- [Actions](docs/actions.md)
- [Architecture](docs/architecture.md)
- [Dock agent](docs/dock.md)
- [Troubleshooting](docs/troubleshooting.md)
- [Development](docs/development.md)
- [TODO](docs/todo.md)

## Support the project

If this project is useful to you, consider buying the developer a coffee.

[![Support on Ko-fi](https://img.shields.io/badge/Ko--fi-Support-FF5E5B?style=for-the-badge&logo=buymeacoffee&logoColor=white)](https://ko-fi.com/dev_ohyt)
