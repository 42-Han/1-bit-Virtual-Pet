# Onboarding Polish Loop Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the current program match the product brief, add a warm first-run onboarding, and tighten unfinished care-loop systems.

**Architecture:** Keep the existing single-page WeChat mini program. Add small focused core helpers for onboarding and item effects, extend existing care-loop modules, and keep canvas rendering changes inside `pages/main/main.js` and `render/ui.js`.

**Tech Stack:** WeChat Mini Program, CommonJS modules, Canvas 2D, Jest.

---

### Task 1: Product Brief Alignment

**Files:**
- Modify: `info.md`
- Modify: `miniprogram/components/shell/shell.wxml`

- [ ] Rewrite `info.md` so it matches the current program: 4 stages, local save, no v1 social/cloud dependency, sleeping/sealing instead of death/paid resurrection, and a warmer “found terminal” premise.
- [ ] Replace cold shell labels such as “样本 047” and “生物危害” with friendly artifact language that still feels mysterious.

### Task 2: Care Loop Fixes

**Files:**
- Modify: `miniprogram/core/decay.js`
- Modify: `miniprogram/core/daily.js`
- Modify: `miniprogram/core/exploration.js`
- Modify: `miniprogram/core/itemEvents.js`
- Modify: `miniprogram/core/useItem.js`
- Modify: `miniprogram/core/actions.js`
- Test: `tests/core/decay.test.js`
- Test: `tests/core/daily.test.js`
- Test: `tests/core/exploration.test.js`
- Test: `tests/core/useItem.test.js`
- Test: `tests/core/actions.test.js`

- [ ] Add passive cleanliness decay and low-cleanliness health pressure.
- [ ] Reset pet XP daily caps when the player daily reset occurs.
- [ ] Apply exploration event `unlockEntry` effects to the item encyclopedia.
- [ ] Make crafted `items` usable: `tin_toy` grants a one-use play buff, `signal_receiver` fires a small message/reward event.
- [ ] Keep tests focused on each changed behavior.

### Task 3: Warm Onboarding

**Files:**
- Create: `miniprogram/core/onboarding.js`
- Modify: `miniprogram/app.js`
- Modify: `miniprogram/pages/main/main.js`
- Test: `tests/core/onboarding.test.js`

- [ ] Store onboarding state in `player.flags.onboardingStep` and `player.flags.onboardingDone`.
- [ ] First-run flow: world intro, found terminal, boot, egg found, warm egg, first feed, first pet/clean, first exploration prompt.
- [ ] Gate only overwhelming menus before completion; keep the screen playful and short.
- [ ] Use warm language: no “样本”, no “实验对象”, no clinical report tone.

### Task 4: Visual Clarity

**Files:**
- Modify: `miniprogram/pages/main/main.js`
- Modify: `miniprogram/render/ui.js`

- [ ] Add cleanliness to the status strip in a compact way.
- [ ] Reduce oversized sprite scaling so 16x16 sprites do not become chunky blocks while 64x64 sprites remain readable.
- [ ] Add a subtle dirty-screen effect when cleanliness is low.
- [ ] Tighten narration and menu text sizes enough to improve LCD readability.

### Task 5: Verification

**Commands:**
- `npm test`

- [ ] Run all Jest tests.
- [ ] Manually inspect main page code paths for first-run, post-onboarding, exploration return, cleaning, and item use.
