-- ============================================
-- whip_loadingscreen — client.lua: the screen's backstop
-- ============================================
--
-- The screen has `loadscreen_manual_shutdown`: it stays up after the game has loaded, and FiveM's own in-between
-- view (a camera on a bridge) never shows. whip_core takes it away, handing over to its landing page
-- (client/loadscreen.lua there). If whip_core is not running, or stalls before it gets there, a player would be left
-- on the screen for good. This closes it:
--
--   NO_CORE_MS  after the scripts start, whip_core is not running: closed then
--   LIMIT_MS    closed by then, whatever happened (closing a screen that is already gone does nothing)
--
-- Nothing here waits on the page or reads a key.

local NO_CORE_MS = 15000
local LIMIT_MS   = 90000

--- Away: the game's own loading screen (if nothing has ended it yet), then this page.
local function close()
    if GetIsLoadingScreenActive() then ShutdownLoadingScreen() end
    ShutdownLoadingScreenNui()
end

CreateThread(function()
    Wait(NO_CORE_MS)
    local core = GetResourceState('whip_core')
    if core ~= 'started' and core ~= 'starting' then
        print(('[whip_loadingscreen] whip_core is %s, so nothing will take the loading screen away: closed it'):format(core))
        close()
        return
    end
    Wait(LIMIT_MS - NO_CORE_MS)
    close()
end)
