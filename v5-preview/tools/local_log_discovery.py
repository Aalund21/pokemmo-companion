"""Local metadata-only log discovery prototype. No log content is read.
Requires explicit ownership of an account-exclusive directory. No network,
log content reads, game process access, or automated tracker updates.
The optional foreground discovery loop observes metadata only.
"""
import argparse
import json
import os
from pathlib import Path
import sqlite3
import stat
import sys
import time

REPARSE = getattr(stat, "FILE_ATTRIBUTE_REPARSE_POINT", 0x400)

def plain(value):
    if not isinstance(value, str) or not value.strip() or len(value) > 200 or any(ord(c) < 32 or ord(c) == 127 for c in value):
        raise ValueError("Use a nonempty local account ID.")
    return value

def no_link(st):
    return not stat.S_ISLNK(st.st_mode) and not (getattr(st, "st_file_attributes", 0) & REPARSE)

def canonical(folder):
    p = Path(folder).expanduser().absolute()
    if not no_link(p.lstat()):
        raise ValueError("Linked folders are not supported.")
    p = p.resolve(strict=True)
    if not p.is_dir():
        raise ValueError("Choose an existing account-exclusive folder.")
    return os.path.normcase(str(p))

def identity(st):
    # Windows creation time is stable while appending; POSIX ctime is not.
    birth = getattr(st, "st_birthtime_ns", None)
    if birth is None and os.name == "nt":
        birth = st.st_ctime_ns
    if not st.st_ino:
        raise ValueError("Filesystem does not expose a stable file identity.")
    return json.dumps([st.st_dev, st.st_ino, birth], separators=(",", ":"))

def overlaps(a, b):
    try:
        root = os.path.commonpath([a, b])
        return root in (a, b)
    except ValueError:
        return False

def registry():
    base = Path.home() / ".pokemmo-companion-local"
    base.mkdir(mode=0o700, exist_ok=True)
    if not no_link(base.lstat()) or not base.is_dir():
        raise ValueError("Unsafe local registry directory.")
    db = base / "log-ownership.sqlite3"
    if db.exists() and not no_link(db.lstat()):
        raise ValueError("Unsafe local registry file.")
    con = sqlite3.connect(db, timeout=10)
    con.execute("CREATE TABLE IF NOT EXISTS folders (path TEXT PRIMARY KEY, account TEXT NOT NULL, identity TEXT NOT NULL UNIQUE)")
    con.execute("CREATE TABLE IF NOT EXISTS files (identity TEXT PRIMARY KEY, account TEXT NOT NULL, folder TEXT NOT NULL, name TEXT NOT NULL)")
    return con

def register(con, account, folder, confirmed=False):
    account, folder = plain(account), canonical(folder)
    if not confirmed:
        raise ValueError("Confirm this directory contains logs exclusively for this account.")
    fid = identity(os.stat(folder, follow_symlinks=False))
    con.execute("BEGIN IMMEDIATE")
    try:
        for p, owner, old_id in con.execute("SELECT path,account,identity FROM folders"):
            if p == folder and owner == account and old_id == fid:
                con.commit()
                return
            if overlaps(p, folder) or old_id == fid:
                raise ValueError("Directory already assigned, overlaps another directory, or was replaced. No shared discovery.")
        con.execute("INSERT INTO folders VALUES (?,?,?)", (folder, account, fid))
        con.commit()
    except BaseException:
        con.rollback()
        raise

def verified_folder(con, account, folder):
    account, folder = plain(account), canonical(folder)
    row = con.execute("SELECT account,identity FROM folders WHERE path=?", (folder,)).fetchone()
    if row != (account, identity(os.stat(folder, follow_symlinks=False))):
        raise ValueError("Folder is not registered to this account or has changed.")
    return account, folder

def metadata(entry):
    if Path(entry.name).suffix.lower() not in (".txt", ".log"):
        return None
    # DirEntry.stat can return zero identity/link fields on Windows.
    st = os.stat(entry.path, follow_symlinks=False)
    if not no_link(st) or not stat.S_ISREG(st.st_mode) or st.st_nlink != 1:
        return None
    return {"id": identity(st), "name": entry.name, "size": st.st_size, "modified": st.st_mtime_ns}

