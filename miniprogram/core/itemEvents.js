const ITEM_EVENTS = require('../data/item_events');
const { addBeans } = require('./currency');
const { gainExp } = require('./xp');
const enc = require('./encyclopedia');

function fireItemEvent(player, pet, eventId) {
  const event = ITEM_EVENTS[eventId];
  if (!event) {
    return { id: eventId, text: '什么都没发生' };
  }
  const reward = event.reward || {};
  if (reward.beans) addBeans(player, reward.beans);
  if (reward.exp) gainExp(pet, reward.exp, 'event');
  if (reward.unlockFlag) {
    if (!player.flags) player.flags = {};
    player.flags[reward.unlockFlag] = true;
  }
  if (reward.unlockItem) enc.addItem(player, reward.unlockItem);
  return { id: eventId, text: event.text, reward };
}

module.exports = { fireItemEvent };
