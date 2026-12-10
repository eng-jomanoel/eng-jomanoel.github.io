/* ==========================================================================
   Sintetizador de Áudio Procedural Leve (Web Audio API — Zero arquivos MP3)
   Compatível com Safari 12.1 (iOS 12 / iPad Air 1) via webkitAudioContext
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;

  var SOUND_ENABLED_KEY = 'dnd55_sound_enabled_v1';
  var SOUND_VOL_KEY = 'dnd55_sound_volume_v1';

  var ctx = null;
  var masterGain = null;
  var savedVol = parseFloat(utils.lsGet(SOUND_VOL_KEY, ''));
  var volume = isNaN(savedVol) ? 0.45 : utils.clampNum(savedVol, 0, 1);
  var soundEnabled = utils.lsGet(SOUND_ENABLED_KEY, '') === '1';
  var activeAmbients = {}; // { rain: { stop: fn }, fire: ..., dungeon: ... }

  function ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        ctx = new AudioCtx();
        masterGain = ctx.createGain();
        masterGain.gain.value = volume;
        masterGain.connect(ctx.destination);
      } catch (e) {
        ctx = null;
        return null;
      }
    }
    if (ctx && ctx.state === 'suspended' && ctx.resume) {
      try { ctx.resume(); } catch (e2) {}
    }
    return ctx;
  }

  function setVolume(v) {
    var parsed = parseFloat(v);
    if (isNaN(parsed)) return;
    volume = utils.clampNum(parsed, 0, 1);
    utils.lsSet(SOUND_VOL_KEY, String(volume));
    if (masterGain && ctx) {
      try {
        masterGain.gain.setValueAtTime(volume, ctx.currentTime);
      } catch (e) {
        masterGain.gain.value = volume;
      }
    }
  }

  function getVolume() {
    return volume;
  }

  function isSoundEnabled() {
    return soundEnabled;
  }

  function setSoundEnabled(val) {
    soundEnabled = Boolean(val);
    utils.lsSet(SOUND_ENABLED_KEY, soundEnabled ? '1' : '0');
    if (soundEnabled) ensureContext();
  }

  function playTone(freq, startTime, duration, type, peakGain, endFreq) {
    if (!ctx || !masterGain) return;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }
    g.gain.setValueAtTime(0.001, startTime);
    g.gain.exponentialRampToValueAtTime(peakGain || 0.25, startTime + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(g);
    g.connect(masterGain);
    osc.onended = function () {
      try { osc.disconnect(); g.disconnect(); } catch (e) {}
    };
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  function createNoiseBuffer(seconds) {
    var len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  function playSfx(kind) {
    var c = ensureContext();
    if (!c || !masterGain) return;
    var now = c.currentTime;

    try {
      if (kind === 'dice') {
        playTone(420, now, 0.05, 'triangle', 0.16, 210);
        playTone(540, now + 0.055, 0.045, 'triangle', 0.14, 280);
        playTone(480, now + 0.11, 0.06, 'triangle', 0.18, 220);
      } else if (kind === 'crit') {
        playTone(523.25, now, 0.18, 'triangle', 0.25);
        playTone(659.25, now + 0.09, 0.18, 'triangle', 0.25);
        playTone(783.99, now + 0.18, 0.25, 'triangle', 0.28);
        playTone(1046.5, now + 0.28, 0.42, 'sine', 0.3);
      } else if (kind === 'turn') {
        playTone(660, now, 0.28, 'sine', 0.22);
        playTone(880, now + 0.11, 0.35, 'sine', 0.18);
      } else if (kind === 'heal') {
        playTone(440, now, 0.22, 'sine', 0.18);
        playTone(554.37, now + 0.1, 0.22, 'sine', 0.18);
        playTone(659.25, now + 0.2, 0.36, 'sine', 0.22);
      } else if (kind === 'damage') {
        playTone(150, now, 0.14, 'sawtooth', 0.24, 52);
        playTone(92, now + 0.03, 0.18, 'triangle', 0.26, 38);
      } else if (kind === 'sword') {
        playTone(900, now, 0.12, 'sawtooth', 0.18, 220);
        playTone(320, now + 0.05, 0.14, 'square', 0.14, 110);
      } else if (kind === 'fire') {
        var src = c.createBufferSource();
        src.buffer = createNoiseBuffer(0.45);
        var filt = c.createBiquadFilter();
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(950, now);
        filt.frequency.exponentialRampToValueAtTime(160, now + 0.45);
        var g = c.createGain();
        g.gain.setValueAtTime(0.35, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        src.connect(filt);
        filt.connect(g);
        g.connect(masterGain);
        src.onended = function () {
          try { src.disconnect(); filt.disconnect(); g.disconnect(); } catch (e) {}
        };
        src.start(now);
        playTone(110, now, 0.3, 'sine', 0.25, 45);
      } else if (kind === 'chat') {
        playTone(660, now, 0.08, 'sine', 0.14);
        playTone(880, now + 0.085, 0.08, 'sine', 0.14);
      } else if (kind === 'alert') {
        playTone(220, now, 0.16, 'sawtooth', 0.16, 175);
        playTone(196, now + 0.18, 0.2, 'sawtooth', 0.16, 150);
      }
    } catch (e) {}
  }

  function playAuto(kind) {
    if (!soundEnabled) return;
    var c = ensureContext();
    if (!c || c.state === 'suspended') return;
    playSfx(kind);
  }

  function startAmbient(kind) {
    var c = ensureContext();
    if (!c || !masterGain || activeAmbients[kind]) return;

    try {
      if (kind === 'rain' || kind === 'fire') {
        var src = c.createBufferSource();
        src.buffer = createNoiseBuffer(2.0);
        src.loop = true;
        var filt = c.createBiquadFilter();
        filt.type = kind === 'rain' ? 'bandpass' : 'lowpass';
        filt.frequency.value = kind === 'rain' ? 1200 : 320;
        if (kind === 'rain') filt.Q.value = 0.7;
        var g = c.createGain();
        g.gain.value = kind === 'rain' ? 0.16 : 0.24;
        src.connect(filt);
        filt.connect(g);
        g.connect(masterGain);
        src.start(c.currentTime);
        activeAmbients[kind] = {
          stop: function () {
            try { src.stop(); } catch (e) {}
            try { src.disconnect(); filt.disconnect(); g.disconnect(); } catch (e2) {}
          }
        };
      } else if (kind === 'dungeon') {
        var osc = c.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = 65;
        var lfo = c.createOscillator();
        lfo.frequency.value = 0.18;
        var lfoGain = c.createGain();
        lfoGain.gain.value = 6;
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        var dg = c.createGain();
        dg.gain.value = 0.12;
        osc.connect(dg);
        dg.connect(masterGain);
        osc.start(c.currentTime);
        lfo.start(c.currentTime);
        activeAmbients[kind] = {
          stop: function () {
            try { osc.stop(); lfo.stop(); } catch (e) {}
            try { osc.disconnect(); lfo.disconnect(); dg.disconnect(); } catch (e2) {}
          }
        };
      }
    } catch (e3) {}
  }

  function stopAmbient(kind) {
    if (activeAmbients[kind]) {
      activeAmbients[kind].stop();
      delete activeAmbients[kind];
    }
  }

  function toggleAmbient(kind) {
    if (activeAmbients[kind]) {
      stopAmbient(kind);
      return false;
    }
    startAmbient(kind);
    return isAmbientActive(kind);
  }

  function isAmbientActive(kind) {
    return Boolean(activeAmbients[kind]);
  }

  function stopAllAmbients() {
    for (var k in activeAmbients) {
      if (Object.prototype.hasOwnProperty.call(activeAmbients, k)) {
        activeAmbients[k].stop();
        delete activeAmbients[k];
      }
    }
  }

  DND.sound = {
    playSfx: playSfx,
    playAuto: playAuto,
    toggleAmbient: toggleAmbient,
    isAmbientActive: isAmbientActive,
    stopAllAmbients: stopAllAmbients,
    setVolume: setVolume,
    getVolume: getVolume,
    isSoundEnabled: isSoundEnabled,
    setSoundEnabled: setSoundEnabled
  };
})(typeof window !== 'undefined' ? window : global);
