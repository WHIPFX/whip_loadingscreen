fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'whip_loadingscreen'
author 'Whippy'
description 'Loading screen — the whip logo over a drifting blueprint, its I the loading light.'
version '1.6.3'
whip_updates 'WHIPFX/whip_loadingscreen'   -- whip_core checks this repository's releases for a newer version
whip_requires '1.6.3'   -- the whip_core it is built for: the setup report flags an older one

-- the page players see while they connect; whip_core closes it once they are in the world
loadscreen 'html/index.html'

-- stays up until whip_core closes it, so FiveM's own in-between view (a camera on a bridge) never shows
loadscreen_manual_shutdown 'yes'

-- the page: the whip logo, and the blueprint drawn behind it (html/bp)
files {
    'html/index.html',
    'html/css/loading.css',
    'html/js/icons.js',
    'html/js/logo.js',
    'html/bp/start.js',
    'html/bp/bp.js',
    'html/bp/anim.js',
    'html/bp/bp.css',
    'html/bp/scene.json',
    'html/bp/atlas-*.webp',
    'html/bp/vendor/three.module.min.js',
}
