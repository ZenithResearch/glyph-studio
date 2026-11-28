"""Build the optional image-cell component and embed its normal library demo."""
from pathlib import Path
import re

root=Path(__file__).resolve().parents[1]
bundle='/* Glyph Image — optional per-cell image colors and custom surfaces. */\n'+'\n'.join((root/'player'/name).read_text() for name in ['image-surface.js','image-surface-component.js'])
(root/'dist/glyph-image.js').write_text(bundle)
page=root/'dist/components.html'
text=page.read_text()
if 'src="glyph-program.js"' not in text:
    text=text.replace('<script defer src="glyph-player.js"></script>','<script defer src="glyph-player.js"></script><script defer src="glyph-program.js"></script>')
fragment='<style>'+(root/'player/image-workshop.css').read_text()+'</style>'+(root/'player/image-workshop.html').read_text()+'<script>window.addEventListener("DOMContentLoaded",()=>{\n'+bundle+'\n'+(root/'player/image-workshop.js').read_text()+'\n'+(root/'player/image-check.js').read_text()+'\n});</script>'
marked='<!-- image-surfaces:start -->'+fragment+'<!-- image-surfaces:end -->'
if '<!-- image-surfaces:start -->' in text:
    text=re.sub(r'<!-- image-surfaces:start -->.*?<!-- image-surfaces:end -->',lambda _:marked,text,flags=re.S)
else:
    text=text.replace('<footer>',marked+'\n<footer>',1)
page.write_text(text)
design=root/'dist/design-system.html'
if design.exists():
    text=design.read_text()
    text=re.sub(r'<section id="image-surface-library".*?</section>', '', text, flags=re.S)
    for name in ['glyph-program.js','glyph-image.js','glyph-agent.js']:
        if 'src="'+name+'"' not in text:
            text=text.replace('<script defer src="design-system.js"></script>','<script defer src="'+name+'"></script><script defer src="design-system.js"></script>')
    fragment='<style>'+(root/'player/design-image-library.css').read_text()+'</style>'+(root/'player/design-image-library.html').read_text()+'<script>window.addEventListener("DOMContentLoaded",()=>{\n'+(root/'player/design-image-library.js').read_text()+'\n});</script>'
    marked='<!-- design-image-library:start -->'+fragment+'<!-- design-image-library:end -->'
    if '<!-- design-image-library:start -->' in text:
        text=re.sub(r'<!-- design-image-library:start -->.*?<!-- design-image-library:end -->',lambda _:marked,text,flags=re.S)
    else:
        text=text.replace('<main id="composition">',marked+'<main id="composition">',1)
    design.write_text(text)
print('Built glyph-image.js and /components#image-surfaces')
