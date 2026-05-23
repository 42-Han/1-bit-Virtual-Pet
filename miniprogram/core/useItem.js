const ITEMS = require('../data/items');
const inv = require('./inventory');
const { addBeans } = require('./currency');
const { fireItemEvent } = require('./itemEvents');

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function useItem(player, pet, itemId) {
  const meta = ITEMS[itemId];
  if (!meta) return { success: false, message: '未知物品' };

  if (pet.status === 'sleeping' || pet.status === 'sealed') {
    return { success: false, message: '它正在沉睡' };
  }
  if (pet.stage === 'egg') {
    return { success: false, message: '蛋还没孵化' };
  }

  if (meta.category === 'part') {
    return { success: false, message: '这是合成原料，去合成台用' };
  }

  const bagCategory = meta.category === 'tool' ? 'items' : 'materials';
  if (inv.count(player, bagCategory, itemId) <= 0) {
    return { success: false, message: '库存不足' };
  }

  const eff = meta.useEffect || {};

  if (meta.category === 'food_ingredient') {
    if (!inv.consume(player, 'materials', itemId)) return { success: false, message: '库存不足' };
    if (eff.hunger) pet.stats.hunger = clamp(pet.stats.hunger + eff.hunger, 0, 100);
    if (eff.cleanliness) pet.cleanliness = clamp((pet.cleanliness || 100) + eff.cleanliness, 0, 100);
    return { success: true, message: `它吃下了${meta.name}` };
  }

  if (meta.category === 'evolution_material') {
    if (!inv.consume(player, 'materials', itemId)) return { success: false, message: '库存不足' };
    if (eff.preferenceVector && eff.amount) {
      pet.preferenceVector[eff.preferenceVector] = (pet.preferenceVector[eff.preferenceVector] || 0) + eff.amount;
    }
    if (eff.hunger) pet.stats.hunger = clamp(pet.stats.hunger + eff.hunger, 0, 100);
    return { success: true, message: `它吸收了${meta.name}的能量` };
  }

  if (meta.category === 'key') {
    if (!inv.consume(player, 'materials', itemId)) return { success: false, message: '库存不足' };
    if (eff.unlockFlag) {
      if (!player.flags) player.flags = {};
      player.flags[eff.unlockFlag] = true;
      return { success: true, message: `钥匙打开了什么…（${eff.unlockFlag}）` };
    }
    return { success: true, message: '钥匙转动了，但没有反应' };
  }

  if (meta.category === 'curio') {
    if (!inv.consume(player, 'materials', itemId)) return { success: false, message: '库存不足' };
    // 加入图鉴（虽然探索回收时已加，这里再保险）
    if (player.encyclopedia && !player.encyclopedia.items.includes(itemId)) {
      player.encyclopedia.items.push(itemId);
    }
    if (eff.eventId) {
      const event = fireItemEvent(player, pet, eff.eventId);
      return { success: true, message: event.text, event };
    }
    return { success: true, message: `${meta.name} 似乎什么都没发生` };
  }

  if (meta.category === 'tool') {
    if (!inv.consume(player, 'items', itemId)) return { success: false, message: '库存不足' };
    if (eff.buffId === 'tin_toy') {
      if (!pet.buffs) pet.buffs = [];
      pet.buffs.push({ id: 'tin_toy', uses: 1 });
      return { success: true, message: '你把铁皮玩具放到它面前。下次玩耍会更尽兴' };
    }
    if (eff.eventId) {
      const event = fireItemEvent(player, pet, eff.eventId);
      return { success: true, message: event.text, event };
    }
    return { success: true, message: `${meta.name} 被轻轻启动了` };
  }

  return { success: false, message: '不知道怎么使用这个' };
}

module.exports = { useItem };
