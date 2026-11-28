"""Build portable releases using only files contained in this repository."""
import json
import argparse
from pathlib import Path
import shutil
import subprocess
import sys
import zipfile
from urllib.parse import quote

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output',type=Path,help='Export directory (default: releases/ in this checkout)')
args=parser.parse_args()
site=Path(__file__).resolve().parent
root=(args.output or site/'releases').expanduser().resolve()
root.mkdir(parents=True,exist_ok=True)
subprocess.run([sys.executable,str(site/'scripts/build-player.py')],check=True)
subprocess.run([sys.executable,str(site/'scripts/export-agent-tools.py')],check=True)
dist=site/'dist'
hermes=site/'hermes'
skill=hermes/'plugin'/'glyph-studio'/'skills'/'glyph-studio'
(skill/'references').mkdir(parents=True,exist_ok=True)
(skill/'scripts').mkdir(parents=True,exist_ok=True)
for source,name in [('agent-guide.txt','scene-contract.txt'),('scene.schema.json','scene.schema.json'),('example-scene.json','example-scene.json')]:
    shutil.copyfile(dist/source,skill/'references'/name)
shutil.copyfile(hermes/'plugin'/'glyph-studio'/'client.py',skill/'scripts'/'client.py')
flow_skill=hermes/'plugin'/'glyph-studio'/'skills'/'glyph-flow'
(flow_skill/'references').mkdir(parents=True,exist_ok=True)
shutil.copyfile(dist/'flow-guide.txt',flow_skill/'references'/'flow-contract.txt')
html=(dist/'index.html').read_text().replace('<link rel="stylesheet" href="agent-panel.css">','<style>'+(dist/'agent-panel.css').read_text()+'</style>').replace('<link rel="stylesheet" href="style.css">','<style>'+(dist/'style.css').read_text()+'</style>')
for name in ['scene.js','glyph-player.js','app.js','agent-panel.js','glyph-agent.js','component-agent-ui.js']:
    html=html.replace('<script defer src="'+name+'"></script>','')
html=html.replace('</body>',''.join('<script>'+(dist/name).read_text()+'</script>' for name in ['scene.js','glyph-player.js','app.js','agent-panel.js','glyph-agent.js','component-agent-ui.js'])+'</body>')
html=html.replace('href="components.html"','href="https://github.com/ZenithResearch/glyph-studio/blob/main/docs/web-components.md"')
html=html.replace('href="agent-guide.txt"','href="data:text/plain;charset=utf-8,'+quote((dist/'agent-guide.txt').read_text())+'"').replace('href="./"','href="Glyph%20Studio.html"')
html=html.replace('href="/design"','href="Glyph%20-%20Design%20System.html"')
html=html.replace('href="betta.html"','href="Betta%20-%20Glyph%20Study.html"').replace('href="life.html"','href="Anima%20-%20Living%20Glyph%20Studies.html"')
html=html.replace('<link rel="stylesheet" href="component-agent.css">','<style>'+(dist/'component-agent.css').read_text()+'</style>')
(root/'Glyph Studio.html').write_text(html.replace('href="/presets"','href="Glyph%20-%20Preset%20Workshop.html"'))
flow=(dist/'flow.html').read_text().replace('<link rel="stylesheet" href="design-tokens.css">','<style>'+(dist/'design-tokens.css').read_text()+'</style>').replace('<link rel="stylesheet" href="agent-panel.css">','<style>'+(dist/'agent-panel.css').read_text()+'</style>').replace('<link rel="stylesheet" href="flow.css">','<style>'+(dist/'flow.css').read_text()+'</style>')
for name in ['glyph-flow.js','flow-demo.js','agent-panel.js','glyph-agent.js','component-agent-ui.js']:
    flow=flow.replace('<script defer src="'+name+'"></script>','')
flow=flow.replace('</body>',''.join('<script>'+(dist/name).read_text()+'</script>' for name in ['glyph-flow.js','flow-demo.js','agent-panel.js','glyph-agent.js','component-agent-ui.js'])+'</body>')
flow=flow.replace('href="/"','href="Glyph%20Studio.html"').replace('href="components.html"','href="https://github.com/ZenithResearch/glyph-studio/blob/main/docs/functional-components.md"')
flow=flow.replace('<link rel="stylesheet" href="component-agent.css">','<style>'+(dist/'component-agent.css').read_text()+'</style>')
(root/'Glyph Flow - Components.html').write_text(flow.replace('href="/design"','href="Glyph%20-%20Design%20System.html"').replace('href="/presets"','href="Glyph%20-%20Preset%20Workshop.html"'))
design=(dist/'design-system.html').read_text()
for name in ['design-tokens.css','design-system.css']:
    design=design.replace('<link rel="stylesheet" href="'+name+'">','<style>'+(dist/name).read_text()+'</style>')
