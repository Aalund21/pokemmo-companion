"""Local metadata discovery tests; synthetic files, no game installation required."""
import importlib.util
import os
from pathlib import Path
import sqlite3
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("local_log_discovery", Path(__file__).resolve().parents[1] / "tools" / "local_log_discovery.py")
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

class OwnershipTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.root = Path(self.tmp.name)
        self.a = self.root / "account-a"
        self.b = self.root / "account-b"
        self.a.mkdir()
        self.b.mkdir()
        self.con = sqlite3.connect(":memory:")
        self.con.execute("CREATE TABLE folders (path TEXT PRIMARY KEY, account TEXT NOT NULL, identity TEXT NOT NULL UNIQUE)")
        self.con.execute("CREATE TABLE files (identity TEXT PRIMARY KEY, account TEXT NOT NULL, folder TEXT NOT NULL, name TEXT NOT NULL)")
        m.register(self.con, "A", self.a, True)
        m.register(self.con, "B", self.b, True)

    def tearDown(self):
        self.con.close()
        self.tmp.cleanup()

    def test_isolation_and_exclusive_folder(self):
        (self.a / "A.log").write_text("private A", encoding="utf-8")
        (self.b / "B.log").write_text("private B", encoding="utf-8")
        self.assertEqual([r["name"] for r in m.discover(self.con, "A", self.a)], ["A.log"])
        with self.assertRaises(ValueError):
            m.discover(self.con, "B", self.a)
        with self.assertRaises(ValueError):
            m.register(self.con, "B", self.a, True)
        child = self.a / "child"
        child.mkdir()
        with self.assertRaises(ValueError):
            m.register(self.con, "B", child, True)

    def test_new_file_and_rotation_require_approval(self):
        path = self.a / "Élodie 🐉.LOG"
        path.write_text("one", encoding="utf-8")
        first = m.discover(self.con, "A", self.a)[0]
        self.assertEqual(first["status"], "new-unapproved")
        self.assertEqual(m.approve(self.con, "A", self.a, first["id"], True)["initial_offset"], 3)
        self.assertEqual(m.discover(self.con, "A", self.a)[0]["status"], "approved")
        path.rename(self.a / "rotated.log")
        path.write_text("new", encoding="utf-8")
        rows = {r["name"]: r for r in m.discover(self.con, "A", self.a)}
        self.assertEqual(rows[path.name]["status"], "new-unapproved")
        self.assertEqual(rows["rotated.log"]["status"], "renamed-review")
        self.assertNotEqual(rows[path.name]["id"], first["id"])

    def test_other_account_cannot_claim_moved_file(self):
        file = self.a / "A.log"
        file.write_text("private", encoding="utf-8")
        row = m.discover(self.con, "A", self.a)[0]
        m.approve(self.con, "A", self.a, row["id"], True)
        file.rename(self.b / "A.log")
        self.assertEqual(m.discover(self.con, "B", self.b), [])
        with self.assertRaises(ValueError):
            m.approve(self.con, "B", self.b, row["id"], True)

    def test_links_and_nonlogs_are_excluded(self):
        file = self.a / "A.log"
        file.write_text("private", encoding="utf-8")
        (self.a / "notlog.json").write_text("{}", encoding="utf-8")
        try:
            os.link(file, self.b / "alias.log")
        except OSError:
            self.skipTest("Filesystem does not support hard links")
        self.assertEqual(m.discover(self.con, "A", self.a), [])
        self.assertEqual(m.discover(self.con, "B", self.b), [])


    def test_discovery_changes_only_reports_metadata_and_new_identities(self):
        p = self.a / "first.log"
        p.write_text("private", encoding="utf-8")
        before = m.discover(self.con, "A", self.a)
        p.rename(self.a / "rotated.log")
        p.write_text("new", encoding="utf-8")
        changes = m.discovery_changes(before, m.discover(self.con, "A", self.a))
        self.assertEqual({c["change"] for c in changes}, {"new-identity", "renamed"})
        self.assertNotIn("private", str(changes))
        self.assertEqual(m.discovery_changes(before, before), [])
        self.assertEqual(list(m.watch(self.con, "A", self.a, 1, 1, True))[0][0]["change"], "new-identity")
        with self.assertRaises(ValueError):
            list(m.watch(self.con, "B", self.a, 1, 1, True))

if __name__ == "__main__":
    unittest.main()
