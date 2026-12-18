/* Emberfall Duel — turn-based card duel vs the Lantern Keeper.
   Static, offline, mouse + keyboard. Screenshot presets via ?shot=. */
(function () {
  'use strict';

  var C = window.EmberCards;
  var MAX_LIFE = 32;
  var MAX_HAND = 7;
  var START_HAND = 5;
  var BASE_EMBER = 3;
  var MAX_EMBER = 6;
  var RESONANCE_BONUS = 2;

  var $ = function (id) { return document.getElementById(id); };

  /* ---------------- sound (WebAudio, no assets) ---------------- */
  var audioCtx = null;
  var muted = false;
  function tone(freq, dur, type, gain, delay) {
    if (muted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var t = audioCtx.currentTime + (delay || 0);
      var osc = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(gain || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(t); osc.stop(t + dur + 0.02);
    } catch (e) { /* sound is decoration; never break the game */ }
  }
  var sfx = {
    play:  function () { tone(520, 0.14, 'triangle', 0.14); tone(780, 0.18, 'triangle', 0.10, 0.06); },
    hit:   function () { tone(160, 0.22, 'sawtooth', 0.13); tone(90, 0.3, 'square', 0.08, 0.03); },
    shield:function () { tone(340, 0.2, 'sine', 0.12); tone(510, 0.26, 'sine', 0.09, 0.07); },
    heal:  function () { tone(620, 0.2, 'sine', 0.11); tone(930, 0.3, 'sine', 0.09, 0.09); },
    draw:  function () { tone(700, 0.09, 'triangle', 0.07); },
    deny:  function () { tone(200, 0.16, 'square', 0.07); },
    win:   function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.34, 'triangle', 0.14, i * 0.13); }); },
    lose:  function () { [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.36, 'triangle', 0.13, i * 0.15); }); }
  };

  /* ---------------- state ---------------- */
  function newDuelist(name) {
    return {
      name: name, life: MAX_LIFE, shield: 0,
      ember: BASE_EMBER, emberMax: BASE_EMBER,
      hand: [], deck: [], fatigue: 0
    };
  }

  var S = null; // whole game state, rebuilt by startDuel()

  function startDuel() {
    S = {
      round: 1,
      turn: 'you',           // 'you' | 'foe'
      phase: 'title',        // 'title' | 'play' | 'over'
      busy: false,           // AI is acting; input locked
      you: newDuelist('You'),
      foe: newDuelist('the Lantern Keeper'),
      lastSuit: null,        // suit of the last card played this turn (resonance)
      lastPlayed: null,      // {card, by} shown in the centre slot
      log: [],
      stats: { damageDealt: 0, cardsPlayed: 0 }
    };
    S.you.deck = C.buildDeck();
    S.foe.deck = C.buildDeck();
    for (var i = 0; i < START_HAND; i++) {
      S.you.hand.push(S.you.deck.pop());
      S.foe.hand.push(S.foe.deck.pop());
    }
    log('🏮 The duel begins. Both lanterns burn at <b>32 life</b>.');
    log('🔥 You hold <b>3 ember</b>. Play a card, then end your turn.');
  }

  function log(html) {
    S.log.unshift(html);
    if (S.log.length > 7) S.log.length = 7;
  }

  /* ---------------- rules ---------------- */
  function emberForRound(round) {
    return Math.min(MAX_EMBER, BASE_EMBER + round - 1);
  }

  function drawCards(who, n) {
    for (var i = 0; i < n; i++) {
      if (who.hand.length >= MAX_HAND) {
        log('🂡 <b>' + who.name + '</b> — hand is full, card burned.');
        if (who.deck.length) who.deck.pop();
        continue;
      }
      if (who.deck.length === 0) {
        who.fatigue += 1;
        who.life -= who.fatigue;
        log('🥀 <b>' + who.name + '</b> has no cards left — fatigue deals <b>' + who.fatigue + '</b>!');
        floater(who, '-' + who.fatigue, 'dmg');
        continue;
      }
      who.hand.push(who.deck.pop());
    }
  }

  function dealDamage(target, amount, pierce) {
    var absorbed = 0;
    if (!pierce && target.shield > 0) {
      absorbed = Math.min(target.shield, amount);
      target.shield -= absorbed;
      amount -= absorbed;
    }
    target.life -= amount;
    return { absorbed: absorbed, dealt: amount };
  }

  function resonanceBonus(card) {
    if (S.lastSuit !== card.suit) return 0;
    return (card.kind === 'draw' || card.kind === 'surge') ? 1 : RESONANCE_BONUS;
  }

  /* Play hand[index] for `who` against `rival`. Assumes it is affordable. */
  function playCard(who, rival, index) {
    var card = who.hand.splice(index, 1)[0];
    var bonus = resonanceBonus(card);
    var value = card.value + bonus;
    who.ember -= card.cost;
    S.lastSuit = card.suit;
    S.lastPlayed = { card: card, by: who.name };
    if (who === S.you) S.stats.cardsPlayed += 1;

    var suitIcon = C.SUITS[card.suit].icon;
    var res = bonus ? ' ✨<b>Resonance +' + bonus + '!</b>' : '';
    var head = suitIcon + ' <b>' + who.name + '</b> plays <b>' + card.name + '</b>' + res;

    switch (card.kind) {
      case 'strike':
      case 'shatter': {
        var r = dealDamage(rival, value, card.kind === 'shatter');
        if (who === S.you) S.stats.damageDealt += r.dealt + r.absorbed;
        log(head + ' — <b>' + value + '</b> damage' +
            (card.kind === 'shatter' ? ' through shield' : '') +
            (r.absorbed ? ' (' + r.absorbed + ' absorbed)' : '') + '.');
        floater(rival, '-' + (r.dealt + r.absorbed), 'dmg');
        sfx.hit();
        break;
      }
      case 'drain': {
        var d = dealDamage(rival, value, false);
        var healed = Math.min(MAX_LIFE - who.life, Math.ceil(value / 2));
        who.life += healed;
        if (who === S.you) S.stats.damageDealt += d.dealt + d.absorbed;
        log(head + ' — <b>' + value + '</b> damage, heals <b>' + healed + '</b>.');
        floater(rival, '-' + (d.dealt + d.absorbed), 'dmg');
        if (healed) floater(who, '+' + healed, 'heal');
        sfx.hit();
        break;
      }
      case 'shield':
        who.shield += value;
        log(head + ' — gains <b>' + value + ' shield</b>.');
        floater(who, '🛡 +' + value, 'shield');
        sfx.shield();
        break;
      case 'ward':
        who.shield += value;
        log(head + ' — gains <b>' + value + ' shield</b>, draws 1.');
        floater(who, '🛡 +' + value, 'shield');
        drawCards(who, 1);
        sfx.shield();
        break;
      case 'mend': {
        var m = Math.min(MAX_LIFE - who.life, value);
        who.life += m;
        log(head + ' — restores <b>' + m + ' life</b>.');
        floater(who, '+' + m, 'heal');
        sfx.heal();
        break;
      }
      case 'draw':
        log(head + ' — draws <b>' + value + '</b> card' + (value > 1 ? 's' : '') + '.');
        drawCards(who, value);
        sfx.draw();
        break;
      case 'surge':
        who.ember += value;
        log(head + ' — gains <b>' + value + ' ember</b>.');
        floater(who, '🔥 +' + value, 'shield');
        sfx.play();
        break;
    }
    render();
    checkEnd();
  }

  function checkEnd() {
    if (S.phase !== 'play') return true;
    if (S.foe.life <= 0 || S.you.life <= 0) {
      S.phase = 'over';
      S.busy = false;
      var won = S.foe.life <= 0 && S.you.life > 0;
      if (S.foe.life <= 0 && S.you.life <= 0) won = S.you.life >= S.foe.life;
      showEnd(won);
      render();
      return true;
    }
    return false;
  }

  function beginTurn(who) {
    who.emberMax = emberForRound(S.round);
    who.ember = who.emberMax;
    S.lastSuit = null;
    drawCards(who, 1);
  }

  function endPlayerTurn() {
    if (S.phase !== 'play' || S.turn !== 'you' || S.busy) return;
    S.turn = 'foe';
    S.busy = true;
    log('⏎ You end your turn. The Keeper stirs…');
    beginTurn(S.foe);
    render();
    if (checkEnd()) return;
    setTimeout(aiStep, 750);
  }

  /* ---------------- the Lantern Keeper (AI) ---------------- */
  function aiScore(card) {
    var bonus = resonanceBonus(card);
    var value = card.value + bonus;
    var foe = S.foe, you = S.you;
    var score = bonus * 2.2 - card.cost * 0.35; // chase resonance, prefer efficiency
    switch (card.kind) {
      case 'strike':
        score += Math.min(value, you.life + you.shield) * 1.15;
        if (value >= you.life + you.shield) score += 100; // lethal
        break;
      case 'shatter':
        score += Math.min(value, you.life) * 1.3;
        if (value >= you.life) score += 100; // lethal through shield
        break;
      case 'drain':
        score += value * 1.1 + (foe.life < MAX_LIFE ? Math.ceil(value / 2) * 0.8 : 0);
        if (value >= you.life + you.shield) score += 100;
        break;
      case 'mend':
        score += foe.life <= 14 ? value * 1.5 : (foe.life < MAX_LIFE - 4 ? value * 0.55 : -6);
        break;
      case 'shield':
        score += value * (foe.shield < 6 ? 0.85 : 0.4);
        break;
      case 'ward':
        score += value * 0.85 + 3.2;
        break;
      case 'draw':
        score += value * 3.4;
        break;
      case 'surge':
        score += value * 2.6;
        break;
    }
    return score;
  }

  function aiStep() {
    if (S.phase !== 'play') return;
    var foe = S.foe;
    var best = -1, bestScore = 0.4; // only play cards worth playing
    for (var i = 0; i < foe.hand.length; i++) {
      if (foe.hand[i].cost > foe.ember) continue;
      var sc = aiScore(foe.hand[i]);
      if (sc > bestScore) { bestScore = sc; best = i; }
    }
    if (best === -1) {
      // Keeper passes: hand the turn back.
      S.round += 1;
      S.turn = 'you';
      S.busy = false;
      log('🏮 Round <b>' + S.round + '</b> — your ember grows to <b>' + emberForRound(S.round) + '</b>.');
      beginTurn(S.you);
      render();
      checkEnd();
      return;
    }
    playCard(foe, S.you, best);
    if (S.phase === 'play') setTimeout(aiStep, 800);
  }

  /* ---------------- rendering ---------------- */
  function pips(who) {
    var out = '';
    var total = Math.max(who.emberMax, who.ember);
    for (var i = 0; i < total; i++) {
      out += '<span class="' + (i < who.ember ? 'on' : 'off') + '">🔥</span>';
    }
    return out;
  }

  function vitalsHtml(who, icon) {
    var pct = Math.max(0, Math.min(100, who.life / MAX_LIFE * 100));
    return '<div class="who">' + icon + ' ' + who.name + '</div>' +
      '<div class="life-row"><span class="life' + (who.life <= 10 ? ' low' : '') + '">' +
        Math.max(0, who.life) + '</span><span class="life-label">❤️ life / ' + MAX_LIFE + '</span>' +
        '<span class="shield" style="font-size:19px;font-weight:bold;color:#a8d8ff">🛡 ' + who.shield + '</span></div>' +
      '<div class="life-bar"><div class="life-fill" style="width:' + pct + '%"></div></div>' +
      '<div class="row2"><span class="pips">' + pips(who) + '</span>' +
        '<span class="ember-num">' + who.ember + '/' + who.emberMax + ' ember</span>' +
        '<span class="deck">🂠 ' + who.deck.length + ' in deck</span></div>';
  }

  function cardHtml(card, opts) {
    opts = opts || {};
    var suit = C.SUITS[card.suit];
    var cls = 'card suit-' + card.suit;
    if (opts.resonant) cls += ' resonant';
    if (opts.unaffordable) cls += ' unaffordable';
    if (opts.playable) cls += ' playable';
    return '<div class="' + cls + '"' +
      (opts.index !== undefined ? ' data-index="' + opts.index + '"' : '') +
      ' title="' + card.name + ' — ' + card.effect + '">' +
      '<div class="cost">' + card.cost + '</div>' +
      (opts.resonant ? '<div class="res-badge">✨ +2 RESONANCE</div>' : '') +
      '<div class="suit-tag">' + suit.icon + ' ' + suit.label + '</div>' +
      '<div class="art">' + card.art + '</div>' +
      '<div class="name">' + card.name + '</div>' +
      '<div class="value-row"><span class="value">' + card.value + '</span>' +
      '<span class="kind">' + card.kind + '</span></div>' +
      '<div class="effect">' + card.effect + '</div>' +
      (opts.index !== undefined ? '<div class="key-hint">' + (opts.index + 1) + '</div>' : '') +
      '</div>';
  }

  function render() {
    $('foe-vitals').innerHTML = vitalsHtml(S.foe, '🏮');
    $('you-vitals').innerHTML = vitalsHtml(S.you, '🧑');

    $('foe-hand').innerHTML = S.foe.hand.map(function (card) {
      return cardHtml(card, {});
    }).join('');

    var myTurn = S.phase === 'play' && S.turn === 'you' && !S.busy;
    $('you-hand').innerHTML = S.you.hand.map(function (card, i) {
      var affordable = card.cost <= S.you.ember;
      return cardHtml(card, {
        index: i,
        playable: myTurn && affordable,
        unaffordable: !affordable,
        resonant: S.lastSuit === card.suit && S.turn === 'you'
      });
    }).join('');

    var banner;
    if (S.phase === 'over') banner = '🏮 The duel is decided 🏮';
    else if (S.turn === 'you') banner = '⚔️ Round ' + S.round + ' — Your Turn';
    else banner = '🏮 Round ' + S.round + ' — The Keeper\'s Turn';
    $('turn-banner').textContent = banner;

    if (S.lastPlayed) {
      $('played-slot').innerHTML = cardHtml(S.lastPlayed.card, {}) +
        '<div id="played-by">' + S.lastPlayed.by + ' played this</div>';
    } else {
      $('played-slot').innerHTML = '<div class="empty-slot">the last card<br>played lands here</div>';
    }

    var note = '';
    if (S.phase === 'play' && S.lastSuit) {
      var s = C.SUITS[S.lastSuit];
      note = '✨ Resonance: next ' + s.icon + ' ' + s.label + ' card gains +' + RESONANCE_BONUS + ' power';
    }
    $('resonance-note').textContent = note;

    $('log').innerHTML = S.log.map(function (line) { return '<li>' + line + '</li>'; }).join('');
    $('end-turn').disabled = !myTurn;
  }

  function floater(who, text, cls) {
    var box = $('floaters');
    var el = document.createElement('div');
    el.className = 'floater ' + cls;
    el.textContent = text;
    var isYou = who === S.you;
    el.style.left = (isYou ? 120 : 120) + 'px';
    el.style.top = (isYou ? 470 : 120) + 'px';
    box.appendChild(el);
    setTimeout(function () { el.remove(); }, 1300);
  }

  function showEnd(won) {
    var overlay = $('end-overlay');
    overlay.classList.remove('hidden');
    overlay.classList.toggle('loss', !won);
    $('end-icon').textContent = won ? '🏆 🏮 🎉' : '🌧️ 🏮 🌙';
    $('end-title').textContent = won ? 'YOU WIN!' : 'YOU LOSE';
    $('end-tagline').innerHTML = won
      ? 'The Lantern Keeper bows and dims his flame. The night is yours. ✨'
      : 'Your lantern gutters out… but every ember can be rekindled. 🔥';
    $('again').textContent = won ? '↻ Duel Again' : '↻ Try Again';
    var stats = [
      [S.round, 'Rounds'],
      [Math.max(0, S.you.life), 'Life Left'],
      [S.stats.damageDealt, 'Damage Dealt'],
      [S.stats.cardsPlayed, 'Cards Played']
    ];
    $('end-stats').innerHTML = stats.map(function (s) {
      return '<div class="stat-box"><div class="num">' + s[0] + '</div>' +
             '<div class="lbl">' + s[1] + '</div></div>';
    }).join('');
    if (won) sfx.win(); else sfx.lose();
  }

  /* ---------------- input ---------------- */
  function tryPlay(index) {
    if (S.phase !== 'play' || S.turn !== 'you' || S.busy) return;
    var card = S.you.hand[index];
    if (!card) return;
    if (card.cost > S.you.ember) {
      sfx.deny();
      log('🔥 Not enough ember for <b>' + card.name + '</b> (needs ' + card.cost + ').');
      render();
      return;
    }
    sfx.play();
    playCard(S.you, S.foe, index);
  }

  function begin() {
    startDuel();
    S.phase = 'play';
    $('title-overlay').classList.add('hidden');
    $('end-overlay').classList.add('hidden');
    render();
  }

  function fitStage() {
    var scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    $('stage').style.transform = 'scale(' + scale + ')';
  }

  function wire() {
    $('you-hand').addEventListener('click', function (ev) {
      var el = ev.target.closest('.card');
      if (el && el.dataset.index !== undefined) tryPlay(Number(el.dataset.index));
    });
    $('end-turn').addEventListener('click', endPlayerTurn);
    $('begin').addEventListener('click', begin);
    $('again').addEventListener('click', begin);
    $('restart').addEventListener('click', begin);
    $('mute').addEventListener('click', toggleMute);
    document.addEventListener('keydown', function (ev) {
      var k = ev.key.toLowerCase();
      if (S.phase === 'title' && (k === 'enter' || k === ' ')) { begin(); return; }
      if (k >= '1' && k <= '7') tryPlay(Number(k) - 1);
      else if (k === 'e' || k === 'enter') {
        if (S.phase === 'over') begin(); else endPlayerTurn();
      }
      else if (k === 'm') toggleMute();
      else if (k === 'r') begin();
    });
    window.addEventListener('resize', fitStage);
    fitStage();
  }

  function toggleMute() {
    muted = !muted;
    $('mute').textContent = muted ? '🔇 Muted' : '🔊 Sound';
  }

  /* ---------------- screenshot presets (?shot=) ---------------- */
  function presetHand(names) {
    return names.map(function (n) { return C.byName(n); });
  }

  function applyShot(shot) {
    startDuel();
    if (shot === 'title') {
      S.phase = 'title';
      render();
      return;
    }
    // Shared mid-duel tableau for table / win / loss.
    S.phase = 'play';
    S.round = 4;
    S.turn = 'you';
    S.you.life = 21; S.you.shield = 6; S.you.ember = 4; S.you.emberMax = 5;
    S.foe.life = 17; S.foe.shield = 4; S.foe.ember = 2; S.foe.emberMax = 5;
    S.you.hand = presetHand(['Cinder Jab', 'Pyre Lance', 'Barkskin', 'Riptide', 'Star Shard']);
    S.foe.hand = presetHand(['Maelstrom', 'Wave Ward', 'Thorn Dart', 'Comet Fall', 'Verdant Mend']);
    S.you.deck = S.you.deck.slice(0, 14);
    S.foe.deck = S.foe.deck.slice(0, 13);
    S.lastSuit = 'ember';
    S.lastPlayed = { card: C.byName('Flame Arc'), by: 'You' };
    S.stats = { damageDealt: 23, cardsPlayed: 9 };
    S.log = [
      '🔥 <b>You</b> play <b>Flame Arc</b> — <b>8</b> damage (4 absorbed).',
      '🌊 <b>the Lantern Keeper</b> plays <b>Riptide</b> — <b>6</b> damage, heals <b>3</b>.',
      '🍃 <b>You</b> play <b>Grove Ward</b> — gains <b>6 shield</b>, draws 1.',
      '🏮 Round <b>4</b> — your ember grows to <b>5</b>.'
    ];
    $('title-overlay').classList.add('hidden');
    render();

    if (shot === 'win') {
      S.phase = 'over';
      S.foe.life = 0;
      S.round = 7;
      S.stats = { damageDealt: 41, cardsPlayed: 16 };
      render();
      showEnd(true);
    } else if (shot === 'loss') {
      S.phase = 'over';
      S.you.life = 0;
      S.round = 8;
      S.stats = { damageDealt: 28, cardsPlayed: 15 };
      render();
      showEnd(false);
    }
  }

  /* ---------------- boot ---------------- */
  function boot() {
    wire();
    // Title-screen fan of four showpiece cards.
    $('title-fan').innerHTML = presetHand(['Flame Arc', 'Maelstrom', 'Ancient Oak', 'Comet Fall'])
      .map(function (card) { return cardHtml(card, {}); }).join('');

    var shot = new URLSearchParams(window.location.search).get('shot');
    if (shot) {
      applyShot(shot);
    } else {
      startDuel();
      render();
    }
  }

  boot();
})();