for name in ['scene.js','glyph-player.js','glyph-flow.js','glyph-program.js','glyph-image.js','glyph-agent.js','glyph-design.js','design-system.js']:
    design=design.replace('<script defer src="'+name+'"></script>','')
design=design.replace('</body>',''.join('<script>'+(dist/name).read_text()+'</script>' for name in ['scene.js','glyph-player.js','glyph-flow.js','glyph-program.js','glyph-image.js','glyph-agent.js','glyph-design.js','design-system.js'])+'</body>')
design=design.replace('href="/"','href="Glyph%20Studio.html"').replace('href="/flow"','href="Glyph%20Flow%20-%20Components.html"').replace('href="components.html"','href="https://github.com/ZenithResearch/glyph-studio/blob/main/docs/web-components.md"')
(root/'Glyph - Design System.html').write_text(design.replace('href="/presets"','href="Glyph%20-%20Preset%20Workshop.html"'))
workshop=(dist/'preset-designer.html').read_text()
for name in ['design-tokens.css','preset-designer.css','agent-panel.css']:
    workshop=workshop.replace('<link rel="stylesheet" href="'+name+'">','<style>'+(dist/name).read_text()+'</style>')
for name in ['scene.js','glyph-player.js','glyph-design.js','presets.js','preset-designer.js','agent-panel.js']:
    workshop=workshop.replace('<script defer src="'+name+'"></script>','')
workshop=workshop.replace('</body>',''.join('<script>'+(dist/name).read_text()+'</script>' for name in ['scene.js','glyph-player.js','glyph-design.js','presets.js','preset-designer.js','agent-panel.js'])+'</body>')
workshop=workshop.replace('href="/"','href="Glyph%20Studio.html"').replace('href="/flow"','href="Glyph%20Flow%20-%20Components.html"').replace('href="/design"','href="Glyph%20-%20Design%20System.html"')
(root/'Glyph - Preset Workshop.html').write_text(workshop)
mathlab=(dist/'math-lab.html').read_text()
for name in ['design-tokens.css','math-lab.css','agent-panel.css','component-agent.css','shared-exchange.css','language-workshop.css']:
    mathlab=mathlab.replace('<link rel="stylesheet" href="'+name+'">','<style>'+(dist/name).read_text()+'</style>')
for name in ['glyph-player.js','glyph-program.js','glyph-flow.js','math-examples.js','math-lab.js','program-preview.js','program-workshop.js','agent-panel.js','glyph-agent.js','exchange-model.js','shared-exchange.js','component-agent-ui.js','language-workshop.js']:
    mathlab=mathlab.replace('<script defer src="'+name+'"></script>','')
mathlab=mathlab.replace('</head>','<script>window.GLYPH_TYPESCRIPT_EXAMPLES='+json.dumps({p.stem.replace('.glyph',''):p.read_text() for p in (site/'language/examples').glob('*.ts')}).replace('<','\\u003c')+';window.GLYPH_TYPESCRIPT_SEED=window.GLYPH_TYPESCRIPT_EXAMPLES["signal-shell"];</script></head>')
mathlab=mathlab.replace('</head>','<script>window.GLYPH_PROGRAM_RUNTIME='+json.dumps(json.loads((dist/'program-runtime.json').read_text())).replace('<','\\u003c')+';window.GLYPH_PROGRAM_SEED='+json.dumps((dist/'program-seed.js').read_text()).replace('<','\\u003c')+';</script></head>')
mathlab=mathlab.replace('</body>',''.join('<script>'+(dist/name).read_text().replace('</script','<\\/script')+'</script>' for name in ['glyph-player.js','glyph-program.js','glyph-flow.js','math-examples.js','math-lab.js','program-preview.js','program-workshop.js','agent-panel.js','glyph-agent.js','exchange-model.js','shared-exchange.js','component-agent-ui.js','language-workshop.js'])+'</body>')
mathlab=mathlab.replace('href="/"','href="Glyph%20Studio.html"').replace('href="/flow"','href="Glyph%20Flow%20-%20Components.html"').replace('href="/design"','href="Glyph%20-%20Design%20System.html"').replace('href="/presets"','href="Glyph%20-%20Preset%20Workshop.html"').replace('href="math-examples.js"','href="https://github.com/ZenithResearch/glyph-studio/blob/main/dist/math-examples.js"')
(root/'Glyph - Math Lab.html').write_text(mathlab)
for name in ['Glyph Studio.html','Glyph Flow - Components.html','Glyph - Design System.html','Glyph - Preset Workshop.html']:
    file=root/name
    file.write_text(file.read_text().replace('href="/math"','href="Glyph%20-%20Math%20Lab.html"'))
