"""Export reference crops, keeping the original artwork untouched. Requires Pillow."""
from pathlib import Path
from PIL import Image, ImageOps, ImageEnhance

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
