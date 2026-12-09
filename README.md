# Panthea

<p align="center">
  <img src="assets/mascot/panthea-mascot-3d.png" alt="Panthea mascot: a smiling domed temple with columns and an olive sprig" width="240">
</p>

A native GNOME Shell extension for Fedora 44, GNOME, and Wayland. Panthea adds an Applications menu, a bottom dock, adaptive translucency, and visibility controls. It does not install Pantheon or replace Quick Settings.

This is a personal-use extension. Review the code and test it before enabling it in your normal session. GNOME Shell extensions run inside the desktop process.

## Build and test

Run these commands from this directory:

```bash
bash scripts/panthea check
bash scripts/panthea build
```

The bundle is `dist/panthea@local.shell-extension.zip`. Runtime dependencies are the GJS, GTK4, Libadwaita, and GNOME libraries already provided by Fedora Workstation. Node.js is used only for syntax checking, not at runtime. You can build the bundle without a JavaScript package manager or transpiler.

### Nested development session

Install Fedora's development-session package:

```bash
sudo dnf install mutter-devkit
```

Start a separate desktop in a window:

```bash
bash scripts/panthea dev
```

The script builds and installs Panthea into temporary XDG directories and enables it using a separate settings backend and session bus. It does not enable Panthea or change extension settings in your normal desktop. Close the development window to exit. Restart this command after changing JavaScript because the Shell caches imported modules. Preferences apply live without a restart.

Open a terminal inside the development desktop to open preferences:

```bash
gnome-extensions prefs panthea@local
```

GNOME uses `--devkit`, not the older `--nested` flag. The underlying documented command is `dbus-run-session gnome-shell --devkit --wayland`. Panthea's wrapper also isolates settings, extension installation, cache, and runtime files. The system bus and host PipeWire server remain shared. The development desktop is not a security sandbox.

Shell logs appear in the launching terminal. For normal-session logs, use:

```bash
journalctl --user -f -o cat /usr/bin/gnome-shell
```

Run the bounded integration checks with a visible development window or a headless compositor:

```bash
bash scripts/panthea test --devkit
bash scripts/panthea test --headless
bash scripts/panthea test --headless --no-animations
bash scripts/panthea test --headless --layout
bash scripts/panthea test --headless --layout --no-animations
bash scripts/panthea test --headless --indicators
bash scripts/panthea test --headless --indicators --no-animations
bash scripts/panthea test --headless --dock
bash scripts/panthea test --headless --dock --no-animations
bash scripts/panthea test --headless --dock-drag
bash scripts/panthea test --headless --dock-drag --no-animations
bash scripts/panthea test --headless --workspaces
bash scripts/panthea test --headless --workspaces --no-animations
bash scripts/panthea test --headless --panel-clock
```

The tests use Fedora's `gnome-shell-test-tool`, an isolated settings backend, and the built extension bundle. The `--no-animations` run repeats the checks with GNOME animations disabled. The general suite stops after three minutes if Shell does not finish. Focused suites stop after two minutes. Screenshots are written to `/tmp/opencode/panthea-tests/`. The environment may log unavailable session services or input-method warnings that require comparison with an unmodified nested Shell before attribution.

The focused `--layout` suite checks native page layout and folder synchronization, pointer dragging, cross-page moves, native folder editing, search, and drag cleanup. It uses the same isolated settings backend and does not change your normal GNOME layout.

The focused `--indicators` suite checks window counts, icon colors, fallback colors, workspace-presence cues, window movement and sticky windows, live toggling, icon sizing, matching dock indicators, unchanged application-grid dots, and cleanup.

The focused `--dock` suite compares desktop and Overview backgrounds, application buttons and icons, indicators, separators, workspace tiles, and Show Apps bounds at 1× and 2× scaling, with all icon-size settings and both workspace-control and Show Apps visibility states. It also checks actual 125% monitor scaling and repeated native redisplays for accumulated icon shrinking. Deliberately different dock geometry tests the opacity handoff, unchanged bounds, natural icon sizes, and aspect ratios frame by frame for keyboard entry, Show Apps, and native gesture handlers, including reversal and cancellation. It also checks fading-dock input blocking, native Show Apps interaction, crowded docks, live sizing, hiding modes, and disable/re-enable cleanup during a gesture.

