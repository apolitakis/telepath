"""Which surface and which numbers each material name stands for. The game reads the same table."""
STUFF = {
    # name: tile, tint, metal, how rough (times, plus)
    'asphalt': dict(tile='asphalt'), 'concrete': dict(tile='concrete'), 'plaster': dict(tile='plaster'), 'mosaic': dict(tile='mosaic'),
    'pavers': dict(tile='pavers'), 'tactile': dict(tile='tactile'), 'paint': dict(tile='paint'), 'steel': dict(tile='steel', metal=1.0),
    'brushed': dict(tile='brushed', metal=1.0), 'wood': dict(tile='wood'), 'stone': dict(tile='stone'), 'rubber': dict(tile='rubber'), 'cloth': dict(tile='cloth'),
    'dark': dict(tile='steel', tint='4a4e55', metal=0.6, rough=(0.8, 0.05)), 'far': dict(tile='concrete', tint='9b9ca2'),
    'spandrel': dict(tile='stone', tint='6a717c'), 'brass': dict(tile='brushed', tint='ffc46a', metal=1.0),
    'glaze': dict(tile=None, rough=(0, 0.1)), 'leaf': dict(tile=None, tint='35592e', rough=(0, 0.5)), 'black': dict(tile=None, tint='020202', rough=(0, 0.9)),
    'print': dict(tile='prints', rough=(0, 0.55)),
}
GLASS = ('home', 'office', 'pane', 'lobbyglass', 'screen')
LIGHT = ('glow', 'neon', 'lit', 'beacon')


def split(name):
    """`-paint#aabbcc*3` as thin, base, tint, strength."""
    thin = name.startswith('-')
    name = name.lstrip('-')
    name, _, power = name.partition('*')
    base, _, tint = name.partition('#')
    return thin, base, tint or 'ffffff', float(power or 1)


def linear(tint):
    c = [int(tint[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [v / 12.92 if v < 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c]
