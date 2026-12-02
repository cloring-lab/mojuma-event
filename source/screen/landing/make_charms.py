"""키링 참 이미지 — 화면 크기의 3배로 줄이고 그림자를 구워 넣은 webp를 만든다.
CSS filter:drop-shadow는 transform 애니메이션 안에서 사파리(아이폰·맥)가 알파를 잃고 네모를 칠한다(11/18 맥북 재발).
그림자 = 기존 CSS drop-shadow(0 18px 22px rgba(0,0,0,.26))와 같은 값. 실행: python3 screen/landing/make_charms.py"""
import os, subprocess
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(HERE, 'public', 'img')
SCALE = 3                      # 화면 px 대비 배율(레티나 3배까지 선명)
DY, BLUR, ALPHA = 18, 22, .26  # CSS 그림자 값(px). blur 반경 22px = 가우시안 σ 11px
PAD_SIDE, PAD_TOP, PAD_BOT = 34, 16, 52   # 그림자가 잘리지 않을 여백(화면 px)
CHARMS = {'k1': 116, 'k2': 148, 'k3': 74, 'k4': 68}   # 화면 폭(px) — landing.py의 --w와 같아야 한다


def bake(name, w):
    src = Image.open(os.path.join(IMG, f'{name}.png')).convert('RGBA')
    W = w * SCALE
    H = round(src.height * W / src.width)
    art = src.resize((W, H), Image.LANCZOS)
    ps, pt, pb = PAD_SIDE * SCALE, PAD_TOP * SCALE, PAD_BOT * SCALE
    canvas = Image.new('RGBA', (W + 2 * ps, H + pt + pb), (0, 0, 0, 0))
    shadow_a = Image.new('L', canvas.size, 0)
    shadow_a.paste(art.getchannel('A'), (ps, pt + DY * SCALE))
    shadow_a = shadow_a.filter(ImageFilter.GaussianBlur(BLUR / 2 * SCALE)).point(lambda v: round(v * ALPHA))
    shadow = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    shadow.putalpha(shadow_a)
    canvas = Image.alpha_composite(canvas, shadow)
    canvas.alpha_composite(art, (ps, pt))
    tmp = os.path.join(IMG, f'{name}_s.png')
    canvas.save(tmp)
    out = os.path.join(IMG, f'{name}_s.webp')
    subprocess.run(['cwebp', '-quiet', '-q', '90', '-alpha_q', '100', '-exact', tmp, '-o', out], check=True)
    os.remove(tmp)
    return out, canvas.size


if __name__ == '__main__':
    for n, w in CHARMS.items():
        out, size = bake(n, w)
        print(n, size, os.path.getsize(out) // 1024, 'KB')
