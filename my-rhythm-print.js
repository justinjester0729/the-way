/* My Rhythm: Review & Print.
   Lays the plan out on US Letter pages, shows them as a preview, prints them, and can turn the same
   pages into a PDF. All of it happens in this browser. No plan is ever uploaded. */
(function () {
"use strict";
var R = window.RHY, esc = R.esc, obj = R.obj, list = R.list, DAYS = R.DAYS;
var INK = "#15211F", GRN = "#1B7557", RUST = "#A94120", PLUM = "#5E2D5A", BLUE = "#27699A";
var FMT = {
  fridge: ["Weekly Fridge Planner", "Your whole week at a glance, sideways on one page when it fits."],
  kitchen: ["Kitchen Planner", "Meals, shopping list, and recipes with steps."],
  full: ["Complete Weekly Plan", "Your week, plus the details for everything you chose."],
  shop: ["Shopping list", "Just the list, by store section."],
  cook: ["Cooking instructions", "Just the recipes."]
};
var fmt = "fridge", inc = {pray: false, notes: true, heart: true, kids: true, book: true, meals: true, move: true, hab: true};
var LANT = (function () { var s = document.querySelector(".v2logo svg"); return s ? uri(s.outerHTML.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg" width="406" height="630" color="' + INK + '"').replace(/ class="[^"]*"/, "")) : ""; })();
function uri(s) { return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(s); }
function ic(k, c) { return '<img class="ic" alt="" src="' + uri('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="' + (c || INK) + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + R.ICON[k] + "</svg>") + '">'; }

/* Plain boxes only: no ::before, no background pictures, so the PDF writer below can copy the page exactly. */
var CSS = ".pg{position:relative;box-sizing:border-box;background:#fff;color:" + INK + ";font:400 13.3px/1.35 'Hanken Grotesk',system-ui,sans-serif;display:flex;flex-direction:column;overflow:hidden;text-align:left;letter-spacing:normal}.pg *{box-sizing:border-box;margin:0;padding:0}" +
  ".pg.land{width:1056px;height:815px;padding:34px 36px 26px}.pg.port{width:816px;height:1055px;padding:42px 46px 30px}" +
  ".hd{display:flex;align-items:flex-end;justify-content:space-between;border-bottom:3px solid " + INK + ";padding-bottom:9px;flex:none}.br{display:flex;align-items:center;gap:9px}.br img{height:40px;width:26px}.br b{display:block;font-size:19px;line-height:1;font-weight:700}.br span{display:block;font-size:11.5px;line-height:1.2;font-weight:600;margin-top:4px}" +
  ".ti{text-align:center;font:600 31px/1 Newsreader,Georgia,serif}.dt{text-align:right;font:600 18px/1.15 Newsreader,Georgia,serif}.dt small{display:block;font:600 11.5px/1.3 'Hanken Grotesk',sans-serif}" +
  ".port .hd{padding-bottom:7px;border-bottom-width:2px}.port .br img{height:30px;width:20px}.port .br b{font-size:15px}.port .br span{font-size:10.5px;margin-top:3px}.port .ti{font-size:22px}.port .dt{font-size:15px}" +
  ".bd{flex:1;min-height:0;display:flex;flex-direction:column;padding-top:9px;overflow:hidden}.ft{flex:none;display:flex;justify-content:space-between;gap:20px;border-top:1px solid #B9B09D;padding-top:6px;font-size:11.5px;font-weight:600}.ft i{font:italic 400 14px/1.2 Newsreader,Georgia,serif}" +
  ".top{font-size:13px;margin-bottom:7px;flex:none}.gd{display:grid;border-left:1px solid #B9B09D;border-top:1px solid #B9B09D;flex:none}.gd>div{border-right:1px solid #B9B09D;border-bottom:1px solid #B9B09D;padding:5px 6px;min-width:0;overflow-wrap:anywhere}.gd .dh{border-bottom:2px solid " + INK + ";font:600 17px/1.1 Newsreader,Georgia,serif;padding:5px 6px 6px}.dh small{display:block;font:600 11.5px/1.3 'Hanken Grotesk',sans-serif}" +
  ".gd .rl{font-weight:700;font-size:11.5px;line-height:1.25;padding:6px 5px}.rl .ic{display:block;margin-bottom:3px}.ic{width:18px;height:18px}.gd p+p{margin-top:5px}.gd small{display:block;font-size:.89em;line-height:1.3;color:#3A4340}.gd .bx{display:flex;gap:5px;align-items:flex-start;margin-top:4px;font-size:.92em}.sq{flex:none;width:11px;height:11px;border:1.2px solid " + INK + ";border-radius:2px;margin-top:3px}" +
  ".nt{flex:1;min-height:0;margin-top:10px;overflow:hidden}.nt b{font:600 15px/1.2 Newsreader,Georgia,serif;display:block}.nt div{height:25px;border-bottom:1px solid #B9B09D}" +
  ".cl{display:flex;flex:none}.cl>div{min-width:0}.bk{display:flow-root;overflow-wrap:break-word}.bk h2{font:600 25px/1.15 Newsreader,Georgia,serif;padding:12px 0 6px}.bk h3{margin-top:7px;font:600 18px/1.2 Newsreader,Georgia,serif;padding:9px 0 3px;border-top:1.5px solid " + INK + "}.bk h3 small{font:600 12px/1.3 'Hanken Grotesk',sans-serif;display:block;padding-top:2px}.bk h4{font-weight:700;font-size:13.5px;line-height:1.3;border-bottom:1.3px solid " + INK + ";padding:9px 0 3px}.bk p{padding:2px 0 4px}.bk .sm{font-size:12px}.bk .li{display:flex;gap:7px;align-items:flex-start;padding:2.5px 0}.bk .li>b:first-child{flex:none;min-width:15px}.bk .li>span:last-of-type{min-width:0}.bk .sh{display:flex;gap:7px;align-items:flex-start;padding:3px 0;border-bottom:1px solid #DDD5C4}.sh span{flex:1;min-width:0}.sh b{flex:none;max-width:88px;text-align:right}.sh .sq,.li .sq{flex:none}.bk .ing{padding:2px 0 5px;font-size:12.7px}.ph{width:100%;height:300px;object-fit:contain}" +
  ".bk table{width:100%;border-collapse:collapse;table-layout:fixed}.bk th,.bk td{border:1px solid #B9B09D;padding:5px 7px;text-align:left;vertical-align:top;overflow-wrap:anywhere}.bk th{font-weight:700}.bk .th0{width:92px}";

/* ---------- Pages ---------- */
var stage, root;
function host() {
  if (stage) return;
  stage = document.createElement("div"); stage.setAttribute("aria-hidden", "true"); stage.style.cssText = "position:absolute;left:-12000px;top:0;width:1056px;height:0;overflow:visible";
  document.body.appendChild(stage); root = stage.attachShadow({mode: "open"}); root.innerHTML = "<style>" + CSS + "</style><div></div>"; root = root.lastChild;
}
function make(html) { var x = document.createElement("div"); x.innerHTML = html; return x.firstElementChild; }
function page(o, title, foot) {
  return make('<div class="pg ' + o + '"><div class="hd"><div class="br"><img alt="" src="' + LANT + '"><div><b>The Way</b><span>The Parish Church</span></div></div><div class="ti">' + title + '</div><div class="dt">' + esc(R.range(o === "land")) + "<small>" + R.dOf(6).getFullYear() + '</small></div></div><div class="bd"></div><div class="ft"><span>way.dentonparish.com</span>' + (foot ? "<i>" + foot + "</i>" : "") + '<span class="no"></span></div></div>');
}

/* ---------- The week as rows ---------- */
function visible(h) { return inc.hab && (inc.heart || h.p !== "Peace"); }
function rows(d, W) {
  var note = function (h) { return inc.notes && h.note ? "<small>" + esc(h.note) + "</small>" : ""; };
  var one = function (f) { return function (x) { return inc.meals && x[f] ? ["<p>" + esc(x[f]) + "</p>"] : []; }; };
  return [
    ["book", INK, "Bible reading", function (x) { return x.read.p ? ["<p><b>" + esc(x.read.p.map(function (y) { return y.t.replace(/ (\S*)$/, "\u00a0$1"); }).join(", ")) + "</b></p>"] : x.read.q ? ["<p><small>" + esc(x.read.q) + "</small></p>"] : []; }],
    ["way", INK, "The Way devotional", function (x) { return x.dev ? ["<p>" + esc(x.dev.t) + "</p>"] : []; }],
    ["pray", PLUM, "Pray for", function (x) { return inc.pray ? x.pray.map(function (p) { return "<p>" + esc(p) + "</p>"; }) : []; }],
    ["food", GRN, "Breakfast", one("b")], ["food", GRN, "Lunch", one("l")], ["food", GRN, "Dinner", one("d")],
    ["food", GRN, "Snacks and sides", function (x) { return inc.meals ? x.snack.map(function (s) { return "<p>" + esc(s.t) + "</p>"; }) : []; }],
    ["move", GRN, "Movement and rest", function (x) { return inc.move && x.m ? ["<p>" + esc(x.m) + "</p>"] : []; }],
    ["life", BLUE, "Practices", function (x) { return x.hab.filter(visible).map(function (h) { return "<p>" + esc(h.t) + (h.m ? " (" + h.m + "\u00a0min)" : "") + note(h) + "</p>"; }).concat(inc.hab && x.r ? ["<p>" + esc(x.r) + "</p>"] : []); }],
    ["family", RUST, "Family and kids", function (x) { return inc.kids && x.kids ? ["<p>" + esc(x.kids.mv) + "<small>Meal tip: " + esc(x.kids.tip) + '</small></p><div class="bx"><span class="sq"></span><span>We did it</span></div>'] : []; }]
  ].map(function (r) { return {i: r[0], c: r[1], l: r[2], v: W.map(r[3])}; }).filter(function (r) { return r.v.some(function (v) { return v.length; }); });
}
function gridHtml(W, rs, days, px) {
  return '<div class="gd" style="font-size:' + px + "px;grid-template-columns:78px repeat(" + days.length + ',minmax(0,1fr))"><div class="dh"></div>' + days.map(function (i) { return '<div class="dh">' + W[i].day + "<small>" + R.fmt(W[i].date) + "</small></div>"; }).join("") +
    rs.map(function (r) { return '<div class="rl">' + ic(r.i, r.c) + r.l + "</div>" + days.map(function (i) { return "<div>" + (r.v[i] || []).join("") + "</div>"; }).join(""); }).join("") + "</div>";
}
function fridge(d, W, out) {
  var rs = rows(d, W), bk = d.reading, top = inc.book && bk && bk.b ? '<p class="top"><b>Reading this season:</b> ' + esc(R.bookName(bk.b)) + (bk.a ? " \u00b7 " + esc(bk.a) : "") + "</p>" : "";
  var mem = R.memory(d), foot = mem.length ? "Memorizing: " + mem.map(esc).join("; ") : "", ALL = [0, 1, 2, 3, 4, 5, 6];
  function sheet(rr, days, px) { // a page if everything fits, or nothing
    var p = page("land", "My Rhythm", foot), b = p.querySelector(".bd"); root.appendChild(p); b.innerHTML = top + gridHtml(W, rr, days, px);
    var g = b.querySelector(".gd"), free = b.clientHeight - 18 - g.offsetHeight - (top ? b.querySelector(".top").offsetHeight + 7 : 0);
    if (free < 0) { p.remove(); return null; }
    p._free = free; p._n = rr.length; return p;
  }
  function finish(p) { // use the open space: roomier rows, then a place to write
    var g = p.querySelector(".gd"), extra = Math.min(p._free > 170 ? p._free - 150 : p._free, p._n * 34), each = Math.floor(extra / p._n);
    g.querySelectorAll(".rl").forEach(function (e) { e.style.minHeight = e.offsetHeight + each + "px"; });
    var left = p._free - each * p._n;
    if (left > 90) g.insertAdjacentHTML("afterend", '<div class="nt"><b>This week I want to remember</b>' + new Array(Math.floor((left - 40) / 25) + 1).join("<div></div>") + "</div>");
    out.push(p);
  }
  var p = null;
  [13.3, 12.7, 12].some(function (z) { return p = sheet(rs, ALL, z); });
  if (p) return finish(p);
  // Too much for one page: give the days more room before anything gets smaller, and never cut words off.
  [[0, 1, 2, 3], [4, 5, 6]].forEach(function (days) {
    var q = null; [13.3, 12.7].some(function (z) { return q = sheet(rs, days, z); });
    if (q) return finish(q);
    var todo = [];
    rs.forEach(function (r) { var n = Math.max.apply(0, days.map(function (i) { return r.v[i].length; })), k = 4; for (var a = 0; a < n; a += k) todo.push({i: r.i, c: r.c, l: r.l + (a ? " (continued)" : ""), v: r.v.map(function (v) { return v.slice(a, a + k); })}); });
    while (todo.length) { var n = todo.length, s = null; while (n && !(s = sheet(todo.slice(0, n), days, 12.7))) n--; if (!s) { n = 1; s = sheet(todo.slice(0, 1), days, 9) || page("land", "My Rhythm", foot); s._free = s._free || 0; s._n = 1; } finish(s); todo = todo.slice(n); }
  });
}

/* ---------- Text that flows down columns and onto new pages ---------- */
function flow(title, out) {
  var p = null, left = 0, H = 0, W = 816 - 92;
  function fresh() { p = page("port", title, ""); root.appendChild(p); out.push(p); H = left = p.querySelector(".bd").clientHeight - 9; }
  function measure(bl, w) { var m = make('<div class="pg port" style="height:auto;width:' + w + 'px;padding:0;display:block"></div>'); m.innerHTML = bl.map(function (b) { return '<div class="bk">' + b.h + "</div>"; }).join(""); root.appendChild(m); var h = [].map.call(m.children, function (e) { return Math.ceil(e.getBoundingClientRect().height); }); m.remove(); return h; }
  function fill(h, bl, n, cap) { // how the blocks fall into n columns that are cap tall
    var cols = [], i = 0;
    while (cols.length < n && i < bl.length) {
      var s = i, t = 0; while (i < bl.length && t + h[i] <= cap) t += h[i++];
      while (i > s && i < bl.length && bl[i - 1].k) i--; // keep a heading with what follows
      if (i === s) { if (cap >= H) { i++; } else return null; }
      cols.push([s, i]);
    }
    return {c: cols, n: i};
  }
  return {
    add: function (bl, n) {
      n = n || 1; if (!bl.length) return; var gap = 26, w = (W - gap * (n - 1)) / n, h = measure(bl, w), need = h[0] + (bl[0].k && h[1] ? h[1] : 0);
      while (bl.length) {
        if (!p || left < Math.max(need, n > 1 ? 130 : 0)) fresh();
        var f = fill(h, bl, n, left), cap = left;
        if (!f || !f.n) { if (left === H) { f = {c: [[0, 1]], n: 1}; } else { fresh(); continue; } }
        if (f.n === bl.length && n > 1) { var lo = Math.max.apply(0, h), hi = left; while (hi - lo > 6) { var md = (lo + hi) / 2, g = fill(h, bl, n, md); if (g && g.n === bl.length) hi = md; else lo = md; } f = fill(h, bl, n, hi) || f; cap = hi; }
        var use = Math.max.apply(0, f.c.map(function (c) { var t = 0; for (var i = c[0]; i < c[1]; i++) t += h[i]; return t; }));
        p.querySelector(".bd").appendChild(make('<div class="cl" style="gap:' + gap + "px;height:" + use + 'px">' + f.c.map(function (c) { return '<div style="width:' + w + 'px">' + bl.slice(c[0], c[1]).map(function (b) { return '<div class="bk">' + b.h + "</div>"; }).join("") + "</div>"; }).join("") + "</div>"));
        left -= use; bl = bl.slice(f.n); h = h.slice(f.n); need = bl.length ? h[0] + (bl[0].k && h[1] ? h[1] : 0) : 0;
      }
    }
  };
}
function H2(t, note) { return {h: "<h2>" + t + "</h2>" + (note ? "<p>" + note + "</p>" : ""), k: 1}; }
function LI(n, t) { return {h: '<div class="li"><b>' + n + "</b><span>" + t + "</span></div>"}; }
function paras(t) { var a = []; String(t).split(/\n+/).forEach(function (x) { x = x.trim(); while (x.length > 420) { var i = x.lastIndexOf(" ", 420); if (i < 1) i = 420; a.push(x.slice(0, i)); x = x.slice(i).trim(); } if (x) a.push(x); }); return a.map(function (x) { return {h: "<p>" + esc(x) + "</p>"}; }); }
function mealTable(W) {
  return [H2("Meals this week")].concat([{h: '<table><tr><th class="th0">Day</th><th>Breakfast</th><th>Lunch</th><th>Dinner</th></tr></table>', k: 1}], W.filter(function (x) { return x.b || x.l || x.d || x.snack.length; }).map(function (x) {
    return {h: '<table><tr><th class="th0">' + x.day + "</th><td>" + esc(x.b) + "</td><td>" + esc(x.l) + "</td><td>" + esc(x.d) + (x.snack.length ? '<p class="sm"><b>Snacks and sides:</b> ' + x.snack.map(function (s) { return esc(s.t); }).join(", ") + "</p>" : "") + "</td></tr></table>"};
  }));
}
function shopping(f, d) {
  var B = R.shBuild(d), s = B.s, have = [], P = B.g.map(function (g) { return {n: g.n, i: g.i.filter(function (r) { if (s.have[r.k]) { have.push(r.n); return false; } return true; })}; }).filter(function (g) { return g.i.length; });
  if (!P.length && !have.length) return;
  var m = B.m.map(function (o) { return [o, R.shTimes(d, s, o)]; }).filter(function (x) { return x[1]; });
  f.add([H2("Shopping list", (+d.hh ? "For " + d.hh + (d.hh === 1 ? " person" : " people") + ". " : "") + (function () { var o = m.filter(function (x) { return x[1] !== 1; }).map(function (x) { return esc(R.RX.r[x[0].c].t) + " (" + (x[1] === .5 ? "half" : x[1] + " times") + ")"; }); return m.length ? "One batch of each recipe" + (o.length ? ", except " + o.join(", ") : "") + "." : ""; })())]);
  var b = []; P.forEach(function (g) { b.push({h: "<h4>" + esc(g.n) + "</h4>", k: 1}); g.i.forEach(function (r) { b.push({h: '<div class="sh"><span class="sq" style="flex:none"></span><span>' + esc(r.n) + (r.opt ? " (optional)" : "") + "</span>" + (r.a ? "<b>" + esc(r.a) + "</b>" : "") + "</div>"}); }); });
  f.add(b, 3);
  if (have.length) f.add([{h: '<p class="sm"><b>Already at home:</b> ' + have.map(esc).join(", ") + "</p>"}]);
}
function recipes(f, d) {
  var s = R.shBuild(d), M = s.m; if (!M.length) return;
  f.add([H2("Recipes and cooking instructions")]);
  var b = [];
  M.forEach(function (o) {
    var r = R.RX.r[o.c], t = R.shTimes(d, s.s, o);
    b.push({h: "<h3>" + esc(r.t) + "<small>" + R.shDays(o) + (r.p.length ? " \u00b7 " + r.p.slice(0, 2).map(esc).join(" \u00b7 ") : "") + "</small></h3>" + (t > 1 ? '<p class="sm"><b>You planned ' + t + " batches. Amounts below are for one.</b></p>" : t === .5 ? '<p class="sm"><b>You planned half a batch. Amounts below are for a full one.</b></p>' : ""), k: 1});
    if (r.ph && !r.s.length) b.push({h: '<img class="ph" alt="" src="' + esc(r.ph) + '">'});
    if (r.i.length) for (var a = 0; a < r.i.length; a += 14) b.push({h: '<p class="ing">' + (a ? "" : "<b>Ingredients:</b> ") + r.i.slice(a, a + 14).map(esc).join("; ") + (a + 14 < r.i.length ? ";" : "") + "</p>", k: !a});
    r.s.forEach(function (x, i) { b.push(LI(i + 1, esc(x) + (/[.!]$/.test(x) ? "" : "."))); });
    [["Food safety", r.f], ["Allergens", r.a], ["Swap", r.w]].forEach(function (x) { if (x[1]) b.push({h: '<p class="sm"><b>' + x[0] + ":</b> " + esc(x[1]) + "</p>"}); });
  });
  f.add(b, 2);
}
function workouts(f, d, W) {
  var V = []; W.forEach(function (x) { if (x.m && V.indexOf(x.m) < 0) V.push(x.m); }); if (!V.length) return;
  f.add([H2("Movement and rest", "Go at your pace. Stop any activity that causes pain, dizziness or shortness of breath.")]);
  var b = [];
  V.forEach(function (v) {
    var w = obj(obj(d.wbd)[v]), n = (list(w.list).length ? w.list : String(obj(d.wbx)[v] || "").split(" + ")[0].split(", ").map(function (x) { return {n: x, s: ""}; })).filter(function (x) { return R.DATA.EX[x.n]; }), detail = obj(d.wbx)[v], ex = [];
    W.forEach(function (x) { if (x.m !== v || !x.ex.length) return; var k = x.ex.join("\n"), g = ex.filter(function (y) { return y.k === k; })[0]; if (g) g.d.push(x.day); else ex.push({k: k, d: [x.day], a: x.ex}); });
    var all = R.daysWith(d, function (y) { return y.m === v; }).length, info = esc(detail || (ex.length && R.mvInfo(d, v) === R.INFO.other ? "" : R.mvInfo(d, v)[1]));
    b.push({h: "<h3>" + esc(v) + "<small>" + R.shortDays(R.daysWith(d, function (y) { return y.m === v; })) + "</small></h3>" + (n.length ? "<p>" + (w.sum ? "<b>" + esc(w.sum) + "</b><br>" : "") + "<b>Warm up, 5 min:</b> March or walk in place, arm circles, 10 easy squats.</p>" : info ? "<p>" + info + "</p>" : ""), k: n.length > 0 || ex.length > 0});
    n.forEach(function (x, i) { b.push(LI(i + 1, "<b>" + esc(x.n) + "</b>" + (x.s ? " \u00b7 " + esc(x.s) : "") + "<br>" + (R.DATA.EQ[x.n] ? esc(R.DATA.EQ[x.n]) + ". " : "") + esc(R.DATA.EX[x.n][0]))); });
    if (n.length) b.push({h: "<p>" + (/ \+ /.test(detail || "") ? "<b>Cardio finish:</b> " + esc(detail.split(" + ").pop()) + "<br>" : "") + "<b>Cool down, 5 min:</b> Easy walk, then gentle stretches for hips, legs, chest and back.</p>" + (w.sum ? "" : '<p class="sm">Your sets and reps are in Create My Workout. Save the plan again there to print them here.</p>')});
    ex.forEach(function (g) { if (ex.length > 1 || g.d.length < all) b.push({h: "<h4>" + R.shortDays(g.d) + "</h4>", k: 1}); g.a.forEach(function (x, i) { b.push(LI(i + 1, esc(x))); }); });
  });
  f.add(b, 2);
}
function practices(f, d, W) {
  var V = []; W.forEach(function (x) { x.hab.filter(visible).forEach(function (h) { if (!V.some(function (y) { return y.v === h.v; })) V.push(h); }); }); if (!V.length) return;
  f.add([H2("Practices")]);
  f.add(V.map(function (h) { return {h: "<h3>" + esc(h.t) + "<small>" + R.shortDays(R.daysWith(d, function (w) { return list(w.t).indexOf(h.v) >= 0; })) + (h.m ? " \u00b7 " + h.m + " min" : "") + "</small></h3>" + (h.x ? "<p>" + esc(h.x.how) + " " + esc(h.x.ref) + "</p>" : "") + (inc.notes && h.note ? "<p><b>My reminder:</b> " + esc(h.note) + "</p>" : "")}; }), 2);
}
function mine(f, d, W) {
  if (inc.notes && d.wnote && d.wnote.trim()) f.add([H2("Notes for this week")].concat(paras(d.wnote)));
  if (inc.pray) { var P = []; W.forEach(function (x) { x.pray.forEach(function (p) { if (P.indexOf(p) < 0) P.push(p); }); }); if (P.length) f.add([H2("Praying for")].concat(P.map(function (p) { return {h: '<div class="li"><span class="sq"></span><span>' + esc(p) + " \u00b7 " + R.shortDays(DAYS.filter(function (x, i) { return W[i].pray.indexOf(p) >= 0; })) + "</span></div>"}; })), 1); }
}
function build(k) {
  host(); root.innerHTML = ""; var d = R.L(), W = R.week(d), out = [], ml = W.some(function (x) { return x.b || x.l || x.d || x.snack.length; }), f;
  if (k === "fridge" || k === "full") fridge(d, W, out);
  if (k !== "fridge") {
    f = flow({full: "My Rhythm", kitchen: "Kitchen Planner", shop: "Shopping List", cook: "Cooking"}[k], out);
    if (k === "kitchen" || (k === "full" && inc.meals)) { if (ml) f.add(mealTable(W)); shopping(f, d); recipes(f, d); }
    if (k === "shop") shopping(f, d);
    if (k === "cook") recipes(f, d);
    if (k === "full") { if (inc.move) workouts(f, d, W); if (inc.hab) practices(f, d, W); mine(f, d, W); }
  }
  out.forEach(function (p, i) { p.querySelector(".no").textContent = out.length > 1 ? "Page " + (i + 1) + " of " + out.length : ""; });
  return out;
}

/* ---------- The Review screen ---------- */
var BOX = [["pray", "My prayer intentions", "Left off unless you tick this"], ["notes", "My notes and reminders"], ["heart", "Heart & Mind practices"], ["kids", "Family and kids"], ["book", "The book I am reading"], ["meals", "Meals"], ["move", "Movement and rest"], ["hab", "Practices"]];
function $(id) { return document.getElementById(id); }
function controls(d) {
  $("mrFmt").innerHTML = Object.keys(FMT).map(function (k) { return k.length > 4 || k === "full" || k === fmt ? '<button type="button" role="radio" data-fmt="' + k + '" aria-checked="' + (fmt === k) + '" tabindex="' + (fmt === k ? 0 : -1) + '"><b>' + FMT[k][0] + "</b><span>" + FMT[k][1] + "</span></button>" : ""; }).join("");
  var W = R.week(d), hb = W.some(function (x) { return x.hab.length || x.r; }), show = {pray: W.some(function (x) { return x.pray.length; }), notes: d.wnote || W.some(function (x) { return x.hab.some(function (h) { return h.note; }); }), heart: W.some(function (x) { return x.hab.some(function (h) { return h.p === "Peace"; }); }), kids: d.kids, book: d.reading && d.reading.b, meals: W.some(function (x) { return x.b || x.l || x.d || x.snack.length; }), move: W.some(function (x) { return x.m; }), hab: hb};
  var a = fmt === "fridge" || fmt === "full" ? BOX.filter(function (b) { return show[b[0]]; }) : [];
  $("mrInc").innerHTML = a.length ? '<fieldset><legend>What to include</legend><div class="gr">' + a.map(function (b) { return '<label class="ck"><input type="checkbox" data-inc="' + b[0] + '"' + (inc[b[0]] ? " checked" : "") + "> <span>" + b[1] + (b[2] ? "<small>" + b[2] + "</small>" : "") + "</span></label>"; }).join("") + "</div></fieldset>" : "";
}
var EMPTY = {kitchen: "Choose some meals and your Kitchen Planner will appear here.", shop: "Your shopping list is empty.", cook: "Choose some meals and their recipes will appear here."};
function preview() {
  if (R.curV() !== "review") return;
  controls(R.L()); var out = build(fmt), box = $("mrPv"), at = box.scrollTop; $("mrPdfOut").innerHTML = "";
  $("mrPdf").disabled = $("mrPrint").disabled = !out.length;
  $("mrPvH").textContent = "Preview" + (out.length ? ": " + out.length + (out.length === 1 ? " page" : " pages") : "");
  if (!out.length) { box.innerHTML = '<p class="note">' + EMPTY[fmt] + ' <a href="#meals">Plan meals \u203a</a></p>'; return; }
  box.innerHTML = ""; var w = Math.min(box.clientWidth, 900);
  out.forEach(function (p, i) {
    var L = p.classList.contains("land"), pw = L ? 1056 : 816, z = Math.min(w, L ? 900 : 660) / pw, g = make('<div class="mrpg"><div class="fr" style="width:' + pw * z + "px;height:" + (L ? 816 : 1056) * z + 'px"><div style="transform:scale(' + z + ')"></div></div></div>');
    shadow(g.querySelector(".fr>div"), p); box.appendChild(g);
  });
  box.scrollTop = at;
}
function shadow(el, p) { var s = el.attachShadow({mode: "open"}); s.innerHTML = "<style>" + CSS + "</style>"; s.appendChild(p.cloneNode(true)); }
function fillPrint(k) {
  var h = $("mrPrintHost"); h.innerHTML = "";
  build(k).forEach(function (p) { var e = document.createElement("div"); e.className = "pp " + (p.classList.contains("land") ? "land" : "port"); shadow(e, p); h.appendChild(e); });
}
function pictures(r) { return Promise.all([].map.call(r.querySelectorAll("img"), function (i) { return i.decode ? i.decode().catch(function () {}) : 0; })); }
var printing = 0;
window.addEventListener("beforeprint", function () { if (!printing) { var v = R.curV(); fillPrint(v === "shop" ? "shop" : v === "cook" ? "cook" : v === "review" ? fmt : "fridge"); } });
window.addEventListener("afterprint", function () { printing = 0; });
$("mrPrint").onclick = function () { fillPrint(fmt); printing = 1; Promise.all([].map.call($("mrPrintHost").children, function (e) { return pictures(e.shadowRoot); })).then(function () { window.print(); setTimeout(function () { printing = 0; }, 1500); }); };
document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-fmt]"); if (b) { fmt = b.dataset.fmt; preview(); document.querySelector('[data-fmt="' + fmt + '"]').focus(); } });
$("mrFmt").addEventListener("keydown", function (e) { var n = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key]; if (!n) return; e.preventDefault(); var a = [].slice.call(this.children), i = a.indexOf(e.target.closest("[data-fmt]")); a[(i + n + a.length) % a.length].click(); });
document.addEventListener("change", function (e) { var k = e.target.dataset && e.target.dataset.inc; if (k) { inc[k] = e.target.checked; preview(); var b = document.querySelector('[data-inc="' + k + '"]'); if (b) b.focus(); } });
var rz; window.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(function () { if (R.curV() === "review" && !printing && Math.abs(($("mrPv").dataset.w || 0) - $("mrPv").clientWidth) > 4) { $("mrPv").dataset.w = $("mrPv").clientWidth; preview(); } }, 200); });

