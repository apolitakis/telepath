"""The outlines of the letters that stand as tubes and boxes of light on the sketches: python3 tools/landmarks/glyphs.py <folder with fonts>
Fonts from Google Fonts, all under the Open Font License. Writes tools/landmarks/glyphs.json, one em high."""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
TEXT = {'DelaGothicOne-Regular': '記憶登記所水殿花桟橋千湯終夜九号炉井戸千鳥居連合中央駅両岸観音年無休質買男女ゆ酒薬安電本食平穏庁塔昇降屋上庭湯麺火気厳禁止立入危険菓子魚雨玉暁製鋼潮見基地金鯉闇市銀行下線出口裏非常関係者以外会員制賭旧両替競売司令格納庫溶解圧延中一二三四五六七八0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'ZenAntique-Regular': '雨玉金鯉銀行地下会員制競売牡蠣遺失物湯男女富士牛乳番台千湯男女ゆ奉納千鳥居両岸観音井戸連合中央駅花桟橋水殿麺味噌餃子狐福ABCDEFGHIJKLMNOPQRSTUVWXYZ'}
out = {}
for name, text in TEXT.items():
    f = TTFont(f'{sys.argv[1]}/{name}.ttf'); glyphs, cmap, em = f.getGlyphSet(), f.getBestCmap(), f['head'].unitsPerEm
    mine = out[name[:4].lower()] = {}
    for c in sorted(set(text)):
        if ord(c) not in cmap: print('missing', name, c); continue
        g = glyphs[cmap[ord(c)]]; pen = DecomposingRecordingPen(glyphs); g.draw(pen)
        rings, now = [], []
        for op, a in pen.value:
            if op == 'moveTo': now = [a[0]]
            elif op == 'lineTo': now.append(a[0])
            elif op == 'qCurveTo':
                pts = list(a); p0 = now[-1]
                for i in range(len(pts) - 1):
                    q = pts[i]; e = pts[i + 1] if i == len(pts) - 2 else ((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2)
                    for t in (1 / 3, 2 / 3, 1): now.append(((1 - t) ** 2 * p0[0] + 2 * t * (1 - t) * q[0] + t * t * e[0], (1 - t) ** 2 * p0[1] + 2 * t * (1 - t) * q[1] + t * t * e[1]))
                    p0 = e
            elif op == 'curveTo':
                p0, (b, c_, e) = now[-1], a
                for t in (.25, .5, .75, 1): now.append(tuple((1 - t) ** 3 * p0[k] + 3 * t * (1 - t) ** 2 * b[k] + 3 * t * t * (1 - t) * c_[k] + t ** 3 * e[k] for k in (0, 1)))
            elif op in ('closePath', 'endPath') and len(now) > 2:
                if now[0] == now[-1]: now.pop()
                rings.append([[round(x / em, 4), round(y / em, 4)] for x, y in now])
        mine[c] = {'wide': round(g.width / em, 4), 'rings': rings}
json.dump(out, open('tools/landmarks/glyphs.json', 'w'), ensure_ascii=False, separators=(',', ':'))
