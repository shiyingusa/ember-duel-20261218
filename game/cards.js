/* Emberfall Duel — card pool and deck building.
   Four suits, eight kinds of effect. Every card is plain data;
   app.js interprets `kind` + `value`. */
(function () {
  'use strict';

  var SUITS = {
    ember: { label: 'Ember', icon: '🔥' },
    tide:  { label: 'Tide',  icon: '🌊' },
    leaf:  { label: 'Leaf',  icon: '🍃' },
    star:  { label: 'Star',  icon: '✨' }
  };

  /* kind meanings (value = the big number on the card):
     strike  deal value damage (shield absorbs first)
     shatter deal value damage that pierces shield
     drain   deal value damage, heal half of it (rounded up)
     shield  gain value shield
     ward    gain value shield and draw 1 card
     mend    restore value life
     draw    draw value cards
     surge   gain value ember this turn                     */
  var POOL = [
    // ---- Ember 🔥 ----
    { name: 'Cinder Jab',   suit: 'ember', cost: 1, kind: 'strike',  value: 5,  art: '🔥', effect: 'Deal 5 damage.' },
    { name: 'Flame Arc',    suit: 'ember', cost: 2, kind: 'strike',  value: 8,  art: '☄️', effect: 'Deal 8 damage.' },
    { name: 'Pyre Lance',   suit: 'ember', cost: 3, kind: 'shatter', value: 9,  art: '🗡️', effect: 'Deal 9 damage. Pierces shield.' },
    { name: 'Ember Surge',  suit: 'ember', cost: 0, kind: 'surge',   value: 2,  art: '⚡', effect: 'Gain 2 ember this turn.' },
    { name: 'Kindled Heart',suit: 'ember', cost: 3, kind: 'mend',    value: 8,  art: '❤️‍🔥', effect: 'Restore 8 life.' },
    { name: 'Inferno',      suit: 'ember', cost: 5, kind: 'strike',  value: 15, art: '🌋', effect: 'Deal 15 damage.' },

    // ---- Tide 🌊 ----
    { name: 'Tide Slap',    suit: 'tide', cost: 1, kind: 'strike', value: 5,  art: '🌊', effect: 'Deal 5 damage.' },
    { name: 'Riptide',      suit: 'tide', cost: 2, kind: 'drain',  value: 6,  art: '🌀', effect: 'Deal 6 damage. Heal 3.' },
    { name: 'Wave Ward',    suit: 'tide', cost: 1, kind: 'ward',   value: 4,  art: '🐚', effect: 'Gain 4 shield. Draw 1.' },
    { name: 'Deep Current', suit: 'tide', cost: 1, kind: 'draw',   value: 2,  art: '🐙', effect: 'Draw 2 cards.' },
    { name: 'Maelstrom',    suit: 'tide', cost: 4, kind: 'strike', value: 12, art: '🌪️', effect: 'Deal 12 damage.' },

    // ---- Leaf 🍃 ----
    { name: 'Petal Flick',  suit: 'leaf', cost: 0, kind: 'strike', value: 3,  art: '🌸', effect: 'Deal 3 damage.' },
    { name: 'Thorn Dart',   suit: 'leaf', cost: 1, kind: 'shatter',value: 4,  art: '🌵', effect: 'Deal 4 damage. Pierces shield.' },
    { name: 'Barkskin',     suit: 'leaf', cost: 1, kind: 'shield', value: 7,  art: '🪵', effect: 'Gain 7 shield.' },
    { name: 'Verdant Mend', suit: 'leaf', cost: 2, kind: 'mend',   value: 9,  art: '🌿', effect: 'Restore 9 life.' },
    { name: 'Grove Ward',   suit: 'leaf', cost: 2, kind: 'ward',   value: 6,  art: '🍄', effect: 'Gain 6 shield. Draw 1.' },
    { name: 'Ancient Oak',  suit: 'leaf', cost: 4, kind: 'shield', value: 14, art: '🌳', effect: 'Gain 14 shield.' },

    // ---- Star ✨ ----
    { name: 'Star Shard',   suit: 'star', cost: 1, kind: 'shatter',value: 5,  art: '💎', effect: 'Deal 5 damage. Pierces shield.' },
    { name: 'Astral Veil',  suit: 'star', cost: 2, kind: 'shield', value: 10, art: '🌌', effect: 'Gain 10 shield.' },
    { name: 'Starlight Sip',suit: 'star', cost: 0, kind: 'mend',   value: 4,  art: '🍵', effect: 'Restore 4 life.' },
    { name: 'Nova Drain',   suit: 'star', cost: 3, kind: 'drain',  value: 8,  art: '🌟', effect: 'Deal 8 damage. Heal 4.' },
    { name: 'Lucky Spark',  suit: 'star', cost: 0, kind: 'draw',   value: 1,  art: '🍀', effect: 'Draw 1 card.' },
    { name: 'Comet Fall',   suit: 'star', cost: 5, kind: 'strike', value: 16, art: '🌠', effect: 'Deal 16 damage.' }
  ];

  function byName(name) {
    for (var i = 0; i < POOL.length; i++) {
      if (POOL[i].name === name) return POOL[i];
    }
    return null;
  }

  function shuffle(list, rand) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* A 30-card deck: one of every card in the pool, plus a second copy of
     seven cheap staples so early turns always have something to play. */
  var STAPLES = ['Cinder Jab', 'Tide Slap', 'Petal Flick', 'Barkskin',
                 'Wave Ward', 'Star Shard', 'Ember Surge'];

  function buildDeck(rand) {
    var deck = POOL.slice();
    for (var i = 0; i < STAPLES.length; i++) deck.push(byName(STAPLES[i]));
    return shuffle(deck, rand || Math.random);
  }

  window.EmberCards = {
    SUITS: SUITS,
    POOL: POOL,
    byName: byName,
    buildDeck: buildDeck,
    shuffle: shuffle
  };
})();
