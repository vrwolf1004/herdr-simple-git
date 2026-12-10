// herdr-app view for herdr-simple-git: a read-only table of git repo statuses.
// Refresh runs src/app_status.py once; clicking a row shows its `git status -sb`. Nothing is written.

import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, Input, InputState } from "gpui-base";
import { exec, pickFolder, theme, props, openOverlay } from "herdr";

// Ctrl+Q and ✕ ask before closing this window (the shipped confirm mod runs the close on Enter). Esc only closes the open modal.
function svgOf(path, size, color) {
  return div().text_color(color).flex().items_center().justify_center().child(svg(path).size(size));
}

const askClose = () => openOverlay({ mod: "confirm", kind: "dialog", props: { title: "Close this window?", detail: "Enter closes it. Esc keeps it open.", command: { name: "overlay.close", args: { id: props().overlay } } } });

// Where the herdr-simple-git repo is cloned. Change this to your own path.
const ROOT = "C:/work/app/herdr-simple-git";
// The folder whose git repositories are listed at first. Use the folder that holds your repos.
const DEFAULT_FOLDER = "C:/work/app";

// Same rules as repo_state() in src/dock.py.
// Same wording as herdr's dock (dock.py / locales ko.json).
const detailOf = (r) => {
  if (r.error) return "error";
  const parts = [];
  if (r.changed) parts.push("changed " + r.changed);
  if (r.behind) parts.push("pull " + r.behind + " pending");
  if (r.ahead) parts.push("push " + r.ahead + " pending");
  return parts.join(", ") || "no changes";
};

const stateOf = (r) => (r.error ? "blocked" : r.changed || r.ahead ? "working" : "idle");

