"""Assemble the dependency-free browser player; Rust rebuild is optional."""
from pathlib import Path
import argparse,subprocess,shutil,gzip,json,re
root=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser(description=__doc__);p.add_argument('--rust',action='store_true');args=p.parse_args()
if args.rust:
    subprocess.run(['cargo','build','--manifest-path',str(root/'rust/glyph-core/Cargo.toml'),'--release','--target','wasm32-unknown-unknown','--offline'],check=True,cwd=root)
    shutil.copyfile(root/'rust/glyph-core/target/wasm32-unknown-unknown/release/glyph_core.wasm',root/'dist/glyph-core.wasm')
subprocess.run(['node',str(root/'scripts/build-design.cjs')],check=True)
source='/* Glyph Studio player — native Web Components + WebGL2, no dependencies. */\n'+'\n'.join((root/'player'/f).read_text() for f in ['geometry.js','renderer.js','component.js'])
(root/'dist/glyph-player.js').write_text(source)
flow='/* Glyph Flow — optional functional content and animated transfers. */\n'+'\n'.join((root/'player'/f).read_text() for f in ['flow-core.js','flow-model.js','flow-component.js','flow-document.js'])
(root/'dist/glyph-flow.js').write_text(flow)
program='/* Glyph Program — optional parametric geometry and code-defined composition. */\n'+'\n'.join((root/'player'/f).read_text() for f in ['program.js','program-component.js'])
(root/'dist/glyph-program.js').write_text(program)
capture='/* Glyph Capture — optional local surface and morph adapters. */\n'+'\n'.join((root/'player'/f).read_text() for f in ['capture.js','face-topology.js','face-shape.js','face-features.js','face-evaluation.js','face-scan.js','face-replay.js','face-mask.js','capture-component.js'])
(root/'dist/glyph-capture.js').write_text(capture)
tracking='\n'.join((root/'player'/f).read_text() for f in ['face-tracking-core.js','face-tracking.js'])
(root/'dist/face-tracking.js').write_text(tracking)
for name in ['face-tracking-core.js','face-tracking-worker.js']:
    (root/'dist'/name).write_text((root/'player'/name).read_text())
(root/'dist/capture-workshop.js').write_text(tracking+'\n'+(root/'player/capture-workshop.js').read_text()+'\n'+(root/'player/face-mask-workshop.js').read_text()+'\n'+(root/'player/face-mask-check.js').read_text())
(root/'dist/math-lab.js').write_text((root/'player/math-lab.js').read_text()+'\n'+capture+'\n'+tracking+'\n'+(root/'player/capture-workshop.js').read_text()+'\n'+(root/'player/face-mask-workshop.js').read_text()+'\n'+(root/'player/face-mask-check.js').read_text())
runtime={'player':'\n'.join((root/'player'/f).read_text() for f in ['geometry.js','renderer.js']),'worker':'\n'.join((root/'player'/f).read_text() for f in ['program.js','flow-core.js','image-surface.js','program-worker.js'])}
(root/'dist/program-runtime.json').write_text(json.dumps(runtime))
agent='/* Glyph Component Agent Interface — optional discovery, contracts and addressed invocation. */\nif(!globalThis.GlyphFlowCore){\n'+(root/'player/flow-core.js').read_text()+'\n}\n'+(root/'player/component-agent.js').read_text()
(root/'dist/glyph-agent.js').write_text(agent)
(root/'dist/exchange-model.js').write_text((root/'player/exchange-model.js').read_text())
subprocess.run(['python3',str(root/'scripts/build-image-surfaces.py')],check=True)
sizes={f:{'bytes':(root/'dist'/f).stat().st_size,'gzip_bytes':len(gzip.compress((root/'dist'/f).read_bytes(),mtime=0))} for f in ['glyph-player.js','glyph-core.wasm','glyph-flow.js','glyph-design.js','presets.js','glyph-program.js','glyph-agent.js','glyph-capture.js','glyph-image.js']}
(root/'dist/player-sizes.json').write_text(json.dumps(sizes,indent=2)+'\n');print(json.dumps(sizes))

page=root/'dist/math-lab.html'
page.write_text(re.sub(r'<!-- capture-workshop:start -->.*?<!-- capture-workshop:end -->',lambda _: '<!-- capture-workshop:start -->'+(root/'player/capture-workshop.html').read_text()+'<!-- capture-workshop:end -->',page.read_text(),flags=re.S))

(root/'dist/capture-check.js').write_text((root/'player/capture-check.js').read_text())
(root/'dist/capture-check.html').write_text('<!doctype html><html lang="en"><meta charset="utf-8"><title>Glyph capture browser checks</title><link rel="stylesheet" href="design-tokens.css"><link rel="stylesheet" href="math-lab.css"><script defer src="glyph-player.js"></script><script defer src="glyph-program.js"></script><script defer src="glyph-flow.js"></script><script defer src="glyph-agent.js"></script><script defer src="glyph-capture.js"></script><script defer src="program-preview.js"></script><script defer src="capture-workshop.js"></script><script defer src="capture-check.js"></script><body><main><h1>Capture checks</h1><pre id="capture-check-results" role="status">Running…</pre><div id="capture-check-canvases"></div>'+(root/'player/capture-workshop.html').read_text()+'</main></body></html>')

(root/'dist/face-tracking-check.js').write_text((root/'player/face-tracking-check.js').read_text()+'\n'+(root/'player/face-shape-check.js').read_text()+'\n'+(root/'player/face-scan-check.js').read_text()+'\n'+(root/'player/face-feature-check.js').read_text()+'\n'+(root/'player/face-replay-check.js').read_text())
(root/'dist/face-tracking-check.html').write_text('<!doctype html><html lang="en"><meta charset="utf-8"><title>Glyph local tracking checks</title><link rel="stylesheet" href="design-tokens.css"><link rel="stylesheet" href="math-lab.css"><script defer src="glyph-player.js"></script><script defer src="glyph-program.js"></script><script defer src="glyph-flow.js"></script><script defer src="glyph-agent.js"></script><script defer src="glyph-capture.js"></script><script defer src="program-preview.js"></script><script defer src="capture-workshop.js"></script><script defer src="face-tracking-check.js"></script><body><main><h1>Local face tracking checks</h1><p>Uses the real local model with a chosen fixture and simulated camera. Does not access your camera.</p><label>Fixture portrait<input id="tracking-check-photo" type="file" accept="image/*"></label><button id="tracking-check-run" disabled>Run local model checks</button><pre id="tracking-check-results" role="status">Choose a fixture image.</pre>'+(root/'player/capture-workshop.html').read_text()+'</main></body></html>')
