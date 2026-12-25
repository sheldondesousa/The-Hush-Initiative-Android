// react-native-litert-lm 0.9.0 ships LiteRT-LM 0.19.1, but the Gemma 4 E2B model needs
// 0.20.0 or newer. Raise the version in the installed package (native build and JS check).
// Remove this once a release of the library ships a new enough engine.
const fs = require('fs');
const path = require('path');

const FROM = '0.19.1';
const TO = '0.20.1';
const root = path.join(__dirname, '..', 'node_modules', 'react-native-litert-lm');

const manifestPath = path.join(root, 'package.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
if (![FROM, TO].includes(manifest.litertLm.androidMavenVersion)) {
  throw new Error('react-native-litert-lm changed: review scripts/patch-litert.js.');
}
manifest.litertLm.androidMavenVersion = TO;
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

const versionPath = path.join(root, 'src', 'core', 'version.ts');
const source = fs.readFileSync(versionPath, 'utf8');
fs.writeFileSync(versionPath, source.replace(`LITERT_LM_VERSION = "${FROM}"`, `LITERT_LM_VERSION = "${TO}"`));
