fx_version 'cerulean'
game 'gta5'
lua54 'yes'

name 'whip_loadingscreen'
author 'Whippy'
description 'Loading screen — the whip logo over a drifting blueprint, its I the loading light.'
version '1.6.3'
whip_updates 'WHIPFX/whip_loadingscreen'   -- whip_core checks this repository's releases for a newer version

-- the page players see while they connect; it stays up until whip_core hands it over to the landing page
loadscreen 'html/index.html'
loadscreen_manual_shutdown 'yes'

-- closes the page if whip_core never does
client_script 'client.lua'

-- the page: the whip logo, the blueprint drawn behind it (html/bp), and whip's 3D map once the game has loaded
-- (html/js/map.js)
files {
    'html/index.html',
    'html/css/loading.css',
    'html/js/icons.js',
    'html/js/logo.js',
    'html/js/map.js',
    'html/bp/start.js',
    'html/bp/bp.js',
    'html/bp/anim.js',
    'html/bp/bp.css',
    'html/bp/scene.json',
    'html/bp/atlas-*.webp',
    'html/bp/vendor/three.module.min.js',
}
