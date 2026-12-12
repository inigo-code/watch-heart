// app.json holds the whole config; this only adds Firebase for push (likes and comments arriving at once, see
// supabase/SETUP.md section 6) when google-services.json is in this folder. It is kept out of the public repo
// (.gitignore), so a build made without it still works, with the background check instead of push.
const fs = require('node:fs');
const path = require('node:path');

const FIREBASE = './google-services.json';

module.exports = ({ config }) => {
  if (!fs.existsSync(path.join(__dirname, FIREBASE))) return config;
  return { ...config, android: { ...config.android, googleServicesFile: FIREBASE } };
};
