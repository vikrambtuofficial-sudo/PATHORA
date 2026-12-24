import sys,glob,os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
S,O=sys.argv[1:3]
def f(p):
    n=os.path.basename(p)[:-4];im=Image.open(p).convert('RGB');im.save(f'{O}/{n}.webp',quality=45,method=4)
    if n[-1]=='1':im.crop((0,0,794,447)).resize((320,180),Image.LANCZOS).save(f"{O}/{n[:-2]}c{0 if n[-2]=='h' else 1}.webp",quality=68,method=4)
if __name__=='__main__':
    with ProcessPoolExecutor() as x:list(x.map(f,glob.glob(S+'/*.png'),chunksize=8))
