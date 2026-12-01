// herdr-app view for herdr-simple-git: a read-only table of git repo statuses.
// Refresh runs src/app_status.py once; clicking a row shows its `git status -sb`. Nothing is written.

import { View, div } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { exec, theme, props, closeOverlay } from "herdr";

const ROOT = "C:/work/app/herdr-simple-git";
const FOLDER = "C:/work/app";
const PY = ["-X", "utf8", ROOT + "/src/app_status.py", FOLDER];

// Same rules as repo_state() in src/dock.py.
const stateOf = (r) => (r.error ? "blocked" : r.changed || r.ahead ? "working" : "idle");

export default class PluginView extends View {
  init(_props, cx) {
    this.handle = cx.focus_handle();
    this.repos = [];
    this.loading = false;
    this.detail = "";
    this.refresh(cx);
  }

  refresh(cx) {
    this.loading = true;
    this.detail = "";
    cx.notify();
    cx.spawn(async (cx) => {
      const r = await exec("python", PY, { cwd: ROOT, timeout: 30000 })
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

  show(repo, cx) {
    this.detail = "running...";
    cx.notify();
    cx.spawn(async (cx) => {
      const r = await exec("git", ["-C", FOLDER + "/" + repo.name, "status", "-sb"], { timeout: 30000 })
        .catch((e) => ({ code: 1, stdout: "", stderr: String(e) }));
      this.detail = (r.stdout + r.stderr).trim() || "(no output)";
      cx.notify();
    });
  }

  render(cx) {
    const t = theme();
    const color = { blocked: t.blocked, working: t.working, idle: t.idle };
    const pill = (text, c) => div().px(8).h(18).rounded(9).bg(c + "26").text_size(10.5).text_color(c)
      .flex().items_center().child(text);
    const cell = (text, w, c) => div().w(w).text_color(c ?? t.foreground).truncate().child(String(text));
    const head = h_flex().px(10).h(24).gap(8).items_center().text_size(10.5).text_color(t.dim)
      .child(cell("REPO", 150)).child(cell("BRANCH", 120)).child(cell("CHANGED", 70))
      .child(cell("AHEAD/BEHIND", 100)).child(cell("STATUS", 80));
    return v_flex()
      .id("herdr-simple-git")
      .track_focus(this.handle)
      .on_key_down((e) => { if (e.key === "escape") return closeOverlay(props().overlay); })
      .size_full().min_h(0).p(14).gap(12).bg(t.popover).text_size(12)
      .child(h_flex().gap(10).items_center()
        .child(div().text_size(14).font_semibold().text_color(t.foreground).child("Git"))
        .child(div().flex_1().min_w(0).truncate().text_color(t.dim).text_size(11).child(FOLDER))
        .child(div().id("herdr-simple-git-refresh").px(12).h(26).rounded(7).bg(t.raised).border(1).border_color(t.border)
          .flex().items_center().text_color(t.foreground)
          .on_click((_e, cx) => this.refresh(cx)).child(this.loading ? "loading…" : "↻ Refresh")))
      .child(v_flex().flex_1().min_h(0).rounded(10).bg(t.raised).border(1).border_color(t.border).p(6).gap(2)
        .child(head)
        .child(div().flex_1().min_h(0).overflow_y_scroll().child(v_flex().gap(2).children(this.repos.map((r, i) =>
          h_flex().id("herdr-simple-git-row-" + i).px(10).h(30).gap(8).items_center().rounded(7)
            .hover((s) => s.bg(t.hover))
            .on_click((_e, cx) => this.show(r, cx))
            .child(cell(r.name, 150))
            .child(cell(r.branch, 120, t.muted))
            .child(cell(r.changed, 70))
            .child(cell(`${r.ahead}/${r.behind}`, 100, t.muted))
            .child(div().w(80).child(pill(stateOf(r), color[stateOf(r)])))
        )))))
      .child(div().text_color(t.blocked).text_size(11).child(this.error ?? ""))
      .child(div().h(150).flex_none().rounded(10).bg(t.raised).border(1).border_color(t.border).p(10)
        .font_family("JetBrains Mono").text_size(11).overflow_y_scroll().text_color(t.foreground)
        .child(this.detail || "click a repo to see git status"));
  }
}
