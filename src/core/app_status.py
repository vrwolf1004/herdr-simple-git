"""herdr-app 용 git 저장소 상태 출력: python app_status.py [folder]. herdr 소켓 없이 JSON 을 낸다."""

import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from gitstatus import ahead_count, behind_count, parse_branch, parse_latest_tag, parse_manifest_version, parse_status_z


def plugin_version(path):
    """플러그인 매니페스트의 version. 저장소 루트의 herdr-plugin.toml, 없으면 python/herdr-plugin.toml (플러그인 루트가 하위 폴더인 경우). 둘 다 없으면 "-"."""
    for relative in ("herdr-plugin.toml", os.path.join("python", "herdr-plugin.toml")):
        try:
            with open(os.path.join(path, relative), encoding="utf-8", errors="replace") as handle:
                return parse_manifest_version(handle.read())
        except OSError:
            continue
    return "-"


def latest_tag(path):
    """git describe --tags --abbrev=0. 태그가 없거나 git 이 실패하면 "-"."""
    try:
        result = subprocess.run(
            ["git", "-C", path, "describe", "--tags", "--abbrev=0"],
            capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=20,
        )
    except (OSError, subprocess.TimeoutExpired):
        return "-"
    return parse_latest_tag(result.stdout) if result.returncode == 0 else "-"


def repo_status(path):
    status = {"name": os.path.basename(path), "branch": "", "changed": 0, "ahead": 0, "behind": 0, "error": False,
              "version": plugin_version(path), "tag": latest_tag(path)}
    result = subprocess.run(
        ["git", "-C", path, "status", "--porcelain=v1", "-b", "-z"],
        capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=20,
    )
    if result.returncode != 0:
        status["error"] = True
        return status
    header = next((token for token in result.stdout.split("\0") if token.startswith("## ")), "")
    if header:
        status["branch"] = parse_branch(header)
        status["ahead"] = ahead_count(header)
        status["behind"] = behind_count(header)
    status["changed"] = len(parse_status_z(result.stdout))
    return status


def main(argv):
    folder = argv[1] if len(argv) > 1 else os.getcwd()
    repos = [
        os.path.join(folder, name) for name in sorted(os.listdir(folder))
        if os.path.exists(os.path.join(folder, name, ".git"))
    ] if os.path.isdir(folder) else []
    print(json.dumps([repo_status(path) for path in repos], ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
