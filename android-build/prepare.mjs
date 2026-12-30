import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { APP_ID, buildVersion, setBuildVersion } from './versioning.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const www = join(here, 'www');
const android = join(here, 'android');
const nativePublic = join(android, 'app', 'src', 'main', 'assets', 'public');
const apk = join(android, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
// Only runtime files are copied, never the entire checkout or local data.
const assets = ['index.html', 'app.mjs', 'backup.mjs', 'text-export.mjs', 'language.mjs', 'rules.mjs', 'templates.mjs',
  'style.css', 'language-switch.css', 'templates.css', 'manifest.webmanifest',
  'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'maskable-512.png'];

function run(command, args, cwd=here) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(command + ' exited with ' + result.status);
}
function stage() {
  rmSync(www, { recursive: true, force: true });
  mkdirSync(www, { recursive: true });
  for (const file of assets) copyFileSync(join(root, file), join(www, file));
  const cfg = JSON.parse(readFileSync(join(here, 'capacitor.config.json'), 'utf8'));
  assert.equal(cfg.appId, APP_ID, 'The installed application ID cannot change');
  assert.equal(cfg.webDir, 'www');
  assert.ok(!cfg.server?.url, 'The APK must start from packaged assets, not a remote server');
  console.log('Staged ' + assets.length + ' local runtime files');
}
function icon() {
  const res = join(android, 'app', 'src', 'main', 'res', 'drawable-nodpi');
  mkdirSync(res, {recursive:true});
  copyFileSync(join(www, 'icon-512.png'), join(res, 'maleta_lista_icon.png'));
  const path = join(android, 'app', 'src', 'main', 'AndroidManifest.xml');
  let manifest = readFileSync(path, 'utf8');
  for (const name of ['icon', 'roundIcon']) {
    const attr = new RegExp('android:' + name + '="[^"]+"');
    assert.match(manifest, attr);
    manifest = manifest.replace(attr, 'android:' + name + '="@drawable/maleta_lista_icon"');
  }
  writeFileSync(path, manifest);
}
const flag = process.argv[2];
assert.ok(flag === undefined || flag === '--stage' || flag === '--build');
const releaseRun = process.env.MALETA_LISTA_RELEASE_RUN_NUMBER;
assert.ok(releaseRun === undefined || flag === undefined, 'Release versions must be prepared separately from debug builds');
const version = buildVersion(releaseRun);
stage();
if (flag !== '--stage') {
  const cap = join(here, 'node_modules', '@capacitor', 'cli', 'bin', 'capacitor');
  if (!existsSync(android)) run(process.execPath, [cap, 'add', 'android']);
  run(process.execPath, [cap, 'sync', 'android']);
  icon();
  const gradlePath = join(android, 'app', 'build.gradle');
  writeFileSync(gradlePath, setBuildVersion(readFileSync(gradlePath, 'utf8'), version));
  console.log('Android version ' + version.name + ' (code ' + version.code + ')');
  for (const file of assets) assert.deepEqual(readFileSync(join(nativePublic, file)), readFileSync(join(www, file)), file);
  console.log('All runtime files copied into the native application.');
  if (flag === '--build') {
    if (process.platform === 'win32') run('cmd.exe', ['/d', '/c', 'gradlew.bat', 'assembleDebug'], android);
    else run('bash', ['gradlew', 'assembleDebug'], android);
    assert.ok(existsSync(apk), 'APK not found');
    console.log('APK: ' + apk);
  }
}
