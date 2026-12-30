import assert from 'node:assert/strict';

export const APP_ID = 'dev.fabesa.maletalista';
// Keep the release series above every existing v1 debug APK. GitHub Actions
// increments run_number for each new run of the dedicated release workflow;
// reruns intentionally retain the original version and commit.
const RELEASE_BASE = 1000;
const MAX_VERSION_CODE = 2_100_000_000;

export function buildVersion(runNumber) {
  if (runNumber === undefined) return { code: 1, name: '1.0.0-debug' };
  assert.match(runNumber, /^[1-9]\d*$/, 'Invalid release workflow run number');
  const run = Number(runNumber);
  assert.ok(Number.isSafeInteger(run) && run <= MAX_VERSION_CODE - RELEASE_BASE,
    'Release versionCode is outside Android limits');
  return { code: RELEASE_BASE + run, name: '1.0.' + run };
}

export function setBuildVersion(gradle, version) {
  const appId = /^[\t ]*applicationId[\t ]+"dev\.fabesa\.maletalista"[\t ]*$/gm;
  assert.equal([...gradle.matchAll(appId)].length, 1, 'Unexpected Android applicationId; do not change it for an update');
  const code = /^([\t ]*versionCode[\t ]+)\d+[\t ]*$/gm;
  const name = /^([\t ]*versionName[\t ]+)"[^"\r\n]+"[\t ]*$/gm;
  assert.equal([...gradle.matchAll(code)].length, 1, 'Unexpected Gradle versionCode');
  assert.equal([...gradle.matchAll(name)].length, 1, 'Unexpected Gradle versionName');
  return gradle.replace(code, (_, prefix) => prefix + version.code)
    .replace(name, (_, prefix) => prefix + '"' + version.name + '"');
}
