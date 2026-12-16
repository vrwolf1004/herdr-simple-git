import os
import subprocess
import sys
import unittest
from pathlib import Path
from unittest import mock

SRC = Path(__file__).resolve().parents[1] / "src"
for folder in (SRC / "core", SRC / "extend"):
    sys.path.insert(0, str(folder))
os.environ.setdefault("HERDR_SIMPLE_GIT_LANG", "en")

import index  # noqa: E402


class GitTimeoutTest(unittest.TestCase):
    def test_hung_git_becomes_plugin_error_and_gets_no_stdin(self):
        def hang(*args, **kwargs):
            self.assertIsNotNone(kwargs.get("timeout"))
            self.assertEqual(kwargs.get("stdin"), subprocess.DEVNULL)
            raise subprocess.TimeoutExpired(cmd=args[0], timeout=kwargs["timeout"])

        with mock.patch.object(index.subprocess, "run", side_effect=hang):
            with self.assertRaises(index.PluginError):
                index.git("repo", ["pull", "--ff-only"])


if __name__ == "__main__":
    unittest.main()
