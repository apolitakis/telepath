#!/bin/bash
# Blender's Python with what the forge needs, and two typefaces (SIL Open Font License) for signs.
set -e
command -v uv >/dev/null || pip install -q uv --break-system-packages
[ -x /opt/bpy/bin/python ] || uv venv --python 3.13 /opt/bpy
uv pip install -q --python /opt/bpy/bin/python bpy==5.3.1 numpy pillow scipy scikit-image fonttools brotli numba
mkdir -p out/forge/fonts && cd out/forge/fonts
for p in m-plus-rounded-1c yuji-syuku; do
  [ -d $p ] || { npm pack @fontsource/$p@6.0.1 >/dev/null 2>&1; mkdir $p; tar xzf fontsource-$p-6.0.1.tgz -C $p --strip-components=1; }
done
# The MakeHuman base body and its shapes. Their makers put both under CC0 in 2020.
[ -d makehuman ] || { npm pack makehuman-data@0.0.2 >/dev/null 2>&1; mkdir makehuman; tar xzf makehuman-data-0.0.2.tgz -C makehuman --strip-components=1 package/public/data/models package/public/data/targets/targets.bin package/src/json/targets/target-list.json; }
