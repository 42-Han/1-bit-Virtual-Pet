module.exports = {
  good: [
    { id: 'extra_drop', text: '它带回来的东西比平时多一些', effect: { extraBeans: 20 } },
    { id: 'rare_find',  text: '它在路上发现了不寻常的痕迹', effect: { bonusExp: 30 } },
    { id: 'lucky',      text: '它今天看起来特别高兴',        effect: { bonusExp: 20, extraBeans: 10 } }
  ],
  neutral: [
    { id: 'strange_recording', text: '它带回了一段听不懂的录音',          effect: { unlockEntry: 'whisper_record' } },
    { id: 'dirty',             text: '它脏兮兮地回来了',                  effect: { cleanlinessLoss: 30 } }
  ],
  bad: [
    { id: 'infection', text: '它好像在路上吃了不该吃的东西',                effect: { disease: 'alien_infection' } },
    { id: 'tired',     text: '它看起来比平时累得多',                       effect: { extraEnergyLoss: 20 } }
  ]
};
