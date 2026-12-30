"""Run the distribution with a blank, disposable filesystem in a private namespace."""
from pathlib import Path
import argparse
import os
import shutil
import subprocess
import tempfile

here = Path(__file__).resolve().parent
parser = argparse.ArgumentParser()
parser.add_argument('executable',type=Path)
parser.add_argument('--gui',action='store_true')
parser.add_argument('--existing',action='store_true')
parser.add_argument('--screenshots',type=Path)
args=parser.parse_args()
binary=args.executable.resolve(strict=True)
base=Path(os.environ.get('XDG_CACHE_HOME',Path.home()/'.cache'))/'codexn-tests'
base.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory(dir=base) as d:
    box=Path(d)
    for name in ('profile','runtime','results'):
        (box/name).mkdir(mode=0o700)
    cmd=['bwrap','--die-with-parent','--unshare-pid','--unshare-ipc','--unshare-net','--unshare-uts',
         '--ro-bind','/usr','/usr','--ro-bind','/etc','/etc','--ro-bind','/sys','/sys',
         '--symlink','usr/bin','/bin','--symlink','usr/lib','/lib','--symlink','usr/lib','/lib64',
         '--proc','/proc','--dev','/dev','--tmpfs','/tmp','--dir','/run',
         '--bind',str(box/'runtime'),'/run/xdg','--bind',str(box/'profile'),str(Path.home()),
         '--bind',str(box/'results'),'/results','--ro-bind',str(binary),'/opt/User Downloads/CodexN',
         '--ro-bind',str(here),'/tests','--chdir',str(Path.home()),'--']
    env={k:os.environ[k] for k in ('HOME','USER','LOGNAME') if k in os.environ}
    env.update(PATH='/usr/bin:/bin',XDG_RUNTIME_DIR='/run/xdg',LANG='tr_TR.UTF-8',
               XDG_SESSION_TYPE='wayland',XDG_CURRENT_DESKTOP='KDE',
               GALLIUM_DRIVER='llvmpipe',LIBGL_ALWAYS_SOFTWARE='1')
    if args.gui:
        cmd+=['dbus-run-session','--']
    cmd+=['/usr/bin/python3','-u','/tests/session.py']
    if args.gui:
        cmd+=['--gui']
    if args.existing:
        cmd+=['--existing']
    try:
        subprocess.run(cmd,env=env,check=True,timeout=160)
    finally:
        if args.screenshots:
            args.screenshots.mkdir(exist_ok=True,parents=True)
            for png in (box/'results').glob('*.png'):
                dest=args.screenshots/png.name
                if not dest.exists():
                    shutil.copyfile(png,dest)
