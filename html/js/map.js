/* ========================================
   whip_loadingscreen — the end of the load: whip's 3D map, and the hand-over to the landing page

   The screen stays up after the game has loaded (`loadscreen_manual_shutdown`), so FiveM's own in-between view (a
   camera on a bridge) never shows. Instead:

     1. THE GAME HAS LOADED (FiveM's `endInitFunction` for INIT_SESSION, or whip_core's first message): the blueprint
        gives way to whip's 3D map, drifting round Los Santos, while whip starts up behind the screen.
     2. THE HAND-OVER (whip_core's client/loadscreen.lua, once the landing page's shot is on the game's screen under
        this page): the map flies onto that shot's camera, holds it still for a moment (the map and the game are the
        same picture: the buildings seem to swap), then everything but the logo fades away and the game's own picture
        shows through. The logo has moved meanwhile to exactly where the landing page shows its own (loading.css,
        --landing-lift), so when whip_core closes this page the landing page's logo is already there.
        Without a landing page, the page fades to black instead.

   The map is whip_core's own (html/js/map3d: the pause map's renderer and the spawn picker's flight between two
   camera poses) on whip_media_map's data, loaded from those resources: every resource's files are on the player's PC
   before the loading screen shows. Without them, or without WebGL 2, the blueprint itself fades to the landing page.

   MESSAGES (window 'message'):
     from FiveM                  { eventName: 'endInitFunction', type: 'INIT_SESSION' }   the game has loaded
     from whip_core (SendLoadingScreenMessage):
       { action: 'whip:hello' }                                 whip is running (the game has loaded, then)
       { action: 'whip:land', cam, flyMs, holdMs, fadeMs }      fly onto cam (x, y, z, rotX, rotY, rotZ, fov: GTA's
                                                                camera, as GetFinalRenderedCam* give it), hold, fade
       { action: 'whip:black', fadeMs }                         fade to black
   Nothing goes back: whip_core times the hand-over from the numbers it sent, then closes the page.

   Only in the game (a nui:// page). In a browser (dev/bp/serve.js, the website's copy) this does nothing.
   ======================================== */

// ---- To change ----
const CORE_MAP = 'https://cfx-nui-whip_core/html/js/map3d/';    // whip_core's 3D map: map3d.js, spawnselect.js
const MEDIA_MAP = 'https://cfx-nui-whip_media_map/map/';       // its data: whip-map3d.js, real/std.js
const REAL = true;              // GTA's own buildings (real/std.js), so the map lines up with the game's picture
const PREPARE_AFTER_MS = 1200;  // after the blueprint's first frame, the map loads and builds (while the game loads)
const SHOW_MS = 1800;           // the blueprint giving way to the map: loading.css --map-fade-in
const DRIFT_FPS = 30;           // the drift is drawn at most this often...
const FLY_FPS = 60;             // ...and the flight onto the landing page's shot this often
const MAX_PIXELS = 2560 * 1440; // the map's canvas at most this many pixels (the blueprint's own cap)
// The drift: round a point in the city, looking at it from high up. The point (GTA x, y), the circle's radius and the
// height over the point's ground (m); where on the circle it starts (degrees: 0 east, 90 north) and how fast it goes
// round (degrees a second; less than 0 is clockwise); the lens (vertical degrees).
const DRIFT = { x: -150, y: -700, radius: 2600, height: 1300, startDeg: 190, degPerSec: -1.2, fov: 50 };
const FOCUS_M = 1200;           // the flight keeps this far along the shot's view in the middle of the picture

// (?ingame: BROWSER TESTS ONLY, with whip_core's and whip_media_map's addresses served; the game never adds it)
const IN_GAME = location.protocol === 'nui:' || /[?&]ingame\b/.test(location.search);
const root = document.documentElement;
const canvas = document.getElementById('map');

let map = null;               // the WhipMap3D, once built
let zoomPose = null;          // the spawn picker's flight between two camera poses (map3d/spawnselect.js)
let mapState = 'idle';        // 'loading' | 'ready' | 'failed'
let gameLoaded = false;
let shown = false;            // the map is on (or fading on)
let driftT0 = 0;              // when the drift started (performance.now ms)
let pose = null;              // the camera last drawn
let hand = null;              // the hand-over: { kind, t0, flyMs, holdMs, fadeMs, from, to, focus, landed }
let raf = 0, lastDraw = -Infinity;

