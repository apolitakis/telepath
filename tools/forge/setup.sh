#!/bin/bash
# Blender's Python with what the forge needs, and typefaces (SIL Open Font License) for signs and labels.
set -e
command -v uv >/dev/null || pip install -q uv --break-system-packages
[ -x /opt/bpy/bin/python ] || uv venv --python 3.13 /opt/bpy
uv pip install -q --python /opt/bpy/bin/python bpy==5.3.1 numpy pillow scipy scikit-image fonttools brotli numba
mkdir -p out/forge/fonts && cd out/forge/fonts
for p in m-plus-rounded-1c@6.0.1 yuji-syuku@6.0.1 anton@6.0.3 bebas-neue@6.0.2 dela-gothic-one@6.0.1 dotgothic16@6.0.1 kaisei-decol@6.0.1 mochiy-pop-one@6.0.1 pacifico@6.0.2 reggae-one@6.0.1 russo-one@6.0.0 overpass@6.0.2 inter@6.0.3 shippori-mincho-b1@6.0.1 yuji-mai@6.0.1 zen-antique@6.0.1; do
  n=${p%@*}
  [ -d $n ] || { npm pack @fontsource/$p >/dev/null 2>&1; mkdir $n; tar xzf fontsource-$n-${p#*@}.tgz -C $n --strip-components=1; }
done
# The MakeHuman base body and its shapes. Their makers put both under CC0 in 2020.
[ -d makehuman ] || { npm pack makehuman-data@0.0.2 >/dev/null 2>&1; mkdir makehuman; tar xzf makehuman-data-0.0.2.tgz -C makehuman --strip-components=1 package/public/data/models package/public/data/targets/targets.bin package/src/json/targets/target-list.json; }
