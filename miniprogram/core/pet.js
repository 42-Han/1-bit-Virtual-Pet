const PET_VERSION = 1;

const PERSONALITIES = ['贪吃', '嗜睡', '暴躁', '温和', '好奇', '胆小', '神秘', '友好'];

function pickPersonality() {
  return PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)];
}

function createPet({ now, name = '无名', inheritedBonus = 0 }) {
  const bonus = Math.min(5, Math.max(0, inheritedBonus));
  return {
    version: PET_VERSION,
    id: `pet_${now}_${Math.floor(Math.random() * 1e6)}`,
    name,
    birthAt: now,
    lastUpdate: now,

    stage: 'egg',
    branch: null,
    personality: pickPersonality(),

    level: 1 + bonus,
    exp: 0,

    stats: { hunger: 80, energy: 80, health: 100 },
    cleanliness: 100,

    preferenceVector: { feast: 0, symbiosis: 0, mutation: 0 },

    status: 'alive',
    sleepingSince: null,

    buffs: [],
    diseases: [],
    achievements: [],

    // 蛋阶段的暖蛋次数（孵化条件：5 次）
    eggTaps: 0
  };
}

module.exports = { createPet, PET_VERSION, PERSONALITIES };
