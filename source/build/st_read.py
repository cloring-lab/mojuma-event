"""STEP 01 돋보기 합성(st_read_pc/mo.webp) — QR → 기사 화면 깔때기.

11/28 '깔때기 위치 디테일 맞춰' — QR 실측 좌표, 빛은 학습지 카드 밖에만,
선 끝은 기사 화면 테두리의 둥근 모서리 위(45° 지점)에 정확히 닿게.
"""
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageChops

HERE = Path(__file__).parent
OUT = HERE.parent / 'screen/landing/public/img/pack'
BG = (36, 37, 42)
LIME = (211, 255, 48)
FRAME = (70, 72, 80)
QR_SRC = (1032, 486, 1241, 695)  # st_q.webp 실측(어두운 픽셀 경계)
PAD = 40
QR_GAP = 8  # QR과 라임 테두리 사이


def rounded(im, r):
    m = Image.new('L', im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), r, fill=255)
    o = Image.new('RGB', im.size, BG)
    o.paste(im, (0, 0), m)
    return o, m


def article():
    art = Image.open(HERE / 'st_read_article_raw.png').convert('RGB').crop((0, 0, 840, 1310))
    ImageDraw.Draw(art).rectangle((690, 30, 815, 90), fill=(255, 255, 255))  # 헤더 로그인 버튼 가림
    hl = Image.new('RGB', art.size, (255, 255, 255))
    ImageDraw.Draw(hl).rectangle((72, 1084, 474, 1130), fill=LIME)
    return ImageChops.multiply(art, hl)


def page():
    src = Image.open(OUT / 'st_q.webp').convert('RGB')
    pg = Image.new('RGB', (src.width + 2 * PAD, src.height + 2 * PAD), (255, 255, 255))
    pg.paste(src, (PAD, PAD))
    return pg


def corner(fx0, fy0, fx1, fy1, r, which):
    """테두리 바깥선의 둥근 모서리 45° 지점."""
    k = r * (1 - 1 / math.sqrt(2))
    return {'tl': (fx0 + k, fy0 + k), 'bl': (fx0 + k, fy1 - k),
            'tr': (fx1 - k, fy0 + k)}[which]


def compose(c, pg_img, pg_mask, pg_xy, s, art_img, axy, frame_r, starts, ends, lw):
    W, H = c.size
    px, py = pg_xy
    # 빛: 학습지 카드 밖에만
    fill = Image.new('L', c.size, 0)
    ImageDraw.Draw(fill).polygon([starts[0], starts[1], ends[1], ends[0]], fill=70)
    card = Image.new('L', c.size, 0)
    card.paste(pg_mask, (px, py))
    fill = ImageChops.subtract(fill, card)
    c.paste(pg_img, (px, py))
    c = Image.composite(Image.new('RGB', c.size, LIME), c, fill.point(lambda v: v))  # alpha 70/255
    d = ImageDraw.Draw(c)
    for a, b in zip(starts, ends):
        d.line([a, b], fill=LIME, width=lw)
    c.paste(art_img, axy)
    ax, ay = axy
    d.rounded_rectangle((ax - 6, ay - 6, ax + art_img.width + 5, ay + art_img.height + 5),
                        frame_r, outline=FRAME, width=6)
    return c


def qr_box(px, py, s):
    x0, y0, x1, y1 = [(v + PAD) * s for v in QR_SRC]
    g = QR_GAP * s
    return (px + x0 - g, py + y0 - g, px + x1 + g, py + y1 + g)


def build_pc(art, pg):
    s = 0.62
    pgs, pgm = rounded(pg.resize((round(pg.width * s), int(pg.height * s)), Image.LANCZOS), 22)
    AH = 900
    aw = int(840 * AH / 1310)
    arts, _ = rounded(art.resize((aw, AH), Image.LANCZOS), 34)
    W, H = 1680, AH + 40
    c = Image.new('RGB', (W, H), BG)
    px, py = 0, (H - pgs.height) // 2
    ax, ay = W - aw - 20, 20
    q = qr_box(px, py, s)
    fr = (ax - 6, ay - 6, ax + aw + 5, ay + AH + 5)
    starts = [(q[2], q[1]), (q[2], q[3])]
    ends = [corner(*fr, 40, 'tl'), corner(*fr, 40, 'bl')]
    c = compose(c, pgs, pgm, (px, py), s, arts, (ax, ay), 40, starts, ends, 4)
    ImageDraw.Draw(c).rectangle(q, outline=LIME, width=4)
    c.save(OUT / 'st_read_pc.webp', quality=90)
    return c, q, ends


def build_mo(art, pg):
    s = 1000 / pg.width
    pgs, pgm = rounded(pg.resize((1000, int(pg.height * s)), Image.LANCZOS), 26)
    aw = 760
    AH = int(1310 * aw / 840)
    arts, _ = rounded(art.resize((aw, AH), Image.LANCZOS), 40)
    gap = 150
    W, H = 1000, pgs.height + gap + AH + 12
    c = Image.new('RGB', (W, H), BG)
    ax, ay = (W - aw) // 2, pgs.height + gap
    q = qr_box(0, 0, s)
    fr = (ax - 6, ay - 6, ax + aw + 5, ay + AH + 5)
    starts = [(q[0], q[3]), (q[2], q[3])]
    ends = [corner(*fr, 46, 'tl'), corner(*fr, 46, 'tr')]
    c = compose(c, pgs, pgm, (0, 0), s, arts, (ax, ay), 46, starts, ends, 5)
    ImageDraw.Draw(c).rectangle(q, outline=LIME, width=5)
    c.save(OUT / 'st_read_mo.webp', quality=90)
    return c, q, ends


if __name__ == '__main__':
    a, p = article(), page()
    for name, fn in (('pc', build_pc), ('mo', build_mo)):
        im, q, ends = fn(a, p)
        print(name, im.size, 'qr box', [round(v, 1) for v in q], 'ends', [tuple(round(v, 1) for v in e) for e in ends])
