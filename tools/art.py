"""Export reference crops, keeping the original artwork untouched. Requires Pillow."""
from pathlib import Path
from PIL import Image, ImageOps, ImageEnhance, ImageDraw, ImageFilter

root = Path('docs/art/reference')
out = Path('assets')
out.mkdir(exist_ok=True)

def src(name):
    return Image.open(next(root.glob(name+'.*'))).convert('RGB')

def save(image, name):
    image.save(out/(name+'.webp'), quality=93)

for who in ['andrin','steiner']:
    sheet = src(who+'-expressions')
    for i in range(6):
        x,y = i%3*416, i//3*416
        tile = sheet.crop((x+22,y+22,x+394,y+394))
        if who=='steiner' and i in (1,2):
            x=(i-1)*704
            tile=src('steiner-expressions-alt').crop((x+35,35,x+669,669))
        save(tile.resize((192,192)),who+str(i))

hearts=src('ui-hearts')
for k,y in [('full',123),('empty',387)]:
    save(hearts.crop((264,y,392,y+106)).resize((64,53)),k)
ui=src('ui-kit')
save(ui.crop((166,40,1178,271)),'frame')
hands=src('andrin-hands')
for k,x in [('hands',232),('ruler',686)]:
    save(ImageOps.fit(hands.crop((x,40,x+427,364)),(416,234)),k)

# Isolate the leather book against the purple atlas background.
book=src('props-ref').crop((358,70,665,336)).convert('RGBA')
for x in range(book.width):
    for y in range(book.height):
        r,g,b,_=book.getpixel((x,y))
        if b>r+10 and b>g+18:
            book.putpixel((x,y),(0,0,0,0))
table=hands.crop((246,41,650,268)).resize((808,454))
table.paste(book,(250,74),book)
save(table,'book')

for name,x,y in [('hit-prof-01-wig',980,647),('hit-prof-02-chair',975,650),('hit-player-05-blackout',382,688)]:
    im=src(name)
    for i in range(x,min(x+200,1344)):
        for j in range(y,756):
            r,g,b=im.getpixel((i,j))
            if b>r+6 and b>g+3 and b>25:
                v=min(248,round(b*1.95+20))
                im.putpixel((i,j),(v,int(v*.95),int(v*.84)))
    save(im,name)

# Layers made from the supplied model sheets. Remove the ink-purple backdrop.
def cut(im):
    im = im.convert('RGBA')
    im.putalpha(Image.new('L',im.size,255))
    for y in range(im.height):
        for x in range(im.width):
            r,g,b,_=im.getpixel((x,y))
            if b-r>=6 and b-g>=7 and r<65:
                im.putpixel((x,y),(0,0,0,0))
    return im

room=src('bg-classroom')
save(room.crop((705,225,936,335)),'chalk')
teacher=src('steiner-sheet')
save(ImageOps.mirror(cut(teacher.crop((530,25,896,590)))),'watch0')
save(cut(teacher.crop((136,30,428,545))),'watch1')
save(ImageOps.mirror(cut(teacher.crop((954,30,1238,555)))),'watch2')
for who in ['andrin','steiner']:
    for mood in range(6):
        tile=Image.open(out/f'{who}{mood}.webp')
        save(cut(tile),f'{who}-cut{mood}')

def focus(image,box,key):
    save(ImageOps.fit(image.crop(box),(800,450)),key)

hall=src('bg-corridor')
focus(hall,(620,48,1276,552),'door')
focus(hall,(995,289,1210,410),'lock')
focus(hall,(690,477,1076,739),'notebook')
focus(src('end-win'),(289,80,651,349),'clock')
focus(src('hit-prof-03-pendulum'),(660,151,1080,387),'sphere')
focus(src('hit-prof-04-chemistry'),(87,292,427,483),'goggles')
focus(src('hit-prof-05-reversal'),(299,363,570,495),'pencil')
focus(src('hit-prof-02-chair'),(0,7,374,343),'chair')
focus(src('hit-player-03-wall'),(548,0,1220,424),'shadow')
focus(src('hit-player-04-shadow'),(85,10,1021,444),'loom')
focus(src('hit-player-05-blackout'),(308,0,1024,383),'bulb')
save(cut(hands.crop((232,403,652,720))),'point')
# The final notebook and the open book share a desk, but use different props.
desk=hands.crop((246,41,650,268)).resize((800,450))
paper=Image.new('RGBA',(312,312),(227,208,160,255))
draw=ImageDraw.Draw(paper)
for y in range(42,294,19):
    draw.line((16,y,296,y),fill='#928b76',width=1)
draw.line((42,3,42,310),fill='#aa6752',width=2)
for key in ['paper','pages']:
    bg=desk.copy()
    for angle,x in ([(8,227)] if key=='paper' else [(6,84),(-6,365)]):
        page=paper.rotate(angle,expand=True)
        bg.paste(page,(x,32),page)
    if key=='pages':
        pen=ImageDraw.Draw(bg)
        for y in range(110,290,25):
            for x in range(190,393,10):
                pen.line((x,y,x+6,y-((x*y)%9),x+9,y+1),fill='#373341',width=2)
    save(bg,key)
strike=Image.open(out/'ruler.webp').convert('RGB').resize((800,450))
rule=src('props-ref').crop((35,56,334,351))
rule=cut(rule).rotate(-24,expand=True).resize((610,600))
strike.paste(rule,(-50,-68),rule)
save(strike,'impact')
dim=ImageEnhance.Brightness(room).enhance(.12).filter(ImageFilter.GaussianBlur(3))
heart=Image.open(out/'full.webp').resize((144,120),Image.Resampling.NEAREST)
heart=cut(heart)
dim.paste(heart,(600,318),heart)
save(dim,'last')
