"""定時のお知らせに載せる「いま開いている相手」の地図（2026-12-13 追加）

ナウキャスト（m.html）の「いま開いている相手」の地図と同じものを、メール用の画像にする。
自局（既定 PM95）を中心にした正距方位図に、いまの昼夜・薄明・オーロラ帯（NOAA OVATION）、地磁気緯度の線、
直近3時間に日本の局が受信できたエンティティ（代表位置）を描く。まれな相手は金色で名前を付ける。

- 位置：エンティティの代表位置（docs/cty.json。now.json の e はこの表の番号）
- 陸地：docs/land.json（Natural Earth 1:110m、public domain）
- 図の中の文字は英語（GitHub の実行環境に日本語の字体がないため）
- 作れないとき（matplotlib がない、データが欠けている）は None を返す。お知らせはいつもどおり送る
"""
import io
import json
import math
import os
import time
import urllib.request

R = math.pi / 180
EARTH = 6371.0
HALF = math.pi * EARTH
GMPOLE = (80.8, -72.6)      # 地磁気北極（双極子近似。ナウキャストと同じ）
OVATION_URL = 'https://services.swpc.noaa.gov/json/ovation_aurora_latest.json'
HERE = os.path.dirname(os.path.abspath(__file__))
BANDS = ['160m', '80m', '60m', '40m', '30m', '20m', '17m', '15m', '12m', '10m', '6m']


def grid_ll(g):
    g = (g or '').strip().upper()
    lon = (ord(g[0]) - 65) * 20 - 180 + int(g[2]) * 2 + 1
    lat = (ord(g[1]) - 65) * 10 - 90 + int(g[3]) + 0.5
    return lat, lon


def bearing_dist(la1, lo1, la2, lo2):
    p1, p2, dl = la1 * R, la2 * R, (lo2 - lo1) * R
    d = math.acos(max(-1.0, min(1.0, math.sin(p1) * math.sin(p2) + math.cos(p1) * math.cos(p2) * math.cos(dl))))
    az = (math.atan2(math.sin(dl) * math.cos(p2), math.cos(p1) * math.sin(p2) - math.sin(p1) * math.cos(p2) * math.cos(dl)) / R + 360) % 360
    return az, d * EARTH


def dest(la, lo, az, km):
    d, p1, t = km / EARTH, la * R, az * R
    p2 = math.asin(math.sin(p1) * math.cos(d) + math.cos(p1) * math.sin(d) * math.cos(t))
    l2 = lo * R + math.atan2(math.sin(t) * math.sin(d) * math.cos(p1), math.cos(d) - math.sin(p1) * math.sin(p2))
    return p2 / R, ((l2 / R + 540) % 360) - 180


def sun_elev(lat, lon, t):
    """太陽高度（度）。lat, lon は numpy の配列でもよい。t は UNIX 秒（ナウキャストの sunElev と同じ式）"""
    import numpy as np
    tm = time.gmtime(t)
    hr = tm.tm_hour + tm.tm_min / 60
    g = 2 * math.pi / 365 * (tm.tm_yday - 1 + (hr - 12) / 24)
    eq = 229.18 * (0.000075 + 0.001868 * math.cos(g) - 0.032077 * math.sin(g) - 0.014615 * math.cos(2 * g) - 0.040849 * math.sin(2 * g))
    dec = (0.006918 - 0.399912 * math.cos(g) + 0.070257 * math.sin(g) - 0.006758 * math.cos(2 * g)
           + 0.000907 * math.sin(2 * g) - 0.002697 * math.cos(3 * g) + 0.00148 * math.sin(3 * g))
    ha = np.radians((hr * 60 + eq + 4 * np.asarray(lon)) / 4 - 180)
    la = np.radians(np.asarray(lat))
    return np.degrees(np.arcsin(np.sin(la) * math.sin(dec) + np.cos(la) * math.cos(dec) * np.cos(ha)))


def load_aurora(fetch=None):
    """OVATION を {(経度 0..359, 緯度): 確率%} にする。取れなければ None"""
    try:
        if fetch:
            d = fetch(OVATION_URL)
        else:
            with urllib.request.urlopen(urllib.request.Request(OVATION_URL, headers={'User-Agent': 'ja1bbe-iono'}), timeout=30) as r:
                d = json.load(r)
        return {(int(round(lo)) % 360, int(round(la))): a for lo, la, a in d.get('coordinates', [])}
    except Exception:  # noqa: BLE001
        return None