const num = (v, d) => (Number.isFinite(+v) ? +v : d);
const inOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const rad = (d) => d * Math.PI / 180;

/** A plain <script> (a media pack's data file sets a global, as whip_core's pause map loads it). */
function loadScript(src) {
    return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.onload = resolve;
        s.onerror = () => reject(new Error('could not load ' + src));
        document.head.appendChild(s);
    });
}

/** Load whip_core's map and whip_media_map's data, and build the map (off screen, drawn nothing yet). */
function prepare() {
    if (mapState !== 'idle') return;
    mapState = 'loading';
    loadScript(MEDIA_MAP + 'whip-map3d.js')
        .then(() => Promise.all([import(CORE_MAP + 'map3d.js'), import(CORE_MAP + 'spawnselect.js')]))
        .then(([m3, ss]) => {
            zoomPose = ss.zoomPose;
            const m = new m3.WhipMap3D(canvas, { data: window.WHIP_MAP3D, antialias: 2,
                real: REAL ? { script: true, src: (name) => MEDIA_MAP + 'real/' + name } : null });
            return m.ready.then(() => {
                window.WHIP_MAP3D = null;   // the built map is all that is kept
                map = m;
                mapState = 'ready';
                size();
                maybeShow();
            });
        })
        .catch((e) => {
            mapState = 'failed';
            console.error('[whip_loadingscreen] whip\'s 3D map did not start; the blueprint stays to the end:', e);
        });
}

function size() {
    if (!map) return;
    const W = window.innerWidth, H = window.innerHeight;
    let pr = Math.min(window.devicePixelRatio || 1, 2);
    if (W * H * pr * pr > MAX_PIXELS) pr = Math.sqrt(MAX_PIXELS / (W * H));
    map.resize(W, H, pr);
    // a new size clears the canvas: the picture again at once (also while held still on the shot)
    if (shown && pose && !(hand && hand.done)) { map.setCamera(pose); map.render(); }
    lastDraw = -Infinity;
    kick();
}

// ---- the drift ----

/** The camera t seconds into the drift: on the circle, looking down at its middle. */
function driftPose(t) {
    const D = DRIFT, a = rad(D.startDeg + D.degPerSec * t);
    const x = D.x + Math.cos(a) * D.radius, y = D.y + Math.sin(a) * D.radius;
    // GTA's heading: anticlockwise from north, looking along (-sin h, cos h)
    const heading = Math.atan2(-(D.x - x), D.y - y) * 180 / Math.PI;
    return { x, y, z: map.heightAt(D.x, D.y) + D.height, rotX: -Math.atan2(D.height, D.radius) * 180 / Math.PI,
        rotY: 0, rotZ: heading, fov: D.fov, shiftX: 0, shiftY: 0 };
}

/** The game has loaded and the map is built: the map fades on over the blueprint, already drifting. */
function maybeShow() {
    if (shown || hand || !gameLoaded || mapState !== 'ready') return;
    shown = true;
    driftT0 = performance.now();
    pose = driftPose(0);
    map.setCamera(pose);
    map.render();
    lastDraw = driftT0;
    root.classList.add('map-on');
    setTimeout(retireBlueprint, SHOW_MS + 100);
    kick();
}

/** Under the map now: the blueprint stops drawing and gives its GPU memory back. */
function retireBlueprint() {
    const bp = document.getElementById('bp');
    if (!bp || root.classList.contains('black')) return;
    // bp.js: held on one moment, so no more frames (its { bp: 'pause' } message only counts from a page round it)
    if (window.__bp) window.__bp.hold(0);
    bp.style.visibility = 'hidden';
    try {
        const gl = bp.getContext('webgl2');
        const lose = gl && gl.getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
    } catch (e) { /* the blueprint's context is gone already */ }
}

// ---- the frames ----

function kick() { if (!raf && map && shown && !(hand && hand.done)) raf = requestAnimationFrame(frame); }

