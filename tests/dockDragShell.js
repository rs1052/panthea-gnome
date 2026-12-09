// SPDX-License-Identifier: GPL-3.0-or-later
// Run only through the isolated gnome-shell-test-tool session.
import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import Shell from 'gi://Shell';
import * as DND from 'resource:///org/gnome/shell/ui/dnd.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as Scripting from 'resource:///org/gnome/shell/ui/scripting.js';

export {init} from './shell.js';
export const METRICS = {};

function assert(value, message) {
    if (!value)
        throw new Error(`Panthea dock drag: ${message}`);
    print(`PASS: ${message}`);
}

async function settle() {
    // Keep the native helper alive until the window-backed rejection check.
    await Scripting.waitTestWindows();
    await Scripting.sleep(350);
    await Scripting.waitLeisure();
}

function point(actor, fraction = 0.5) {
    const [x, y] = actor.get_transformed_position();
    const [width, height] = actor.get_transformed_size();
    return [x + width * fraction, y + height / 2];
}

function icons(dash) {
    return dash._box.get_children().filter(item => !item.animatingOut)
        .map(item => item.child).filter(icon => icon?.app);
}

export async function run() {
    await Scripting.disableHelperAutoExit();
    Main.overview.hide();
    await settle();
    const extension = Main.extensionManager.lookup('panthea@local');
    const {_dock: dock, _launcher: launcher, _settings: settings} = extension.stateObj;
    const display = launcher._nativeDisplay;
    const nativeDisplay = Main.overview._overview.controls.appDisplay;
    const folders = new Gio.Settings({schema_id: 'org.gnome.desktop.app-folders'});
    const favorites = global.settings.get_value('favorite-apps');
    const layout = global.settings.get_value('app-picker-layout');
    const folderIds = folders.get_strv('folder-children');
    const hideMode = settings.get_string('dock-hide-mode');
    const seat = global.stage.context.get_backend().get_default_seat();
    const pointer = seat.create_virtual_device(Clutter.InputDeviceType.POINTER_DEVICE);
    const keyboard = seat.create_virtual_device(Clutter.InputDeviceType.KEYBOARD_DEVICE);
    const monitorCount = DND.dragMonitors.length;
    const modalCount = Main.modalCount;
    const ids = Shell.AppSystem.get_default().get_installed()
        .filter(app => app.should_show()).map(app => app.get_id());
    let expected = ids.slice(0, 3);
    let pressed = false;
    const checkFavorites = message => {
        const actual = global.settings.get_strv('favorite-apps');
        assert(actual.join(',') === expected.join(','),
            `${message} (${actual.join(',')})`);
    };
    const checkCleanup = () => {
        assert(DND.dragMonitors.length === monitorCount, 'drag releases all native monitors');
        assert(Main.modalCount === modalCount, 'drag releases all input grabs');
    };
    const release = async () => {
        if (pressed)
            pointer.notify_button(GLib.get_monotonic_time(), Clutter.BUTTON_PRIMARY, Clutter.ButtonState.RELEASED);
        pressed = false;
        await settle();
    };
    const pressEscape = async () => {
        keyboard.notify_keyval(GLib.get_monotonic_time(), Clutter.KEY_Escape, Clutter.KeyState.PRESSED);
        keyboard.notify_keyval(GLib.get_monotonic_time(), Clutter.KEY_Escape, Clutter.KeyState.RELEASED);
        await settle();
    };
    const startDrag = async source => {
        assert(source?.mapped, 'drag source is mapped');
        const [x, y] = point(source);
        pointer.notify_absolute_motion(GLib.get_monotonic_time(), x, y);
        await Scripting.sleep(250);
        assert(source.contains(global.stage.get_actor_at_pos(Clutter.PickMode.REACTIVE, x, y)),
            'drag source receives pointer input');
        pointer.notify_button(GLib.get_monotonic_time(), Clutter.BUTTON_PRIMARY, Clutter.ButtonState.PRESSED);
        pressed = true;
        await Scripting.sleep(50);
        for (let step = 1; step <= 5; step++) {
            pointer.notify_absolute_motion(GLib.get_monotonic_time(), x + step * 4, y - step * 2);
            await Scripting.sleep(40);
        }
        await settle();
        assert(source._dragging, 'pointer starts native application drag');
    };
    const moveTo = async (actor, fraction = 0.1) => {
        const [x, y] = point(actor, fraction);
        pointer.notify_absolute_motion(GLib.get_monotonic_time(), x, y);
        // Native folder overlays dismiss after dwelling outside the folder.
        await Scripting.sleep(850);
        pointer.notify_absolute_motion(GLib.get_monotonic_time(), x + 1, y);
        await Scripting.sleep(40);
        pointer.notify_absolute_motion(GLib.get_monotonic_time(), x, y);
        await settle();
    };
    const dragTo = async (source, target, fraction) => {
        await startDrag(source);
        await moveTo(target, fraction);
        await release();
    };
    const showLauncher = async () => {
        launcher.menu.open();
        await settle();
    };
    const closeLauncher = async () => {
        launcher.menu.close();
        await settle();
        checkCleanup();
    };
    try {
        assert(ids.length >= 8, 'fixture provides applications for native pinning');
        settings.set_string('dock-hide-mode', 'never');
        folders.set_strv('folder-children', []);
        // Native Dash assumes a single favorite moves per redisplay. Clear the
        // startup favorites before installing a different multi-app fixture.
        global.settings.set_strv('favorite-apps', []);
        await settle();
        global.settings.set_strv('favorite-apps', expected);
        await settle();
        assert(icons(dock.dash).map(icon => icon.app.get_id()).join(',') === expected.join(','),
            'desktop dock loads the favorite fixture in order');
        const [x, y] = point(icons(dock.dash)[0]);
        assert(dock.dash._box.contains(global.stage.get_actor_at_pos(Clutter.PickMode.ALL, x, y)),
            'native drop picking reaches the dock instead of the invisible strut');

        await dragTo(icons(dock.dash)[2], icons(dock.dash)[0]);
        expected = [expected[2], ...expected.slice(0, 2)];
        checkFavorites('desktop pointer drag reorders favorites');
        checkCleanup();

        await startDrag(icons(dock.dash)[0]);
        await moveTo(icons(dock.dash).at(-1), 0.9);
        await pressEscape();
        await release();
        checkFavorites('Escape preserves favorite order');
        checkCleanup();

        await startDrag(icons(dock.dash)[0]);
        pointer.notify_absolute_motion(GLib.get_monotonic_time(), 100, 100);
        await settle();
        await release();
        checkFavorites('dropping outside the dock preserves favorites');
        checkCleanup();

        await dragTo(icons(dock.dash)[0], dock.dash.showAppsButton, 0.5);
        expected.shift();
        checkFavorites('native Show Apps drop unpins a favorite');
        checkCleanup();

        await showLauncher();
        let source = display._grid.getItemsAtPage(0).find(item => item.app);
        let id = source.id;
        await dragTo(source, icons(dock.dash)[0]);
        expected.unshift(id);
        checkFavorites('Applications grid drag pins at the requested position');
        await closeLauncher();

        await showLauncher();
        const searchApp = launcher.catalog.entries.find(entry => !expected.includes(entry.id));
        launcher._search.set_text(searchApp.name);
        await settle();
        await launcher._searchUpdate;
        source = launcher._results._grid.get_children()
            .find(icon => !expected.includes(icon.app.get_id()));
        id = source?.app.get_id();
        await dragTo(source, icons(dock.dash)[0]);
        expected.unshift(id);
        checkFavorites('Applications search drag pins an application');
        await closeLauncher();

        await showLauncher();
        const members = display._grid.getItemsAtPage(0).filter(item => item.app).slice(0, 2)
            .map(item => item.id);
        display.createFolder(members);
        await settle();
        const folder = display._folderIcons.find(item => members.every(member => item.getAppIds().includes(member)));
        folder.open();
        await settle();
        source = folder.view.getAllItems()[0];
        id = source.id;
        await startDrag(source);
        // On a 720px monitor the native folder reaches the bottom edge. Leave
        // it through the side first so its normal dismissal exposes the dock.
        await moveTo(display, 0.05);
        await moveTo(icons(dock.dash)[0]);
        await release();
        expected.unshift(id);
        checkFavorites('Applications folder drag pins an application');
        await closeLauncher();

        expected = [];
        global.settings.set_strv('favorite-apps', expected);
        await settle();
        assert(icons(dock.dash).length === 0, 'empty dock fixture has no application icons');
        await showLauncher();
        source = display._grid.getItemsAtPage(0).find(item => item.app);
        id = source.id;
        await startDrag(source);
        await moveTo(dock.dash._box, 0.5);
        await release();
        expected.push(id);
        checkFavorites('Applications drag pins into an empty dock');
        await closeLauncher();

        Main.overview.showApps();
        await settle();
        const nativePoint = point(icons(dock.nativeDash)[0]);
        assert(dock.nativeDash._box.contains(global.stage.get_actor_at_pos(Clutter.PickMode.ALL, ...nativePoint)),
            'hidden desktop dock does not cover native Overview drop targets');
        source = nativeDisplay._grid.getItemsAtPage(0).find(item => item.app);
        id = source.id;
        await dragTo(source, icons(dock.nativeDash)[0]);
        expected.unshift(id);
        checkFavorites('Overview grid drag uses the native Dash');
        await dragTo(icons(dock.nativeDash)[1], icons(dock.nativeDash)[0]);
        expected.reverse();
        checkFavorites('Overview pointer drag reorders the same favorites');
        Main.overview.hide();
        await settle();
        assert(icons(dock.dash).map(icon => icon.app.get_id()).join(',') === expected.join(','),
            'desktop dock reflects favorite changes from Overview');
        checkCleanup();

        settings.set_string('dock-hide-mode', 'unused');
        pointer.notify_absolute_motion(GLib.get_monotonic_time(), 100, 100);
        await Scripting.sleep(600);
        assert(dock._hiding.hidden, 'automatic dock starts hidden');
        await showLauncher();
        source = display._grid.getItemsAtPage(0).find(item => item.app);
        id = source.id;
        await startDrag(source);
        assert(!dock._hiding.hidden, 'native application drag reveals the automatic dock');
        await moveTo(icons(dock.dash)[0]);
        await release();
        expected.unshift(id);
        checkFavorites('drag pins into an automatically revealed dock');
        await closeLauncher();
        pointer.notify_absolute_motion(GLib.get_monotonic_time(), 100, 100);
        await Scripting.sleep(600);
        assert(dock._hiding.hidden, 'automatic hiding resumes after dragging');

        settings.set_string('dock-hide-mode', 'never');
        await settle();
        await Scripting.createTestWindow({width: 300, height: 200});
        await Scripting.waitTestWindows();
        await settle();
        source = icons(dock.dash).find(icon => icon.app.is_window_backed());
        await dragTo(source, icons(dock.dash)[0]);
        checkFavorites('native Dash rejects pinning a window-backed application');
        checkCleanup();

        await startDrag(icons(dock.dash)[0]);
        await Main.extensionManager.disableExtension('panthea@local');
        await settle();
        checkCleanup();
        await release();
        checkFavorites('disabling during drag preserves favorites');
        checkCleanup();
        await Main.extensionManager.enableExtension('panthea@local');
        await settle();
        assert(extension.stateObj._dock, 'dock re-enables after disabling during drag');
        assert(icons(extension.stateObj._dock.dash).slice(0, expected.length)
            .map(icon => icon.app.get_id()).join(',') === expected.join(','),
        'favorite order survives disable and re-enable');
    } finally {
        if (pressed)
            pointer.notify_button(GLib.get_monotonic_time(), Clutter.BUTTON_PRIMARY, Clutter.ButtonState.RELEASED);
        pointer.notify_absolute_motion(GLib.get_monotonic_time(), 100, 100);
        extension.stateObj?._launcher?.menu.close();
        Main.overview.hide();
        // Tear down owned actors and pending sources before Shell itself exits.
        await Main.extensionManager.disableExtension('panthea@local');
        settings.set_string('dock-hide-mode', hideMode);
        global.settings.set_value('favorite-apps', favorites);
        global.settings.set_value('app-picker-layout', layout);
        folders.set_strv('folder-children', folderIds);
        await settle();
        pointer.run_dispose();
        keyboard.run_dispose();
    }
}
