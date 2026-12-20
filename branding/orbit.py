"""Generate the UIOS spinning arc for the Plymouth two-step renderer."""
from pathlib import Path
from PIL import Image,ImageDraw
for i in range(48):
    image=Image.new('RGBA',(192,192))
    draw=ImageDraw.Draw(image)
    for j in range(200):
        a=i*360/48+j
        draw.arc((18,18,174,174),a,a+2,(246,250,255,round(255*(j/199)**.7)),12)
    image.resize((48,48),Image.Resampling.LANCZOS).save(Path(__file__).parent/'uios'/f'throbber-{i:04d}.png')
