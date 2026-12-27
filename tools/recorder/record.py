"""Record the CLI and TUI demo of every project (see README, "Recordings").

  REC_BASE=/tmp/szrec python3 tools/recorder/record.py [slug...]

$REC_BASE needs: repos/<Repo> (clones), opt/bin (the programs under test, plus harmless stand-ins for sudo and lsblk),
etc/{passwd,group,hostname,hosts} (a neutral user). Everything runs through rec.sandbox(): no network, empty $HOME.
"""
import json, os, shutil, subprocess, sys
from pathlib import Path

import rec

B = rec.BASE
from multiprocessing import get_context
OUT=Path(__file__).resolve().parents[2]/'assets/casts'; H='/home/szmelc/'
def home(slug,repo):
    h=B/'homes'/slug
    if h.exists(): subprocess.run(['chmod','-R','u+rwX',str(h)]); shutil.rmtree(h)
    h.mkdir(parents=True)
    if repo: subprocess.run(['cp','-r',str(B/'repos'/repo),str(h/repo)],check=True)
    (h/'.config/lazygit').mkdir(parents=True)
    (h/'.config/lazygit/config.yml').write_text('''disableStartupPopups: true
gui:
  nerdFontsVersion: ""
  showRandomTip: false
  showBottomLine: true
  sidePanelWidth: 0.36
  showCommandLog: false
  theme:
    activeBorderColor: ["#3fb8b8", bold]
    inactiveBorderColor: ["#56626a"]
    selectedLineBgColor: ["#17393b"]
update:
  method: never
''')
    (h/'.gitconfig').write_text('[user]\n name = szmelc\n email = demo@localhost\n[safe]\n directory = *\n[format]\n pretty = format:%C(yellow)%h%C(reset) %s %C(dim)(%as)%C(reset)\n[advice]\n detachedHead = false\n[color]\n ui = always\n')
    return h
