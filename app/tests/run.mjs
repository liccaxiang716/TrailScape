import { mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

mkdirSync('.qa', {recursive:true});
for (const file of ['backend.test.mjs','pages-account.test.mjs','worlds.test.mjs','photo-worlds.cjs','panorama-frame.cjs','terrain-registration.mjs','custom-walks.cjs','library-miniatures.cjs','platform-client.mjs','pages-session.mjs','platform-app.test.mjs','practice-app.cjs','location-boundaries.cjs','location-lifecycle.cjs','geographic-map.cjs','field-layer.cjs','map-experience.cjs','encounter-links.cjs','simulated-on-trail.cjs','field-guide.cjs','worker.test.mjs','readability.cjs']) {
  const result = spawnSync(process.execPath, ['tests/' + file], {stdio:'inherit', timeout:60000});
  if (result.status !== 0) {
    if (result.error) console.error(result.error.message);
    process.exit(result.status || 1);
  }
}

const data = spawnSync("python3", ["scripts/build-field-data.py", "--check"], {stdio:"inherit",timeout:30000});
if(data.status !== 0) process.exit(data.status || 1);
