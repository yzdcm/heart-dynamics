from build import *
p=Path('../qa/preview.html')
s=source_text()
p.write_bytes(s.replace('\n','\r\n').encode('utf8'))
for script in re.findall(r'<script(?:\s+[^>]*)?>\n([\s\S]+?)</script>',s):
    result=subprocess.run(['node','--check','-'],input=script.encode('utf8'),capture_output=True)
    if result.returncode:print(result.stderr.decode('utf8')[-750:]);raise SystemExit(1)
print(p.resolve(),p.stat().st_size)