The focused `--dock-drag` suite uses pointer input to check native favorite reordering, pinning from the Applications grid, search, folders and Overview, an empty dock, Show Apps unpinning, cancellation, invalid drops, automatic reveal, and disable/re-enable cleanup during a drag.

The focused `--workspaces` suite checks workspace icon groups, window movement and closure, minimized and sticky windows, active-workspace actions, fixed/dynamic mode changes, names, scaling, overflow, and disable/re-enable cleanup.

## Install in your normal session

First disable overlapping launcher, dock, visibility, and panel-style extensions. Known active overlaps cause Panthea to refuse activation rather than change another extension's settings. These include Dash to Dock, Bottom Dash Panel, Just Perfection, ArcMenu, AutoColor Top Bar, and Transparent Top Bar.

```bash
bash scripts/panthea install
```

Save your work, log out, and log back in so GNOME discovers the installation and loads fresh modules. Then run:

```bash
gnome-extensions enable panthea@local
gnome-extensions prefs panthea@local
```

Do not use `Alt+F2`, `r` to restart a Wayland session. GNOME no longer supports that workflow.

Disable or remove Panthea with:

```bash
gnome-extensions disable panthea@local
bash scripts/panthea remove
```

Disabling removes the dock and launcher and restores the original Dash styles and any hidden native controls. Uninstalling preserves preferences for a later reinstall. It does not modify system GNOME files. If Panthea causes trouble, disable it using a terminal or GNOME Extensions before re-enabling overlapping extensions.

## Behavior

### Applications

- Applications sits immediately after Activities and remains clickable if Activities is hidden.
- The launcher searches applications using GNOME's native desktop-file search and usage ranking. It respects hidden applications and GNOME's parental-control filter.
- The menu embeds GNOME's native application display inside Panthea's popup, using a five-column, three-row grid with 56px icons when space permits. It preserves GNOME's manual application and folder order, filling each page with up to 15 items before continuing onto the next. GNOME's page breaks do not leave gaps in the popup, and opening it does not rewrite the saved layout. Favorite apps are excluded from the grid and folders as in GNOME, but remain available in search.
- GNOME's `org.gnome.shell` / `app-picker-layout` and `org.gnome.desktop.app-folders` settings are the only layout storage. Application order and folder changes in either launcher appear in the other. Page boundaries are independent: Panthea fills its 15-item pages and saves edits using Overview's page capacity, so popup page breaks do not create extra Overview pages. There are no sorting or folder-position preferences.
- Reordering, cross-page dragging, folder creation, membership changes, and empty-folder removal use GNOME's native behavior. Folders open in GNOME's native monitor-sized overlay above the popup without opening Overview. Use the folder's edit control to rename it, or drag an application outside the folder to remove it.
- Search is centered above the grid at approximately 45% of the popup width, with more room on smaller displays when needed. It searches all applications. Results use GNOME Overview's native application tiles with 72px icons in a centered row, showing the highest-ranked matches that fit, up to six. The popup keeps its browsing size, including when no applications match, and results use the same gap below the search field as the browsing icons. Clicking the native clear button or clearing the text returns to the unchanged 5×3 grid.
- Native grid pages support mouse-wheel navigation, edge chevrons, and centered clickable page dots. Chevrons and dots are keyboard-focusable with visible focus indicators. The compact popup keeps its five-by-three capacity when display size or scale changes, using native smaller icon sizes to fit constrained space. Labels remain ellipsized on hover to keep tiles stable. Folder backgrounds and subtle arrow feedback are scoped to the popup.
- Right-click an application, or press the Menu key or Shift+F10, for GNOME's native application menu, including favorites and window actions.
- Enter launches the first search result. Down moves from search into applications. Left/Right move across search results, Up returns to search, and Home/End select the first/last result. Page Up/Down change pages in the normal grid. Click a grid page dot to jump to that page, or focus it with Tab and press Space. Tab uses native focus navigation.
- Escape clears a search first, returns from an open folder next, then closes the menu. GNOME's Super key, Overview, application grid, and shortcuts are not replaced.

Search does not run commands, query files, calculate expressions, or load Pantheon search plugins. There is no Category View or View preference. The retired view choice is ignored without resetting other saved preferences.