def make_png(nowj, center_grid='PM95', fetch=None, aur=None, when=None):
    """now.json（propagation のまとめ）から地図の PNG（bytes）を作る。作れなければ None"""
    try:
        import numpy as np
        import matplotlib
        matplotlib.use('Agg')
        import matplotlib.pyplot as plt
        from matplotlib.patches import Circle, Polygon
    except ImportError:
        return None
    try:
        with open(os.path.join(HERE, 'docs', 'cty.json'), encoding='utf-8') as f:
            ents = json.load(f)['ent']
        with open(os.path.join(HERE, 'docs', 'land.json'), encoding='utf-8') as f:
            rings = json.load(f)['rings']
    except (OSError, ValueError, KeyError):
        return None
    rb = (nowj or {}).get('recent', {}).get('bands', {})
    if not rb:
        return None
    when = when or time.time()
    if aur is None:
        aur = load_aurora(fetch)
    st = grid_ll(center_grid)

    def xy(la, lo):
        az, km = bearing_dist(st[0], st[1], la, lo)
        r = km / HALF
        return r * math.sin(az * R), r * math.cos(az * R)

    fig, ax = plt.subplots(figsize=(6.0, 6.55), dpi=120)
    fig.patch.set_facecolor('#0d1622')
    ax.set_aspect('equal'); ax.axis('off')
    clip = Circle((0, 0), 1.0, transform=ax.transData)
    ax.add_patch(Circle((0, 0), 1.0, facecolor='#163250', edgecolor='none', zorder=0))
    for ring in rings:
        pts = [xy(la, lo) for lo, la in ring]
        if len(pts) > 2 and not any(math.hypot(a[0] - b[0], a[1] - b[1]) > 0.25 for a, b in zip(pts, pts[1:])):
            ax.add_patch(Polygon(pts, closed=True, facecolor='#355a3e', edgecolor='#7a9a80', lw=0.4, zorder=1))
    # 昼夜・薄明・オーロラ帯（逆投影で1点ずつ）
    N = 300
    v = (np.arange(N) + 0.5) / N * 2 - 1
    X, Y = np.meshgrid(v, -v)
    rr = np.hypot(X, Y)
    az = np.arctan2(X, Y)
    d = np.minimum(rr, 1.0) * math.pi
    p1, l1 = st[0] * R, st[1] * R
    la = np.arcsin(np.sin(p1) * np.cos(d) + np.cos(p1) * np.sin(d) * np.cos(az))
    lo = l1 + np.arctan2(np.sin(az) * np.sin(d) * np.cos(p1), np.cos(d) - np.sin(p1) * np.sin(la))
    la, lo = np.degrees(la), (np.degrees(lo) + 540) % 360 - 180
    e = sun_elev(la, lo, when)
    rgba = np.zeros((N, N, 4))
    night, tw = e < -6, (e >= -6) & (e < 0)
    rgba[night] = (2 / 255, 5 / 255, 12 / 255, 175 / 255)
    rgba[tw, 0], rgba[tw, 1], rgba[tw, 2] = 40 / 255, 34 / 255, 80 / 255
    rgba[tw, 3] = (70 + (-e[tw] / 6) * 70) / 255
    if aur:
        A = np.zeros((360, 181))
        for (glo, gla), val in aur.items():
            if -90 <= gla <= 90:
                A[glo % 360, gla + 90] = val
        av = A[np.rint(lo).astype(int) % 360, np.clip(np.rint(la).astype(int), -90, 90) + 90]
        m1, m2 = (av >= 10) & (av < 30), av >= 30
        rgba[m1, 0], rgba[m1, 1], rgba[m1, 2] = 80 / 255, 220 / 255, 140 / 255
        rgba[m1, 3] = np.maximum(rgba[m1, 3], (70 + av[m1] * 3) / 255)
        rgba[m2] = (240 / 255, 90 / 255, 80 / 255, 190 / 255)
    rgba[rr > 1] = 0
    im = ax.imshow(rgba, extent=(-1, 1, -1, 1), zorder=2, interpolation='bilinear')
    im.set_clip_path(clip)
    # 地磁気緯度の線（±60° は橙、0°・±30°・±70° は白い点線）
    for L in (60, -60, 0, 30, -30, 70, -70):
        key = abs(L) == 60
        pts = [xy(*dest(GMPOLE[0], GMPOLE[1], a, (90 - L) * R * EARTH)) for a in range(0, 362, 2)]
        seg = [pts[0]]
        for a_, b_ in zip(pts, pts[1:]):
            if math.hypot(a_[0] - b_[0], a_[1] - b_[1]) > 0.25:
                if len(seg) > 1:
                    ln, = ax.plot(*zip(*seg), color='#f08a4b' if key else '#e1e1eb', alpha=0.95 if key else 0.55,
                                  lw=1.2 if key else 0.7, ls=(0, (6, 3)) if key else (0, (2, 4)), zorder=3)
                    ln.set_clip_path(clip)
                seg = [b_]
            else:
                seg.append(b_)
        if len(seg) > 1:
            ln, = ax.plot(*zip(*seg), color='#f08a4b' if key else '#e1e1eb', alpha=0.95 if key else 0.55,
                          lw=1.2 if key else 0.7, ls=(0, (6, 3)) if key else (0, (2, 4)), zorder=3)
            ln.set_clip_path(clip)
    for km in (5000, 10000, 15000):
        ax.add_patch(Circle((0, 0), km / HALF, fill=False, edgecolor='#3d4c5e', lw=0.6, ls=(0, (3, 4)), zorder=3))
        ax.text(0.01, km / HALF + 0.01, f'{km // 1000}k km', fontsize=6, color='#8d99a8', zorder=4)
    ax.add_patch(Circle((0, 0), 1.0, fill=False, edgecolor='#5f7894', lw=1, zorder=4))
    for a in range(0, 360, 30):
        ax.text(1.07 * math.sin(a * R), 1.07 * math.cos(a * R), f'{a}', fontsize=7, ha='center', va='center', color='#c9d3de')
    # 受信できたエンティティ（全バンドの合計）。まれな相手は金色で名前を付ける
    allset, rare = set(), {}
    for b in BANDS:
        if b in rb:
            allset.update(rb[b].get('all') or [])
            for x in rb[b].get('top') or []:
                if x.get('rare'):
                    rare[x['e']] = x.get('name') or ''
    xs, ys = [], []
    for i in sorted(allset):
        if i in rare or not (0 <= i < len(ents)) or not ents[i]:
            continue
        x, y = xy(ents[i][1], ents[i][2])
        xs.append(x); ys.append(y)
    ax.scatter(xs, ys, s=16, c='#5fd3f3', edgecolors='#0d1622', linewidths=0.6, zorder=6)
    boxes = []
    for i, name in sorted(rare.items(), key=lambda kv: -xy(ents[kv[0]][1], ents[kv[0]][2])[1] if 0 <= kv[0] < len(ents) and ents[kv[0]] else 0):
        if not (0 <= i < len(ents)) or not ents[i]:
            continue
        x, y = xy(ents[i][1], ents[i][2])
        ax.scatter([x], [y], s=46, c='#e9c46a', edgecolors='#0d1622', linewidths=0.8, zorder=7)
        w = 0.018 * len(name) + 0.02
        lx = x + 0.03 if x + 0.03 + w < 1.0 else x - 0.03 - w
        for dy in (0, -0.055, 0.055, -0.11, 0.11, -0.165, 0.165):
            box = (lx, y + 0.01 + dy, w, 0.045)
            if not any(box[0] < b[0] + b[2] and b[0] < box[0] + box[2] and box[1] < b[1] + b[3] and b[1] < box[1] + box[3] for b in boxes):
                break
        boxes.append(box)
        if dy:
            ax.plot([x, lx if lx > x else lx + w], [y, box[1] + 0.02], color='#e9c46a', lw=0.6, zorder=7)
        ax.text(lx, box[1] + 0.022, name, fontsize=7.5, fontweight='bold', color='#e9c46a', va='center', zorder=8,
                bbox=dict(boxstyle='square,pad=0.15', fc='#0d1622', ec='none', alpha=0.8))
    ax.plot([0], [0], marker='*', color='#ffffff', mec='#0d1622', ms=11, zorder=9)
    # 凡例と出典
    lg = [('entity heard in Japan', '#5fd3f3', 'o'), ('rare (seldom heard in Japan)', '#e9c46a', 'o'),
          ('night (sun < -6 deg)', '#05080d', 's'), ('twilight', '#3a3550', 's'),
          ('aurora 10-30% / >=30%', '#50dc8c', 's'), ('geomag. lat. 60 (orange) / 0, 30, 70', '#f08a4b', '_')]
    for k, (t, c, mk) in enumerate(lg):
        col, row = k % 2, k // 2
        x0, y0 = -1.15 + col * 1.1, -1.13 - row * 0.075
        ax.plot([x0], [y0], marker=mk, color=c, mec='#8d99a8' if mk == 's' else c, ms=6 if mk != '_' else 10, mew=1.5 if mk == '_' else 0.5)
        ax.text(x0 + 0.05, y0, t, fontsize=6.5, va='center', color='#c9d3de')
    gen = (nowj or {}).get('generated', '')
    ax.text(1.17, -1.42, f'center {center_grid} (azimuthal equidistant)  day/night {time.strftime("%Y-%m-%d %H:%M", time.gmtime(when))} UTC\n'
            f'receptions by stations in Japan, last 3 h (PSK Reporter, {gen})'
            + ('' if aur else '\naurora: forecast not available'),
            fontsize=5.8, ha='right', va='top', color='#8d99a8')
    ax.set_xlim(-1.2, 1.2); ax.set_ylim(-1.55, 1.13)
    fig.tight_layout(pad=0.2)
    buf = io.BytesIO()
    fig.savefig(buf, format='png', facecolor=fig.get_facecolor())
    plt.close(fig)
    try:   # 色数を減らして軽くする（メールで重くならないように）
        from PIL import Image
        imp = Image.open(io.BytesIO(buf.getvalue())).convert('P', palette=Image.ADAPTIVE, colors=128)
        out = io.BytesIO()
        imp.save(out, format='PNG', optimize=True)
        return out.getvalue()
    except Exception:  # noqa: BLE001
        return buf.getvalue()


if __name__ == '__main__':   # 試し：python now_map.py now.json → now_map.png
    import sys
    with open(sys.argv[1], encoding='utf-8') as f:
        nj = json.load(f)
    png = make_png(nj)
    if png:
        with open('now_map.png', 'wb') as f:
            f.write(png)
        print(f'now_map.png {len(png)} バイト')
    else:
        print('地図を作れませんでした')
