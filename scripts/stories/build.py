"""more.txt से stories-more.js बनाता है। repo के root से: python3 scripts/stories/build.py"""
import json
D={};k=None
for n,l in enumerate(open('scripts/stories/more.txt'),1):
    l=l.strip()
    if not l:continue
    if l[0]=='@':k=l[1:];assert k not in D;D[k]=[];continue
    p=[x.strip() for x in l.split(' | ')];assert len(p)==2,n;D[k].append(p)
open('stories-more.js','w').write('// प्रेरक कहानियों के बाक़ी हिस्से (scripts/stories/more.txt से बनते हैं)\nexport const MORE_STORY='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(D),'stories')