GL="git log --graph --oneline --color=always -n 12"
TREE="eza --tree --level=2 --color=always --group-directories-first | head -26"
README=lambda: "bat -p --color=always README.md | head -28"
def D(n,k='Down',t=.45): return [(t,k)]*n
def lg(n=2): return ('lazygit','lazygit',[(1.3,'4'),(.9,'Down')]+[(.9,'Down')]*n+[(1.0,'Enter'),(1.1,'Down'),(1.1,'Down')],9)
def vi(f,extra=()): return (f'nvim {f}',f"nvim -u NONE -c 'syntax on' -c 'set number termguicolors laststatus=2 noshowcmd' '{f}'",[(1.3,'C-d'),(1.1,'C-d'),(1.1,'C-d'),(1.0,'C-u'),(1,'C-u')],7)
S={}
PCSS='src/pui.css'; VC='samples/Vibe-C/hello.vc'; GOH='analize/render.go'
def add(slug,repo,cli,tui,**kw): S[slug]=(repo,cli,tui,kw)
add('conventions','CONVENTIONS.md',['conventions --help','ls CONVENTIONS && conventions version'],('conventions tui','conventions tui',D(3)+[(.8,'Enter'),(1.6,'Down'),(.4,'Down'),(1.2,'Escape'),(.8,'Right'),(1,'Right'),(1,'Right')],11))
add('wrapi','WrAPI',['wrapi --help','wrapi chain list'],lg(3))
add('saur','SAUR',['./bin/saur --help'],vi('bin/saur'))
add('core','szmelc-core',['szmelc list','szmelc --help'],('szmelc','szmelc',D(4)+[(1,'Right'),(1.2,'Right'),(1.2,'F10'),(1.3,'F11'),(1.4,'F9'),(1,'?')],12))
add('silk','SilkRouter',['silkrouter --help'],('silkrouter tui','silkrouter tui',[(2.4,'5'),(1.2,'6'),(1.2,'7'),(1.2,'4'),(1.2,'1'),(1.2,'?')],11))
add('sernicord','Sernicord',['./sernicord --help','./sernicord wizard'],('./sernicord menu','./sernicord menu',[(6.5,'=10'),(.6,'Enter'),(2.5,'Enter')],11.5))
add('commandos','CommanDOS',['ls menu',"bat -p --color=always -l ini menu/Networking.conf | head -30"],vi('main.ps1'))
add('entropy','Entropy-Linux.github.io',['ls',GL],lg(2))
add('blockgame','JsMacros_Examples',['ls macros'],vi('macros/HUD-MAIN.js'))
add('code','szmelc-code',['szmelc-code --help'],('szmelc-code','szmelc-code',[(2.8,'=/'),(1.4,'Down'),(.6,'Down'),(.6,'Down'),(.8,'Escape'),(.5,'C-u'),(.6,'=! ls'),(.8,'Enter')],12))
add('agentic','Agentic',['agentic --help'],('agentic tui','agentic tui',[(2.2,'3'),(1.4,'4'),(1.4,'5'),(1.4,'1'),(1.3,'F1')],11))
add('interlace','Interlace',['interlace --help','interlace skills | head -20'],('interlace','interlace',[(1.6,'=:'),(1.4,'Down'),(.5,'Down'),(.5,'Down'),(.9,'Escape'),(.6,'C-u'),(.6,'F1'),(2,'Escape')],11))
add('password','Password123',['p123 --help','p123 lessons | head -24'],('p123 tui','p123 tui',D(4,t=.7)+[(1,'Enter'),(1.2,'Down'),(.4,'Down'),(.4,'Down'),(1,'Escape')]+D(3,t=.6),11))
add('tesserae','Tesserae',['tesserae --help','tesserae --themes'],('tesserae configs/examples/demo.toml','tesserae configs/examples/demo.toml',[(9,'?')],12))
add('pipefire','pipefire',['pipefire --help'],('pipefire tui','export XDG_RUNTIME_DIR=/tmp; pipewire >/tmp/p 2>&1 & sleep .8; export XDG_RUNTIME_DIR=/tmp; for n in Headphones Speakers Microphone; do c=Audio/Sink; [ $n = Microphone ] && c=Audio/Source/Virtual; pw-cli create-node adapter "{ factory.name=support.null-audio-sink node.name=$n node.description=$n media.class=$c object.linger=true audio.position=[FL FR] }" >/dev/null 2>&1; done; clear; pipefire tui',[(3.5,'2'),(1.5,'Down'),(.5,'Down'),(1,'3'),(1.5,'5'),(1.5,'6'),(1.2,'?')],13))
JOBS=''' cr0 job register -t "nightly backup" --cron "0 3 * * *" -c "restic backup ~/docs" --tag backup; cr0 job register -t "tea is ready" --in 25m -c "echo tea"; cr0 job register -t "rebuild on save" --watch . --events write -c "make"; cr0 job register -t "sync packages" --every 6h -c "saur run"; cr0 job register -t "weekly report" --cron "0 9 * * 1" -c "agentic status" --tag report '''
add('cronos','CR0N0S',['cr0 --help',('cr0 job register -t "nightly backup" --cron "0 3 * * *" -c "restic backup ~/docs"','cr0 job register -t "nightly backup" --cron "0 3 * * *" -c "restic backup ~/docs"')],('cr0 ui','('+JOBS+') >/dev/null 2>&1; clear; cr0 ui',[(1.6,'Down'),(.6,'Down'),(.8,'Enter'),(2,'Escape'),(.7,'Down'),(.7,'m'),(1.2,'h'),(1.4,'Escape')],11))
add('demomaker','DemoMaker',['demomaker --help','demomaker list'],('demomaker tui','demomaker tui',D(4,t=.6)+[(1,'F11'),(1.4,'F12')]+D(4,t=.6)+[(.8,'F9')],12))
add('cdvd','cdvd',['cdvd --help','ls'],('cdvd','cdvd',[],10))
add('synth','Synthesizers',['ls -R | head -30',README()],lg(2))
add('svg','SVG-Alert-Studio',[README()],vi('index.html'))
add('udb','Universal-Discord-Bot',['ls modules','cat package.json | jq -C .'],vi('main.js'))
add('tme','Terminal-Motion-Engine',['termo --help'],('termo mandelbrot.mp4','ffmpeg -v error -f lavfi -i mandelbrot=s=320x180:r=12:end_scale=0.02:end_pts=90 -t 9 mandelbrot.mp4; termo mandelbrot.mp4',[],7.5),fps=5,q=4)
add('szmelcos','Szmelc-OS',['ls -A',GL],lg(1))
add('hyperspace','Hyperspace',['hyperspace --root . --help'],('hyperspace tui','hyperspace --root . tui',[(2,'Down')]+D(3)+[(1,'3'),(1.4,'4'),(1.4,'8'),(1.4,'9'),(1.2,'?')],12))
add('router','szmelc-router',['szmelc-router --help'],('szmelc-router tui','szmelc-router tui',[(2.4,'2'),(1.4,'3'),(1.4,'6'),(1.6,'4'),(1.4,'1'),(1.2,'?')],12))
K='export KOMBINAT_ROOT=$PWD PATH=$PWD/bin:$PATH; '
KS=K+'for m in interfaces-tui tasks approvals hello memory5; do kombinat module enable $m; done >/dev/null 2>&1; (kombinat serve >/tmp/k 2>&1 &); sleep 2; clear; '
add('kombinat','Kombinat',[('kombinat --help',K+'kombinat --help'),('kombinat module ls',K+'kombinat module ls | head -30')],('kombinat-tui',KS+'kombinat-tui --root $PWD',[(4.5,'2'),(1.3,'3'),(1.3,'4'),(1,'Down'),(.5,'Down'),(1.2,'5'),(1.4,'6'),(1.3,'?')],15))
add('kplugins','Kombinat-Plugins',['ls modules',"cat modules/hello/module.json | jq -C . | head -28"],lg(3))
add('research','Research',['ls',"python3 Artifactory/bin/af list | head -24"],vi('README.md'))
add('ada','Assertion-Driven-Architecture',['ada -demo'],('adax','adax',D(2,t=.8)+[(.9,'Enter'),(1.4,'Down'),(.5,'Down'),(1.2,'Escape'),(.8,'Down'),(.7,'Enter'),(2,'Escape')],11))
add('ultui','Ultimate-Tui',['ultui --help','ultui validate examples/tour.json'],('ultui run examples/widgets.json','ultui run examples/widgets.json',[(1.4,'Enter'),(.7,'Down'),(.6,'Down'),(.7,'Escape'),(.7,'Right'),(.6,'Enter'),(.6,'=log'),(1,'Escape'),(.8,'Right'),(.8,'?')],11))
add('msh','Modern-Shell',['msh --help'],('msh','bash ./install.sh -y >/tmp/l 2>&1; clear; msh',[(7,'Down')]+D(4)+[(1,'2'),(1.3,'3'),(1.3,'7'),(1.3,'1'),(1,'?')],17))
add('asciiviz','asciiviz',['ls functions palettes'],('asciiviz --preset plasma','asciiviz --preset plasma --color neon_night --char shades',[(2.6,'m'),(2.4,'m'),(2.4,'c')],9.5),fps=5,q=4)
add('lfs','Linux-From-Something',['./lfn --help','./lfn list'],vi('LFN-2.md'))
add('localui','LocalUI',['./bin/localui --help','./bin/localui layouts'],vi('config/ui.operations.json'))
add('pragmatic','Pragmatic-CSS',[TREE],vi(PCSS))
add('languages','Szmelc-Languages',['ls samples','bat --color=always -p -l c samples/Vibe-C/*.vc | head -30'],vi(VC))
add('linguist','linguist',['ls',"bat --color=always -p Rakefile | head -30"],lg(2))
add('deployments','Deployments',['ls . templates',"bat --color=always -p DOCTRINE.md | head -30"],lg(2))
add('landing','Szmelc-INC.github.io',['ls',GL],vi('app.js'))
add('trash','Trash-Upload',['ls','cat package.json | jq -C .'],vi('server.mjs'))
add('gohz','GoHz',['analize --help',('analize full chord.wav && head -24 out.log','ffmpeg -v error -f lavfi -i "sine=440:d=4" chord.wav; analize full chord.wav && head -24 out.log')],vi(GOH))
add('ocr','OCR',['ls',README()],vi('main.go'))
add('scrapers','Scrapers',[TREE],vi('lessbs/reader.sh'))
add('streampipes','StreamPipes',[TREE],vi('syspeek/syspeek.c'))
add('injectty','InjecTTY',['ls',('injectty','injectty-c')],vi('injectty.c'))
add('basharmor','BashArmor',['ls',"php exec.php | head"],('bash exec.sh','bash exec.sh',[(5.5,'Down'),(.7,'Down'),(.7,'=exec.php')],9))
add('venom','Venom',[('venom -h','bash venv.sh -h')],vi('venv.sh'))
add('pkmax','PackerMax',[('pkmax --help','bash packermax.sh --help'),('pkmax zip --no-password','bash packermax.sh zip --no-password')],vi('packermax.sh'))
add('silver','Silver-ZSH',['ls . config',"bat --color=always -p -l zsh betterrc.rc | head -30"],vi('SHELL-INTEGRATION-BIBLE.md'))
add('zrc','ZRC',['ls modules',"bat --color=always -p modules/cli-clock.zsh"],vi('testrc'))
add('tmuxcnc','Tmux-CnC',['ls',"bat --color=always -p README.md | head -28"],('bash tmuxcnc.sh','unset TMUX; printf "PS1=\'\\[\\e[36m\\]\\w \\$\\[\\e[0m\\] \'\\n" > .bashrc; TERM=tmux-256color bash tmuxcnc.sh',[(4,'=ls --color; git log --oneline --color | head -5'),(.4,'Enter'),(1,'C-b Up'),(.5,'=top'),(.4,'Enter')],10))
add('fsc','Final-Szmelc-Commander',['bash info.sh'],('bash init.sh','bash init.sh',[(3,'Down'),(1,'Up'),(1,'Down'),(1,'Up')],8.5))
add('etcher','Szmelc-Etcher',['ls',"bat --color=always -p setch | head -30"],('setch','truncate -s 2100M szmelc-os.iso entropy-v9.iso; bash setch',[(1.8,'Down'),(1,'Enter'),(1.6,'Down'),(1,'Enter'),(1.8,'Tab'),(1.2,'Tab')],9.5))
add('wikiscripts','WikiScripts',['ls',"bat --color=always -p random-article.sh"],vi('download-article-in-pdf.sh'))
add('sernikjs','Sernik.js',['ls',"bat --color=always -p README.md | head -30"],vi('render.js'))
add('zendocs','Zen-Docs',['ls'],vi('ELEMENTS.md'))
add('szmelcinstall','szmelcinstall',['ls examples archinstall'],('python -m archinstall','python -m archinstall --offline --skip-version-check',[(5,'Down')]+D(5)+[(.8,'Enter'),(1.4,'Down'),(1.2,'Escape')],13),root=True)
add('entropyiso','Entropy-ISO-Prototype',['ls',"bat --color=always -p -l sh profiledef.sh"],lg(1))
add('recovery','archtropy-recovery-iso-prototype',['ls',"bat --color=always -p build.sh | head -30"],lg(1))
add('esm','Entropy-Setup-Manager',['ls data data/*',"bat --color=always -p data/Arch/Generic.json | head -20"],('bash esm.sh','bash esm.sh',[(1.6,'Down'),(1,'Enter'),(1.6,'Down'),(.8,'Space'),(.8,'Down'),(.8,'Space'),(1.4,'Tab')],9),root=True)
add('wtfaur','WTF-AUR',['ls',"bat --color=always -p -l sh free-df/PKGBUILD"],vi('annoying-popups/PKGBUILD'))
add('jsmacros','JsMacros_Examples',['ls macros'],vi('macros/SnakeMode.js'))
add('bgmacros','Macros',['ls',"bat --color=always -p run_shell.jython.py"],lg(1))
add('assembler','Assembler',['ls',"bat --color=always -p auto.sh | head -30"],vi('auto.ps1'))

