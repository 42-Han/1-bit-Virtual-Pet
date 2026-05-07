// 合成配方：消耗 inputs 从 inventory.materials → 产出 outputs 到 inventory.foods/items
module.exports = [
  {
    id: 'leaf_meal',
    name: '叶子餐',
    inputs: [{ id: 'leaf', count: 2 }, { id: 'crumb', count: 1 }],
    output: { category: 'foods', id: 'leaf_meal', count: 1 },
    desc: '一份简单的素食'
  },
  {
    id: 'spore_pudding',
    name: '孢子布丁',
    inputs: [{ id: 'alien_spore', count: 1 }, { id: 'leaf', count: 1 }],
    output: { category: 'foods', id: 'spore_pudding', count: 1 },
    desc: '微微发光，似乎在动'
  },
  {
    id: 'tin_toy',
    name: '铁皮玩具',
    inputs: [{ id: 'metal_part', count: 2 }, { id: 'old_gear', count: 1 }],
    output: { category: 'items', id: 'tin_toy', count: 1 },
    desc: '能让玩耍获得双倍经验（一次性）'
  },
  {
    id: 'signal_receiver',
    name: '信号接收器',
    inputs: [{ id: 'signal_fragment', count: 1 }, { id: 'antenna_bit', count: 1 }, { id: 'battery', count: 1 }],
    output: { category: 'items', id: 'signal_receiver', count: 1 },
    desc: '能接收一条不知名的消息'
  },
  {
    id: 'dream_tea',
    name: '梦境茶',
    inputs: [{ id: 'dream_crystal', count: 2 }, { id: 'wet_moss', count: 1 }],
    output: { category: 'foods', id: 'dream_tea', count: 1 },
    desc: '喝下后会做一个奇怪的梦'
  },
  {
    id: 'protein_block',
    name: '蛋白块',
    inputs: [{ id: 'unknown_tissue', count: 1 }, { id: 'crumb', count: 2 }],
    output: { category: 'foods', id: 'protein_block', count: 1 },
    desc: '高热量，肉感扎实'
  }
];
