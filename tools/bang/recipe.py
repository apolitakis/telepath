"""Which recordings become which sound. `LIB` is the Free Firearm Sound Library, `SFX` the CC0 npm package game-sound-effects.

A recording is named by its letter and number in the library's own master sheet: X_38 is a Walther PPQ from behind the shooter.
`(name, k)` is the k-th thing that happens in that file, as `events` in bake.py finds them.
"""

FOLDERS = {'A': '1911', 'B': '1917', 'D': 'AR-15', 'G': 'Carl Gustav M45_Swedish K', 'J': 'Marvel Suppressed .22 Handgun', 'K': 'Model 12', 'O': 'Nova',
           'P': 'PPSh', 'S': 'Ruger Single Six', 'V': 'Smith & Wesson 642', 'W': 'Tikka', 'X': 'Walther PPQ'}


def pairs(behind, near, many):
    """The same shots through the microphones behind the shooter and the ones beside the muzzle."""
    return [((behind, k), (near, k)) for k in range(many)]


"""
One shot is built from layers, each with one job:
  crack  the microphone beside the muzzle, only the top, only the first hundredth of a second
  body   the microphones behind the shooter, squeezed hard so that the quarter second after the crack can be heard
  under  another gun's body, slower and deeper, for weight the small one doesn't have
  thump  a falling tone that a chest would feel, `thump` = (from, to, seconds, how much)
  boom   what makes a gun big: a slow low swell right behind the crack, `boom` = (from, to, seconds, how much). Its overtones carry it on a laptop, which has no bass
  bloom  the roar, grown out of the shot itself: how much chest, how much middle, how much top
`hold` is how long the body lasts in seconds, `drive` how hard it is pushed, `squeeze` 0 to 1 how much quiet parts are lifted.
`glue` is how hard all of it together is pushed. `tilt` moves the balance: decibels below 200, around 800, around 3000, above 8000.
"""
SHOTS = {
    'pistol': dict(
        takes=pairs('X_38', 'X_39', 3) + pairs('X_40', 'X_41', 3), far=[('X_31', 0), ('X_31', 1), ('X_33', 0), ('X_33', 1)], mid=[('X_30', 0), ('X_30', 1), ('X_32', 0), ('X_32', 1)],
        speed=0.97, hold=0.17, drive=2.2, squeeze=0.62, crack=0.95, thump=(165, 62, 0.08, 0.34), bloom=(0.34, 0.36, 0.3), glue=1.8, tilt=(0, 0, 1, 2)),
    'taken': dict(
        takes=pairs('G_26', 'G_25', 3) + pairs('G_32', 'G_31', 3), far=[('G_13', 0), ('G_13', 1), ('G_13', 2), ('G_19', 1)], mid=[('G_14', 0), ('G_14', 1), ('G_14', 2), ('G_20', 1)],
        speed=0.94, hold=0.13, drive=2.4, squeeze=0.6, crack=0.8, thump=(150, 60, 0.07, 0.36), bloom=(0.38, 0.36, 0.2), glue=1.8, tilt=(0, 0, 1, 1)),
    'revolver': dict(
        takes=pairs('V_24', 'V_25', 1) + pairs('V_26', 'V_27', 2), again=(0.96, 1.03), under=([('A_36', 0), ('A_36', 1), ('A_35', 0)], 0.72, 0.85), far=[('A_39', 0), ('A_39', 1), ('A_40', 0), ('A_40', 1)],
        boom=(112, 46, 0.36, 0.56),
        speed=0.79, hold=0.32, drive=2.8, squeeze=0.5, crack=1.25, thump=(150, 48, 0.13, 0.52), bloom=(0.44, 0.46, 0.46), glue=1.9, tilt=(1, -1, 2, 3)),
    'twins': dict(
        takes=pairs('P_25', 'P_24', 5) + pairs('P_31', 'P_30', 5), far=[('P_12', 0), ('P_12', 2), ('P_14', 1), ('P_14', 4)],
        speed=1.06, hold=0.1, drive=2, squeeze=0.55, crack=0.9, thump=(185, 78, 0.05, 0.34), bloom=(0.3, 0.38, 0.32), glue=1.6, tilt=(1, 1, -1, 1)),
    'shotgun': dict(
        takes=pairs('O_18', 'O_19', 2) + pairs('O_20', 'O_21', 1) + pairs('K_21', 'K_22', 1), again=(0.95,), under=([('K_19', 0), ('K_19', 2), ('K_21', 0)], 0.66, 0.8), far=[('O_15', 0), ('O_15', 1), ('O_17', 0), ('K_18', 0)],
        boom=(102, 42, 0.42, 0.5),
        speed=0.84, hold=0.4, drive=3.2, squeeze=0.5, crack=1.0, thump=(125, 42, 0.19, 0.66), bloom=(0.5, 0.5, 0.42), glue=2.1, tilt=(2, 0, 1, 2)),
    'carbine': dict(
        takes=pairs('D_27', 'D_31', 3) + pairs('D_29', 'D_32', 2), again=(0.97,), far=[('D_25', 0), ('D_25', 1), ('D_26', 0), ('D_26', 1)],
        speed=0.95, hold=0.19, drive=2.6, squeeze=0.62, crack=1.1, thump=(160, 56, 0.08, 0.42), bloom=(0.34, 0.4, 0.36), glue=2, tilt=(1, 0, 1, 2)),
    'rifle': dict(
        takes=pairs('W_26', 'W_27', 2) + pairs('W_28', 'W_29', 2), again=(0.96,), under=([('B_18', 0), ('B_18', 1), ('B_17', 0)], 0.7, 0.75), far=[('W_23', 0), ('W_23', 1), ('W_25', 0), ('W_25', 1)],
        boom=(96, 36, 0.62, 0.66),
        speed=0.84, hold=0.55, drive=3.2, squeeze=0.5, crack=1.45, thump=(140, 40, 0.24, 0.66), bloom=(0.48, 0.52, 0.55), glue=2.1, tilt=(2, -1, 2, 3)),
    'dart': dict(
        takes=[(('J_1', k), None) for k in (1, 2, 4, 5, 7, 9)], speed=0.9, hold=0.07, drive=1.1, squeeze=0.35, crack=0, thump=(210, 95, 0.04, 0.16), bloom=(0.12, 0.1, 0.05), glue=1, tilt=(1, 2, -3, -7), air=0.5),
}

