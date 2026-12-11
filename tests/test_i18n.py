import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

SRC = Path(__file__).resolve().parents[1] / "src"
for folder in (SRC / "core", SRC / "extend"):
    sys.path.insert(0, str(folder))

import i18n  # noqa: E402

LOCALES = sorted(i18n.LOCALES_DIR.glob("*.json"))
ENV = {"HERDR_SIMPLE_GIT_LANG": "", "HERDR_PLUGIN_CONFIG_DIR": ""}


def load(language):
    return json.loads((i18n.LOCALES_DIR / f"{language}.json").read_text(encoding="utf-8"))


class KeySetTest(unittest.TestCase):
    def test_every_locale_has_every_english_key(self):
        english = set(load("en"))
        for path in LOCALES:
            self.assertEqual(set(json.loads(path.read_text(encoding="utf-8"))), english, path.name)

    def test_no_empty_translation(self):
        for path in LOCALES:
            for key, text in json.loads(path.read_text(encoding="utf-8")).items():
                self.assertTrue(text.strip(), f"{path.name}:{key}")


class DetectTest(unittest.TestCase):
    def detect_with(self, **env):
        with mock.patch.dict(os.environ, {**ENV, **env}), mock.patch.object(i18n, "_from_os", return_value=None):
            return i18n.detect()

    def test_env_variable_wins(self):
        self.assertEqual(self.detect_with(HERDR_SIMPLE_GIT_LANG="ja"), "ja")

    def test_plugin_config_is_used_without_env(self):
        with tempfile.TemporaryDirectory() as folder:
            Path(folder, "config.json").write_text(json.dumps({"lang": "ru"}), encoding="utf-8")
            self.assertEqual(self.detect_with(HERDR_PLUGIN_CONFIG_DIR=folder), "ru")

    def test_unsupported_value_falls_back_to_english(self):
        self.assertEqual(self.detect_with(HERDR_SIMPLE_GIT_LANG="xx"), "en")

    def test_os_language_is_used_last(self):
        with mock.patch.dict(os.environ, ENV), mock.patch.object(i18n, "_from_os", return_value="de"):
            self.assertEqual(i18n.detect(), "de")


class SwitchTest(unittest.TestCase):
    def tearDown(self):
        i18n.set_language("en")

    def test_set_language_changes_text(self):
        i18n.set_language("ko")
        self.assertEqual(i18n.t("dock.error"), "오류")
        i18n.set_language("ja")
        self.assertEqual(i18n.t("dock.error"), "エラー")

    def test_unsupported_language_becomes_english(self):
        i18n.set_language("zz")
        self.assertEqual(i18n.language, "en")
        self.assertEqual(i18n.t("dock.error"), "error")


class FallbackTest(unittest.TestCase):
    def tearDown(self):
        i18n.set_language("en")

    def test_missing_key_in_language_uses_english(self):
        i18n.set_language("ko")
        with mock.patch.object(i18n, "_messages", {}):
            self.assertEqual(i18n.t("dock.error"), "error")

    def test_unknown_key_shows_key_name(self):
        self.assertEqual(i18n.t("no.such.key"), "no.such.key")

    def test_missing_placeholder_value_is_kept(self):
        self.assertEqual(i18n.t("no.such.{name}", other=1), "no.such.{name}")


if __name__ == "__main__":
    unittest.main()
