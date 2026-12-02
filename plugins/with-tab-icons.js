// Copies the generated Android tab-icon vector drawables (assets/tab-icons/android,
// written by tools/generate-tab-icons.mjs) into the native res/drawable folder at
// prebuild, so native tabs can name them with `drawable`. iOS uses the PNGs through
// `require`, which needs no native change.
const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

const SOURCE = path.join('assets', 'tab-icons', 'android');

/** Copies every drawable into <platformProjectRoot>/app/src/main/res/drawable; returns the file names. */
function copyTabIcons(projectRoot, platformProjectRoot) {
  const from = path.join(projectRoot, SOURCE);
  const to = path.join(platformProjectRoot, 'app', 'src', 'main', 'res', 'drawable');
  fs.mkdirSync(to, { recursive: true });
  const files = fs.readdirSync(from).filter((name) => name.endsWith('.xml'));
  for (const file of files) fs.copyFileSync(path.join(from, file), path.join(to, file));
  return files;
}

function withTabIcons(config) {
  return withDangerousMod(config, [
    'android',
    (mod) => {
      copyTabIcons(mod.modRequest.projectRoot, mod.modRequest.platformProjectRoot);
      return mod;
    },
  ]);
}

module.exports = withTabIcons;
module.exports.copyTabIcons = copyTabIcons;
