const inv = require('./inventory');
const { createPet } = require('./pet');

const MAX_INHERITANCE_BONUS = 5;

function awaken(player, pet) {
  if (pet.status !== 'sleeping') return { success: false, message: '它没在沉睡' };
  if (!inv.consume(player, 'medicines', 'awaken_potion')) return { success: false, message: '没有唤醒药水' };
  pet.status = 'alive';
  pet.sleepingSince = null;
  pet.stats.health = 50;
  pet.stats.hunger = 50;
  pet.stats.energy = 50;
  return { success: true, message: '它醒了过来' };
}

const MEMENTO_POOL = [
  '一缕呼吸过的空气', '它最爱的角落的影子', '一片它曾经踩过的叶子',
  '它最后看到的颜色', '它叫过的最后一声'
];

function seal(player, pet, { now }) {
  if (pet.status === 'sealed') return { success: false, message: '它已经被封存了' };

  const card = {
    petId: pet.id,
    name: pet.name,
    personality: pet.personality,
    finalStage: pet.stage,
    branch: pet.branch,
    maxLevel: pet.level,
    birthAt: pet.birthAt,
    sealedAt: now,
    achievements: (pet.achievements || []).slice()
  };
  player.archive.push(card);

  const memento = MEMENTO_POOL[Math.floor(Math.random() * MEMENTO_POOL.length)];
  inv.addMemento(player, { name: memento, from: pet.name, sealedAt: now });

  player.inheritance.bonusLevel = Math.min(MAX_INHERITANCE_BONUS, (player.inheritance.bonusLevel || 0) + 1);
  player.flags.has_experienced_sleep = true;

  pet.status = 'sealed';
  return { success: true, message: '它被永远封存了' };
}

function createSuccessor(player, now, name = '新蛋') {
  const bonus = player.inheritance.bonusLevel || 0;
  return createPet({ now, name, inheritedBonus: bonus });
}

module.exports = { awaken, seal, createSuccessor, MAX_INHERITANCE_BONUS };
