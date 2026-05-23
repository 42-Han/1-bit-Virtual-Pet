const inv = require('./inventory');
const { addBeans } = require('./currency');

const TASKS = [
  { id: 'feed',    label: '喂食 1 次',  count: 1 },
  { id: 'pet',     label: '摸摸 1 次',  count: 1 },
  { id: 'explore', label: '探索 1 次',  count: 1 }
];

function todayStr(now = Date.now()) {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function resetPetDailyCaps(pet) {
  if (!pet) return;
  pet.daily = { feed: 0, pet: 0, play: 0 };
}

function checkAndReset(player, dateStr = todayStr(), pet = null) {
  if (!player.daily) player.daily = { dateStr: '', tasks: {}, claimed: false, rewardClaimed: false };
  if (player.daily.dateStr === dateStr) return { reset: false };
  player.daily.dateStr = dateStr;
  player.daily.tasks = {};
  player.daily.claimed = false;
  player.daily.rewardClaimed = false;
  resetPetDailyCaps(pet);
  return { reset: true };
}

function claimDailyGift(player) {
  if (player.daily.claimed) return { success: false, message: '今日礼物已领取' };
  addBeans(player, 10);
  inv.add(player, 'foods', 'basic_meal', 1);
  player.daily.claimed = true;
  return { success: true, message: '今日礼物：+10 怪豆 + 1 基础口粮' };
}

function progressTask(player, taskId) {
  if (!player.daily) player.daily = { dateStr: todayStr(), tasks: {}, claimed: false, rewardClaimed: false };
  if (!player.daily.tasks) player.daily.tasks = {};
  player.daily.tasks[taskId] = (player.daily.tasks[taskId] || 0) + 1;
}

function tryClaimReward(player) {
  if (player.daily.rewardClaimed) return { success: false, message: '今日奖励已领' };
  for (const t of TASKS) {
    if ((player.daily.tasks[t.id] || 0) < t.count) {
      return { success: false, message: '任务未全部完成' };
    }
  }
  addBeans(player, 30);
  player.daily.rewardClaimed = true;
  return { success: true, message: '完成全部今日任务：+30 怪豆' };
}

function listTasks(player) {
  return TASKS.map(t => ({
    ...t,
    progress: (player.daily.tasks && player.daily.tasks[t.id]) || 0,
    done: ((player.daily.tasks && player.daily.tasks[t.id]) || 0) >= t.count
  }));
}

module.exports = { checkAndReset, claimDailyGift, progressTask, tryClaimReward, listTasks, todayStr, TASKS, resetPetDailyCaps };
