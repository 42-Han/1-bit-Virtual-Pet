// 物品元数据
// category: food_ingredient | part | curio | key | evolution_material
// useEffect: 使用时的描述符（由 core/useItem.js 路由处理）
//
// 食材（food_ingredient）：单独使用 = 直接喂食（小幅饱食）
// 零件（part）：合成原料，单独使用无效，要去合成台
// 奇物（curio）：使用触发独立小事件 + 奖励
// 钥匙（key）：使用解锁某个 flag（地图 / 内容）
// 进化材料（evolution_material）：使用强化偏好向量

module.exports = {
  // window_outside drops
  warm_stone:       { name: '温热的石头', rarity: 'common', category: 'curio',           useEffect: { eventId: 'warm_stone_event' },        desc: '它从窗台外带回来的，摸起来还有温度' },
  leaf:             { name: '一片叶子',   rarity: 'common', category: 'food_ingredient', useEffect: { hunger: 5 },                          desc: '完整的，带着新鲜的边缘' },
  crumb:            { name: '面包屑',     rarity: 'common', category: 'food_ingredient', useEffect: { hunger: 3 },                          desc: '不知道哪里捡来的' },
  alien_spore:      { name: '异界孢子',   rarity: 'common', category: 'evolution_material', useEffect: { preferenceVector: 'mutation', amount: 1, hunger: 8 }, desc: '凉果冻质感，会自己微微发光。它似乎喜欢吃' },
  shiny_pebble:     { name: '发光的小石子', rarity: 'ultra', category: 'curio',           useEffect: { eventId: 'shiny_pebble_event' },     desc: '在阴影里也能看到淡淡的蓝光' },

  // sewer drops
  metal_part:       { name: '金属零件', rarity: 'common', category: 'part',  useEffect: null, desc: '生锈了，看不出是什么的一部分' },
  wet_moss:         { name: '潮湿的苔藓', rarity: 'common', category: 'food_ingredient', useEffect: { hunger: 4, cleanliness: -10 }, desc: '黏黏的，气味怪异' },
  old_gear:         { name: '旧齿轮', rarity: 'rare', category: 'part',     useEffect: null,                                desc: '齿牙磨损但仍能咬合' },
  rusted_key:       { name: '锈蚀的钥匙', rarity: 'ultra', category: 'key', useEffect: { unlockFlag: 'unlocked_secret_room' }, desc: '不知道开什么的' },

  // signal_tower drops
  signal_fragment:  { name: '信号碎片',   rarity: 'common', category: 'part',  useEffect: null,                          desc: '播放时只有沙沙声' },
  battery:          { name: '残存电池',   rarity: 'common', category: 'part',  useEffect: null,                          desc: '还有一点电' },
  antenna_bit:      { name: '天线断片',   rarity: 'common', category: 'part',  useEffect: null,                          desc: '弯曲的金属丝' },
  encoded_chip:     { name: '编码芯片',   rarity: 'rare',   category: 'curio', useEffect: { eventId: 'encoded_chip_event' }, desc: '上面的字符无法识别' },
  static_crystal:   { name: '静电结晶',   rarity: 'ultra',  category: 'curio', useEffect: { eventId: 'static_crystal_event' }, desc: '碰它头发会立起来' },

  // dream_edge drops
  dream_crystal:    { name: '梦境结晶',   rarity: 'common', category: 'evolution_material', useEffect: { preferenceVector: 'symbiosis', amount: 1, hunger: 6 }, desc: '透明，但握住会感到困倦' },
  blurry_symbol:    { name: '模糊的符号', rarity: 'common', category: 'curio', useEffect: { eventId: 'blurry_symbol_event' }, desc: '看着看着就忘了形状' },
  whisper_record:   { name: '低语录音',   rarity: 'rare',   category: 'curio', useEffect: { eventId: 'whisper_record_event' }, desc: '听不清在说什么' },
  paradox_petal:    { name: '悖论花瓣',   rarity: 'ultra',  category: 'evolution_material', useEffect: { preferenceVector: 'symbiosis', amount: 3, hunger: 10 }, desc: '存在与不存在之间' },

  // forbidden_room drops
  unnamed_thing:    { name: '不可名状物', rarity: 'common', category: 'curio', useEffect: { eventId: 'unnamed_thing_event' }, desc: '描述这个物品本身就违反描述' },
  unknown_tissue:   { name: '未知组织样本', rarity: 'common', category: 'evolution_material', useEffect: { preferenceVector: 'feast', amount: 2, hunger: 12 }, desc: '在常温下缓慢呼吸' },
  mutation_serum:   { name: '变异试剂',   rarity: 'rare',   category: 'evolution_material', useEffect: { preferenceVector: 'mutation', amount: 5, hunger: 5 }, desc: '推动末段进化分支的关键' },
  silent_eye:       { name: '沉默之眼',   rarity: 'ultra',  category: 'curio', useEffect: { eventId: 'silent_eye_event' }, desc: '它在看你，但不动' },

  // crafted tools
  tin_toy:          { name: '铁皮玩具', rarity: 'crafted', category: 'tool', useEffect: { buffId: 'tin_toy' }, desc: '一次性玩具。下次玩耍会更尽兴' },
  signal_receiver:  { name: '信号接收器', rarity: 'crafted', category: 'tool', useEffect: { eventId: 'signal_receiver_event' }, desc: '能听见很远很远的短讯' }
};
