import sys,glob
from PIL import Image
out,crop,cols,*fs=sys.argv[1:];cols=int(cols);ims=[]
for f in fs:
    i=Image.open(f).convert('RGB')
    if crop=='tv': i=i.crop((12,12,1268,12+706))
    i.thumbnail((640,900));ims.append(i)
w=max(i.width for i in ims);h=max(i.height for i in ims);r=(len(ims)+cols-1)//cols
s=Image.new('RGB',(w*cols+8*(cols-1),h*r+8*(r-1)),'white')
for k,i in enumerate(ims): s.paste(i,((k%cols)*(w+8),(k//cols)*(h+8)))
s.save(out,quality=88)