"""
Hands on metal. Each list is one movement in several takes. A take is a file and an event, or a file with a start and a length in seconds.
"""
HANDS = {
    'pistol': dict(out=[('X_5', 0), ('X_5', 1), ('X_3', 0)], **{'in': [('X_4', 0), ('X_4', 1), ('X_2', 0)]}, home=[('X_17', 0), ('X_11', 0), ('X_16', 0)], dry=[('X_19', 0), ('X_19', 1), ('X_19', 2), ('X_19', 3)],
                   slide=[('X_10', 0), ('X_10', 1), ('X_9', 1)], ready=[('X_25', 0), ('X_24', 0)]),
    'taken': dict(out=[('G_9', 0), ('G_9', 1)], **{'in': [('G_8', 0), ('G_8', 1)]}, home=[('G_3', 0), ('G_3', 1)], dry=[('G_3', 0), ('G_3', 1)], slide=[('G_3', 0), ('G_3', 1)], ready=[('G_5', 1), ('G_2', 1)]),
    'revolver': dict(open=[('V_11', 0), ('V_14', 0), ('V_14', 1)], spill=[('S_3', 3), ('S_3', 7), ('S_3', 8)], **{'in': [('V_18', 1), ('V_18', 2), ('V_18', 3), ('V_18', 5)]}, home=[('V_15', 0), ('V_12', 0), ('V_12', 1)],
                     spin=[('V_19', 0), ('V_19', 1), ('V_19', 2)], dry=[('V_5', 0), ('V_8', 0)], slide=[('V_7', 0), ('V_7', 1)], ready=[('V_7', 0), ('V_7', 1)]),
    'twins': dict(home=[('P_0', 1), ('P_0', 2), ('P_0', 3)], dry=[('P_1', 0), ('P_1', 1)], slide=[('P_1', 0), ('P_1', 1)], ready=[('P_9', 0), ('P_3', 0)]),
    'shotgun': dict(back=[('O_4', 0), ('O_0', 0), ('O_0', 1)], forth=[('O_5', 0), ('O_1', 0)], feed=[('O_3', 1), ('O_3', 2), ('O_3', 3), ('O_3', 5), ('K_3', 2)], home=[('K_1', 0), ('K_5', 0)], dry=[('O_8', 0), ('K_7', 0), ('K_7', 1)],
                    ready=[('O_11', 1), ('O_12', 0)]),
    'carbine': dict(out=[('D_5', 0), ('D_1', 4)], **{'in': [('D_4', 0), ('D_2', 3)]}, home=[('D_14', 0), ('D_15', 0), ('D_13', 0)], dry=[('D_16', 0)], slide=[('D_7', 0), ('D_12', 0)], ready=[('D_19', 0), ('D_20', 0)]),
    'rifle': dict(up=[('W_6', 0), ('W_6', 1)], back=[('W_9', 0), ('W_9', 1)], forth=[('W_12', 0), ('W_12', 1)], out=[('W_5', 0)], **{'in': [('W_4', 1), ('W_2', 0)]}, home=[('W_10', 0), ('W_11', 0)], dry=[('W_13', 0)], ready=[('W_17', 0), ('B_7', 1)]),
    'dart': dict(open=[('V_11', 0), ('V_0', 0)], **{'in': [('X_26', 0), ('W_21', 0)]}, home=[('V_1', 0), ('V_12', 0)], dry=[('V_6', 0)], ready=[('V_6', 0)]),
}

"""Everything that isn't a gun: brass, cloth, stone, plate, a body, a gun that is dropped. Files of SFX, several takes each."""
K = 'impact-sounds/impact'
THINGS = {
    'brass': ['freesound/casing-1', 'freesound/casing-2', 'freesound/casing-3'],
    'cloth': ['rpg-audio/cloth1', 'rpg-audio/cloth2', 'rpg-audio/cloth3', 'rpg-audio/cloth4'],
    'strap': ['rpg-audio/beltHandle1', 'rpg-audio/beltHandle2', 'rpg-audio/handleSmallLeather', 'rpg-audio/dropLeather'],
    'stone': [f'{K}Mining_00{k}' for k in range(5)],
    'plate': [f'{K}Plate_heavy_00{k}' for k in range(5)],
    'ring': [f'{K}Metal_light_00{k}' for k in range(5)],
    'steel': [f'{K}Metal_heavy_00{k}' for k in range(5)],
    'dish': [f'{K}Glass_heavy_00{k}' for k in range(5)],
    'flesh': [f'{K}Punch_heavy_00{k}' for k in range(5)],
    'drop': [f'{K}Metal_medium_00{k}' for k in range(5)],
}
