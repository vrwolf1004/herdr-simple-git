// Pure helpers for the simple-git view: the wording of a repo's status and the rules that read it.
// No herdr or UI calls here, so this file can be read and reasoned about on its own.

// Same rules as repo_state() in src/extend/dock.py.
// Same wording as herdr's dock (src/extend/dock.py / locales ko.json).
export const detailOf = (r) => {
  if (r.error) return "error";
  const parts = [];
  if (r.changed) parts.push("changed " + r.changed);
  if (r.behind) parts.push("pull " + r.behind + " pending");
  if (r.ahead) parts.push("push " + r.ahead + " pending");
  return parts.join(", ") || "no changes";
};

export const stateOf = (r) => (r.error ? "blocked" : r.changed || r.ahead ? "working" : "idle");

// Repos whose name contains the query (already trimmed and lower-cased by the caller).
export const filterRepos = (repos, query) => repos.filter((r) => r.name.toLowerCase().includes(query));

// The version and latest tag shown under a repo's name, as in gitstatus.version_tag_text (Python).
// Shown as in gitstatus.version_tag_text (Python): version with a v, tag without a leading v before a digit.
export const versionTagOf = (r) => {
  const version = r.version && r.version !== "-" ? "v" + r.version.replace(/^v/i, "") : "-";
  const tag = (r.tag || "-").replace(/^v(?=\d)/i, "");
  return `${version} (tag ${tag})`;
};
