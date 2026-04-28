const DIALOG = require('../data/dialog');

function pickDialog(scene, personality) {
  const sceneDict = DIALOG[scene];
  if (!sceneDict) return '';

  let pool = sceneDict[personality];
  if (!pool || pool.length === 0) pool = sceneDict['any'];
  if (!pool || pool.length === 0) {
    for (const k of Object.keys(sceneDict)) {
      if (sceneDict[k] && sceneDict[k].length > 0) { pool = sceneDict[k]; break; }
    }
  }
  if (!pool || pool.length === 0) return '';

  return pool[Math.floor(Math.random() * pool.length)];
}

module.exports = { pickDialog };