### Dock and panel

- Date Format under Dock & Panel → Appearance offers Full date (the default), such as “Thursday, January 1”, and GNOME Default. The description shows an example of each format. The full format keeps the time and follows GNOME's 12/24-hour and seconds settings. Names follow the system locale. Changes apply live; selecting GNOME Default or disabling Panthea restores the native clock. Explicitly saved selections are preserved. The calendar and notification controls are unchanged.
- The dock is centered at the bottom of the primary monitor. Changes to the primary monitor reposition it.
- Small, Medium, and Large select maximum icon sizes of 32, 48, and 64 logical pixels. Icons shrink together when width or Overview's available dock height is limited. A brief fade switches between the desktop and Overview docks at their natural sizes and positions, without zooming or moving them. The outgoing dock fades out before the incoming dock fades in, avoiding doubled icons. The handoff follows GNOME's Overview progress, including reversed and cancelled gestures. Disabled animations switch immediately.
- In Never mode, maximized windows stop 1-2 logical pixels above the visible dock. The reserved area follows its height when additional applications make the icons smaller.
- Hide Dock offers five radio choices: Never (default), When the focused window is maximized, When the focused window overlaps the dock, When any window overlaps the dock, and When not being used. Overlap uses window frames on the active workspace, excluding minimized windows. Maximized means maximized in both directions on the dock's monitor.
- Never reserves space above the dock. Automatic modes release that reservation; revealed docks overlay windows rather than resizing them back and forth. Move the pointer to the bottom edge beneath the dock to reveal it. Hover, keyboard focus, application menus, and dragging keep it open. Overview uses GNOME's native dash with matching styling and icon-size settings, regardless of the desktop hiding mode. Slides use native GNOME animations and respect disabled animations. Window and pointer events drive updates without periodic polling.
- Actual fullscreen applications temporarily cover both the dock and its reveal strip and retain GNOME's full-monitor geometry. The selected hiding behavior resumes when fullscreen ends.
- Favorites, running applications across workspaces, multiple windows, drag-and-drop favorite management, application menus, and Show Apps come from GNOME's Dash. There is no separate favorites database or window tracker.
- Workspace buttons sit after applications and before Show Apps in both docks. Each compact, softly rounded tile shows one application icon per eligible window, including minimized windows and windows on other monitors, with up to four positions. More than four windows replace the fourth icon with the remaining count. Icons keep a stable window order rather than following focus. Empty workspaces use a blank tile; unidentified applications use a generic icon. The current tile is lighter than the others. Tooltips say “New Workspace”, “Workspace 1”, or “Workspace 1 (current)”, without window counts or custom workspace names.
- Click another workspace to switch without changing whether Overview is open. Click the current workspace to open Overview from the desktop or return to the desktop from Overview. The same actions work with keyboard activation. Miniature application icons are informational, not individual application launchers.
- Workspace Controls is enabled by default under Dock in Dock & Panel preferences. Turning it off hides workspace tiles, the separator, and **+** in both docks without changing GNOME's workspaces.
- With dynamic workspaces, **+ New Workspace** represents GNOME's trailing empty workspace, without a duplicate tile. With only one regular workspace, only **+** is shown while it is empty; opening an app window reveals its workspace tile alongside **+**, and closing the last window hides it again. With two or more regular workspaces, all workspace tiles appear. The plus switches to the trailing workspace, or toggles Overview if already active. In fixed-workspace mode all configured workspaces appear as ordinary tiles and **+** is omitted. Panthea never changes the workspace mode or configured count. Sticky windows appear wherever GNOME places them; skip-taskbar windows and desktop/dock surfaces are excluded.
- Workspace tiles shrink with the dock. When the minimum icon size cannot fit all workspaces, the workspace section scrolls horizontally using the wheel or touchpad, and keeps the active or keyboard-focused workspace visible. Workspace tiles do not accept window/application drops or support workspace reordering. The existing application dock and native Overview workspace controls remain unchanged.
- Show Apps Button in Dock & Panel preferences shows or hides the dock's native button and reclaims its width. It is enabled by default. GNOME's shortcuts and other access to Show Apps remain unchanged.
- Window Count Indicators is enabled by default in Dock & Panel preferences. Both the desktop dock and Overview's bottom dock show one dot per window on the current workspace, capped at four. Counts include minimized windows and windows on other monitors, excluding skip-taskbar windows. Apps with a window on the current workspace have 5px icon-colored dots, or white dots for monochrome icons; apps running only elsewhere have one fully opaque 4px neutral-gray (#888888) dot. A fixed 5px row keeps both sizes bottom-aligned, with 2px spacing and no shadow. Minimized and sticky windows follow GNOME's workspace membership, and the cue indicates workspace presence, not keyboard focus. Unavailable icon colors fall back to the native indicator color. Turning it off restores the single running dot in both docks. Overview's application-grid tiles keep GNOME's native single dot.
- Panel Translucency uses the wallpaper-selected appearance by default. Calm wallpapers use a fully transparent panel with light or dark controls. Busy wallpapers use white at 50% opacity with dark controls in light appearance, or black at 40% opacity with light controls in dark appearance. A non-minimized normal window on the primary monitor's active workspace that is maximized vertically, horizontally, or both, or is fullscreen, replaces only a fully transparent panel background with the dock's dark translucent background. Existing light or dark translucent panel backgrounds remain unchanged. When no window qualifies, the wallpaper-selected appearance returns. Native panel transitions animate the change. Fullscreen styling never reveals the panel or dock or changes window geometry. Overview retains GNOME's transparent panel and light controls, without changing the dock background.
- Wallpaper analysis reads a downscaled image asynchronously on wallpaper, appearance, or monitor changes, not by capturing the screen or polling. It accounts for zoom, scaled, stretched, and spanned placement, background colors, and gradients. Unsupported placements, XML slideshows, and unreadable images use the light or dark translucent fallback for the system appearance. Contrast and sharpness follow Wingpanel's approach, but downsampling makes this an approximation rather than a pixel-identical reproduction.
- Panel and dock backgrounds derive from the same wallpaper-selected state and share their color and opacity definitions. When the wallpaper selects a translucent panel, the dock uses that same light or dark background regardless of window state. When the wallpaper selects a transparent panel, the dock uses black at 40% opacity instead. Overview keeps the panel transparent without changing the dock background. Controls on each surface follow its foreground contrast. Blur is disabled on both because GNOME's native background effect does not mask the dock's rounded corners cleanly. Turning Panel Translucency off restores theme-defined panel and dock styling. The existing `automatic-translucency` settings key is unchanged.

