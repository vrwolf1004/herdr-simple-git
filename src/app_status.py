"""herdr-app 용 git 저장소 상태 출력: python app_status.py [folder]. herdr 소켓 없이 JSON 을 낸다."""

import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from gitstatus import ahead_count, behind_count, parse_branch, parse_status_z


def repo_status(path):
    status = {"name": os.path.basename(path), "branch": "", "changed": 0, "ahead": 0, "behind": 0, "error": False}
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