export default class PluginView extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.folder = DEFAULT_FOLDER;
    this.repos = [];
    this.loading = false;
    this.detail = "";
    this.selected = null;
    this.updating = false;
    this.filter = InputState.new({ placeholder: "Filter repositories…" });
    this.filter.on("change", (_e, cx) => cx.notify());
    this.refresh(cx);
  }

  refresh(cx) {
    this.loading = true;
    cx.notify();
    cx.spawn(async (cx) => {
      const r = await exec("python", ["-X", "utf8", ROOT + "/src/app_status.py", this.folder], { cwd: ROOT, timeout: 30000 })
        .catch((e) => ({ code: 1, stdout: "", stderr: String(e) }));
      try {
        this.repos = JSON.parse(r.stdout);
        this.error = "";
      } catch {
        this.repos = [];
        this.error = (r.stderr || r.stdout || "no output").trim();
      }
      this.loading = false;
      cx.notify();
    });
  }

  chooseFolder(cx) {
    cx.spawn(async (cx) => {
      const picked = await pickFolder({ prompt: "Choose a folder with git repositories" }).catch(() => null);
      if (!picked) return;
      this.folder = picked;
      this.detail = "";
      this.refresh(cx);
    });
  }

  // git pull --ff-only in the selected repo, hidden, result shown in the modal. No new tab or window.
  // Stdin is redirected to a file so git cannot wait for a prompt; the output is echoed back to stdout.
  update(cx) {
    if (!this.selected || this.updating) return;
    const repo = this.selected;
    const path = (this.folder + "/" + repo.name).replace(/'/g, "''");
    this.updating = true;
    cx.notify();
    cx.spawn(async (cx) => {
      const script = [
        "$tmp = $env:TEMP; $in = Join-Path $tmp 'herdr-sg-in.txt'; $out = Join-Path $tmp 'herdr-sg-out.txt'; $err = Join-Path $tmp 'herdr-sg-err.txt'",
        "New-Item -ItemType File -Force $in | Out-Null; Remove-Item $out, $err -ErrorAction SilentlyContinue",
        "$p = Start-Process -FilePath git -ArgumentList @('-C', '" + path + "', 'pull', '--ff-only') -WindowStyle Hidden -RedirectStandardInput $in -RedirectStandardOutput $out -RedirectStandardError $err -PassThru -Wait",
        "Get-Content $out, $err -ErrorAction SilentlyContinue",
        "exit $p.ExitCode",
      ].join("; ");
      const r = await exec("powershell", ["-NoProfile", "-NonInteractive", "-Command", script], { timeout: 90000 })
        .catch((e) => ({ code: 1, stdout: "", stderr: String(e) }));
      this.updating = false;
      // show() clears pullResult, so set it after show() has started; the status output then fills the detail.
      this.show(repo, cx);
      this.pullResult = (r.stdout + r.stderr).trim() || (r.code ? "pull failed" : "already up to date");
      cx.notify();
      this.refresh(cx);
    });
  }

  show(repo, cx) {
    this.selected = repo;
    this.pullResult = "";
    this.detail = "running...";
    cx.notify();
    cx.spawn(async (cx) => {
      const r = await exec("git", ["-C", this.folder + "/" + repo.name, "status", "-sb"], { timeout: 30000 })
        .catch((e) => ({ code: 1, stdout: "", stderr: String(e) }));
      this.detail = (r.stdout + r.stderr).trim() || "(no output)";
      cx.notify();
    });
  }

  render(cx) {
    // Light card table (the design reference): app bar, title + path chip, outline Refresh, row hover tint.
    const t = theme();
    const tone = { blocked: t.blocked, working: t.working, idle: t.idle };
    const chip = (text, c, bg) => div().px(10).h(20).rounded(10).flex().items_center().text_size(11)
      .bg(bg ?? c + "1f").text_color(c).child(text);
    const status = (r) => {
      const st = stateOf(r), c = tone[st] ?? t.dim;
      return h_flex().gap(6).px(10).h(22).rounded(11).items_center().bg(c + "1a")
        .child(div().size(6).rounded(3).bg(c)).child(div().text_size(11).text_color(c).child(detailOf(r)));
    };
    const th = (text, w) => div().w(w).text_size(10).font_semibold().text_color(t.dim).child(text.toUpperCase());
    const cell = (text, w, c) => div().w(w).text_color(c ?? t.foreground).truncate().child(String(text));
    const query = this.filter.value().trim().toLowerCase();
    const shown = this.repos.filter((r) => r.name.toLowerCase().includes(query));
    const head = h_flex().px(14).h(34).gap(8).items_center().bg(t.surface)
      .child(th("repo", 170)).child(th("branch", 110)).child(th("changed", 70)).child(th("ahead / behind", 110)).child(th("status", 90));
    const closeBtn = () => div().id("herdr-simple-git-close").size(28).flex().items_center().justify_center().rounded(8)
      .border(1).border_color(t.border).bg(t.popover).hover((el) => el.bg(t.border)).cursor_pointer()
      .on_click(() => askClose()).tooltip("Close")
      .child(svgOf("icons/lucide/x.svg", 14, t.foreground));
    return v_flex()
      .id("herdr-simple-git").relative()
      .track_focus(this.handle)
      .on_key_down((e, cx) => {
        if (e.keystroke === "ctrl-q") return askClose();
        if (e.key !== "escape") return;
        if (this.selected) { this.selected = null; return cx.notify(); }
      })
      .size_full().min_h(0).p(12).gap(12).bg(t.popover).text_size(12)
      // app bar
      .child(h_flex().px(12).h(34).items_center().gap(8).rounded(10).bg(t.surface).border(1).border_color(t.border)
        .child(div().size(8).rounded(4).bg(t.accent))
        .child(div().text_size(12).font_semibold().text_color(t.foreground).child("herdr-app"))
        .child(div().text_color(t.dim).child("/"))
        .child(div().text_size(11).text_color(t.muted).child("simple-git"))
        .child(div().flex_1())
        .child(div().text_size(11).text_color(t.dim).child(`${this.repos.length} repositories`))
        .child(closeBtn()))
      // title row
      .child(h_flex().gap(10).items_center()
        .child(div().text_size(16).font_bold().text_color(t.foreground).child("Git"))
        .child(div().px(8).h(20).rounded(5).flex().items_center().text_size(11).bg(t.surface).border(1).border_color(t.border)
          .text_color(t.muted).truncate().child(this.folder))
        .child(div().flex_1())
        .child(div().id("herdr-simple-git-folder").px(12).h(28).rounded(8).flex().items_center()
          .bg(t.popover).border(1).border_color(t.border).text_color(t.foreground)
          .on_click((_e, cx) => this.chooseFolder(cx)).child("Choose folder…"))
        .child(div().id("herdr-simple-git-refresh").px(12).h(28).rounded(8).flex().items_center().gap(6)
          .bg(t.popover).border(1).border_color(t.border).text_color(t.foreground)
          .on_click((_e, cx) => this.refresh(cx)).child(this.loading ? "loading…" : "↻  Refresh")))
      // filter by repo name (not saved; shows the matches only)
      .child(Input.new(this.filter))
      // repo table
      .child(v_flex().flex_1().min_h(0).rounded(12).bg(t.popover).border(1).border_color(t.border).overflow_hidden()
        .child(head)
        .child(div().h(420).overflow_y_scroll().child(v_flex().children(shown.map((r, i) =>
          h_flex().id("herdr-simple-git-row-" + i).px(14).h(42).gap(8).items_center()
            .border_b(1).border_color(t.border).hover((s) => s.bg(t.accent + "0f"))
            .on_click((_e, cx) => this.show(r, cx))
            .child(cell(r.name, 170, t.foreground).font_semibold())
            .child(div().w(110).child(chip(r.branch, t.muted, t.surface)))
            .child(cell(r.changed, 70, t.dim))
            .child(cell(`↑ ${r.ahead}  ↓ ${r.behind}`, 110, t.dim).font_family("JetBrains Mono"))
            .child(div().w(90).child(status(r)))
        )))))
      // detail
      // selected repo: a modal over this pane (click outside, ✕ or Esc closes it)
      .children(this.selected ? [div().id("herdr-simple-git-scrim").absolute().inset_0().bg("#00000080")
        .on_click((_e, cx) => { this.selected = null; cx.notify(); })
        .child(v_flex().id("herdr-simple-git-modal").absolute().top(24).left(24).right(24).bottom(24)
          .p(14).gap(10).rounded(12).bg(t.popover).border(1).border_color(t.border).shadow_md()
          .on_click((_e, cx) => cx.stop_propagation())
          .child(h_flex().items_center().gap(8)
            .child(div().flex_1().min_w(0).truncate().text_size(14).font_semibold().text_color(t.foreground).child(this.selected.name))
            .child(div().id("herdr-simple-git-update").px(12).h(26).rounded(7).flex().items_center()
              .bg(t.raised).border(1).border_color(t.border).text_color(t.foreground)
              .on_click((_e, cx) => this.update(cx)).child(this.updating ? "updating…" : "↓  Update"))
            .child(div().id("herdr-simple-git-modal-close").px(8).h(26).rounded(7).flex().items_center()
              .text_color(t.muted).on_click((_e, cx) => { this.selected = null; cx.notify(); }).child("✕")))
          .child(div().flex_1().min_h(0).rounded(8).bg(t.surface).p(10).overflow_y_scroll()
            .font_family("JetBrains Mono").text_size(11).text_color(t.foreground)
            .child(v_flex().gap(8)
              .children(this.pullResult ? [div().text_color(t.muted).child(this.pullResult)] : [])
              .child(div().child(this.detail)))))] : [])
      .child(div().text_color(t.blocked).text_size(11).child(this.error ?? ""));
  }
}
