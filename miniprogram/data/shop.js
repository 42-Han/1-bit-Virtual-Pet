module.exports = {
  basic_meal:    { category: 'foods',     id: 'basic_meal',    name: '基础口粮',     price: 5 },
  energy_block:  { category: 'foods',     id: 'energy_block',  name: '高能浓缩块',   price: 15 },
  balanced_pill: { category: 'foods',     id: 'balanced_pill', name: '营养均衡片',   price: 15 },
  common_med:    { category: 'medicines', id: 'common_med',    name: '普通药',       price: 30 },
  alien_serum:   { category: 'medicines', id: 'alien_serum',   name: '抗异界血清',   price: 60 },
  awaken_potion: { category: 'medicines', id: 'awaken_potion', name: '唤醒药水',     price: 100 },
  calm_potion:   { category: 'items',     id: 'calm_potion',   name: '静养剂',       price: 50 },
  seal_contract: { category: 'items',     id: 'seal_contract', name: '封存契约',     price: 150, requireFlag: 'has_experienced_sleep' }
};