def q(c,n):  # fewer distinct colours, for video-like screens
    return "#"+"".join("%02x"%min(255,round(int(c[i:i+2],16)/(256>>n))*(256>>n)) for i in (1,3,5)) if isinstance(c,str) and c[0]=='#' else c
def shrink(d,kw):
    fps=kw.get('fps'); 
    if fps:  # drop frames above fps, merging their deltas
        out=[]; acc={}; last=-1e9
        for t,ch,*_ in d['frames']:
            acc.update({i:r for i,r in ch})
            if t-last>=1000/fps: out.append([t,[[i,r] for i,r in sorted(acc.items())]]); acc={}; last=t
        if acc: out.append([d['frames'][-1][0],[[i,r] for i,r in sorted(acc.items())]])
        d['frames']=out
    if 'q' in kw:
        m={}; new=[]; mp=[]
        for s in d['styles']:
            k=(q(s[0],kw['q']),q(s[1],kw['q']),s[2]); mp.append(m.setdefault(k,len(m)))
        d['styles']=[list(k) for k in m]
        for _,ch,*_ in d['frames']:
            for row in ch:
                o=[]
                for t,k in row[1]:
                    k=mp[k]
                    if o and o[-1][1]==k: o[-1][0]+=t
                    else: o.append([t,k])
                row[1]=o
    # drop unused styles
    used=sorted({k for _,ch,*_ in d['frames'] for _,r in ch for _,k in r}); mp={k:n for n,k in enumerate(used)}
    d['styles']=[d['styles'][k] for k in used]
    for _,ch,*_ in d['frames']:
        for row in ch: row[1]=[[t,mp[k]] for t,k in row[1]]
    return d
