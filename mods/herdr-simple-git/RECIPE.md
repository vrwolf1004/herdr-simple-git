# herdr-simple-git

Open the palette and run `herdr-simple-git: open` to see every git repository in a folder in one table: its branch, how many files changed, how far it is ahead or behind, and a status. Click a repository to see its `git status` and, if it is behind, pull it with one button. No AI is used.

![herdr-simple-git](preview.png)

## What you see

A popup, 560 px wide and 420 px high, centered over the window. It is a light card.

- **App bar** (top): a small blue dot, "herdr-app / simple-git" on the left, and "N repositories" on the right.
- **Title row**: "Git" in bold, a grey path chip showing the folder (for example `C:/work/app`), then two outline buttons on the right: "Choose folder…" and "↻ Refresh" (shows "loading…" while it runs).
- **Filter**: a text field, "Filter repositories…", that narrows the table by repository name. It is not saved.
- **Table header** (small grey capitals): REPO, BRANCH, CHANGED, AHEAD / BEHIND, STATUS.
- **Rows**: one per repository. The repo name is bold; the branch is a grey chip; the changed count, then `↑ ahead  ↓ behind` in a monospace font; then a status pill with a coloured dot and text. A row lights up faintly when the mouse is over it.
- **Status pill text**: `changed N`, `pull N pending`, `push N pending` (more than one can show, separated by commas), `no changes`, or `error`. Colour follows the state: blue-grey idle, amber working (changes or ahead), red blocked (error).
- **Error line** (bottom, red small text): shown when the folder could not be read.
- **Repository modal** (opens over the table when a row is clicked): the repo name in bold, an outline "↓  Update" button, and ✕. Below, a grey panel in monospace shows the output of `git status -sb`, and after an update the result text above it.

## How it behaves

- **Opening**: reads the folder (`DEFAULT_FOLDER`) and fills the table. The first load shows the repositories it finds.
- **Refresh**: runs the status script again and redraws the table.
- **Choose folder…**: opens a folder picker. The chosen folder is listed; the filter stays.
- **Filter**: shows only repositories whose names contain the text.
- **Click a row**: opens the modal and runs `git status -sb` in that repository.
- **Update**: runs `git pull --ff-only` in that repository, hidden, with no new window. While it runs the button reads "updating…". The result text is shown in the modal, and the table is refreshed after.
- **Close the modal**: ✕, click outside it, or Escape. Escape with no modal open does nothing. Ctrl+Q and the ✕ in the app bar ask before closing the window.
- Nothing else is written. Only Update changes a repository, and only by a fast-forward pull.

## Built from

- **mod.json**: `place: "none"`, `overlay: { kind: "popup", width: 560, height: 420 }`, one palette entry: title `herdr-simple-git: open`, command `mod.open`, args `{ "name": "herdr-simple-git" }`, words `herdr-simple-git herdr-simple-git`.
- **main.js** imports `View`, `div` from `gpui-kit`; `v_flex`, `h_flex`, `Input`, `InputState` from `gpui-base`; `exec`, `pickFolder`, `theme`, `props`, `openOverlay` from `herdr`.
- **Repository list**: `exec("python", ["-X", "utf8", ROOT + "/src/core/app_status.py", folder])`. The script prints JSON, one entry per repository, with `name`, `branch`, `changed`, `ahead`, `behind` and `error`. The status text rules are the same as the dock's (`src/extend/dock.py`).
- **Status detail**: `exec("git", ["-C", folder + "/" + name, "status", "-sb"])`.
- **Update**: `exec("powershell", …)` starts `git -C <repo> pull --ff-only` with `Start-Process`, hidden, with stdin, stdout and stderr redirected to temp files, then echoes the output.
- **ROOT**: a constant at the top of `main.js`, `const ROOT = "C:/work/app/herdr-simple-git";`. Change it to the folder where you cloned the herdr-simple-git repo.
- **DEFAULT_FOLDER**: `const DEFAULT_FOLDER = "C:/work/app";`. Change it to the folder that holds your repositories.
- **Shipped mods used**: none.
- **Art**: no images; the card, chips, dots and buttons are `div()` shapes with colours from `theme()`.

## Install

herdr-app reads mods from `%USERPROFILE%\.config\herdr-app\mods\<name>\`. The installed folder must be a junction to `mods/herdr-simple-git` in this repo, so edits land in the repo:

```powershell
New-Item -ItemType Junction -Path "$env:USERPROFILE\.config\herdr-app\mods\herdr-simple-git" -Target "C:\work\app\herdr-simple-git\mods\herdr-simple-git"
```

If the folder already exists as a junction to an old path, remove the link first with `[System.IO.Directory]::Delete($link, $false)` (this removes only the link). Do not use `Remove-Item -Recurse` on it: that would delete the repo files.

## Watch out

- **Update writes to your repositories.** It runs `git pull --ff-only`, which changes the working copy when the repository is behind. A repository with local changes or a diverged branch fails the pull and nothing is changed. Tell the person before adding the mod.
- **Runs programs and reads folders**: `python`, `git` and `powershell` run on this PC, and the mod reads every repository under `DEFAULT_FOLDER` (or the chosen folder). Tell the person before adding it.
- **Python and git must be on the PATH.** Without `python`, the table stays empty and the error line shows the message.
- **Only direct sub-folders are listed**: a repository nested deeper is not in the table.
- **The README describes commit and push as well.** This mod does not commit or push; it reads status and pulls.
- **Windows only as written**: the Update step uses PowerShell's `Start-Process`.
- **Build check**: `herdr-app check <mod folder>` must pass before the mod is used.

## Done when

- `herdr-app check` on the mod folder passes.
- Opening the popup lists the repositories under the folder, with the count in the app bar.
- The filter narrows the table to matching names, and clearing it shows all rows again.
- Clicking a repository shows its `git status -sb` in the modal.
- On a repository that is behind, Update pulls it, the result text appears, and the row's status changes to `no changes`.
- With a dirty or diverged repository, Update leaves it unchanged and the result text says why.
- Escape closes the modal. It never closes the window; Ctrl+Q and ✕ ask first.
