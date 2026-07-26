from pathlib import Path
import struct

root = Path(__file__).resolve().parent.parent
out_ico = root / 'public' / 'favicon.ico'
out_svg = root / 'public' / 'favicon.svg'

# Create a simple SVG icon with a heart in a teal circle.
out_svg.write_text(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Shamcare icon">'
    '<rect width="64" height="64" rx="18" fill="#0f766e"/>'
    '<path d="M32 18c-4-5-11-5-15 1-4 6-1 13 6 19l9 8 9-8c7-6 10-13 6-19-4-6-11-6-15-1Z" fill="#f8fafc"/>'
    '</svg>',
    encoding='utf-8',
)

size = 32
bg = (15, 118, 110, 255)
fg = (248, 250, 252, 255)

canvas = [[bg for _ in range(size)] for _ in range(size)]


def draw_circle(cx, cy, r, color):
    for y in range(size):
        for x in range(size):
            if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                canvas[y][x] = color


def draw_fill_rect(x0, y0, x1, y1, color):
    for y in range(max(0, y0), min(size, y1)):
        for x in range(max(0, x0), min(size, x1)):
            canvas[y][x] = color

# Heart shape.
draw_circle(12, 13, 6, fg)
draw_circle(20, 13, 6, fg)
draw_fill_rect(8, 13, 24, 24, fg)

# Create BMP data (32-bit BGRA, bottom-up).
row_size = ((size * 4 + 3) // 4) * 4
pixel_bytes = bytearray()
for y in range(size - 1, -1, -1):
    for x in range(size):
        r, g, b, a = canvas[y][x]
        pixel_bytes.extend((b, g, r, a))
    pixel_bytes.extend(b'\x00' * (row_size - size * 4))

# BMP headers.
bmp_file_header = struct.pack('<2sIHHI', b'BM', 14 + 40 + len(pixel_bytes), 0, 0, 54)
dib_header = struct.pack('<IiiHHIIIIII', 40, size, size, 1, 32, 0, len(pixel_bytes), 0, 0, 0, 0)

# ICO header.
ico_header = struct.pack('<HHH', 0, 1, 1)
ico_dir = struct.pack('<BBBBHHII', size, size, 0, 0, 1, 32, len(pixel_bytes) + 40 + 14, 22)

with out_ico.open('wb') as fh:
    fh.write(ico_header)
    fh.write(ico_dir)
    fh.write(bmp_file_header)
    fh.write(dib_header)
    fh.write(pixel_bytes)

print(f'Wrote {out_svg} and {out_ico}')
