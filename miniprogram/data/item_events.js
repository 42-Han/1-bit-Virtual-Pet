// 奇物使用时的微型剧情 + 奖励
module.exports = {
  warm_stone_event: {
    text: '石头在它身边停留了一会儿，整个屏幕变得温暖起来',
    reward: { beans: 15, exp: 10 }
  },
  shiny_pebble_event: {
    text: '小石子在屋里画了一道光弧，落在它身后',
    reward: { beans: 50, exp: 30 }
  },
  encoded_chip_event: {
    text: '芯片读取了几行你看不懂的字符，它学到了什么',
    reward: { beans: 30, exp: 25, unlockFlag: 'decoded_signal' }
  },
  static_crystal_event: {
    text: '电流从结晶里涌出，房间里一切金属物都发出嗡鸣',
    reward: { beans: 60, exp: 40 }
  },
  blurry_symbol_event: {
    text: '你试图读出它的形状，但你忘了什么很重要的事',
    reward: { beans: 20, exp: 15 }
  },
  whisper_record_event: {
    text: '一个不熟悉的声音对它低语，它转头朝某个方向看了很久',
    reward: { beans: 40, exp: 30 }
  },
  unnamed_thing_event: {
    text: '这个东西在你不看它时存在；当你看时，它的位置变了',
    reward: { beans: 35, exp: 25 }
  },
  silent_eye_event: {
    text: '它和那只眼对视了很久。你感到房间外有谁也在看着',
    reward: { beans: 80, exp: 50, unlockFlag: 'seen_silent_eye' }
  },
  signal_receiver_event: {
    text: '接收器响了三下。屏幕上出现一句话：别让它独自做太久的梦',
    reward: { beans: 25, exp: 20, unlockFlag: 'heard_first_signal', unlockItem: 'whisper_record' }
  }
};
