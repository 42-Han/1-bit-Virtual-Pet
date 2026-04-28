const { tryEvolve, EGG_HATCH_TAPS } = require('../../miniprogram/core/stage');

function basePet(overrides = {}) {
  return {
    stage: 'egg',
    branch: null,
    level: 1,
    birthAt: 0,
    eggTaps: 0,
    preferenceVector: { feast: 0, symbiosis: 0, mutation: 0 },
    ...overrides
  };
}

describe('tryEvolve', () => {
  test('蛋阶段：暖蛋未满 5 次不孵化', () => {
    const pet = basePet({ eggTaps: 4 });
    const changed = tryEvolve(pet, { now: 1000 });
    expect(changed).toBe(false);
    expect(pet.stage).toBe('egg');
  });

  test('蛋阶段：暖蛋满 5 次孵化为幼体', () => {
    const pet = basePet({ eggTaps: 5 });
    const changed = tryEvolve(pet, { now: 1000 });
    expect(changed).toBe(true);
    expect(pet.stage).toBe('larva');
  });

  test('幼体不会因等级低自动进化', () => {
    const pet = basePet({ stage: 'larva', level: 4, birthAt: 0 });
    const changed = tryEvolve(pet, { now: 999 });
    expect(changed).toBe(false);
    expect(pet.stage).toBe('larva');
  });

  test('幼体 L5 + 存活 ≥ 2 天 → 成长体', () => {
    const pet = basePet({ stage: 'larva', level: 5, birthAt: 0 });
    const twoDaysLater = 2 * 24 * 60 * 60 * 1000;
    const changed = tryEvolve(pet, { now: twoDaysLater });
    expect(changed).toBe(true);
    expect(pet.stage).toBe('growth');
  });

  test('幼体 L5 但存活不足 2 天不进化', () => {
    const pet = basePet({ stage: 'larva', level: 5, birthAt: 0 });
    const oneDay = 24 * 60 * 60 * 1000;
    expect(tryEvolve(pet, { now: oneDay })).toBe(false);
    expect(pet.stage).toBe('larva');
  });

  test('成长体 L12 + 偏好暴食主导 → adult/feast', () => {
    const pet = basePet({
      stage: 'growth',
      level: 12,
      preferenceVector: { feast: 5, symbiosis: 1, mutation: 0 }
    });
    const changed = tryEvolve(pet, { now: 1 });
    expect(changed).toBe(true);
    expect(pet.stage).toBe('adult');
    expect(pet.branch).toBe('feast');
  });

  test('成长体 L12 + 偏好变异主导 → adult/mutation', () => {
    const pet = basePet({
      stage: 'growth',
      level: 12,
      preferenceVector: { feast: 1, symbiosis: 1, mutation: 7 }
    });
    tryEvolve(pet, { now: 1 });
    expect(pet.branch).toBe('mutation');
  });

  test('成长体 L12 + 三向量全为 0 → 兜底 symbiosis', () => {
    const pet = basePet({
      stage: 'growth',
      level: 12,
      preferenceVector: { feast: 0, symbiosis: 0, mutation: 0 }
    });
    tryEvolve(pet, { now: 1 });
    expect(pet.branch).toBe('symbiosis');
  });

  test('成长体 L11 不进化（未达等级）', () => {
    const pet = basePet({
      stage: 'growth',
      level: 11,
      preferenceVector: { feast: 99, symbiosis: 0, mutation: 0 }
    });
    expect(tryEvolve(pet, { now: 1 })).toBe(false);
  });

  test('已是末段不重复进化', () => {
    const pet = basePet({ stage: 'adult', branch: 'feast', level: 20 });
    expect(tryEvolve(pet, { now: 1 })).toBe(false);
  });

  test('EGG_HATCH_TAPS 是 5', () => {
    expect(EGG_HATCH_TAPS).toBe(5);
  });
});
