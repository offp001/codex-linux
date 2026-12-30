"""Integration tests. Only run from the isolated offline.py harness."""
import json
import os
import socket
import subprocess
import sys
import time
import tomllib
from pathlib import Path

assert Path('/tests/session.py').samefile(__file__)
home=Path.home()
app=Path('/opt/User Downloads/CodexN')
assert app.is_file() and Path('/results').is_dir()
cfg=home/'.codex/config.toml'
assert not cfg.exists()
def run(*argv,ok=True):
    result=subprocess.run([app,*argv],text=True,capture_output=True,timeout=35)
    if ok and result.returncode!=0:
        raise RuntimeError(result.stderr[:600])
    return result

def settings_check():
    p=subprocess.Popen([app,'--cli','app-server','--stdio'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
    def rpc(name,params):
        rpc.count+=1
        p.stdin.write(json.dumps(dict(id=rpc.count,method=name,params=params)).encode()+b'\n')
        p.stdin.flush()
        for line in p.stdout:
            item=json.loads(line)
            if item.get('id')!=rpc.count or 'method' in item:continue
            if 'error' in item:raise ValueError(name+' '+item['error']['message'][:150])
            return item['result']
        raise RuntimeError('Unexpected server exit')
    rpc.count=0
    try:
        rpc('initialize',{'clientInfo':{'name':'codexn_local_test','version':'1.0.0'},'capabilities':{'experimentalApi':True}})
        p.stdin.write(b'{"method":"initialized"}\n');p.stdin.flush()
        config=rpc('config/read',{'includeLayers':False})['config']
        assert config['desktop'].get('localeOverride')==tomllib.loads(cfg.read_text())['desktop'].get('localeOverride')
        assert config['agents']['max_concurrent_threads_per_session']==4294967294
        assert config['review_model']=='gpt-6.1-sol'
        thread=rpc('thread/start',{'cwd':str(home),'ephemeral':True})
        assert thread['model']=='gpt-6.3-astra' and thread['reasoningEffort']=='persistent'
        print('PASS native session, agent setting, selected language, review model and Persistent')
    finally:
        p.stdin.close()
        try:p.wait(timeout=8)
        except subprocess.TimeoutExpired:p.terminate();p.wait(timeout=5)

assert run('--verify').stdout.startswith('OK ')
assert 'CodexN for Linux x86_64' in run('--help').stdout
diagnosis=run('--diagnose').stdout
assert 'Configuration' in diagnosis and str(cfg) in diagnosis
assert not cfg.exists()
dest=Path(run('--install').stdout.strip())
assert run('--install').stdout.strip()==str(dest)
assert not cfg.exists()
assert (dest/'app-r2/resources/icon-chatgpt.png').read_bytes()==(dest/'icons/256.png').read_bytes()
entry=home/'.local/share/applications/codexn.desktop'
subprocess.run(['desktop-file-validate',entry],check=True)
assert 'Name=CodexN\n' in entry.read_text() and 'Icon=codexn\n' in entry.read_text()
for size in [16,22,24,32,48,64,96,128,256]:
    icon=home/f'.local/share/icons/hicolor/{size}x{size}/apps/codexn.png'
    assert icon.read_bytes()==(dest/f'icons/{size}.png').read_bytes()
print('PASS checksum, install twice, diagnostics, menu and nine icon sizes')
assert run('--user-data-dir=bad',ok=False).returncode==64
for name in ('Codex','Codex-Persistent'):
    lock=home/'.config'/name/'SingletonLock'
    lock.parent.mkdir(parents=True,exist_ok=True)
    lock.symlink_to(f'{socket.gethostname()}-{os.getpid()}')
    busy=run(ok=False)
    assert busy.returncode==64 and 'still running' in busy.stderr
    assert lock.is_symlink() and not cfg.exists()
    lock.unlink()
print('PASS open profile guards and invalid arguments')
settings_check()
first=cfg.read_bytes()
assert tomllib.loads(first.decode())['agents']['max_concurrent_threads_per_session']==4294967294
custom=first.replace(b'4294967294',b'1000').replace(b'[desktop]',b'[desktop]\nlocaleOverride = "tr-TR"')+b'\n# Keep all other preferences intact.\n'
cfg.write_bytes(custom)
settings_check()
assert cfg.read_bytes()==custom
legacy=custom.replace(b'max_concurrent_threads_per_session',b'max_threads')
cfg.write_bytes(legacy)
settings_check()
assert cfg.read_bytes()==legacy
cfg.write_bytes(custom)
assert not (home/'.codex-persistent').exists()
print('PASS existing profile is preserved')
if '--gui' not in sys.argv:sys.exit(0)
if '--existing' not in sys.argv:cfg.write_bytes(first)
with open('/tmp/compositor.log','wb') as log:
    kwin=subprocess.Popen(['kwin_wayland','--virtual','--socket','wayland-test','--width','1280','--height','800'],stdout=log,stderr=log)
sock=Path(os.environ['XDG_RUNTIME_DIR'])/'wayland-test'
for _ in range(120):
    if sock.is_socket():break
    time.sleep(.1)
assert sock.is_socket()
os.environ['WAYLAND_DISPLAY']='wayland-test'
with open('/tmp/desktop.log','wb') as log:
    p=subprocess.Popen([app,'--remote-debugging-port=0'],stdout=log,stderr=log)
runtime=dest/'app-r2/resources'
port=home/'.config/Codex/DevToolsActivePort'
for _ in range(250):
    if port.is_file() and (home/'.codex/state_5.sqlite').is_file():break
    if p.poll() is not None:break
    time.sleep(.1)
if not port.exists():
    print(Path('/tmp/desktop.log').read_text(errors='replace')[-900:])
    raise RuntimeError('The isolated window was not available')
subprocess.run([runtime/'node','/tests/window.cjs',runtime,port],timeout=50,check=True)
assert (home/'.config/Codex/SingletonLock').is_symlink()
assert not (home/'.codex-persistent').exists()
assert (Path(os.environ['XDG_RUNTIME_DIR'])/'codexn/computer-use-native.sock').is_socket()
assert p.poll() is None
print('PASS desktop and Computer Use bridge on the virtual display')
