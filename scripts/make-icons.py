# Draws the BestNote icon set (accent #ebb800 note glyph). Needs Pillow. Output is committed, so this only runs when the art changes.
from PIL import Image, ImageDraw
import os
A = (0xeb, 0xb8, 0x00, 255); INK = (17, 17, 17, 255)
os.makedirs('build', exist_ok=True)

def app_icon(size):
    s = size * 4
    im = Image.new('RGBA', (s, s), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    pad = int(s * 0.08); r = int(s * 0.225)
    d.rounded_rectangle([pad, pad, s - pad, s - pad], r, fill=A)
    w = int(s * 0.075)
    x0, x1 = int(s * 0.30), int(s * 0.70)
    for y, xe in ((0.37, x1), (0.50, x1), (0.63, int(s * 0.55))):
        yy = int(s * y); d.line([(x0, yy), (xe, yy)], fill=INK, width=w)
        for cx in (x0, xe): d.ellipse([cx - w // 2, yy - w // 2, cx + w // 2, yy + w // 2], fill=INK)
    return im.resize((size, size), Image.LANCZOS)

def glyph(size, color):
    s = size * 8
    im = Image.new('RGBA', (s, s), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    w = int(s * 0.10); x0, x1 = int(s * 0.18), int(s * 0.82)
    for y, xe in ((0.30, x1), (0.50, x1), (0.70, int(s * 0.58))):
        yy = int(s * y); d.line([(x0, yy), (xe, yy)], fill=color, width=w)
        for cx in (x0, xe): d.ellipse([cx - w // 2, yy - w // 2, cx + w // 2, yy + w // 2], fill=color)
    return im.resize((size, size), Image.LANCZOS)

app_icon(1024).save('build/icon.png')
app_icon(512).save('web-icon-512.png') if False else None
big = app_icon(1024)
big.save('build/icon.ico', sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
big.save('build/icon.icns')
glyph(16, (0, 0, 0, 255)).save('build/trayTemplate.png'); glyph(32, (0, 0, 0, 255)).save('build/trayTemplate@2x.png')
Image.alpha_composite(Image.new('RGBA', (32, 32), (0, 0, 0, 0)), app_icon(32)).save('build/tray.png')
print('icons ok')
