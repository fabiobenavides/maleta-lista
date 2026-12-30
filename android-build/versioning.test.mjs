import assert from 'node:assert/strict';
import { APP_ID, buildVersion, setBuildVersion } from './versioning.mjs';

assert.equal(APP_ID, 'dev.fabesa.maletalista');
assert.deepEqual(buildVersion(), { code: 1, name: '1.0.0-debug' });
assert.deepEqual(buildVersion('1'), { code: 1001, name: '1.0.1' });
assert.equal(buildVersion('22').code, buildVersion('21').code + 1);
assert.equal(buildVersion('2099999000').code, 2_100_000_000);
for (const bad of ['', '0', '-1', '+1', '01', '1.1', '1e3', ' 1', '2099999001', '9007199254740992']) {
  assert.throws(() => buildVersion(bad), undefined, bad);
}
const original = `android {
    namespace "dev.fabesa.maletalista"
    defaultConfig {
        applicationId "dev.fabesa.maletalista"
        versionCode 1
        versionName "1.0"
    }
}\n`;
const release = setBuildVersion(original, buildVersion('3'));
assert.equal(release, original.replace('versionCode 1', 'versionCode 1003').replace('versionName "1.0"', 'versionName "1.0.3"'));
assert.equal(setBuildVersion(release, buildVersion('3')), release);
assert.match(setBuildVersion(release, buildVersion('4')), /versionCode 1004\n/);
assert.match(setBuildVersion(release, buildVersion()), /versionCode 1\n/);
assert.throws(() => setBuildVersion(original.replace('applicationId "dev.fabesa.maletalista"', 'applicationId "changed.id"'), buildVersion('1')));
assert.throws(() => setBuildVersion(original + 'versionCode 2\n', buildVersion('1')));
assert.throws(() => setBuildVersion(original.replace('versionName "1.0"', ''), buildVersion('1')));
console.log('Verified Android release numbering, stable application ID, and idempotent Gradle patch.');
