const STEPS = [
  {
    id: 'world',
    title: '城市边缘',
    text: '旧物堆里，总会有还没睡着的东西。',
    hint: '按 B 继续'
  },
  {
    id: 'found',
    title: 'AMBER',
    text: '你捡到一台小终端。外壳很旧，屏幕却还亮。',
    hint: '按 B 继续'
  },
  {
    id: 'boot',
    title: '屏幕亮起',
    text: '它没有说明书，只在角落闪着一个小小的心跳。',
    hint: '按 B 继续'
  },
  {
    id: 'egg',
    title: '里面有一颗蛋',
    text: '轻轻按下 B，让它知道你在这里。',
    hint: '按 B 暖蛋'
  },
  {
    id: 'feed',
    title: '它醒了',
    text: '刚出生的小家伙有点饿。先给它一点口粮。',
    hint: '按 B 喂食'
  },
  {
    id: 'pet',
    title: '它看着你',
    text: '它还不太懂这个世界，但已经认得你的手。',
    hint: '按 B 摸摸'
  },
  {
    id: 'explore',
    title: '第一件事',
    text: '照顾它，观察它。等它有力气了，就去窗台外看看。',
    hint: '按 B 开始'
  }
];

function ensureOnboarding(player) {
  if (!player.flags) player.flags = {};
  if (player.flags.onboardingDone) return;
  if (typeof player.flags.onboardingStep !== 'number') player.flags.onboardingStep = 0;
}

function isDone(player) {
  return !!(player.flags && player.flags.onboardingDone);
}

function currentStep(player) {
  ensureOnboarding(player);
  return STEPS[Math.min(player.flags.onboardingStep || 0, STEPS.length - 1)];
}

function advance(player) {
  ensureOnboarding(player);
  player.flags.onboardingStep += 1;
  if (player.flags.onboardingStep >= STEPS.length) {
    player.flags.onboardingDone = true;
    player.flags.onboardingStep = STEPS.length;
  }
  return currentStep(player);
}

function complete(player) {
  ensureOnboarding(player);
  player.flags.onboardingDone = true;
  player.flags.onboardingStep = STEPS.length;
}

module.exports = { STEPS, ensureOnboarding, isDone, currentStep, advance, complete };
