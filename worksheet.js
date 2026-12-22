/* Fill-in worksheets for The Way. Answers stay in this browser; nothing is sent anywhere. */
(function () {
  var KEY = 'theway.worksheets', mem = {};
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return mem; } }
  function store(d) { mem = d; try { localStorage.setItem(KEY, JSON.stringify(d)); return true; } catch (e) { return false; } }

  document.addEventListener('DOMContentLoaded', function () {
    var root = document.querySelector('main[data-ws]');
    if (!root) return;
    var id = root.dataset.ws;
    var fields = [].slice.call(root.querySelectorAll('.wsf'));
    var picks = [].slice.call(root.querySelectorAll('.wspick input'));
    var msg = root.querySelector('.wsmsg');
    var nosave = root.hasAttribute('data-nosave');
    var calcs = [].slice.call(root.querySelectorAll('[data-calc]'));
    var answers = nosave ? {} : load()[id] || {};

    function say(t) { if (msg) msg.textContent = t; }
    function grow(f) {
      if (f.tagName !== 'TEXTAREA') return;
      f.style.height = 'auto';
      f.style.height = Math.max(84, f.scrollHeight + 3) + 'px';
    }
    function labelOptions() {
      root.querySelectorAll('[data-optname]').forEach(function (l) {
        var n = root.querySelector('.wsf[data-k="' + l.dataset.optname + '"]');
        l.textContent = (n && n.value.trim()) || l.dataset.base;
      });
    }
    // Money math. data-calc holds keys joined by + - or /, worked left to right. Blanks are left out.
    function num(v) { var n = parseFloat(String(v).replace(/[^0-9.\-]/g, '')); return isNaN(n) ? null : n; }
    function calc() {
      var vals = {};
      root.querySelectorAll('.wsf[data-num]').forEach(function (f) { vals[f.dataset.k] = num(f.value); });
      calcs.forEach(function (o) {
        var parts = o.dataset.calc.split(/([+\-\/])/), op = '+', total = 0, any = false, bad = false;
        parts.forEach(function (p) {
          if (/^[+\-\/]$/.test(p)) { op = p; return; }
          var v = vals[p];
          if (v === null || v === undefined) { if (op === '/') bad = true; return; }
          any = true;
          if (op === '+') total += v; else if (op === '-') total -= v; else if (v > 0) total /= v; else bad = true;
        });
        if ((o.dataset.need || '').split(' ').some(function (k) { return k && (vals[k] === null || vals[k] === undefined); })) bad = true;
        var ok = any && !bad;
        if (o.dataset.k) vals[o.dataset.k] = ok ? total : null;
        o.textContent = ok ? (total < -0.004 ? '\u2212' : '') + '$' + Math.abs(total).toLocaleString('en-US', { minimumFractionDigits: total % 1 ? 2 : 0, maximumFractionDigits: 2 }) : '';
        o.classList.toggle('neg', ok && total < -0.004);
        if (o.dataset.note) root.querySelector(o.dataset.note).textContent = !ok || Math.abs(total) < 0.005 ? '' : total > 0 ? o.dataset.pos : o.dataset.neg;
      });
    }
    function show() {
      fields.forEach(function (f) { f.value = answers[f.dataset.k] || ''; grow(f); });
      picks.forEach(function (p) { p.checked = (answers[p.name] || []).indexOf(p.value) > -1; });
      labelOptions(); calc();
    }
    function save() {
      answers = {};
      fields.forEach(function (f) { if (f.value.trim()) answers[f.dataset.k] = f.value; });
      picks.forEach(function (p) { if (p.checked) (answers[p.name] = answers[p.name] || []).push(p.value); });
      if (nosave) return;
      var all = load();
      if (Object.keys(answers).length) all[id] = answers; else delete all[id];
      say(store(all) ? 'Saved on this device.' : 'This browser is not saving answers. Print or copy them before you leave.');
    }

    fields.forEach(function (f) {
      var out = document.createElement('div');
      out.className = 'wsout' + (f.tagName === 'INPUT' ? ' one' : '');
      f.insertAdjacentElement('afterend', out);
      f.addEventListener('input', function () { grow(f); labelOptions(); calc(); save(); });
    });
    picks.forEach(function (p) { p.addEventListener('change', save); });

    function toPaper() {
      fields.forEach(function (f) {
        var o = f.nextElementSibling, v = f.value.trim();
        o.textContent = v;
        if (!v) for (var i = f.tagName === 'INPUT' ? 1 : 2; i; i--) o.appendChild(document.createElement('i'));
      });
    }
    window.addEventListener('beforeprint', toPaper);

    function asText() {
      var lines = [document.querySelector('h1').textContent.trim(), ''];
      root.querySelectorAll('.wsq, .wsr').forEach(function (q) {
        if (q.classList.contains('wsr')) {
          var bits = [].map.call(q.querySelectorAll('.wsf, output'), function (f) {
            var v = (f.tagName === 'OUTPUT' ? f.textContent : f.value).trim();
            return v ? f.getAttribute('aria-label').split(': ').pop() + ' ' + v : '';
          }).filter(Boolean);
          if (bits.length) lines.push(q.querySelector('.wsrl').textContent.trim() + ': ' + bits.join(', '));
          return;
        }
        var head = q.querySelector('.wsl, label');
        var got = [].map.call(q.querySelectorAll('.wsf'), function (f) {
          if (!f.value.trim()) return '';
          var l = q.querySelector('.ws2') && q.querySelector('label[for="' + f.id + '"]');
          return (l ? l.textContent.trim() + ': ' : '') + f.value.trim();
        }).filter(Boolean);
        var chosen = [].map.call(q.querySelectorAll('.wspick input:checked'), function (p) { return p.value; });
        if (chosen.length) got.unshift(chosen.join(', '));
        if (got.length) lines.push(head.innerText.replace(/\s+/g, ' ').trim(), got.join('\n'), '');
      });
      return lines.join('\n');
    }

    function on(name, fn) { root.querySelectorAll('[data-do="' + name + '"]').forEach(function (b) { b.addEventListener('click', function () { fn(b); }); }); }
    on('print', function () { toPaper(); window.print(); });
    on('copy', function () {
      var t = asText();
      function ok() { say('Copied. Paste it into a note, or a message to someone you trust.'); }
      function old() {
        var a = document.createElement('textarea');
        a.value = t; document.body.appendChild(a); a.select();
        var worked = false;
        try { worked = document.execCommand('copy'); } catch (e) {}
        a.remove();
        if (worked) ok(); else say('This browser would not copy. Try Print or save as PDF.');
      }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, old); else old();
    });
    on('clear', function (b) {
      if (!b.dataset.sure) {
        b.dataset.sure = '1'; b.textContent = 'Tap again to clear everything';
        setTimeout(function () { delete b.dataset.sure; b.textContent = 'Clear my answers'; }, 5000);
        return;
      }
      delete b.dataset.sure; b.textContent = 'Clear my answers';
      answers = {}; show(); save(); say(nosave ? 'Your answers are cleared.' : 'Your answers are cleared from this device.');
    });
    on('week', function () {
      if (!window.TW) return;
      var d = window.TW.load(), n = 0;
      d.week = d.week || {};
      root.querySelectorAll('.wsf[data-day]').forEach(function (f) {
        var v = f.value.trim(); if (!v) return;
        var day = d.week[f.dataset.day] = d.week[f.dataset.day] || {};
        day.t = Array.isArray(day.t) ? day.t : [];
        v = (f.dataset.pre || '') + v;
        if (day.t.indexOf(v) < 0) day.t.push(v);
        n++;
      });
      if (!n) { say('Write a plan for at least one day first.'); return; }
      window.TW.save(d);
      say('');
      msg.appendChild(document.createTextNode('Your week is in My Rhythm. '));
      var a = document.createElement('a'); a.href = (root.dataset.up === undefined ? '../' : root.dataset.up) + 'my-way.html#week'; a.textContent = 'See my week'; msg.appendChild(a);
    });
    show();
  });
})();
