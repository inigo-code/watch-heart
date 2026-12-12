// app.json holds the whole config; this only adds Firebase for push (likes and comments arriving at once, see
// supabase/SETUP.md section 6). The file is kept out of the public repo (.gitignore), so it comes from:
//   * the EAS environment variable GOOGLE_SERVICES_JSON (a secret file variable in preview and production), on
//     EAS's build servers, which only get what git tracks; or
//   * google-services.json in this folder, for local builds and `expo config`.
// A build with neither still works, with the background check instead of push.
const fs = require('node:fs');
const path = require('node:path');

const LOCAL = './google-services.json';

module.exports = ({ config }) => {
  const file = process.env.GOOGLE_SERVICES_JSON || (fs.existsSync(path.join(__dirname, LOCAL)) ? LOCAL : null);
  if (!file) return config;
  return { ...config, android: { ...config.android, googleServicesFile: file } };
};