def job(slug):
    repo,cl,tu,kw=S[slug]; kw=dict(kw); sk={k:kw.pop(k) for k in ('fps','q') if k in kw}
    h=home(slug,repo); cwd=H+repo; rep=[]
    try:
        d=rec.cli(cl[0] if isinstance(cl[0],str) else cl[0][0],cl,cwd,h,**kw); d.pop('died',0); d=shrink(d,{})
        (OUT/f'{slug}-cli.json').write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
        rep.append(f"cli {len(d['frames'])}f {d['end']/1000:.1f}s {(OUT/f'{slug}-cli.json').stat().st_size//1024}K")
        t,c,k,dur=tu; h=home(slug,repo); d=rec.tui(t,c,k,cwd,h,dur=dur,**kw); died=d.pop('died'); d=shrink(d,sk)
        (OUT/f'{slug}-tui.json').write_text(json.dumps(d,ensure_ascii=False,separators=(',',':')))
        rep.append(f"tui {len(d['frames'])}f {d['end']/1000:.1f}s {(OUT/f'{slug}-tui.json').stat().st_size//1024}K"+(f" DIED {died[-2:]}" if died else ''))
    except Exception as e: rep.append(repr(e)[:300])
    return slug,' | '.join(rep)
if __name__=='__main__':
    w=sys.argv[1:] or list(S)
    with get_context('fork').Pool(5) as p:
        for s,r in p.imap_unordered(job,w): print(s,r,flush=True)
