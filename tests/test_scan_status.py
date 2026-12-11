import os
import sys
import threading
import time
import unittest
from pathlib import Path
from unittest import mock

SRC = Path(__file__).resolve().parents[1] / "src"
for folder in (SRC / "core", SRC / "extend"):
    sys.path.insert(0, str(folder))
os.environ.setdefault("HERDR_SIMPLE_GIT_LANG", "en")

import dock  # noqa: E402
import i18n  # noqa: E402


class ScanningFlagTest(unittest.TestCase):
    def test_flag_is_on_during_scan_and_off_after(self):
        release = threading.Event()
        started = threading.Event()

        def slow_find(folder):
            started.set()
            release.wait(5)
            return []

        with mock.patch.object(dock, "find_repos", side_effect=slow_find), \
                mock.patch.object(dock, "SCAN_MIN_SECONDS", 0), \
                mock.patch.object(dock, "SCAN_SHOW_AFTER_SECONDS", 0):
            scanner = dock.RepoScanner()
            self.assertFalse(scanner.is_scanning())
            scanner.request("C:/work")
            self.assertTrue(started.wait(5))
            self.assertTrue(scanner.is_scanning())
            release.set()
            deadline = time.time() + 5
            while scanner.is_scanning() and time.time() < deadline:
                time.sleep(0.01)
            self.assertFalse(scanner.is_scanning())
            self.assertEqual(scanner.latest()[0], "C:/work")


class ScanDelayTest(unittest.TestCase):
    def test_short_scan_is_not_shown(self):
        scanner = dock.RepoScanner()
        scanner.scanning = True
        scanner.scan_started = 100.0
        self.assertFalse(scanner.is_scanning(now=100.5))

    def test_scan_longer_than_one_second_is_shown(self):
        scanner = dock.RepoScanner()
        scanner.scanning = True
        scanner.scan_started = 100.0
        self.assertTrue(scanner.is_scanning(now=101.0))

    def test_idle_scanner_is_not_scanning(self):
        scanner = dock.RepoScanner()
        self.assertFalse(scanner.is_scanning(now=1e9))


class ScanScreenTest(unittest.TestCase):
    def setUp(self):
        self.folder = os.path.dirname(os.path.abspath(__file__))  # 실제로 있는 폴더

    def test_scanning_line_is_shown(self):
        screen = dock.build_screen(self.folder, [], 40, scanning=True)
        self.assertIn(i18n.t("dock.scanning"), screen)

    def test_no_scanning_line_when_idle(self):
        screen = dock.build_screen(self.folder, [], 40, scanning=False)
        self.assertNotIn(i18n.t("dock.scanning"), screen)

    def test_no_scanning_line_without_folder(self):
        screen = dock.build_screen("", [], 40, scanning=True)
        self.assertNotIn(i18n.t("dock.scanning"), screen)


if __name__ == "__main__":
    unittest.main()