function frame(now) {
    raf = 0;
    if (!map || !shown || (hand && hand.done)) return;
    const flying = hand && hand.to && !hand.landed;
    if (hand && hand.landed) return;                            // on the shot, still: nothing more to draw
    if (now - lastDraw >= 1000 / (flying ? FLY_FPS : DRIFT_FPS) - 2) {
        lastDraw = now;
        if (flying) {
            const u = Math.min(1, (now - hand.t0) / hand.flyMs);
            pose = u >= 1 ? { ...hand.to, shiftX: 0, shiftY: 0 } : zoomPose(hand.from, hand.to, hand.focus, inOutCubic(u));
            if (u >= 1) hand.landed = true;
        } else if (!hand) {
            pose = driftPose((now - driftT0) / 1000);
        }
        map.setCamera(pose);
        map.render();
    }
    kick();
}

// ---- the hand-over ----

function camOf(c) {
    if (!c || !Number.isFinite(+c.x) || !Number.isFinite(+c.y) || !Number.isFinite(+c.z)) return null;
    return { x: +c.x, y: +c.y, z: +c.z, rotX: num(c.rotX, 0), rotY: num(c.rotY, 0), rotZ: num(c.rotZ, 0), fov: num(c.fov, 50) };
}

/** A point along the camera's view, FOCUS_M out: what stays in the middle as the map flies onto it. */
function focusOf(c) {
    const p = rad(c.rotX), h = rad(c.rotZ);
    return { x: c.x - Math.sin(h) * Math.cos(p) * FOCUS_M, y: c.y + Math.cos(h) * Math.cos(p) * FOCUS_M, z: c.z + Math.sin(p) * FOCUS_M };
}

function handOver(kind, d) {
    if (hand) return;
    const flyMs = kind === 'land' ? Math.max(0, num(d.flyMs, 2600)) : 0;
    const holdMs = kind === 'land' ? Math.max(0, num(d.holdMs, 300)) : 0;
    const fadeMs = Math.max(0, num(d.fadeMs, 900));
    root.style.setProperty('--land-ms', flyMs + 'ms');
    root.style.setProperty('--reveal-ms', fadeMs + 'ms');
    hand = { kind, t0: performance.now(), flyMs, holdMs, fadeMs, from: null, to: null, focus: null, landed: false, done: false };
    const end = () => {
        hand.done = true;
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        // whip_core closes the page now; until it does, nothing here costs anything
        if (map) { try { map.dispose(); } catch (e) { /* going anyway */ } map = null; }
    };
    if (kind === 'black') {
        hand.landed = true;   // the map (if on) stays where it is as it fades
        root.classList.add('black');
        setTimeout(end, fadeMs);
        return;
    }
    // The logo up to the landing page's, over the flight; the map onto the shot, if it is on
    root.classList.add('landing');
    const cam = camOf(d.cam);
    if (map && shown && cam && zoomPose) {
        hand.from = pose || driftPose((hand.t0 - driftT0) / 1000);
        hand.to = cam;
        hand.focus = focusOf(cam);
        kick();
    } else {
        hand.landed = true;   // no flight: whatever is on screen stays still until the fade
    }
    // Held on the shot, then everything but the logo fades and the game shows through; the logo's light stops (the
    // landing page's own starts from the top as this page goes)
    setTimeout(() => {
        document.dispatchEvent(new Event('whip-logo-stop'));
        root.classList.add('reveal');
    }, flyMs + holdMs);
    setTimeout(end, flyMs + holdMs + fadeMs);
}

// ---- start ----

if (IN_GAME && canvas) {
    window.addEventListener('message', (e) => {
        const d = e.data;
        if (!d || typeof d !== 'object') return;
        if ((d.eventName === 'endInitFunction' && /SESSION/.test(String(d.type))) || d.action === 'whip:hello') {
            if (gameLoaded) return;
            gameLoaded = true;
            prepare();
            maybeShow();
        } else if (d.action === 'whip:land') handOver('land', d);
        else if (d.action === 'whip:black') handOver('black', d);
    });
    window.addEventListener('resize', size);
    // for tests: where it is
    window.__lsMap = { state: () => ({ mapState, gameLoaded, shown, hand: hand && { kind: hand.kind, landed: hand.landed, done: hand.done },
        pose, classes: root.className, stats: map ? map.stats : null }) };
    // The map loads once the blueprint is on screen (start.js marks it, or that it could not start: then there is no
    // WebGL 2 for the map either)
    const waitBlueprint = () => {
        if (!root.classList.contains('bp-ready')) { setTimeout(waitBlueprint, 200); return; }
        if (!document.getElementById('bp')) { mapState = 'failed'; return; }
        setTimeout(prepare, PREPARE_AFTER_MS);
    };
    waitBlueprint();
}