def discover(con, account, folder):
    account, folder = verified_folder(con, account, folder)
    result = []
    # Only this explicitly registered folder; no recursive scans.
    with os.scandir(folder) as entries:
        for index, entry in enumerate(entries):
            if index >= 10000:
                raise ValueError("Too many directory entries; use a narrower exclusive folder.")
            try:
                row = metadata(entry)
            except (OSError, ValueError):
                continue
            if row is None:
                continue
            claim = con.execute("SELECT account,folder,name FROM files WHERE identity=?", (row["id"],)).fetchone()
            if claim and claim[:2] != (account, folder):
                continue
            row["status"] = ("approved" if claim and claim[2] == row["name"] else
                             "renamed-review" if claim else "new-unapproved")
            result.append(row)
    return sorted(result, key=lambda r: (r["modified"], r["name"]))

def approve(con, account, folder, file_id, confirmed=False):
    if not confirmed:
        raise ValueError("Confirm this exact file belongs to the active game account.")
    account, folder = verified_folder(con, account, folder)
    con.execute("BEGIN IMMEDIATE")
    try:
        rows = [r for r in discover(con, account, folder) if r["id"] == file_id]
        if len(rows) != 1:
            raise ValueError("File unavailable, ambiguous, or owned by another account.")
        row = rows[0]
        prior = con.execute("SELECT account,folder FROM files WHERE identity=?", (file_id,)).fetchone()
        if prior and prior != (account, folder):
            raise ValueError("File belongs to another account.")
        con.execute("INSERT INTO files VALUES (?,?,?,?) ON CONFLICT(identity) DO UPDATE SET name=excluded.name",
                    (file_id, account, folder, row["name"]))
        con.commit()
        return {"status": "approved-metadata-only", "initial_offset": row["size"]}
    except BaseException:
        con.rollback()
        raise


def discovery_changes(previous, current):
    old = {r["id"]: r for r in previous}
    new = {r["id"]: r for r in current}
    result = []
    for fid, row in new.items():
        prior = old.get(fid)
        if prior is None:
            change = "new-identity"
        elif prior["name"] != row["name"]:
            change = "renamed"
        elif row["size"] < prior["size"]:
            change = "truncated"
        elif row["size"] == prior["size"] and row["modified"] != prior["modified"]:
            change = "rewritten-review"
        else:
            continue
        result.append({"change": change, "file": row})
    for fid in old.keys() - new.keys():
        result.append({"change": "no-longer-visible", "id": fid})
    return result

def watch(con, account, folder, seconds, scans, confirmed=False):
    if not confirmed:
        raise ValueError("Confirm the foreground session is for this exclusive account folder.")
    if not 1 <= seconds <= 60 or not 1 <= scans <= 3600:
        raise ValueError("Use a polling interval of 1–60 seconds and 1–3600 scans.")
    previous = []
    for i in range(scans):
        # Ownership and directory identity are checked again on every poll.
        current = discover(con, account, folder)
        yield discovery_changes(previous, current)
        previous = current
        if i + 1 < scans:
            time.sleep(seconds)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=["register", "discover", "approve", "watch"])
    parser.add_argument("--account", required=True, help="Explicit local game-account identifier; never a password")
    parser.add_argument("--folder", required=True)
    parser.add_argument("--file-id")
    parser.add_argument("--confirm-exclusive", action="store_true")
    parser.add_argument("--poll-seconds", type=int, default=3)
    parser.add_argument("--scans", type=int, default=60)
    args = parser.parse_args()
    try:
        with registry() as con:
            if args.action == "register":
                register(con, args.account, args.folder, args.confirm_exclusive)
                result = {"status": "registered-metadata-only"}
            elif args.action == "discover":
                result = discover(con, args.account, args.folder)
            elif args.action == "watch":
                for changes in watch(con, args.account, args.folder, args.poll_seconds, args.scans, args.confirm_exclusive):
                    for change in changes:
                        print(json.dumps(change, ensure_ascii=True), flush=True)
                return 0
            else:
                result = approve(con, args.account, args.folder, args.file_id, args.confirm_exclusive)
        # ASCII JSON escapes all special characters; never print raw chat or evaluate names.
        print(json.dumps(result, ensure_ascii=True))
        return 0
    except KeyboardInterrupt:
        return 0
    except (ValueError, OSError, sqlite3.Error) as exc:
        print(json.dumps({"error": str(exc)}, ensure_ascii=True), file=sys.stderr)
        return 1

if __name__ == "__main__":
    sys.exit(main())
