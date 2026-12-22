from PIL import Image, ImageFilter, ImageChops
P=['ana','leo','mia','omar','sofi','teo','bibo','nova','canela','pixel']
D=['ana','leo','mia','omar','sofi','teo']
def outline(im):
    a=im.getchannel('A'); fat=a.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.6))
    base=Image.new('RGBA',im.size,(34,20,16,0)); base.putalpha(fat.point(lambda v:int(v*.62)))
    base.alpha_composite(im); return base
def load(p): return outline(Image.open('frames/'+p+'.png').convert('RGBA'))
W,WH,DH=1440,128*30,136*3
atlas=Image.new('RGBA',(W,WH+DH),(0,0,0,0))
for n,name in enumerate(P):
    k=0
    for d in range(5):
        for f in list(range(8))+['i']:
            i=n*45+k; atlas.paste(load(f'{name}_{d}_{f}'),((i%15)*96,(i//15)*128)); k+=1
for n,name in enumerate(D):
    for f in range(4):
        atlas.paste(load(f'desk_{name}_{f}'),((n%2)*576+f*144,WH+(n//2)*136))
atlas.paste(load('plant'),(1152,WH))
atlas.save('atlas.webp','WEBP',quality=88,method=6,alpha_quality=92)
import os; print(os.path.getsize('atlas.webp'),atlas.size)
