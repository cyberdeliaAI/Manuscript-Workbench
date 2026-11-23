// Run with Electron so these checks exercise the production renderer, HTTP API and local storage.
const { app, BrowserWindow } = require('electron');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Backend, backendCommand } = require('../../electron/backend.cjs');
const { version } = require('../../electron/package.json');

const root = path.resolve(__dirname, '../..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mwb-ui-'));
app.setPath('userData', path.join(dir, 'profile'));
const backend = new Backend(backendCommand({ sourceRoot: root, python: process.env.MANUSCRIPT_WORKBENCH_PYTHON }), {
  sourceRoot: root,
  version,
  dataDir: dir,
});
app.on('window-all-closed', () => {});
app.whenReady().then(async () => {
  let exitCode = 0;
  try {
    const { url } = await backend.start();
    const helpers = fs.readFileSync(path.join(__dirname, 'helpers.js'), 'utf8');
    for (const name of fs.readdirSync(__dirname).filter((file) => file.endsWith('.scenario.js'))) {
      const win = new BrowserWindow({ show: false, webPreferences: { partition: name, sandbox: true } });
      try {
        await win.loadURL(url);
        const scenario = fs.readFileSync(path.join(__dirname, name), 'utf8');
        await win.webContents.executeJavaScript(helpers + '\n' + scenario);
        console.log('PASS', name);
      } catch (error) {
        console.error('FAIL', name, error.message);
        exitCode = 1;
      } finally {
        win.destroy();
      }
    }
  } catch (error) {
    console.error(error);
    exitCode = 1;
  } finally {
    await backend.stop();
    app.exit(exitCode);
  }
});
app.on('quit', () => fs.rmSync(dir, { recursive: true, force: true }));
