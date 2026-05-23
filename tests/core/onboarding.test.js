const onboarding = require('../../miniprogram/core/onboarding');

function player(flags = {}) {
  return { flags };
}

describe('onboarding', () => {
  test('ensureOnboarding initializes first-run step', () => {
    const p = player();
    onboarding.ensureOnboarding(p);
    expect(p.flags.onboardingStep).toBe(0);
    expect(onboarding.isDone(p)).toBe(false);
  });

  test('advance walks through steps and completes at the end', () => {
    const p = player();
    for (let i = 0; i < onboarding.STEPS.length; i++) {
      onboarding.advance(p);
    }
    expect(onboarding.isDone(p)).toBe(true);
    expect(p.flags.onboardingStep).toBe(onboarding.STEPS.length);
  });

  test('currentStep clamps to the final visible step before completion', () => {
    const p = player({ onboardingStep: 999 });
    const step = onboarding.currentStep(p);
    expect(step.id).toBe('explore');
  });
});
