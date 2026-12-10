/* ==========================================================================
   Utilitários gerais (compatível com Safari 12.1 / iOS 12 e Node para testes)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var _uidSeq = 0;

  function uid(prefix) {
    _uidSeq += 1;
    var p = prefix || 'id';
    var rand = Math.floor(Math.random() * 1679616).toString(36);
    return p + '_' + Date.now().toString(36) + '_' + _uidSeq.toString(36) + rand;
  }

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) {
      return '';
    }
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toInt(val, fallback) {
    var n = parseInt(val, 10);
    return isNaN(n) ? (fallback !== undefined ? fallback : 0) : n;
  }

  function clampNum(val, min, max) {
    var n = typeof val === 'number' ? val : parseFloat(val);
    if (isNaN(n)) return min;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function mod(score) {
    return Math.floor((toInt(score, 10) - 10) / 2);
  }

  function formatMod(n) {
    var num = toInt(n, 0);
    return (num >= 0 ? '+' : '') + String(num);
  }

  function profBonus(level) {
    var lvl = Math.max(1, toInt(level, 1));
    return Math.floor((lvl - 1) / 4) + 2;
  }

  function debounce(fn, wait) {
    var timer = null;
    return function () {
      var ctx = this;
      var args = arguments;
      if (timer) {
        clearTimeout(timer);
      }
      timer = setTimeout(function () {
        timer = null;
        fn.apply(ctx, args);
      }, wait);
    };
  }

  function copyText(text) {
    var str = String(text || '');
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(str).then(function () {
        return true;
      }).catch(function () {
        return fallbackCopy(str);
      });
    }
    return Promise.resolve(fallbackCopy(str));
  }

  function fallbackCopy(text) {
    if (typeof document === 'undefined') return false;
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.contentEditable = true;
    ta.readOnly = false;
    ta.style.position = 'fixed';
    ta.style.top = '0';
    ta.style.left = '0';
    ta.style.width = '1px';
    ta.style.height = '1px';
    ta.style.opacity = '0';
    ta.style.fontSize = '16px';
    document.body.appendChild(ta);

    var ok = false;
    try {
      ta.focus();
      if (typeof document.createRange === 'function' && typeof window !== 'undefined' && window.getSelection) {
        var range = document.createRange();
        range.selectNodeContents(ta);
        var sel = window.getSelection();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(range);
        }
      } else {
        ta.select();
      }
      if (ta.setSelectionRange) {
        ta.setSelectionRange(0, text.length);
      }
      ok = document.execCommand('copy');
      if (typeof window !== 'undefined' && window.getSelection) {
        var selAfter = window.getSelection();
        if (selAfter && selAfter.removeAllRanges) {
          selAfter.removeAllRanges();
        }
      }
    } catch (e) {
      ok = false;
    }
    if (ta.parentNode) {
      ta.parentNode.removeChild(ta);
    }
    return ok;
  }

  function showToast(msg) {
    if (typeof document === 'undefined') return;
    var container = document.getElementById('toast-root');
    if (!container) return;
    var el = document.createElement('div');
    el.className = 'toast-msg';
    el.textContent = String(msg || '');
    container.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) {
        el.parentNode.removeChild(el);
      }
    }, 2600);
  }

  function formatTime(ts) {
    var d = new Date(ts || Date.now());
    var hh = String(d.getHours());
    var mm = String(d.getMinutes());
    if (hh.length < 2) hh = '0' + hh;
    if (mm.length < 2) mm = '0' + mm;
    return hh + ':' + mm;
  }

  function utf8Encode(str) {
    var s = String(str || '');
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(s);
    }
    var utf8 = [];
    for (var i = 0; i < s.length; i++) {
      var charcode = s.charCodeAt(i);
      if (charcode < 0x80) {
        utf8.push(charcode);
      } else if (charcode < 0x800) {
        utf8.push(0xc0 | (charcode >> 6), 0x80 | (charcode & 0x3f));
      } else if (charcode < 0xd800 || charcode >= 0xe000) {
        utf8.push(0xe0 | (charcode >> 12), 0x80 | ((charcode >> 6) & 0x3f), 0x80 | (charcode & 0x3f));
      } else {
        i++;
        charcode = 0x10000 + (((charcode & 0x3ff) << 10) | (s.charCodeAt(i) & 0x3ff));
        utf8.push(
          0xf0 | (charcode >> 18),
          0x80 | ((charcode >> 12) & 0x3f),
          0x80 | ((charcode >> 6) & 0x3f),
          0x80 | (charcode & 0x3f)
        );
      }
    }
    return new Uint8Array(utf8);
  }

  function utf8Decode(bytes) {
    var u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8').decode(u8);
    }
    var out = '';
    var i = 0;
    while (i < u8.length) {
      var c = u8[i++];
      if (c < 0x80) {
        out += String.fromCharCode(c);
      } else if (c >= 0xc0 && c < 0xe0) {
        var c2 = u8[i++];
        out += String.fromCharCode(((c & 0x1f) << 6) | (c2 & 0x3f));
      } else if (c >= 0xe0 && c < 0xf0) {
        var c2b = u8[i++];
        var c3b = u8[i++];
        out += String.fromCharCode(((c & 0x0f) << 12) | ((c2b & 0x3f) << 6) | (c3b & 0x3f));
      } else {
        var c2c = u8[i++];
        var c3c = u8[i++];
        var c4c = u8[i++];
        var cp = ((c & 0x07) << 18) | ((c2c & 0x3f) << 12) | ((c3c & 0x3f) << 6) | (c4c & 0x3f);
        cp -= 0x10000;
        out += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 0x3ff));
      }
    }
    return out;
  }

  function lsGet(key, fallback) {
    try {
      if (typeof localStorage === 'undefined') return fallback;
      var val = localStorage.getItem(key);
      return val === null ? fallback : val;
    } catch (e) {
      return fallback;
    }
  }

  function lsSet(key, val) {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(key, val);
      return true;
    } catch (e) {
      return false;
    }
  }

  DND.utils = {
    uid: uid,
    deepClone: deepClone,
    escapeHtml: escapeHtml,
    toInt: toInt,
    clampNum: clampNum,
    mod: mod,
    formatMod: formatMod,
    profBonus: profBonus,
    debounce: debounce,
    copyText: copyText,
    showToast: showToast,
    formatTime: formatTime,
    utf8Encode: utf8Encode,
    utf8Decode: utf8Decode,
    lsGet: lsGet,
    lsSet: lsSet
  };
})(typeof window !== 'undefined' ? window : global);
