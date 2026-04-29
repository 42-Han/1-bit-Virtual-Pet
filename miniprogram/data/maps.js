module.exports = {
  window_outside: {
    id: 'window_outside',
    name: '窗台外',
    unlockLevel: 1,
    durationMs: 30 * 60 * 1000,
    energyCost: 20,
    expReward: 20,
    beansRange: [5, 15],
    drops: {
      common: ['warm_stone', 'leaf', 'crumb'],
      rare:   ['alien_spore'],
      ultra:  ['shiny_pebble']
    }
  },
  sewer: {
    id: 'sewer',
    name: '下水道',
    unlockLevel: 4,
    durationMs: 60 * 60 * 1000,
    energyCost: 35,
    expReward: 40,
    beansRange: [10, 25],
    drops: {
      common: ['alien_spore', 'metal_part', 'wet_moss'],
      rare:   ['old_gear'],
      ultra:  ['rusted_key']
    }
  },
  signal_tower: {
    id: 'signal_tower',
    name: '废弃信号塔',
    unlockLevel: 8,
    durationMs: 120 * 60 * 1000,
    energyCost: 50,
    expReward: 80,
    beansRange: [20, 40],
    drops: {
      common: ['signal_fragment', 'battery', 'antenna_bit'],
      rare:   ['encoded_chip'],
      ultra:  ['static_crystal']
    }
  },
  dream_edge: {
    id: 'dream_edge',
    name: '梦的边缘',
    unlockLevel: 12,
    durationMs: 240 * 60 * 1000,
    energyCost: 70,
    expReward: 150,
    beansRange: [40, 80],
    drops: {
      common: ['dream_crystal', 'blurry_symbol'],
      rare:   ['whisper_record'],
      ultra:  ['paradox_petal']
    }
  },
  forbidden_room: {
    id: 'forbidden_room',
    name: '不应存在的房间',
    unlockLevel: 15,
    durationMs: 360 * 60 * 1000,
    energyCost: 90,
    expReward: 250,
    beansRange: [80, 150],
    drops: {
      common: ['unnamed_thing', 'unknown_tissue'],
      rare:   ['mutation_serum'],
      ultra:  ['silent_eye']
    }
  }
};