GNOME handles the lock screen. Panthea is enabled only for the normal user session, not the login screen or unlock dialog.

### Preferences and visibility

Preferences use GTK4 and Libadwaita. The pages are Applications, Dock & Panel, and Visibility. Visibility groups dropdown controls under Quick Settings, its panel status icons under Quick Settings Indicators, and all other panel elements under Top Panel. Search is available in the preferences window.

Visibility settings hide interface elements without stopping services or changing power profiles, radios, or Night Light. Restoring a control uses GNOME's current hardware and service availability. Unsupported hardware controls remain hidden. All visibility settings default to shown.

Hiding the whole Quick Settings button removes mouse access to that menu. Hiding screen-sharing or recording indicators removes visible warnings. The preferences explain these consequences. Camera and microphone privacy indicators are not included in those settings.

## Source inventory

The Just Perfection inventory was checked against installed version 37 and the GitHub mirror at commit `a46f18957422210411f5675e462c73d47e79266e`. GitLab access was blocked, so equivalence to GitLab HEAD was not independently verified.

### Visibility options and source

| Just Perfection key | Panthea setting | GNOME target |
| --- | --- | --- |
| `quick-settings` | Quick Settings button (Top Panel) | Whole native menu button |
| `quick-settings-dark-mode` | Dark Style tile (Quick Settings) | Dark Style tile |
| `quick-settings-night-light` | Night Light tile (Quick Settings) | Night Light tile, when supported |
| `quick-settings-do-not-disturb` | Do Not Disturb tile (Quick Settings) | Do Not Disturb tile, available since GNOME 49 |
| `quick-settings-backlight` | Keyboard Backlight tile (Quick Settings) | Keyboard brightness tile, not the display brightness slider |
| `quick-settings-airplane-mode` | Airplane Mode tile (Quick Settings) | Airplane Mode tile, subject to radio availability |

