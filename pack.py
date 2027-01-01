from pathlib import Path
from base64 import b64encode
p=Path('docs')
h=(p/'index.html').read_text()
s=(p/'style.css').read_text()
h=h.replace('<link rel="stylesheet" href="style.css">','<style>'+s+'</style>')
js=''
for f in ['config.js','app.js','login.js']:
 h=h.replace('<script defer src="'+f+'"></script>','')
 js+=';\n'+(p/f).read_text()
h=h.replace('</body>','<script>'+js+'</script></body>').replace('mark.svg','data:image/svg+xml;base64,'+b64encode((p/'mark.svg').read_bytes()).decode())
Path('../RoleOrbit.html').write_text(h)
