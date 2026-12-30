"""Publish one complete verified file. Keep any previous version outside staging."""
from pathlib import Path
import fcntl
import hashlib
import os
import shutil
import stat
import sys
import tempfile
import time


def digest(path):
    with path.open('rb') as source:
        return hashlib.file_digest(source, 'sha256').hexdigest()


def snapshot(path):
    if path.is_symlink():
        raise ValueError('Refusing to replace a symlink')
    if not path.exists():
        return None
    st = path.stat()
    if not stat.S_ISREG(st.st_mode):
        raise ValueError('The destination must be a regular file')
    return st.st_dev, st.st_ino, st.st_size, st.st_mtime_ns, digest(path)


def backup(path, before):
    folder = path.parent / 'backup'
    if folder.is_symlink():
        raise ValueError('Refusing a symbolic backup directory')
    folder.mkdir(mode=0o700, exist_ok=True)
    name = lambda stamp: folder / f'{path.stem}_{stamp}{path.suffix}'
    dest = name(int(time.time()))
    if dest.exists():
        dest = name(time.time_ns() // 1_000_000)
    with path.open('rb') as original, dest.open('xb') as saved:
        os.fchmod(saved.fileno(), path.stat().st_mode & 0o700)
        shutil.copyfileobj(original, saved, length=1024 * 1024)
        saved.flush()
        os.fsync(saved.fileno())
    if digest(dest) != before[-1]:
        raise RuntimeError('Previous version changed during backup')
    print('Verified backup', dest)
    return dest


def publish(src, dest, mode=0o755):
    dest.parent.mkdir(parents=True, exist_ok=True)
    fd = os.open(dest.parent, os.O_RDONLY | os.O_DIRECTORY)
    try:
        fcntl.flock(fd, fcntl.LOCK_EX)
        before = snapshot(dest)
        sha = digest(src)
        if before and before[-1] == sha and stat.S_IMODE(dest.stat().st_mode) == mode:
            print('Already current', dest)
            return
        if before:
            backup(dest, before)
        with tempfile.NamedTemporaryFile(dir=dest.parent, prefix='.codexn-', delete=False) as f:
            tmp = Path(f.name)
            with src.open('rb') as data:
                shutil.copyfileobj(data, f, length=1024 * 1024)
            f.flush()
            os.fchmod(f.fileno(), mode)
            os.fsync(f.fileno())
        if digest(tmp) != sha or snapshot(dest) != before:
            raise RuntimeError(f'Publication stopped. Check the candidate at {tmp}')
        os.replace(tmp, dest)
        os.fsync(fd)
        if digest(dest) != sha or stat.S_IMODE(dest.stat().st_mode) != mode:
            raise RuntimeError('File readback failed')
        print('Published', dest, sha)
    finally:
        os.close(fd)


if __name__ == '__main__':
    publish(Path(sys.argv[1]), Path(sys.argv[2]))