Just Perfection does not provide a Power Mode tile visibility option. Panthea includes it separately. Just Perfection's `power-icon` controls the panel's power icon, not Power Mode.

### Top panel controls

Panthea includes Just Perfection's relevant Activities, clock/calendar, notification dot, keyboard layout, accessibility, power icon, Quick Settings button, screen-sharing indicator, and screen-recording indicator controls. It adds independent network, Bluetooth, audio-output, Power Mode, and Night Light indicators.

The power-icon setting hides the icon only. Battery percentage continues to follow GNOME's existing setting. The notification-dot setting also hides GNOME's balancing spacer. Whole-panel hiding, panel-in-Overview modes, repositioning, sizing, and unrelated Just Perfection features are not included.

## Code and maintenance

| Component | Responsibility |
| --- | --- |
| `extension.js` | Lifecycle, live feature switches, panel registration, overlap checks |
| `lib/dock.js` | Extension-owned native Dash, bounded icon sizing, bottom geometry, struts |
| `lib/dockTransition.js` | Progress-driven opacity handoff to the native Overview Dash |
| `lib/workspaces.js`, `lib/workspaceButtons.js` | Shared event-driven workspace/window model and separate native-styled workspace controls for both docks |
| `lib/dockHiding.js` | Event-driven hiding, edge reveal, native slide transitions, stationary work-area reservation |
| `lib/windowIndicators.js`, `shared/indicators.js` | Window-count dots in both docks and cached, asynchronous icon-color analysis |
| `lib/launcher.js` | Applications popup, search results, popup sizing and keyboard integration |
| `lib/appDisplay.js` | Popup-owned native AppDisplay, shared page manager, folder-overlay placement and lifecycle |
| `lib/appSearch.js` | Popup-owned native GridSearchResults and application tiles |
| `lib/catalog.js` | Cached application metadata, native search, parental filtering |
| `lib/appearance.js`, `lib/wallpaper.js` | Wallpaper analysis, adaptive backgrounds, native Overview styling |
| `lib/panelClock.js` | Optional long panel date with native time and reversible label updates |
| `lib/shellTargets.js` | GNOME visibility actor paths |
| `lib/visibility.js` | Reversible hidden parents that preserve native actor visibility bindings |
| `prefs.js`, `shared/`, `schemas/` | Separate preferences UI, common labels/model logic, GSettings contract |

The desktop dock uses a new instance of GNOME's Dash. Moving the existing Overview Dash would couple desktop placement to Overview allocation and startup animations. A fully independent dock would duplicate favorites, drag-and-drop, application menus, and window behavior. The small native subclass bounds icon size and clears completed drag-monitor references. Overview retains its original Dash and native allocation and stacking, so window captions remain above it. Both dashes share styling, the actual icon size, and Show Apps visibility. Desktop sizing respects Overview's height limit as well as the available width. Shared sizing is applied after native redisplay finishes, before redraw, so GNOME's resize animation cannot accumulate texture shrinking. Entry and exit use a short opacity handoff through the middle of Overview's state adjustment, without extra animation timers or geometry transforms. The desktop dock is hidden when faded out and blocks its children's input while Overview is visible. The two rows never fade over each other. Native child opacities are restored on disable, while Shell's login animation and window-drag opacity remain untouched. Panthea does not replace existing Shell methods or prototypes.

The launcher uses an extension-owned GNOME `AppDisplay` for the unfiltered grid and `GridSearchResults` for application search. It reuses native `AppGrid`, `AppIcon`, folder views, dialogs, pagination, and drag-and-drop behavior. Search inherits Overview's tile styling and row layout, separate from the normal grid's compact styling. Overview's existing display is not moved or replaced. Opening the menu does not save or reset the layout. A popup-only position map splits native pages to fit its 15-item capacity. Intentional layout edits save the flattened order through GNOME's shared page manager, packed to Overview's capacity rather than the popup's. Popup-only gutters reserve the arrow targets rather than Overview's percentage-based page previews, leaving more space between tiles.

