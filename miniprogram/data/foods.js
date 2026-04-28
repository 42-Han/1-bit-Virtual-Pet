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
  }
};