/* ---------- PDF ---------- */
// Paint each laid-out page onto a canvas, then wrap the pictures in a PDF with a hidden, searchable text layer.
var Z = 2.2;
function paint(p) {
  var L = p.classList.contains("land"), w = L ? 1056 : 816, h = L ? 816 : 1056, c = document.createElement("canvas"), g = c.getContext("2d"), o = p.getBoundingClientRect(), words = [];
  c.width = Math.round(w * Z); c.height = Math.round(h * Z); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.scale(Z, Z); g.textBaseline = "alphabetic";
  function line(x1, y1, x2, y2, s, n) { g.strokeStyle = s; g.lineWidth = n; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
  function word(t, r, s, up) {
    var x = r.left - o.left, y = r.top - o.top, z = parseFloat(s.fontSize); if (up) t = t.toUpperCase();
    g.font = (s.fontStyle === "italic" ? "italic " : "") + s.fontWeight + " " + z + "px " + s.fontFamily; g.fillStyle = s.color;
    var m = g.measureText(t), a = m.fontBoundingBoxAscent, b = m.fontBoundingBoxDescent; if (!(a > 0)) { a = z * .95; b = z * .3; }
    var base = y + (r.height - a - b) / 2 + a, k = m.width ? r.width / m.width : 1;
    g.save(); g.translate(x, base); g.scale(k, 1); g.fillText(t, 0, 0); g.restore(); words.push([t, x, base, z, r.width]);
  }
  function walk(e) {
    var s = getComputedStyle(e); if (s.display === "none") return; var r = e.getBoundingClientRect(), x = r.left - o.left, y = r.top - o.top;
    if (e.tagName === "IMG") { if (e.naturalWidth || /svg/.test(e.src)) { var nw = e.naturalWidth || r.width, nh = e.naturalHeight || r.height, q = Math.min(r.width / nw, r.height / nh); try { g.drawImage(e, x + (r.width - nw * q) / 2, y + (r.height - nh * q) / 2, nw * q, nh * q); } catch (z) {} } return; }
    var B = ["Top", "Right", "Bottom", "Left"].map(function (k) { return s["border" + k + "Style"] === "none" ? 0 : parseFloat(s["border" + k + "Width"]); }), col = function (k) { return s["border" + k + "Color"]; };
    if (B[0]) line(x, y + B[0] / 2, x + r.width, y + B[0] / 2, col("Top"), B[0]);
    if (B[1]) line(x + r.width - B[1] / 2, y, x + r.width - B[1] / 2, y + r.height, col("Right"), B[1]);
    if (B[2]) line(x, y + r.height - B[2] / 2, x + r.width, y + r.height - B[2] / 2, col("Bottom"), B[2]);
    if (B[3]) line(x + B[3] / 2, y, x + B[3] / 2, y + r.height, col("Left"), B[3]);
    e.childNodes.forEach(function (n) {
      if (n.nodeType === 1) return walk(n); if (n.nodeType !== 3) return;
      var re = /\S+/g, m, u = document.createRange(), up = s.textTransform === "uppercase";
      while ((m = re.exec(n.data))) {
        u.setStart(n, m.index); u.setEnd(n, m.index + m[0].length); var a = u.getClientRects();
        if (a.length === 1) word(m[0], a[0], s, up);
        else { // a long word broken across lines
          var run = "", box = null, chars = Array.from(m[0]), at = m.index;
          chars.forEach(function (ch) { u.setStart(n, at); u.setEnd(n, at += ch.length); var q = u.getBoundingClientRect(); if (box && Math.abs(q.top - box.top) > 2) { word(run, box, s, up); run = ""; box = null; } run += ch; box = box ? {left: box.left, top: box.top, height: box.height, width: q.right - box.left} : {left: q.left, top: q.top, height: q.height, width: q.width}; });
          if (box) word(run, box, s, up);
        }
      }
    });
  }
  walk(p);
  return {c: c, w: w * .75, h: h * .75, words: words};
}
var WIN = {"\u2013": 150, "\u2014": 151, "\u2018": 145, "\u2019": 146, "\u201c": 147, "\u201d": 148, "\u2022": 149, "\u2026": 133, "\u2122": 153, "\u20ac": 128};
function pdfText(t) { return "<" + Array.from(t).map(function (c) { var n = WIN[c] || c.codePointAt(0); if (n > 255) n = 63; return ("0" + n.toString(16)).slice(-2); }).join("") + ">"; }
function pdf(pages) { // [{jpg: Uint8Array, cw, ch, w, h, words}]
  var parts = [], len = 0, off = [], enc = new TextEncoder(), g = document.createElement("canvas").getContext("2d");
  function put(x) { var b = typeof x === "string" ? enc.encode(x) : x; parts.push(b); len += b.length; }
  function objn(n, head, body) { off[n] = len; put(n + " 0 obj\n" + head); if (body) { put("\nstream\n"); put(body); put("\nendstream"); } put("\nendobj\n"); }
  put("%PDF-1.4\n%"); put(new Uint8Array([226, 227, 207, 211, 10]));
  var N = pages.length, first = 5; g.font = "100px Helvetica, Arial, sans-serif";
  objn(1, "<</Type/Catalog/Pages 2 0 R/Lang(en-US)/ViewerPreferences<</DisplayDocTitle true>>>>");
  objn(2, "<</Type/Pages/Count " + N + "/Kids[" + pages.map(function (p, i) { return first + i * 3 + " 0 R"; }).join(" ") + "]>>");
  objn(3, "<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>");
  objn(4, "<</Title(My Rhythm)/Creator(The Way, The Parish Church)>>");
  pages.forEach(function (p, i) {
    var n = first + i * 3, t = "q " + p.w + " 0 0 " + p.h + " 0 0 cm /I Do Q\nBT 3 Tr\n" + p.words.map(function (w) { var z = w[3] * .75, k = g.measureText(w[0]).width / 100 * z; return "/F " + z.toFixed(2) + " Tf " + (k ? w[4] * .75 / k * 100 : 100).toFixed(1) + " Tz 1 0 0 1 " + (w[1] * .75).toFixed(2) + " " + (p.h - w[2] * .75).toFixed(2) + " Tm " + pdfText(w[0] + " ") + " Tj"; }).join("\n") + "\nET", b = enc.encode(t);
    objn(n, "<</Type/Page/Parent 2 0 R/MediaBox[0 0 " + p.w + " " + p.h + "]/Resources<</XObject<</I " + (n + 1) + " 0 R>>/Font<</F 3 0 R>>>>/Contents " + (n + 2) + " 0 R>>");
    objn(n + 1, "<</Type/XObject/Subtype/Image/Width " + p.cw + "/Height " + p.ch + "/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length " + p.jpg.length + ">>", p.jpg);
    objn(n + 2, "<</Length " + b.length + ">>", b);
  });
  var x = len, T = first + N * 3; put("xref\n0 " + T + "\n0000000000 65535 f \n"); for (var i = 1; i < T; i++) put(("0000000000" + off[i]).slice(-10) + " 00000 n \n");
  put("trailer\n<</Size " + T + "/Root 1 0 R/Info 4 0 R>>\nstartxref\n" + x + "\n%%EOF");
  return new Blob(parts, {type: "application/pdf"});
}
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
function fonts() { var f = document.fonts; return f && f.load ? Promise.race([Promise.all(["400 13px 'Hanken Grotesk'", "600 13px 'Hanken Grotesk'", "700 13px 'Hanken Grotesk'", "600 20px Newsreader", "italic 400 14px Newsreader"].map(function (x) { return f.load(x).catch(function () {}); })), wait(4000)]) : Promise.resolve(); }
function makePdf(k) {
  return fonts().then(function () {
    var out = build(k), done = [], run = Promise.resolve();
    return pictures(root).then(function () {
      out.forEach(function (p) { run = run.then(function () { var q = paint(p); return new Promise(function (ok, no) { q.c.toBlob(function (b) { if (!b) return no(new Error("no picture")); b.arrayBuffer().then(function (a) { done.push({jpg: new Uint8Array(a), blob: b, cw: q.c.width, ch: q.c.height, w: q.w, h: q.h, words: q.words}); q.c.width = 1; ok(); }, no); }, "image/jpeg", .9); }); }); });
      return run.then(function () { return {pdf: pdf(done), pages: done}; });
    });
  });
}
var urls = [];
$("mrPdf").onclick = function () {
  var box = $("mrPdfOut"), btn = this, k = fmt; btn.disabled = true; box.innerHTML = "<p>Making your PDF\u2026</p>"; urls.forEach(URL.revokeObjectURL); urls = [];
  makePdf(k).then(function (r) {
    var name = "My-Rhythm-" + {fridge: "Fridge-Planner", kitchen: "Kitchen-Planner", full: "Complete-Plan", shop: "Shopping-List", cook: "Cooking"}[k] + "-" + R.mon() + ".pdf", u = URL.createObjectURL(r.pdf), file = null, can = false;
    try { file = new File([r.pdf], name, {type: "application/pdf"}); can = !!(navigator.canShare && navigator.canShare({files: [file]})); } catch (e) {}
    urls.push(u); btn.disabled = false;
    box.innerHTML = '<div class="mrnote"><p><b>Your PDF is ready.</b></p><div class="mrbt"><a class="btn" id="mrDl" download="' + name + '" href="' + u + '">Download PDF</a>' + (can ? '<button type="button" class="btn o" id="mrSh">Share or save</button>' : "") + '</div><details class="mrdt"><summary>Not working in the church app?</summary><p>Press and hold a page below to save it as a picture.</p><div class="mrpics"></div></details></div>';
    if (can) $("mrSh").onclick = function () { navigator.share({files: [file], title: "My Rhythm"}).catch(function () {}); };
    box.querySelector("details").addEventListener("toggle", function () { var q = this.querySelector(".mrpics"); if (this.open && !q.children.length) r.pages.forEach(function (p, i) { var v = URL.createObjectURL(p.blob); urls.push(v); var im = new Image(); im.src = v; im.alt = "Page " + (i + 1) + " of your plan"; q.appendChild(im); }); });
    $("mrDl").focus();
  }).catch(function () { btn.disabled = false; box.innerHTML = "<p><b>This browser could not make the PDF.</b> Try Print and choose Save as PDF.</p>"; });
};
window.RHYP = {preview: preview, pick: function (k) { if (FMT[k]) fmt = k; }, build: build, makePdf: makePdf};
fonts().then(preview);
})();
