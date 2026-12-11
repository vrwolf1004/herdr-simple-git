import os
import sys
import tempfile
import unittest
from pathlib import Path

SRC = Path(__file__).resolve().parents[1] / "src"
for folder in (SRC / "core", SRC / "extend"):
    sys.path.insert(0, str(folder))
os.environ.setdefault("HERDR_SIMPLE_GIT_LANG", "en")

import app_status  # noqa: E402
import dock  # noqa: E402
import gitstatus  # noqa: E402
from test_gitstatus import git, make_repo  # noqa: E402


class ManifestVersionTest(unittest.TestCase):
    def test_reads_top_level_version(self):
        self.assertEqual(gitstatus.parse_manifest_version('id = "x"\nversion = "0.7.7"\n'), "0.7.7")

    def test_missing_version_gives_dash(self):
        self.assertEqual(gitstatus.parse_manifest_version('id = "x"\nname = "y"\n'), "-")

    def test_other_key_ending_in_version_is_not_taken(self):
        self.assertEqual(gitstatus.parse_manifest_version('min_herdr_version = "0.9.0"\n'), "-")

    def test_spaces_around_equals(self):
        self.assertEqual(gitstatus.parse_manifest_version('version="1.2.3"'), "1.2.3")


class LatestTagTest(unittest.TestCase):
    def test_tag_text_is_stripped(self):
        self.assertEqual(gitstatus.parse_latest_tag("0.7.7\n"), "0.7.7")

    def test_empty_output_gives_dash(self):
        self.assertEqual(gitstatus.parse_latest_tag(""), "-")
        self.assertEqual(gitstatus.parse_latest_tag("  \n"), "-")


class DisplayTest(unittest.TestCase):
    def test_version_gets_one_v(self):
        self.assertEqual(gitstatus.display_version("0.8.7"), "v0.8.7")
        self.assertEqual(gitstatus.display_version("v0.8.7"), "v0.8.7")

    def test_no_version_is_dash(self):
        self.assertEqual(gitstatus.display_version("-"), "-")

    def test_tag_loses_leading_v_before_digit(self):
        self.assertEqual(gitstatus.display_tag("v0.8.5"), "0.8.5")
        self.assertEqual(gitstatus.display_tag("0.8.5"), "0.8.5")

    def test_tag_keeps_non_version_text_and_dash(self):
        self.assertEqual(gitstatus.display_tag("-"), "-")
        self.assertEqual(gitstatus.display_tag("release"), "release")

    def test_version_and_tag_text(self):
        self.assertEqual(gitstatus.version_tag_text("0.7.7", "0.7.7"), "v0.7.7 (tag 0.7.7)")
        self.assertEqual(gitstatus.version_tag_text("0.7.7", "v0.8.5"), "v0.7.7 (tag 0.8.5)")

    def test_no_version_no_tag(self):
        self.assertEqual(gitstatus.version_tag_text("-", "-"), "- (tag -)")

    def test_version_without_tag(self):
        self.assertEqual(gitstatus.version_tag_text("0.7.7", "-"), "v0.7.7 (tag -)")


class RealRepoVersionTagTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.repo = make_repo(self.tmp.name)

    def tearDown(self):
        self.tmp.cleanup()

    def write_manifest(self, text, relative="herdr-plugin.toml"):
        target = self.repo / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding="utf-8")

    def check_both(self, version, tag):
        for module in (app_status, dock):
            status = module.repo_status(str(self.repo))
            self.assertEqual(status["version"], version, module.__name__)
            self.assertEqual(status["tag"], tag, module.__name__)
            self.assertEqual(status["branch"], "main", module.__name__)
            self.assertFalse(status["error"], module.__name__)

    def test_version_and_tag_are_read(self):
        self.write_manifest('id = "x"\nversion = "0.7.7"\n')
        git(self.repo, "tag", "0.7.7")
        self.check_both("0.7.7", "0.7.7")

    def test_no_manifest_and_no_tag_give_dashes(self):
        self.check_both("-", "-")

    def test_tag_without_manifest(self):
        git(self.repo, "tag", "0.1.0")
        self.check_both("-", "0.1.0")

    def test_manifest_without_version_line(self):
        self.write_manifest('id = "x"\n')
        self.check_both("-", "-")

    def test_manifest_in_python_subfolder_is_used(self):
        self.write_manifest('id = "talk"\nversion = "0.8.7"\n', relative=os.path.join("python", "herdr-plugin.toml"))
        self.check_both("0.8.7", "-")

    def test_root_manifest_wins_over_python_subfolder(self):
        self.write_manifest('version = "0.8.7"\n', relative=os.path.join("python", "herdr-plugin.toml"))
        self.write_manifest('version = "1.0.0"\n')
        self.check_both("1.0.0", "-")

    def test_dock_row_shows_version_and_tag(self):
        self.write_manifest('version = "0.7.7"\n')
        git(self.repo, "tag", "v0.8.5")
        line = dock.repo_lines(dock.repo_status(str(self.repo)), 1)[1]
        self.assertTrue(line.endswith("v0.7.7 (tag 0.8.5)"), line)

    def test_dock_row_shows_flags_without_numbers(self):
        self.write_manifest('version = "0.7.7"\n')
        git(self.repo, "tag", "0.7.7")
        status = dock.repo_status(str(self.repo))
        status.update({"ahead": 2, "behind": 3, "changed": 2})
        line = "\n".join(dock.repo_lines(status, 1))
        self.assertIn("2 changed", line)
        self.assertIn("pull pending", line)
        self.assertIn("push pending", line)
        self.assertNotIn("3 to pull", line)
        self.assertNotIn("2 ahead", line)
        self.assertTrue(line.endswith("v0.7.7 (tag 0.7.7)"))


if __name__ == "__main__":
    unittest.main()
