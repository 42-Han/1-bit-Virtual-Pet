module.exports = {
  basic_meal: {
    id: 'basic_meal',
    name: '基础口粮',
    icon: 'bread',
    hunger: 20,
    price: 5,
    preference: null,
    rarity: 'common'
  },
  energy_block: {
    id: 'energy_block',
    name: '高能浓缩块',
    icon: 'block',
    hunger: 35,
    price: 15,
    preference: 'feast',
    rarity: 'common'
  },
  balanced_pill: {
    id: 'balanced_pill',
    name: '营养均衡片',
    icon: 'pill',
    hunger: 30,
    price: 15,
    preference: 'symbiosis',
    rarity: 'common'
  },
  alien_spore: {
    id: 'alien_spore',
    name: '异界孢子',
    icon: 'spore',
    hunger: 25,
    price: 0,
    preference: 'mutation',
    rarity: 'rare'
  },
  treat: {
    id: 'treat',
    name: '特殊零食',
    icon: 'treat',
    hunger: 40,
    price: 0,
    preference: null,
    extra_exp: 10,
    rarity: 'special'
  },
  // 合成产物
  leaf_meal: {
    id: 'leaf_meal',
    name: '叶子餐',
    icon: 'leaf',
    hunger: 22,
    price: 0,
    preference: 'symbiosis',
    rarity: 'crafted'
  },
  spore_pudding: {
    id: 'spore_pudding',
    name: '孢子布丁',
    icon: 'spore',
    hunger: 30,
    price: 0,
    preference: 'mutation',
    rarity: 'crafted'
  },
  dream_tea: {
    id: 'dream_tea',
    name: '梦境茶',
    icon: 'tea',
    hunger: 20,
    price: 0,
    preference: 'symbiosis',
    extra_exp: 15,
    rarity: 'crafted'
  },
  protein_block: {
    id: 'protein_block',
    name: '蛋白块',
    icon: 'block',
    hunger: 38,
    price: 0,
    preference: 'feast',
    rarity: 'crafted'
  }
};