horse=(dist/'horse.html').read_text()
for name in ['horse-geometry.js','horse-motion.js','horse-player.js','horse-study.js']:
    horse=horse.replace('<script defer src="'+name+'"></script>','')
horse=horse.replace('</body>',''.join('<script>'+(dist/name).read_text()+'</script>' for name in ['horse-geometry.js','horse-motion.js','horse-player.js','horse-study.js'])+'</body>')
(root/'Horse - Glyph Study.html').write_text(horse.replace('href="/"','href="Glyph%20Studio.html"'))
betta=(dist/'betta.html').read_text()
for name in ['betta-geometry.js','betta.js']:
    betta=betta.replace('<script defer src="'+name+'"></script>','<script>'+(dist/name).read_text()+'</script>')
betta=betta.replace('href="/"','href="Glyph%20Studio.html"')
(root/'Betta - Glyph Study.html').write_text(betta)
life=(dist/'life.html').read_text().replace('<link rel="stylesheet" href="life-lab.css">','<style>'+(dist/'life-lab.css').read_text()+'</style>')
for name in ['betta-geometry.js','life-geometry.js','life-motion.js','life-player.js','life-lab.js']:
    life=life.replace('<script defer src="'+name+'"></script>','')
life=life.replace('</body>',''.join('<script>'+(dist/name).read_text()+'</script>' for name in ['betta-geometry.js','life-geometry.js','life-motion.js','life-player.js','life-lab.js'])+'</body>')
life=life.replace('href="/"','href="Glyph%20Studio.html"').replace('href="betta.html"','href="Betta%20-%20Glyph%20Study.html"')
(root/'Anima - Living Glyph Studies.html').write_text(life)
(root/'Zenith Open Consultancy.html').write_text((dist/'zenith.html').read_text().replace('<script defer src="scene.js"></script>','<script>'+(dist/'scene.js').read_text()+'</script>').replace('<script defer src="glyph-player.js"></script>','<script>'+(dist/'glyph-player.js').read_text()+'</script>').replace('<link rel="stylesheet" href="agent-panel.css">','<style>'+(dist/'agent-panel.css').read_text()+'</style>').replace('<script defer src="agent-panel.js"></script>','<script>'+(dist/'agent-panel.js').read_text()+'</script>'))
shutil.copyfile(dist/'presets'/'zenith.scene.json',root/'zenith-open-consultancy.scene.json')
(root/'Glyph Studio - Read me.txt').write_text('Run the source with npm run dev, or npm run dev:agent for on-device Hermes.\nSee glyph-studio/README.md for setup. Standalone HTML works offline without the agent.\n')
def public(file):
    return file.is_file() and not any(x in file.parts for x in ('tracking-assets','__pycache__','.runtime','.hermes-home','.openai','target')) and file.suffix!='.pyc' and file.name!='connection.path'
source=[site/'README.md',site/'package.json',site/'package-lock.json',site/'tsconfig.json',site/'.gitignore',site/'build.py',site/'.cargo/config.toml',*sorted(site.glob('test-*.js')),*sorted(site.glob('test-*.cjs')),*sorted(dist.rglob('*')),*sorted(hermes.rglob('*')),*sorted((site/'player').rglob('*')),*sorted((site/'scripts').rglob('*')),*sorted((site/'rust').rglob('*')),*sorted((site/'docs').rglob('*')),*sorted((site/'language').rglob('*')),*sorted((site/'.agents').rglob('*'))]
with zipfile.ZipFile(root/'glyph-studio.zip','w',zipfile.ZIP_DEFLATED) as archive:
    for file in [root/'Glyph Studio.html',root/'Glyph - Math Lab.html',root/'Glyph - Preset Workshop.html',root/'Glyph - Design System.html',root/'Glyph Flow - Components.html',root/'Zenith Open Consultancy.html',root/'Betta - Glyph Study.html',root/'Horse - Glyph Study.html',root/'Anima - Living Glyph Studies.html',root/'zenith-open-consultancy.scene.json',root/'Glyph Studio - Read me.txt']:
        archive.write(file,file.name)
    for file in source:
        if public(file): archive.write(file,Path('glyph-studio')/file.relative_to(site))
with zipfile.ZipFile(root/'glyph-studio-hermes.zip','w',zipfile.ZIP_DEFLATED) as archive:
    for file in source:
        if public(file): archive.write(file,Path('glyph-studio')/file.relative_to(site))
print('Built standalone pages and portable source/plugin ZIPs in '+str(root))