GLib, Gio, GObject, GTK4, Libadwaita, and GSettings provide the platform APIs. Shell, St, Clutter, Mutter, and Shell JavaScript UI classes depend on the GNOME version and do not form a stable extension ABI. Private integrations include Dash internals, Overview Dash visibility/height, panel containers, Quick Settings actor paths and grid metadata, and application menus. The popup display initializes GNOME's base app view with owned signal connections and shares Overview's page manager. Its grid uses popup-only dimensions, while native folder dialogs move to the visible UI group. The adapter handles native folder-drag placeholders and clears page-switch timers when a folder unmaps during a drag. Closing during a drag completes native drag cancellation before unmapping. These integrations require review against each GNOME release.

Application catalog work yields after a three-millisecond budget per idle dispatch. Search uses GNOME's cached native search and reuses result actors without rebuilding unchanged queries. Its actor cache is bounded by the application catalog. The native grid retains its own icons and pages. Updates are triggered by settings, applications, favorites, themes, monitors, workspaces, and window state, not polling. Native animations and reduced-animation behavior remain in GNOME's control.

Essential actors and styles are created during `enable()`. Catalog preparation runs in bounded idle work. There are no arbitrary startup delays. GNOME controls when extensions load, so Panthea cannot guarantee that the unmodified desktop is never drawn before `enable()`. A loading message is available if the launcher opens before application metadata or parental controls are ready. Real-login startup recording is still required.

## Acceptance checks

Automated checks cover syntax, schema validation, settings inventory, native Shell activation, launcher search and navigation, layout synchronization, visibility restoration, dock sizing, and enable/disable cycles. The desktop test also exercises application menus, favorites, maximization, fullscreen, workspaces, appearance changes, and preferences. Consult the actual test output rather than treating this list as a claim that every check passed.

Before normal use, finish these real-desktop checks:

- Record a fresh login and look for unmodified-panel flashes, incorrect dock size, or temporary work-area changes.
- Check first and repeated menu openings, rapid search, context menus, folders, and keyboard-only operation.
- Test native favorite reordering and multiple windows, including windows on different workspaces.
- Toggle visibility while menus are open and while hardware availability changes.
- Change primary monitors, connect/disconnect displays, and test fractional scaling and mixed-DPI displays.
- Check maximization, tiling, fullscreen video/games, workspace transitions, light/dark appearance, larger text, and reduced animations.
- Compare idle and active CPU, memory, and frame timings with Panthea disabled and enabled under the same workload. Nested-session samples are diagnostic, not a real-session performance guarantee.
- Disable and re-enable Panthea, including while the launcher or an application menu is open. Confirm the native desktop returns without stale actors or errors.

## References and license

- [GNOME extension development](https://gjs.guide/extensions/development/creating.html), [best practices](https://gjs.guide/extensions/review-guidelines/best-practices.html), and [compatibility guidance](https://gjs.guide/extensions/overview/updates-and-breakage.html).
- [GNOME Shell 50.6](https://github.com/GNOME/gnome-shell/tree/50.6), including Dash, application menus, panel, Quick Settings, and the native test tool.
- [Just Perfection source](https://github.com/jrahmatzadeh/just-perfection/tree/a46f18957422210411f5675e462c73d47e79266e/src) for the visibility inventory.
- [Elementary Applications Menu](https://github.com/elementary/applications-menu), [Wingpanel](https://github.com/elementary/wingpanel), [Gala](https://github.com/elementary/gala), [Settings](https://github.com/elementary/settings), and [Granite](https://github.com/elementary/granite) as behavior and layout references, not dependencies.
- [Wingpanel background states](https://github.com/elementary/wingpanel/blob/main/wingpanel-interface/BackgroundManager.vala), [panel styling](https://github.com/elementary/wingpanel/blob/main/data/styles/Application.css), and [elementary Dock styling](https://github.com/elementary/dock/blob/main/data/Application.css) inform the adaptive appearance. Panthea uses GNOME APIs rather than Pantheon's compositor protocol or texture readback.
- [Bottom Dash Panel](https://github.com/fthx/bottom-dash-panel) and [Dash to Dock](https://github.com/micheleg/dash-to-dock) as dock integration references. Panthea does not adopt their startup delays, full-extension restarts for settings, or larger compatibility layers.

Panthea is GPL-3.0-or-later. See `LICENSE` for the complete GPL version 3 text. Native GNOME modules retain their upstream licenses. No Pantheon assets, widgets, or code are bundled.
