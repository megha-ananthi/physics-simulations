# Render checks for the 3D light experiments

These files are development tools. The site does not load them.

The 3D pages use WebGL, so they cannot be checked with jsdom alone. `all.mjs` opens every experiment in
jsdom, gives Three.js a real off-screen WebGL context (headless-gl), presses every button, slider, switch and
camera view, fails on any error or warning, and saves a PNG of every view so that a person can look at them.

headless-gl only offers WebGL 1, and Three.js dropped WebGL 1 after r162. So the pictures are drawn with r162,
while the pages themselves load r164 from the CDN. A second run with `THREE_VER=164 NOGL=1` builds every page
against r164 without a WebGL context (the page then shows its "needs 3D graphics" message).

Install the packages in a folder OUTSIDE the repository (the repository stays free of package.json):

    mkdir ~/light-tools && cd ~/light-tools && npm init -y
    npm install gl jsdom @napi-rs/canvas pngjs three@0.164.1 three162@npm:three@0.162.0

Run from the repository root (Linux needs a display, so use xvfb-run):

    export LIGHT_TEST_MODULES=~/light-tools/node_modules
    cd experiments/light/shared/tests/render
    xvfb-run -a node --import ./register.mjs all.mjs              # every page, with pictures
    xvfb-run -a node --import ./register.mjs all.mjs spoon        # one page
    THREE_VER=164 NOGL=1 node --import ./register.mjs all.mjs     # build check against r164, no WebGL

The physics has its own test with no packages: `node experiments/light/shared/tests/optics-tests.mjs`.
