from pathlib import Path
import re
manifest = Path('android/app/src/main/AndroidManifest.xml')
if not manifest.exists():
    raise SystemExit('AndroidManifest.xml not found after cap add android')
text = manifest.read_text(encoding='utf-8')
match = re.search(r'<application\b[^>]*>', text)
if not match:
    raise SystemExit('application tag not found in AndroidManifest.xml')
tag = match.group(0)
if 'android:usesCleartextTraffic' not in tag:
    tag = tag[:-1] + ' android:usesCleartextTraffic="true">'
    text = text[:match.start()] + tag + text[match.end():]
manifest.write_text(text, encoding='utf-8')
print('Enabled HTTP access for private local-network Ollama/ComfyUI hosts.')
