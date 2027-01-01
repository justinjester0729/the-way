/* My Rhythm: the weekly planner for The Way.
   Everything stays in this browser (localStorage key "theway.v1"). Nothing is sent anywhere.

   How the data works
   - d.week      The week being planned right now. Other pages on The Way write here too
                 ("Add to my week", meal plans, Create My Workout), so its shape must not change:
                 d.week[Day] = {b, l, d: meals, m: movement, t: [practices], r: note, pf: prayer}.
   - d.wkOf      The Monday that d.week belongs to, as "2027-01-04".
   - d.weeks     Every other week, by its Monday. Weeks move in and out of d.week when people switch.
   - d.wkSnap    d.week as this page last saved it, to notice things added from other pages.
   - w.pr        Prayer intentions as a list. w.pf keeps the same words as one line, as before.
   - w.sn        Snacks people wrote or imported, as a list. Snack recipes from other pages stay in t.
   - w.ex        Exercises for that day, as a list. w.exm is the movement they belong to, so they
                 step aside if that day's movement changes. */
(function () {
"use strict";
var DATA = window.RHY_DATA, REC = DATA.REC, PLAN = DATA.PLAN, BK = DATA.BK, RX = DATA.RX, IDEAS = DATA.IDEAS, TW = window.TW, BBR = window.BBR;
var KEY = "theway.v1", BACKUP = "theway.v1.before-weeks", PK = "theway.recipephotos";
var DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
var DEV = {Monday: "Walk Like Jesus", Wednesday: "Live Like Jesus", Friday: "Multiply Like Jesus"}, DEVFIRST = "2027-01-04", DEVURL = "https://dentonparish.com/the-way?app=1";
var RD = [["", "2027 Bible Reading Plan", "Our church reads this together"], ["f", "Foundations · Mark", "Group book"], ["r", "Rooted · Matthew", "Group book"], ["o", "Outward · John", "Group book"], ["b", "A book of the Bible", "Choose your own book and pace"]];
var LAB = {b: "Breakfast", l: "Lunch", d: "Dinner"}, CATS = {b: ["breakfasts"], l: ["lunches"], d: ["dinners", "open-table"]};
var MV = ["Walk", "Walk-run", "Run", "Bike", "Home workout", "Gym workout", "Rest"];
var MVIMG = {Walk: "cardio-walk", "Walk-run": "cardio-walkrun", Run: "cardio-run", Bike: "cardio-bike", "Home workout": "bodyweight-squat", "Gym workout": "goblet-squat"};
var AREA = {
  Family: {n: "Home & Family", c: "#A94120", img: "img/heroes/home.jpg"},
  Work: {n: "Work & Calling", c: "#27699A", img: "img/heroes/work.jpg"},
  Peace: {n: "Heart & Mind", c: "#5E2D5A", img: "img/heroes/heart.jpg"},
  Money: {n: "Money & Generosity", c: "#7E5800", img: "img/heroes/money.jpg"}
};
// "Money: " entries are replaced by Build My Money Plan, so people's own money practices use "Generosity: ".
var PRE = {Family: "Family", Work: "Work", Peace: "Peace", Money: "Money", Generosity: "Money"};
var KMV = ["Family walk after dinner", "Dance party: 3 songs", "Bike or scooter ride around the block", "Backyard tag or catch", "Playground at the park", "Living-room obstacle course", "Slow family walk and rest"];
var KTIP = ["Let them help stir, pour or measure", "Serve sauces and toppings on the side", "Let them build their own plate", "Add one fruit or veggie they already like", "Offer a small \u201ctry it\u201d bite, no pressure", "Cut it into strips or fun shapes", "Let them set the table and pick the music"];
var VERSE = "\u201cBlessed is the man who trusts in the LORD, whose trust is the LORD. He is like a tree planted by water, that sends out its roots by the stream, and does not fear when heat comes, for its leaves remain green, and is not anxious in the year of drought, for it does not cease to bear fruit.\u201d", VREF = "Jeremiah 17:7\u20138 (ESV)";

function $(id) { return document.getElementById(id); }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (m) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;"}[m]; }); }
var ICON = {
  book: '<path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5v-13C17 4 14 4.500 12 6zM12 6v13"/>',
  pray: '<path d="M12 20s-7-4.500-7-10a4 4 0 0 1 7-2.500A4 4 0 0 1 19 10c0 5.500-7 10-7 10z"/>',
  food: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 0-3 3-3 6s1 3 3 3v9"/>',
  move: '<path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12"/>',
  life: '<path d="M12 21V11M12 14c0-4-3-6-7-6 0 4 3 6 7 6zM12 11c0-4 3-7 7-7 0 5-3 7-7 7z"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  save: '<path d="M7 4h10v16l-5-4-5 4z"/>',
  print: '<path d="M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z"/>',
  way: '<path d="M9 9h6l3 6a5 5 0 0 1-5 6h-2a5 5 0 0 1-5-6zM10 3h4l1 3H9zM9 9V6M15 9V6"/>',
  family: '<circle cx="8" cy="8" r="3"/><circle cx="17" cy="10" r="2.200"/><path d="M3 20c0-4 2-6 5-6s5 2 5 6M14 20c0-3 1-5 3-5s4 2 4 5"/>',
  rest: '<path d="M19 14.500A8 8 0 1 1 9.500 5a6.500 6.500 0 0 0 9.500 9.500z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 13l4 4L19 7"/>', swap: '<path d="M4 9h13l-3-3M20 15H7l3 3"/>'
};
function icon(k, cls) { return '<svg class="mri' + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + "</svg>"; }

/* ---------- Weeks ---------- */
var T, MON;
function mid(x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()); }
function today() { T = mid(new Date()); return T; }
function monOf(x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate() - ((x.getDay() + 6) % 7)); }
function iso(x) { return BBR.iso(x); }
function parse(s) { var p = String(s).split("-"); return new Date(+p[0], p[1] - 1, +p[2]); }
function plus(x, n) { return new Date(x.getFullYear(), x.getMonth(), x.getDate() + n); }
function dOf(i) { return plus(MON, i); }
function fmt(x, o) { return x.toLocaleDateString("en-US", o || {month: "short", day: "numeric"}); }
function range(m, long) { var z = plus(m, 6), o = {month: long ? "long" : "short", day: "numeric"}; return fmt(m, o) + " \u2013 " + (m.getMonth() === z.getMonth() ? z.getDate() : fmt(z, o)); }
function obj(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
function list(a) { return Array.isArray(a) ? a.filter(function (x) { return x != null && x !== ""; }) : []; }
function dayOf(d, day) { d.week = obj(d.week); return d.week[day] = obj(d.week[day]); }
function prayers(w) { var a = list(w.pr); return a.join(" \u00b7 ") === (w.pf || "") ? a : w.pf ? [w.pf] : []; }
function setPrayers(w, a) { if (a.length) { w.pr = a; w.pf = a.join(" \u00b7 "); } else { delete w.pr; delete w.pf; } }
function empty(week) { return !DAYS.some(function (x) { var w = obj(obj(week)[x]); return w.b || w.l || w.d || w.m || w.r || w.pf || list(w.t).length || list(w.sn).length || exs(w).length; }); }
function snap(week) { var o = {}; DAYS.forEach(function (x) { var w = obj(obj(week)[x]); o[x] = {b: w.b || "", l: w.l || "", d: w.d || "", m: w.m || "", t: list(w.t).slice()}; }); return o; }
// What other pages added since this page last saved.
function added(d) {
  var a = snap(d.week), z = obj(d.wkSnap), out = [];
  if (!d.wkSnap) return out;
  DAYS.forEach(function (x) {
    var p = obj(z[x]);
    ["b", "l", "d", "m"].forEach(function (f) { if (a[x][f] && a[x][f] !== (p[f] || "")) out.push([x, f, a[x][f]]); });
    a[x].t.forEach(function (v) { if (list(p.t).indexOf(v) < 0) out.push([x, "t", v]); });
  });
  return out;
}
function stash(d) {
  d.weeks = obj(d.weeks);
  var s = obj(d.shop);
  if (empty(d.week) && !d.wnote && !list(s.extra).length) delete d.weeks[d.wkOf];
  else d.weeks[d.wkOf] = {week: d.week, shop: d.shop, wbx: d.wbx, wbd: d.wbd, note: d.wnote || ""};
}
function unstash(d, to) {
  d.weeks = obj(d.weeks);
  var w = obj(d.weeks[to]);
  d.wkOf = to; d.week = obj(w.week); d.shop = w.shop || {have: {}, extra: []}; d.wnote = w.note || "";
  if (Object.keys(obj(w.wbx)).length) { d.wbx = w.wbx; d.wbd = obj(w.wbd); }
  delete d.weeks[to];
}
function ready() {
  today();
  var d = TW.load(), now = iso(monOf(T)), was = JSON.stringify(d);
  d.week = obj(d.week);
  if (!/^\d{4}-\d\d-\d\d$/.test(d.wkOf || "")) {
    // First visit since weeks were added: keep an untouched copy, then treat the plan as this week's.
    if (!empty(d.week)) try { if (!localStorage.getItem(BACKUP)) localStorage.setItem(BACKUP, was); } catch (e) {}
    d.wkOf = now;
  } else if (d.wkOf < now) {
    var ext = added(d), x = d.wbx, y = d.wbd;
    stash(d); unstash(d, now);
    if (ext.length) {
      ext.forEach(function (e) { var w = dayOf(d, e[0]); if (e[1] === "t") { w.t = list(w.t); if (w.t.indexOf(e[2]) < 0) w.t.push(e[2]); } else w[e[1]] = e[2]; });
      d.wbx = x; d.wbd = y; d.wkNew = ext;
    }
  }
  d.wkSnap = snap(d.week);
  MON = parse(d.wkOf);
  if (JSON.stringify(d) !== was) TW.save(d);
}
function goWeek(to) { var d = L(); if (to === d.wkOf) return; stash(d); unstash(d, to); delete d.wkNew; MON = parse(to); lastMeal = null; S(d); say("Now planning " + range(MON, 1) + ". Your other week is saved."); }

/* ---------- Saving ---------- */
var saved = true, undoTo = null, toastT;
function L() { var d = TW.load(); d.week = obj(d.week); return d; }
function S(d) {
  d.wkSnap = snap(d.week); TW.save(d);
  try { var r = JSON.parse(localStorage.getItem(KEY)); saved = !!r && JSON.stringify(r.week) === JSON.stringify(d.week); } catch (e) { saved = false; }
  draw();
}
function edit(msg, fn) { var d = L(), was = JSON.stringify(d); fn(d); S(d); say(msg, was); }
function say(msg, was) {
  var t = $("mrToast"), dl = $("mrDlg"); undoTo = was || null;
  (dl.open ? dl : document.body).appendChild(t);
  t.innerHTML = "<span>" + icon("check") + esc(saved ? msg : "This browser isn\u2019t saving. Print your week before you leave.") + "</span>" + (was ? '<button type="button" data-a="undo">Undo</button>' : "");
  t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("on"); }, was ? 9000 : 4500);
}

/* ---------- Reading the plan ---------- */
function pretty(p) { return p.replace(/^Psalms (\d+)$/, "Psalm $1").replace(/(\d)-(\d)/g, "$1\u2013$2"); }
// This form opens every chapter in the reading; the shorter esv.org address stops after the first one.
function esvUrl(p) { return "https://www.esv.org/verses/" + encodeURIComponent(pretty(p).replace(/ /g, "+")) + "/"; }
function reading(d, i) { // [{t, u}] or a quiet note
  var x = dOf(i);
  if (d.rp === "b") { var r = BBR.at(d.bb, x); return r && r.t ? {p: [{t: r.t, u: esvUrl(r.t)}]} : {q: BBR.label(d.bb, x)}; }
  if (d.rp) { var g = RD.filter(function (y) { return y[0] === d.rp; })[0]; return g ? {p: [{t: g[1] + (d.rpw ? " \u00b7 " + d.rpw : "")}]} : {q: ""}; }
  var n = Math.round((x - new Date(2027, 0, 1)) / 864e5) + 1;
  if (n < 1) return {q: "Plan begins January 1"};
  return n > PLAN.length ? {q: ""} : {p: PLAN[n - 1].split("|").map(function (p) { return {t: pretty(p), u: esvUrl(p)}; }), n: n};
}
function readText(r) { return r.p ? r.p.map(function (p) { return p.t; }).join(", ") : r.q; }
function devo(i) { var x = iso(dOf(i)), n = DEV[DAYS[i]]; return n && x >= DEVFIRST ? {t: n, live: x < iso(T) || (x === iso(T) && new Date().getHours() >= 6)} : null; }
function code(v) { return String(v || "").split(" \u00b7 ")[0]; }
function rec(c) { return REC.filter(function (r) { return r.c === c; })[0]; }
function bookName(b) { var x = BK.filter(function (y) { return y.b === b; })[0]; return x && x.t || b; }
function mealName(v) { if (!v) return ""; var r = rec(code(v)); return r ? r.t : v; }
function kids(i) { return {mv: KMV[i % 7], tip: KTIP[(i + 2) % 7]}; }
var IDX = {}; Object.keys(IDEAS).forEach(function (p) { IDEAS[p].forEach(function (x) { IDX[idv(p, x)] = x; }); });
function idv(p, x) { return p + ": " + x.n + (x.m ? " (" + x.m + " min)" : ""); }
function habit(d, v) { // one practice, ready to show
  var m = /^(\w+): ([\s\S]*)$/.exec(v), p = m && PRE[m[1]], x = IDX[v], t = p ? m[2] : v, q = / \((\d+) min\)$/.exec(t);
  return {v: v, p: p || "", a: p ? AREA[p] : null, t: x && x.show ? x.show : q ? t.slice(0, q.index) : t, m: q ? +q[1] : 0, x: x, note: obj(d.tnote)[v] || ""};
}
function isFood(v) { return !!RX.r[code(v)]; }
function snacks(w) { // recipes chosen as snacks, then the ones people wrote
  var out = [], seen = {};
  list(w.t).filter(isFood).map(function (v) { return {v: v, t: mealName(v)}; }).concat(list(w.sn).map(function (v) { return {v: v, t: mealName(v), own: 1}; })).forEach(function (s) { var k = " " + low(s.t); if (!seen[k]) { seen[k] = 1; out.push(s); } });
  return out;
}
function dayModel(d, i) {
  var w = obj(d.week[DAYS[i]]), t = list(w.t);
  return {i: i, day: DAYS[i], date: dOf(i), read: reading(d, i), dev: devo(i), pray: prayers(w), b: mealName(w.b), l: mealName(w.l), d: mealName(w.d), raw: w,
    snack: snacks(w), ex: exs(w), m: w.m || "", mx: w.m ? obj(d.wbx)[w.m] || "" : "",
    hab: t.filter(function (v) { return !isFood(v); }).map(function (v) { return habit(d, v); }), r: w.r || "", kids: d.kids ? kids(i) : null};
}
function week(d) { return DAYS.map(function (x, i) { return dayModel(d, i); }); }
function daysWith(d, fn) { return DAYS.filter(function (x) { return fn(obj(d.week[x])); }); }
function shortDays(a) { return a.length === 7 ? "every day" : a.map(function (x) { return x.slice(0, 3); }).join(", "); }

/* ---------- Day buttons: one control for meals, movement, practices and prayer ---------- */
function has(w, k, v) { return k === "t" ? list(w.t).indexOf(v) >= 0 : k === "sn" ? list(w.sn).indexOf(v) >= 0 : k === "p" ? prayers(w).indexOf(v) >= 0 : (w[k] || "") === v; }
function put(w, k, v, on) {
  if (k === "t" || k === "p" || k === "sn") {
    var a = (k === "p" ? prayers(w) : list(w[k])).slice(), i = a.indexOf(v);
    if (on && i < 0) a.push(v); if (!on && i >= 0) a.splice(i, 1);
    if (k === "p") setPrayers(w, a); else if (k === "sn" && !a.length) delete w.sn; else w[k] = a;
  } else if (on) w[k] = v; else if (w[k] === v) delete w[k];
}
function chips(d, k, v, label) {
  var all = true, h = DAYS.map(function (x) {
    var w = obj(d.week[x]), on = has(w, k, v), other = !on && k !== "t" && k !== "p" && k !== "sn" && w[k]; if (!on) all = false;
    return '<button type="button" data-a="day" data-k="' + k + '" data-v="' + esc(v) + '" data-day="' + x + '" aria-pressed="' + on + '" aria-label="' + x + (other ? ", now " + esc(k === "m" ? other : mealName(other)) : "") + '"' + (other ? ' class="ot"' : "") + ">" + x.slice(0, 3) + "</button>";
  }).join("");
  return '<div class="mrdays" role="group" aria-label="' + esc(label || "Which days?") + '">' + h + '<button type="button" class="ev" data-a="everyday" data-k="' + k + '" data-v="' + esc(v) + '" aria-pressed="' + all + '">Every day</button></div>';
}
function what(k, v) { return k === "t" && !isFood(v) ? habit(L(), v).t : k === "p" ? "Prayer" : k === "m" ? v : mealName(v); }

/* ---------- Home ---------- */
var CARD = [
  ["read", "Scripture & Prayer", "book", "img/pages/card-prayer.jpg", "Your daily Bible reading, The Way devotionals and the people you are praying for."],
  ["meals", "Meals & Nutrition", "food", "img/pages/meal-plans.jpg", "Plan simple meals, and get your shopping list and recipes with them."],
  ["move", "Movement & Rest", "move", "img/pages/made-to-move.jpg", "Walk, run, work out or rest on the days that suit you."],
  ["ideas", "Life & Spiritual Habits", "life", "img/heroes/home.jpg", "Small practices for home, work, heart and money."]
];
function count(n, one, many) { return n + " " + (n === 1 ? one : many); }
function chosen(d, W) {
  var g = RD.filter(function (y) { return y[0] === (d.rp || ""); })[0] || RD[0];
  var r = [d.rp === "b" && d.bb ? "Reading " + d.bb.b : g[1]], p = {}, h = {}, mv = daysWith(d, function (w) { return w.m; }).length, ml = 0, sn = 0;
  W.forEach(function (x) { x.pray.forEach(function (y) { p[y] = 1; }); x.hab.forEach(function (y) { h[y.v] = 1; }); ["b", "l", "d"].forEach(function (f) { if (x[f]) ml++; }); sn += x.snack.length; });
  if (W.some(function (x) { return x.dev; })) r.push("The Way devotionals");
  if (d.reading && d.reading.b) r.push("Book: " + bookName(d.reading.b).split(":")[0]);
  p = Object.keys(p).length; if (p) r.push(count(p, "prayer intention", "prayer intentions"));
  h = Object.keys(h).length;
  var i = h ? [count(h, "practice", "practices") + " chosen"] : []; if (d.kids) i.push("Family ideas are on");
  return {read: r, meals: ml || sn ? [count(ml, "meal", "meals") + " chosen"].concat(sn ? [count(sn, "snack or side", "snacks or sides")] : []) : [], move: mv ? [count(mv, "day", "days") + " chosen"] : [], ideas: i};
}
function drawHome(d, W) {
  var C = chosen(d, W);
  $("mrCards").innerHTML = CARD.map(function (c) {
    var a = C[c[0]];
    return '<a class="mrcat" href="#' + c[0] + '"><img src="' + c[3] + '" alt="" width="600" height="260" decoding="async"><span class="ic">' + icon(c[2]) + '</span><span class="bd"><b>' + esc(c[1]) + '</b><span class="ds">' + esc(c[4]) + "</span>" +
      (a.length ? '<span class="ok">' + a.map(function (x) { return "<span>" + icon("check") + esc(x) + "</span>"; }).join("") + "</span>" : '<span class="no">Nothing added. Add some if it helps.</span>') +
      '<span class="go">' + (a.length ? "Add or edit" : "Add to my week") + " \u203a</span></span></a>";
  }).join("");
  var n = Math.round((T - MON) / 864e5), th = n >= 0 && n < 7;
  $("mrToday").innerHTML = th ? '<h3>Today on your plan</h3>' + dayCard(d, W[n], 1) + '<p class="mrlk"><a href="#week">See my whole week \u203a</a></p>' : '<p class="mrlk"><a href="#week">See my whole week \u203a</a></p>';
  $("mrStart").hidden = !!d.guided || !empty(d.week);
  $("mrAgain").hidden = !$("mrStart").hidden;
  $("mrSimple").hidden = !empty(d.week);
  $("mrSavedN").textContent = d.saved && d.saved.length ? " (" + d.saved.length + ")" : "";
}
function drawWeekbar(d) {
  var a = iso(monOf(T)), b = iso(plus(monOf(T), 7)), o = Object.keys(obj(d.weeks)).filter(function (k) { return k < a; }).sort().reverse(), z = Object.keys(obj(d.weeks)).filter(function (k) { return k > b; });
  if (d.wkOf < a && o.indexOf(d.wkOf) < 0) o.unshift(d.wkOf);
  if (d.wkOf > b && z.indexOf(d.wkOf) < 0) z.push(d.wkOf); z.sort();
  $("mrWk").innerHTML = [["This week", a], ["Next week", b]].map(function (x) { return '<button type="button" data-a="week" data-w="' + x[1] + '" aria-pressed="' + (d.wkOf === x[1]) + '"><b>' + x[0] + "</b><span>" + range(parse(x[1])) + "</span></button>"; }).join("");
  $("mrOld").innerHTML = o.length ? '<label>Look back at <select id="mrOldSel" aria-label="Look back at an earlier week"><option value="">an earlier week</option>' + o.map(function (k) { return '<option value="' + k + '"' + (k === d.wkOf ? " selected" : "") + ">" + range(parse(k)) + "</option>"; }).join("") + "</select></label>" : "";
  $("mrOld").innerHTML += z.length ? '<label>Look ahead to <select id="mrNextSel" aria-label="Look ahead to a later week"><option value="">a later week</option>' + z.map(function (k) { return '<option value="' + k + '"' + (k === d.wkOf ? " selected" : "") + ">" + range(parse(k)) + "</option>"; }).join("") + "</select></label>" : "";
  document.querySelectorAll("[data-wkname]").forEach(function (e) { e.textContent = (d.wkOf === a ? "This week: " : d.wkOf === b ? "Next week: " : d.wkOf > b ? "Later week: " : "Earlier week: ") + range(MON); });
  var nw = list(d.wkNew);
  $("mrNew").innerHTML = nw.length ? '<div class="mrnote"><p><b>You added ' + count(nw.length, "thing", "things") + " from other pages since your last visit.</b> We put " + (nw.length === 1 ? "it" : "them") + " on this week: " + esc(nw.map(function (e) { return e[0].slice(0, 3) + ", " + what(e[1], e[2]); }).join("; ")) + '.</p><div class="mrbt"><button type="button" class="btn" data-a="newkeep">Keep</button><button type="button" class="btn o" data-a="newdrop">Take off this week</button></div></div>' : "";
}

/* ---------- My Weekly Plan ---------- */
function passages(r) { return r.p ? r.p.map(function (p) { return p.u ? '<a href="' + esc(p.u) + '" target="_blank" rel="noopener">' + esc(p.t) + "</a>" : esc(p.t); }).join(", ") : '<span class="q">' + esc(r.q) + "</span>"; }
function devHtml(v) { return v ? (v.live ? '<a href="' + DEVURL + '">' + v.t + "</a>" : esc(v.t) + '<small>Opens at 6 AM</small>') : ""; }
function cell(k, day, label, inner) { // a tappable item, or a quiet plus
  return inner ? '<button type="button" class="mrit" data-a="open" data-k="' + k + '" data-day="' + day + '"><span class="sr">Edit ' + label + ", " + day + ": </span>" + inner + "</button>" :
    '<button type="button" class="mradd" data-a="open" data-k="' + k + '" data-day="' + day + '" aria-label="Add ' + label + ", " + day + '">' + icon("plus") + "</button>";
}
function habHtml(x) { return (x.hab.map(function (h) { return '<span class="hb"' + (h.a ? ' style="--c:' + h.a.c + '"' : "") + ">" + esc(h.t) + (h.m ? " <small>" + h.m + " min</small>" : "") + (h.note ? "<small>" + esc(h.note) + "</small>" : "") + "</span>"; }).join("")) + (x.r ? '<span class="hb">' + esc(x.r) + "</span>" : ""); }
var ROWS = [
  {k: "read", l: "Bible reading", i: "book", h: function (x) { return passages(x.read); }, raw: 1},
  {k: "dev", l: "The Way devotional", i: "way", h: function (x) { return devHtml(x.dev); }, raw: 1},
  {k: "p", l: "Prayer", i: "pray", h: function (x) { return x.pray.map(function (p) { return '<span class="hb">' + esc(p) + "</span>"; }).join(""); }},
  {k: "b", l: "Breakfast", i: "food", h: function (x) { return esc(x.b); }},
  {k: "l", l: "Lunch", i: "food", h: function (x) { return esc(x.l); }},
  {k: "d", l: "Dinner", i: "food", h: function (x) { return esc(x.d); }},
  {k: "s", l: "Snacks and sides", i: "food", h: function (x) { return x.snack.map(function (s) { return '<span class="hb">' + esc(s.t) + "</span>"; }).join(""); }, opt: 1, add: 1},
  {k: "m", l: "Movement", i: "move", h: function (x) { return esc(x.m) + (x.mx ? "<small>" + esc(x.mx) + "</small>" : "") + x.ex.map(function (e) { return "<small>" + esc(e) + "</small>"; }).join(""); }},
  {k: "t", l: "Practices", i: "life", h: habHtml},
  {k: "kids", l: "Family and kids", i: "family", h: function (x) { return x.kids ? esc(x.kids.mv) + "<small>Meal tip: " + esc(x.kids.tip) + "</small>" : ""; }, opt: 1}
];
function dayCard(d, x, small) {
  var no = [], h = ROWS.map(function (r) {
    var v = r.h(x);
    if (!v) { if (!r.raw && (!r.opt || r.add)) no.push(r); return ""; }
    return '<div class="rw"><span class="lb">' + icon(r.i) + r.l + "</span>" + (r.raw ? '<div class="tx">' + v + "</div>" : cell(r.k, x.day, r.l.toLowerCase(), v)) + "</div>";
  }).join("");
  if (no.length) h += '<div class="ad"><span>Add</span>' + no.map(function (r) { return '<button type="button" data-a="open" data-k="' + r.k + '" data-day="' + x.day + '" aria-label="Add ' + r.l.toLowerCase() + ", " + x.day + '">' + r.l + "</button>"; }).join("") + "</div>";
  return '<article class="mrday' + (+x.date === +T ? " now" : "") + '"><h4>' + x.day + " <small>" + fmt(x.date) + (+x.date === +T ? " \u00b7 Today" : "") + "</small></h4>" + h + "</article>";
}
function drawWeek(d, W) {
  var bk = d.reading, m = memory(d);
  $("mrTop").innerHTML = (bk && bk.b ? "<p>" + icon("book") + "<span><b>Reading this season:</b> " + esc(bookName(bk.b)) + (bk.a ? " \u00b7 " + esc(bk.a) : "") + "</span></p>" : "") + (m.length ? "<p>" + icon("save") + "<span><b>Memorizing:</b> " + m.map(esc).join("; ") + "</span></p>" : "");
  $("mrDays").innerHTML = W.map(function (x) { return dayCard(d, x); }).join("");
  $("mrGrid").innerHTML = '<table><thead><tr><td></td>' + W.map(function (x) { return '<th scope="col"' + (+x.date === +T ? ' class="now"' : "") + ">" + x.day + "<small>" + fmt(x.date) + "</small></th>"; }).join("") + "</tr></thead><tbody>" + ROWS.map(function (r) {
    var v = W.map(r.h); if ((r.opt || r.k === "dev") && !v.some(Boolean)) return "";
    return '<tr><th scope="row">' + icon(r.i) + r.l + "</th>" + W.map(function (x, i) { return "<td>" + (r.raw ? '<div class="tx">' + v[i] + "</div>" : r.opt && !r.add && !v[i] ? "" : cell(r.k, x.day, r.l.toLowerCase(), v[i])) + "</td>"; }).join("") + "</tr>";
  }).join("") + "</tbody></table>" + (W.some(function (x) { return x.snack.length; }) ? "" : '<div class="mrsn"><span>Add snacks</span>' + W.map(function (x) { return '<button type="button" data-a="open" data-k="s" data-day="' + x.day + '" aria-label="Add snacks, ' + x.day + '">' + x.day.slice(0, 3) + "</button>"; }).join("") + "</div>");
}

/* ---------- Scripture and prayer ---------- */
function memory(d) { var m = obj(d.mem); return (m.off ? [] : [VREF]).concat(m.own ? [m.own] : []); }
var prDays = DAYS.slice();
function drawRead(d, W) {
  $("mrRd").innerHTML = RD.map(function (r) { var on = (d.rp || "") === r[0]; return '<button type="button" class="mropt" data-a="rp" data-v="' + r[0] + '" aria-pressed="' + on + '"><b>' + esc(r[1]) + "</b><span>" + (r[0] === "" ? "Recommended. " : "") + esc(r[2]) + "</span></button>"; }).join("");
  $("mrRpw").innerHTML = /^[fro]$/.test(d.rp || "") ? '<label class="f">Where I am <small>Optional. For example, Week 3, Day 2</small><input type="text" id="mrRpwI" maxlength="40" value="' + esc(d.rpw) + '"></label>' : "";
  drawBB(d);
  var first = W.filter(function (x) { return x.dev; });
  $("mrRdWeek").innerHTML = W.map(function (x) { return "<li><b>" + x.day.slice(0, 3) + "</b><span>" + passages(x.read) + (x.dev ? '<em>' + icon("way") + devHtml(x.dev) + "</em>" : "") + "</span></li>"; }).join("");
  $("mrDevNote").textContent = first.length ? "The Way devotionals are already on your week: Monday, Wednesday and Friday." : dOf(6) < parse(DEVFIRST) ? "The Way devotionals begin Monday, January 4, and will show up on your week from then on." : "";
  var bs = $("wpBook"), g = {}; BK.forEach(function (b) { (g[b.c] = g[b.c] || []).push(b); });
  var r = d.reading, own = r && r.b && !BK.some(function (b) { return b.b === r.b; });
  bs.innerHTML = '<option value="">None right now</option>' + (own ? '<option value="' + esc(r.b) + '">' + esc(r.b) + "</option>" : "") + Object.keys(g).map(function (c) { return '<optgroup label="' + esc(c) + '">' + g[c].map(function (b) { return '<option value="' + esc(b.b) + '">' + esc(b.t || b.b) + " \u00b7 " + esc(b.a) + "</option>"; }).join("") + "</optgroup>"; }).join("") + '<option value="+">Another book\u2026</option>';
  bs.value = r ? r.b : "";
  $("mrBkNote").innerHTML = r && r.b ? '<details class="mrdt"' + ($("mrBkNote").querySelector("[open]") ? " open" : "") + "><summary>My notes on this book</summary>" +
    '<label class="f">Where I am<input type="text" data-bk="at" maxlength="80" placeholder="Chapter 4" value="' + esc(r.at) + '"></label><label class="f">Reading with or telling<input type="text" data-bk="with" maxlength="80" placeholder="My small group, a friend" value="' + esc(r["with"]) + '"></label><label class="f">One thing I\u2019m taking away<textarea data-bk="take" rows="2">' + esc(r.take) + '</textarea></label><button type="button" class="btn o" data-a="bkdone">I finished it</button></details>' : "";
  var done = list(d.readDone);
  $("mrBkDone").innerHTML = done.length ? '<details class="mrdt"><summary>Books I\u2019ve finished (' + done.length + ")</summary><ul>" + done.map(function (x) { return "<li><b>" + esc(bookName(x.b).split(":")[0]) + "</b>" + (x.a ? " \u00b7 " + esc(x.a) : "") + (x.take ? "<br><i>" + esc(x.take) + "</i>" : "") + "</li>"; }).join("") + "</ul></details>" : "";
  $("mrMemOn").checked = !obj(d.mem).off; if (document.activeElement !== $("mrMemOwn")) $("mrMemOwn").value = obj(d.mem).own || "";
  $("mrPrDays").innerHTML = DAYS.map(function (x) { return '<button type="button" data-a="prday" data-day="' + x + '" aria-label="' + x + '" aria-pressed="' + (prDays.indexOf(x) >= 0) + '">' + x.slice(0, 3) + "</button>"; }).join("") + '<button type="button" class="ev" data-a="prall" aria-pressed="' + (prDays.length === 7) + '">Every day</button>';
  var P = []; W.forEach(function (x) { x.pray.forEach(function (p) { if (P.indexOf(p) < 0) P.push(p); }); });
  $("mrPrList").innerHTML = P.map(function (p) { return '<li><div class="hd"><b>' + esc(p) + '</b><button type="button" class="lk" data-a="premove" data-v="' + esc(p) + '" aria-label="Remove ' + esc(p) + '">Remove</button></div>' + chips(d, "p", p, "Days to pray for " + p) + "</li>"; }).join("");
}
function drawBB(d) {
  var x = $("wpBB"); x.hidden = d.rp !== "b"; if (x.hidden) { x.innerHTML = ""; return; }
  var b = d.bb, r = b && BBR.at(b, T), seen = 0, o = function (v, t, on) { return '<option value="' + v + '"' + (on ? " selected" : "") + ">" + t + "</option>"; };
  var h = '<label class="f">Which book?<select id="bbB">' + o("", "Choose a book", !b) + BBR.G.map(function (g) { return '<optgroup label="' + g[0] + '">' + g[1].map(function (n) { var on = b && b.b === n && !seen; if (on) seen = 1; return o(n, n + (BBR.C[n] === 1 ? " \u00b7 1 chapter" : " \u00b7 " + BBR.C[n] + " chapters"), on); }).join("") + "</optgroup>"; }).join("") + "</select></label>";
  if (!b) h += '<p class="note">Not sure? Mark and John are wonderful places to meet Jesus. If your Rooted group is choosing a book to read on your own, set it here.</p>';
  else {
    var n = BBR.C[b.b], c = ""; for (var i = 1; i <= n; i++) c += o(i, "Chapter " + i, r && r.a === i);
    if (r && r.done) h += '<p><b>You finished ' + esc(b.b) + '.</b></p><p class="note">Thank God for what He showed you, and choose your next book above when you are ready.</p>';
    else if (r) {
      if (n > 1) h += '<div class="mr2"><label class="f">Each day<select id="bbP">' + [1, 2, 3, 4].map(function (p) { return o(p, p + (p === 1 ? " chapter" : " chapters"), +b.p === p); }).join("") + '</select></label><label class="f">Today I am on<select id="bbC">' + c + "</select></label></div>";
      if (r.t) h += '<p>Today: <a href="' + esvUrl(r.t) + '" target="_blank" rel="noopener"><b>' + esc(r.t) + "</b></a></p>";
      h += '<p class="note">' + (n > 1 ? "At this pace you finish on " + fmt(BBR.end(b), {weekday: "long", month: "long", day: "numeric", year: "numeric"}) + ". Missed a day? Change the chapter you are on, and keep going from there." : "This book is one chapter. Read it slowly, more than once.") + "</p>";
    }
  }
  x.innerHTML = h;
}

/* ---------- Meals ---------- */
var tab = {b: "", l: "", d: ""}, meal = "b", mode = "", lastMeal = null, preOpen = -1;
function mealList(f) { return REC.filter(function (r) { return (CATS[f].indexOf(r.k) >= 0 || (r.m || []).indexOf(f) >= 0); }); }
function mealCards(f, cur, act) {
  var h = mealList(f).map(function (r) {
    var v = r.c + " \u00b7 " + r.t;
    return '<button type="button" class="mrmeal" data-a="' + act + '" data-f="' + f + '" data-v="' + esc(v) + '" data-s="' + esc(r.t.toLowerCase()) + '" aria-pressed="' + (cur === v) + '">' + (r.img ? '<img src="' + esc(r.img) + '" alt="" loading="lazy" decoding="async" width="400" height="280">' : '<span class="ni">' + (r.my ? "My recipe" : esc(r.c)) + "</span>") + "<b>" + esc(r.t) + "</b>" + (r.cal ? "<small>About " + r.cal + " calories</small>" : r.my ? "<small>My family\u2019s recipe</small>" : "") + "</button>";
  }).join("");
  return h;
}
function quick(f, cur, act) {
  return '<div class="mrq">' + [["Leftovers", "Leftovers"], ["Eating out", "Eating out"], ["", "Leave unplanned"]].map(function (x) { return '<button type="button" data-a="' + act + '" data-f="' + f + '" data-v="' + x[0] + '" aria-pressed="' + ((cur || "") === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div>";
}
function plans(d) { // the seven-day plans, with any swaps made on the Meal Plans page
  var sw = obj(d.mpsw);
  return DATA.PRE.map(function (p, pi) {
    var w = JSON.parse(JSON.stringify(p.w));
    DAYS.forEach(function (x) { ["b", "l", "d"].forEach(function (f, i) { var c = sw[pi + "|" + x + "|" + i], r = c && rec(c); if (r) { w[x] = w[x] || {}; w[x][f] = r.c + " \u00b7 " + r.t; } }); });
    return {n: p.n, w: w};
  });
}
function board(get, act) {
  return '<table class="mrboard"><thead><tr><th scope="col"><span class="sr">Day</span></th><th scope="col">Breakfast</th><th scope="col">Lunch</th><th scope="col">Dinner</th></tr></thead><tbody>' + DAYS.map(function (x) {
    return '<tr><th scope="row"><abbr title="' + x + '">' + x.slice(0, 3) + "</abbr></th>" + ["b", "l", "d"].map(function (f) { var v = mealName(get(x, f)); return "<td>" + (act ? cell(f, x, LAB[f].toLowerCase(), esc(v)) : esc(v) || '<span class="q">Your choice</span>') + "</td>"; }).join("") + "</tr>";
  }).join("") + "</tbody></table>";
}
function firstEmpty(d, f) { return DAYS.filter(function (x) { return !obj(d.week[x])[f]; })[0] || "Monday"; }
var cardsFor = "";
function drawMeals(d) {
  var any = DAYS.some(function (x) { var w = obj(d.week[x]); return w.b || w.l || w.d; });
  document.querySelectorAll("[data-a=mode]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === mode)); });
  $("mrPre").hidden = mode !== "plan"; $("mrPick").hidden = mode !== "pick"; $("mrBoardW").hidden = !any && mode !== "pick";
  if (mode === "plan") $("mrPreL").innerHTML = plans(d).map(function (p, i) {
    var open = preOpen === i, clash = 0, fill = 0;
    DAYS.forEach(function (x) { ["b", "l", "d"].forEach(function (f) { var v = obj(p.w[x])[f], c = obj(d.week[x])[f]; if (v) { if (c && c !== v) clash++; else if (!c) fill++; } }); });
    return '<div class="mrpl"><button type="button" data-a="pre" data-i="' + i + '" aria-expanded="' + open + '"><b>' + esc(p.n) + "</b><span>" + (open ? "Hide this week" : "See this week") + "</span></button>" + (open ? '<div class="in">' + board(function (x, f) { return obj(p.w[x])[f]; }) +
      (clash ? '<p class="note"><b>' + count(clash, "meal", "meals") + " on your week would change.</b> You can also fill only the empty spots.</p>" : "") +
      '<div class="mrbt"><button type="button" class="btn" data-a="preuse" data-i="' + i + '">' + (clash ? "Use this plan and replace " + (clash === 1 ? "it" : "them") : "Use this plan") + "</button>" + (clash && fill ? '<button type="button" class="btn o" data-a="prefill" data-i="' + i + '">Only fill empty spots</button>' : "") + "</div></div>" : "") + "</div>";
  }).join("");
  $("mrBoard").innerHTML = board(function (x, f) { return obj(d.week[x])[f]; }, 1);
  $("mrClearMeals").hidden = !any;
  if (mode === "pick") {
    var f = meal, t = tab[f] = tab[f] || firstEmpty(d, f), cur = t === "all" ? (function () { var a = DAYS.map(function (x) { return obj(d.week[x])[f] || ""; }); return a.every(function (x) { return x === a[0]; }) ? a[0] : null; })() : obj(d.week[t])[f] || "";
    document.querySelectorAll(".mb3 button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === f)); });
    $("mrTabs").innerHTML = DAYS.map(function (x) { var v = obj(d.week[x])[f]; return '<button type="button" data-a="mtab" data-v="' + x + '" aria-pressed="' + (t === x) + '" aria-label="' + x + (v ? ", " + esc(mealName(v)) : ", nothing chosen") + '">' + x.slice(0, 3) + (v ? icon("check") : "<i></i>") + "</button>"; }).join("") + '<button type="button" class="ev" data-a="mtab" data-v="all" aria-pressed="' + (t === "all") + '">Every day</button>';
    $("mrNow").innerHTML = t === "all" ? (cur === null ? "You have different meals on different days. Choosing one here puts it on <b>every day</b>." : cur ? "Every day: <b>" + esc(mealName(cur)) + "</b>" : "Choose one " + LAB[f].toLowerCase() + " for <b>every day</b>.") : cur ? t + " " + LAB[f].toLowerCase() + ": <b>" + esc(mealName(cur)) + "</b>. Tap another to swap it." : "Choose a " + LAB[f].toLowerCase() + " for <b>" + t + "</b>.";
    $("mrLast").innerHTML = lastMeal && lastMeal.f === f && lastMeal.v ? '<div class="mrnote ok"><p>' + icon("check") + "<span><b>" + esc(mealName(lastMeal.v)) + "</b> is saved for " + shortDays(daysWith(d, function (w) { return w[f] === lastMeal.v; })) + ". Use it on other days too:</span></p>" + chips(d, f, lastMeal.v, "Days for " + mealName(lastMeal.v)) + "</div>" : "";
    $("mrQuick").innerHTML = quick(f, cur, "pick");
    var sig = f + REC.length + REC.filter(function (r) { return r.my; }).map(function (r) { return r.c + r.t + (r.m || []).join("") + (r.img || "").length; }).join("|");
    if (cardsFor !== sig) { $("mrMeals").innerHTML = mealCards(f, cur, "pick"); cardsFor = sig; filter($("mrFind"), $("mrMeals")); }
    else $("mrMeals").querySelectorAll(".mrmeal").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === cur)); });
  }
  if (document.activeElement !== $("mrHh")) $("mrHh").value = d.hh || "";
}
function filter(i, box) { var q = i.value.trim().toLowerCase(), n = 0; box.querySelectorAll(".mrmeal").forEach(function (b) { var ok = b.dataset.s.indexOf(q) >= 0; b.hidden = !ok; if (ok) n++; }); var e = box.parentNode.querySelector(".mrnone"); if (e) e.hidden = n > 0; }

/* ---------- Movement ---------- */
var INFO = {
  plan: ["Your plan from Create My Workout", "Every exercise with sets, reps and how-to pictures, plus a place to log your weights.", "workout-builder.html", "Open my workout plan"],
  Walk: ["Walk", "20 to 30 minutes at a pace where you can still talk. A good time to pray or call a friend.", "workout-builder.html", "Create my workout"],
  "Walk-run": ["Walk-run", "Walk 5 minutes to warm up. Then jog easy for 1 minute and walk for 2, eight times. Walk 5 minutes to cool down.", "workout-builder.html", "Create my workout"],
  Run: ["Run", "Walk 5 minutes, run 20 to 30 minutes at an easy, talking pace, then walk 5 minutes to cool down.", "workout-builder.html", "Create my workout"],
  Bike: ["Bike", "20 to 30 minutes of steady riding, easy enough to talk. Add a few faster minutes as you get stronger.", "workout-builder.html", "Build a cardio plan"],
  "Home workout": ["Home workout", "No equipment needed: squats, push-ups, lunges, rows and planks. Pick a 20 or 30 minute plan.", "workout-builder.html", "Create my workout"],
  "Gym workout": ["Gym workout", "A simple strength plan with machines and dumbbells. Create My Workout builds the day for you.", "your-first-time-at-the-gym.html", "Gym workouts"],
  Rest: ["Rest", "A day to recover. Stretch, take a slow walk, and enjoy the gift of rest.", "", ""],
  other: ["Other", "Your own plan for these days.", "", ""]
};
function mvInfo(d, v) { return INFO[v] || (/^My |^Cardio:/.test(v) || obj(d.wbx)[v] ? INFO.plan : INFO.other); }
var mvSel = "";
function moveOpts(d) { var a = Object.keys(obj(d.wbx)); DAYS.forEach(function (x) { var v = obj(d.week[x]).m; if (v && a.indexOf(v) < 0 && MV.indexOf(v) < 0) a.push(v); }); return MV.concat(a); }
function moveCards(d, cur, act) {
  return moveOpts(d).map(function (v) {
    var plan = MV.indexOf(v) < 0, on = daysWith(d, function (w) { return w.m === v; });
    return '<button type="button" class="mrmv' + (plan ? " pl" : "") + '" data-a="' + act + '" data-v="' + esc(v) + '" aria-pressed="' + (cur === v) + '">' + (MVIMG[v] ? '<img src="img/moves/' + MVIMG[v] + '.svg" alt="" width="90" height="80">' : '<span class="mi">' + icon(/^Rest/.test(v) ? "rest" : "move") + "</span>") + "<b>" + esc(v) + "</b>" + (on.length ? "<small>" + icon("check") + shortDays(on) + "</small>" : "") + "</button>";
  }).join("");
}
function workoutHtml(d, v) { // the exercises, when we have them
  var b = obj(obj(d.wbd)[v]), n = list(b.list).length ? b.list : String(obj(d.wbx)[v] || "").split(" + ")[0].split(", ").map(function (x) { return {n: x, s: ""}; });
  n = n.filter(function (x) { return DATA.EX[x.n]; });
  return n.length ? (b.sum ? "<p><b>" + esc(b.sum) + "</b></p>" : "") + "<ol>" + n.map(function (x) { return "<li><b>" + esc(x.n) + "</b>" + (x.s ? " \u00b7 " + esc(x.s) : "") + "<br><small>" + (DATA.EQ[x.n] ? esc(DATA.EQ[x.n]) + ". " : "") + esc(DATA.EX[x.n][0]) + "</small></li>"; }).join("") + "</ol>" : obj(d.wbx)[v] ? "<p>" + esc(d.wbx[v]) + "</p>" : "";
}
function drawMove(d) {
  $("mrMoves").innerHTML = moveCards(d, mvSel, "mv");
  var i = mvSel && mvInfo(d, mvSel);
  $("mrMvDays").innerHTML = mvSel ? '<div class="mrpick"><h4>' + esc(mvSel) + "</h4><p>" + esc(i[1]) + "</p>" + chips(d, "m", mvSel, "Days for " + mvSel) + '<p class="note">Tap a day to add it, and tap again to take it off. Days with a dot already have something else.</p></div>' : '<p class="note">Choose one above, then pick your days. Any day can stay open.</p>';
  var used = moveOpts(d).filter(function (v) { return daysWith(d, function (w) { return w.m === v; }).length; });
  $("mrMvMine").innerHTML = used.length ? used.map(function (v) {
    var x = mvInfo(d, v), e = workoutHtml(d, v);
    return '<div class="mrw"><b>' + esc(v) + "</b> <span>" + esc(shortDays(daysWith(d, function (w) { return w.m === v; }))) + '</span><button type="button" class="lk" data-a="mvoff" data-v="' + esc(v) + '" aria-label="Take ' + esc(v) + ' off my week">Remove</button><p>' + esc(x[1]) + "</p>" + (e ? '<details class="mrdt"><summary>See the exercises</summary>' + e + "</details>" : "") + (x[2] ? '<p><a href="' + x[2] + '">' + esc(x[3]) + " \u203a</a></p>" : "") + "</div>";
  }).join("") : '<p class="note">Nothing planned yet, and that\u2019s fine.</p>';
}

/* ---------- Life and spiritual habits ---------- */
var idt = "Family", ido = "", idn = 5;
function drawIdeas(d, W) {
  document.querySelectorAll("#ideas [data-v]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === idt)); });
  $("idList").innerHTML = ideaList(d);
  $("idGuide").innerHTML = idt === "Money" ? '<p class="mrlk"><a href="money-generosity/build-my-money-plan.html">Build My Money Plan \u203a</a></p>' : "";
  var V = [], R = []; W.forEach(function (x) { x.hab.forEach(function (h) { if (!V.some(function (y) { return y.v === h.v; })) V.push(h); }); if (x.r) R.push(x); });
  $("idMine").innerHTML = (V.length || R.length ? "<h3>On my week</h3>" : "") + V.map(function (h) {
    return '<div class="mrh" style="--c:' + (h.a ? h.a.c : "#15211F") + '"><div class="hd"><b>' + esc(h.t) + "</b>" + (h.m ? " <span>" + h.m + " min</span>" : "") + '<button type="button" class="lk" data-a="toff" data-v="' + esc(h.v) + '" aria-label="Remove ' + esc(h.t) + '">Remove</button></div>' + chips(d, "t", h.v, "Days for " + h.t) + '<label class="f">A reminder for me <small>Optional. For example, after dinner</small><input type="text" data-tnote="' + esc(h.v) + '" maxlength="60" value="' + esc(h.note) + '"></label></div>';
  }).join("") + R.map(function (x) { return '<div class="mrh"><div class="hd"><b>' + esc(x.r) + "</b> <span>" + x.day + '</span><button type="button" class="lk" data-a="roff" data-day="' + x.day + '" aria-label="Remove ' + esc(x.r) + '">Remove</button></div></div>'; }).join("");
  $("wpKids").checked = !!d.kids;
}
function ideaList(d) {
  var a = IDEAS[idt], cat = "", h = "", n = 0;
  a.slice(0, idn).forEach(function (x) {
    var v = idv(idt, x), open = ido === v, on = daysWith(d, function (w) { return list(w.t).indexOf(v) >= 0; });
    if (x.cat !== cat && a.length > 1) { cat = x.cat; h += '<h4 class="ct">' + esc(cat) + "</h4>"; }
    h += '<div class="idi"><button type="button" data-a="ido" data-v="' + esc(v) + '" aria-expanded="' + open + '"><span>' + esc(x.show || x.n) + (on.length ? "<small>" + icon("check") + shortDays(on) + "</small>" : "") + "</span><small>" + (x.m ? x.m + " min" : "") + "</small></button>" + (open ? '<div class="idb"><p>' + esc(x.how) + ' <span class="rf">' + esc(x.ref) + "</span></p>" + (x.link ? '<p><a href="' + esc(x.link) + '">Open the guide \u203a</a></p>' : "") + chips(d, "t", v, "Days for " + (x.show || x.n)) + "</div>" : "") + "</div>";
  });
  return h + (a.length > idn ? '<button type="button" class="lk" data-a="idmore">Show all ' + a.length + " ideas</button>" : "");
}

/* ---------- Editing one thing on one day ---------- */
var dlg = null; // {k, day}
function openDlg(k, day) { dlg = {k: k, day: day}; drawDlg(1); closeName("Done"); var x = $("mrDlg"); if (!x.open) { if (x.showModal) x.showModal(); else x.setAttribute("open", ""); } x.scrollTop = 0; $("mrToast").classList.remove("on"); }
function closeDlg() { var x = $("mrDlg"); if (!x.open) return; if (x.close) x.close(); else { x.removeAttribute("open"); shut(); } }
function shut() { document.body.appendChild($("mrToast")); if (!dlg) return; var k = dlg; dlg = null; draw(); var b = [].filter.call(document.querySelectorAll('[data-a=open][data-k="' + k.k + '"][data-day="' + k.day + '"]'), function (e) { return e.offsetParent; })[0]; if (b) b.focus({preventScroll: true}); }
function recipeHtml(d, v) { var c = code(v), r = RX.r[c]; if (!r) return ""; return '<details class="mrdt"><summary>Ingredients, steps and allergens</summary>' + cookHtml(d, c) + "</details>"; }
function drawDlg(fresh) {
  if (!dlg) return;
  var d = L(), k = dlg.k, day = dlg.day, i = DAYS.indexOf(day), w = obj(d.week[day]), h = "", title = "";
  if (LAB[k]) {
    title = LAB[k]; var v = w[k] || "";
    h = "<p>" + (v ? "Now: <b>" + esc(mealName(v)) + "</b>" : "Nothing chosen yet.") + "</p>" + (v ? "<p class=\"note\">Use the same " + LAB[k].toLowerCase() + " on other days:</p>" + chips(d, k, v, "Days for this " + LAB[k].toLowerCase()) + recipeHtml(d, v) : "") + quick(k, v, "dpick") +
      '<form data-form="own"><label class="f">Or write your own<input type="text" name="v" maxlength="80" placeholder="Soup at Grandma\u2019s"></label><button type="submit" class="btn o">Use this</button></form>' +
      '<label class="f">' + (v ? "Swap it for another meal" : "Choose a meal") + '<input type="search" id="mrDFind" placeholder="Search meals"></label><div class="mrmeals" id="mrDMeals">' + mealCards(k, v, "dpick") + '</div><p class="note mrnone" hidden>No meals match that search.</p>';
  } else if (k === "m") {
    title = "Movement and rest"; var m = w.m || "";
    h = "<p>" + (m ? "Now: <b>" + esc(m) + "</b>" : "Nothing chosen yet.") + "</p>" + (m ? '<p class="note">Use it on other days:</p>' + chips(d, "m", m, "Days for " + m) + workoutHtml(d, m) +
      '<form data-form="dex"><label class="f">Exercises for ' + day + ' <small>Optional. One on each line, up to 50</small><textarea name="v" rows="4" placeholder="Goblet squat, 3 x 10, rest 2 min">' + esc(exs(w).join("\n")) + '</textarea></label><button type="submit" class="btn o">Save exercises</button></form>' : "") + '<div class="mrmvs">' + moveCards(d, m, "dmv") + '</div><div class="mrq"><button type="button" data-a="dmv" data-v="" aria-pressed="' + !m + '">Leave unplanned</button></div>' +
      '<form data-form="ownmove"><label class="f">Or write your own<input type="text" name="v" maxlength="60" placeholder="Swim at the rec center"></label><button type="submit" class="btn o">Use this</button></form>';
  } else if (k === "p") {
    title = "Prayer"; var P = prayers(w);
    h = (P.length ? '<ul class="mrpr">' + P.map(function (p) { return '<li><div class="hd"><b>' + esc(p) + '</b><button type="button" class="lk" data-a="day" data-k="p" data-v="' + esc(p) + '" data-day="' + day + '" aria-pressed="true" aria-label="Remove ' + esc(p) + " from " + day + '">Remove</button></div><p class="note">Pray on other days too:</p>' + chips(d, "p", p, "Days to pray for " + p) + "</li>"; }).join("") + "</ul>" : "<p>Who or what would you like to pray for on " + day + "?</p>") +
      '<form data-form="dpray"><label class="f">Add a person or need<input type="text" name="v" maxlength="120"></label><button type="submit" class="btn">Add to ' + day + "</button></form>";
  } else if (k === "kids") {
    title = "Family and kids"; var kk = kids(i);
    h = "<p><b>" + esc(kk.mv) + "</b></p><p>Meal tip: " + esc(kk.tip) + '</p><button type="button" class="btn o" data-a="kidsoff">Take family ideas off my week</button>';
  } else {
    title = k === "s" ? "Snacks and sides" : "Life and spiritual habits"; var x = dayModel(d, i), items = k === "s" ? x.snack.map(function (s) { return {v: s.v, t: s.t, f: s.own ? "sn" : "t"}; }) : x.hab;
    h = items.map(function (y) { return '<div class="mrh"' + (y.a ? ' style="--c:' + y.a.c + '"' : "") + '><div class="hd"><b>' + esc(y.t) + "</b>" + (y.m ? " <span>" + y.m + " min</span>" : "") + '<button type="button" class="lk" data-a="day" data-k="' + (y.f || "t") + '" data-v="' + esc(y.v) + '" data-day="' + day + '" aria-pressed="true" aria-label="Remove ' + esc(y.t) + " from " + day + '">Remove</button></div>' + (y.x ? "<p>" + esc(y.x.how) + ' <span class="rf">' + esc(y.x.ref) + "</span></p>" + (y.x.link ? '<p><a href="' + esc(y.x.link) + '">Open the guide \u203a</a></p>' : "") : "") + (y.note ? '<p class="note">' + esc(y.note) + "</p>" : "") + (k === "s" ? recipeHtml(d, y.v) : "") + chips(d, y.f || "t", y.v, "Days for " + y.t) + "</div>"; }).join("") +
      (k === "t" && x.r ? '<div class="mrh"><div class="hd"><b>' + esc(x.r) + '</b><button type="button" class="lk" data-a="roff" data-day="' + day + '" aria-label="Remove ' + esc(x.r) + '">Remove</button></div></div>' : "");
    if (k === "t") h += '<h4 class="ct">' + (items.length ? "Add another" : "Choose a practice") + '</h4><div class="mrq">' + Object.keys(AREA).map(function (p) { return '<button type="button" data-a="idt" data-v="' + p + '" aria-pressed="' + (idt === p) + '">' + esc(AREA[p].n) + "</button>"; }).join("") + "</div>" + ideaList(d) +
      '<form data-form="dhab"><label class="f">Or write your own<input type="text" name="v" maxlength="80" placeholder="Read to my grandkids"></label><button type="submit" class="btn o">Add to ' + day + "</button></form>";
    else {
      var mine = list(w.sn);
      h = items.length ? h : "<p>Nothing chosen yet.</p>";
      h += '<form data-form="dsnack"><label class="f">Snacks for ' + day + ' <small>One on each line</small><textarea name="v" rows="4" placeholder="Apple slices and peanut butter">' + esc(mine.map(mealName).join("\n")) + '</textarea></label><button type="submit" class="btn o">Save snacks</button></form>';
    }
  }
  $("mrDlgT").innerHTML = esc(title) + "<small>" + day + ", " + fmt(dOf(i), {month: "long", day: "numeric"}) + "</small>";
  $("mrDlgB").innerHTML = h;
}
function copyDlg(what) {
  var d = L(), W = Object.keys(obj(d.weeks)).filter(function (k) { return k !== d.wkOf && !empty(d.weeks[k].week); }).sort().reverse();
  dlg = null; closeName("Done"); $("mrDlgT").innerHTML = "Copy from another week<small>Onto " + range(MON, 1) + "</small>";
  var box = function (k, t, on, n) { return '<label class="ck"><input type="checkbox" name="c" value="' + k + '"' + (on ? " checked" : "") + "> <span>" + t + (n ? "<small>" + n + "</small>" : "") + "</span></label>"; }, M = what === "meals";
  $("mrDlgB").innerHTML = W.length ? '<form data-form="copy"><label class="f">Copy from<select name="w">' + W.map(function (k) { return '<option value="' + k + '">' + range(parse(k), 1) + "</option>"; }).join("") + "</select></label><fieldset><legend>What to copy</legend>" + box("b", "Breakfasts", 1) + box("l", "Lunches", 1) + box("d", "Dinners", 1) + box("x", "Items I added to the shopping list", 0) + (M ? "" : box("s", "Snacks", 1) + box("m", "Movement and rest", 1) + box("t", "Life and spiritual habits", 1) + box("p", "Prayer intentions", 0, "Private. Copied only if you tick this.")) +
    '</fieldset><fieldset><legend>If a spot is already filled</legend><label class="ck"><input type="radio" name="r" value="" checked> <span>Keep what is there</span></label><label class="ck"><input type="radio" name="r" value="1"> <span>Replace it</span></label></fieldset><p class="note">Bible readings and devotionals always follow the calendar, so they are never copied.</p><button type="submit" class="btn">Copy to this week</button></form>' :
    "<p>There isn\u2019t another saved week to copy from yet. Once you plan a second week, you can bring your favorites across here.</p>";
  var x = $("mrDlg"); if (!x.open) { if (x.showModal) x.showModal(); else x.setAttribute("open", ""); }
}

/* ---------- Shopping list and cooking ---------- */
var shEd=null;
function shSlug(o){return o&&typeof o==="object"?o:{}}
function shData(d){var s=d.shop=shSlug(d.shop);s.have=shSlug(s.have);s.extra=Array.isArray(s.extra)?s.extra:[];s.edit=shSlug(s.edit);s.off=shSlug(s.off);s.times=shSlug(s.times);s.sec=shSlug(s.sec);return s}
function shMeals(d){var seen={},out=[];DAYS.forEach(function(day){var w=d.week[day]||{};[w.b,w.l,w.d].concat(list(w.t),list(w.sn)).forEach(function(v){var c=code(v);if(!RX.r[c])return;if(!seen[c]){seen[c]={c:c,n:0,days:[]};out.push(seen[c])}seen[c].n++;var x=day.slice(0,3);if(seen[c].days.indexOf(x)<0)seen[c].days.push(x)})});return out}
function shTimes(d,s,o){var t=s.times[o.c];return t===undefined?batches(d,o):+t}
var FR=[[0,""],[.25,"1/4"],[1/3,"1/3"],[.5,"1/2"],[2/3,"2/3"],[.75,"3/4"],[1,""]];
function frac(q){var w=Math.floor(q+.001),f=q-w,i=0;while(FR[i][0]<f-.02)i++;if(FR[i][0]===1){w++;i=0}return (w?w:"")+(w&&FR[i][1]?" ":"")+FR[i][1]}
var VOL={tsp:1,tbsp:3,cup:48},MANY={cup:"cups",can:"cans",jar:"jars",bag:"bags",head:"heads",clove:"cloves",stalk:"stalks",slice:"slices",fillet:"fillets",pint:"pints"};
function amt(q,u){if(u==="tsp"){if(q>=12){u="cup";q/=48}else if(q>=3){u="tbsp";q/=3}}
if(u==="tbsp")return frac(Math.ceil(q*2-.01)/2)+" tbsp";if(u==="tsp")return frac(q)+" tsp";
if(u==="cup"){var c=frac(q);return c+(q>1.01?" cups":" cup")}
if(u==="oz")return q>=16?frac(Math.ceil(q/4-.01)/4)+" lb":Math.ceil(q-.01)+" oz";
var n=Math.ceil(q-.01);return u?n+" "+(n>1?MANY[u]:u):String(n)}
function shBuild(d){var s=shData(d),M=shMeals(d),it={};M.forEach(function(o){var t=shTimes(d,s,o);if(!t)return;RX.r[o.c].k.forEach(function(e){var x=it[e[0]]=it[e[0]]||{k:e[0],u:{},some:0,must:0,c:[]};var q=e[1]*t,u=e[2];if(VOL[u]){q*=VOL[u];u="tsp"}if(u==="lb"){q*=16;u="oz"}if(q)x.u[u]=(x.u[u]||0)+q;else x.some=1;if(!e[3])x.must=1;if(x.c.indexOf(o.c)<0)x.c.push(o.c)})});
var G=RX.s.map(function(x){return {k:x[0],n:x[1],i:[]}}),by={};G.forEach(function(g){by[g.k]=g});var off=[];
Object.keys(RX.i).forEach(function(k){var x=it[k];if(!x)return;var a=Object.keys(x.u).map(function(u){return amt(x.u[u],u)}).join(" + "),I=RX.i[k];if(a&&x.some&&I[0]!=="spice")a+=" or more";
var r={k:"i:"+k,n:I[1],a:a,opt:!x.must,c:x.c},e=s.edit[r.k];if(e){r.was=r.n+(r.a?", "+r.a:"");r.n=e.n;r.a=e.a}if(s.off[r.k])off.push(r);else by[I[0]].i.push(r)});
s.extra.forEach(function(t,ix){t=String(t);(by[s.sec[t]]||by.other).i.push({k:"x|"+t,n:t,a:"",x:ix})});
return {s:s,m:M,g:G.filter(function(g){return g.i.length}),off:off}}
function shNames(c){return c.map(function(x){return RX.r[x].t}).join(", ")}
function shRow(r,s){if(shEd===r.k)return '<li class="shE"><form data-shsave="'+esc(r.k)+'"><label>Item<input name="n" value="'+esc(r.n)+'" maxlength="80" required></label>'+(r.x===undefined?'<label class="shA">Amount<input name="a" value="'+esc(r.a)+'" maxlength="30"></label>':'')+(r.c?'<p>For: '+esc(shNames(r.c))+(r.was?'<br>Your recipes call for: '+esc(r.was):'')+'</p>':'')+'<div><button type="submit" class="btn">Save</button><button type="button" class="btn o" data-shcancel="1">Cancel</button>'+(r.was?'<button type="button" class="btn o" data-shundo="'+esc(r.k)+'">Undo my change</button>':'')+'</div></form></li>';
return '<li><label><input type="checkbox" data-k="'+esc(r.k)+'"'+(s.have[r.k]?" checked":"")+'><span>'+esc(r.n)+(r.a?' <b>'+esc(r.a)+'</b>':'')+(r.opt?' <i>optional</i>':'')+'</span></label><button type="button" class="shb" data-shedit="'+esc(r.k)+'" aria-label="Edit '+esc(r.n)+'">Edit</button><button type="button" class="wpsx" data-shoff="'+esc(r.k)+'" aria-label="Remove '+esc(r.n)+'">&#215;</button></li>'}
function shDays(o){return o.days.length===7?"every day":o.days.join(", ")}
function serves(c) { var p = RX.r[c].p.filter(function (x) { return /\d/.test(x) && !/min|hour|hr\b/i.test(x); })[0] || "", m = /(\d+)\s*(?:side )?servings?/i.exec(p) || /(\d+)/.exec(p); return m ? +m[1] : 0; }
function batches(d, o) { var s = serves(o.c); return +d.hh && s ? Math.max(.5, Math.ceil(o.n * d.hh / s * 2 - .01) / 2) : o.n; }
function cookHtml(d, c, t) {
  var r = RX.r[c];
  return (r.ph && !r.s.length ? '<img class="ckimg" src="' + esc(r.ph) + '" alt="Recipe photo">' : "") + '<p class="ckp">' + r.p.slice(0, 2).map(esc).join(" \u00b7 ") + (t > 1 ? " \u00b7 <b>You planned " + t + " batches. Amounts below are for one.</b>" : t === .5 ? " \u00b7 <b>You planned half a batch. Amounts below are for a full one.</b>" : "") + "</p><ul>" + r.i.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul><ol>" + r.s.map(function (x) { return "<li>" + esc(x) + (/[.!]$/.test(x) ? "" : ".") + "</li>"; }).join("") + "</ol>" + (r.f ? '<p class="ckn"><b>Food safety:</b> ' + esc(r.f) + "</p>" : "") + (r.a ? '<p class="ckn"><b>Allergens:</b> ' + esc(r.a) + "</p>" : "") + (r.w ? '<p class="ckn"><b>Swap:</b> ' + esc(r.w) + "</p>" : "");
}
function drawShop(d) {
  var B = shBuild(d), s = B.s, box = $("wpShop"), h = "";
  if (B.m.length) h += '<details class="shT"' + (box.querySelector(".shT[open]") ? " open" : "") + '><summary>How many times will I make each meal?</summary><p class="note">One time is the full recipe. Making one big batch for several days? Choose 1.</p>' + B.m.map(function (o) {
    var t = shTimes(d, s, o), O = [0, .5, 1, 2, 3, 4, 5, 6, 7]; if (O.indexOf(t) < 0) O.push(t); O.sort(function (a, b) { return a - b; });
    return "<label><span>" + esc(RX.r[o.c].t) + " <small>" + shDays(o) + (RX.r[o.c].p[0] ? " \u00b7 " + esc(RX.r[o.c].p[0]) : "") + '</small></span><select data-shn="' + o.c + '">' + O.map(function (n) { return '<option value="' + n + '"' + (n === t ? " selected" : "") + ">" + (n === 0 ? "Don\u2019t shop for this" : n === .5 ? "Half" : n === 1 ? "1 time" : n + " times") + "</option>"; }).join("") + "</select></label>";
  }).join("") + "</details>";
  h += B.g.length ? '<div class="shG">' + B.g.map(function (g) { return '<div class="wpsg"><h4>' + esc(g.n) + "</h4><ul>" + g.i.map(function (r) { return shRow(r, s); }).join("") + "</ul></div>"; }).join("") + "</div>" : '<p class="note">Choose breakfasts, lunches or dinners in <a href="#meals">Choose meals</a> and the ingredients appear here.</p>';
  if (B.off.length) h += '<p class="shO">Removed: ' + B.off.map(function (r) { return esc(r.n); }).join(", ") + '. <button type="button" data-shback="1">Put them back</button></p>';
  box.innerHTML = h;
  $("wpCook").innerHTML = B.m.length ? B.m.map(function (o) { return '<details class="ck"><summary>' + esc(RX.r[o.c].t) + " <small>" + shDays(o) + "</small></summary>" + cookHtml(d, o.c, shTimes(d, s, o)) + "</details>"; }).join("") : '<p class="note">Choose your meals in <a href="#meals">Choose meals</a> and the instructions for each one appear here.</p>';
  $("mrCookP").hidden = !B.m.length; $("mrShopP").hidden = !B.g.length;
}
(function(){var root=document.getElementById("wpMealsOut");function up(f){var d=L();f(shData(d),d);S(d)}
function focus(k){var b=[].filter.call(root.querySelectorAll("[data-shedit]"),function(x){return x.dataset.shedit===k})[0];if(b)b.focus()}
root.addEventListener("click",function(e){var b=e.target.closest("button"),x;if(!b)return;x=b.dataset;
if(x.shedit){shEd=x.shedit;draw();var i=root.querySelector(".shE input");if(i)i.focus()}
else if(x.shcancel){var k=shEd;shEd=null;draw();focus(k)}
else if(x.shundo){shEd=null;up(function(s){delete s.edit[x.shundo]});focus(x.shundo)}
else if(x.shback)up(function(s){s.off={}})
else if(x.shoff)up(function(s){var k=x.shoff;if(k.slice(0,2)==="x|"){var t=k.slice(2),i=s.extra.map(String).indexOf(t);if(i>=0)s.extra.splice(i,1);delete s.sec[t];delete s.have[k]}else s.off[k]=1})});
root.addEventListener("submit",function(e){var f=e.target,k=f.dataset.shsave;if(!k)return;e.preventDefault();var n=f.elements.n.value.trim(),a=f.elements.a?f.elements.a.value.trim():"";if(!n)return;shEd=null;
up(function(s){if(k.slice(0,2)==="x|"){var t=k.slice(2),i=s.extra.map(String).indexOf(t);if(n!==t&&i>=0){s.extra[i]=n;s.sec[n]=s.sec[t];if(s.have[k])s.have["x|"+n]=1;delete s.sec[t];delete s.have[k]}}else{s.edit[k]={n:n,a:a}}});focus(k.slice(0,2)==="x|"?"x|"+n:k)});
root.addEventListener("change",function(e){var c=e.target.dataset;if(c.shn)up(function(s){s.times[c.shn]=+e.target.value})});
document.getElementById("wpShopSec").innerHTML=RX.s.map(function(x){return '<option value="'+x[0]+'"'+(x[0]==="other"?' selected':'')+'>'+x[1]+'</option>'}).join("");
})();
document.getElementById("wpShopAdd").onsubmit=function(e){e.preventDefault();var i=document.getElementById("wpShopNew"),v=i.value.trim();if(!v)return;var d=L();d.shop=d.shop||{have:{},extra:[]};shData(d);if(d.shop.extra.indexOf(v)<0)d.shop.extra.push(v);d.shop.sec[v]=document.getElementById("wpShopSec").value;i.value="";S(d)};

/* ---------- People's own recipes ---------- */
// Kept in this device's My Rhythm data. Photos have their own key so everyday saves stay small.
function pickMeal(f) { meal = f; tab[f] = ""; lastMeal = null; if (mode !== "pick") mode = "pick"; }
var myEd=null,myPh;
function phs(){try{return JSON.parse(localStorage.getItem(PK))||{}}catch(e){return {}}}
function myList(d){return Array.isArray(d.my)?d.my:[]}
var UN={tsp:"tsp",teaspoon:"tsp",tbsp:"tbsp",tbs:"tbsp",tablespoon:"tbsp",cup:"cup",c:"cup",oz:"oz",ounce:"oz",lb:"lb",lbs:"lb",pound:"lb",can:"can",jar:"jar",bag:"bag",head:"head",clove:"clove",stalk:"stalk",rib:"stalk",slice:"slice",pint:"pint",package:"pkg",pkg:"pkg",packet:"packet",box:"box",bunch:"bunch",stick:"stick",quart:"quart",g:"g",gram:"g",kg:"kg",ml:"ml",bottle:"bottle",carton:"carton"};
MANY.pkg="pkgs";MANY.packet="packets";MANY.box="boxes";MANY.bunch="bunches";MANY.stick="sticks";MANY.quart="quarts";MANY.g="g";MANY.kg="kg";MANY.ml="ml";MANY.bottle="bottles";MANY.carton="cartons";
var ALIAS={onion:"onion,yellow onion,white onion,sweet onion",redonion:"red onion",gonion:"green onion,scallion",garlic:"garlic,garlic clove",ginger:"ginger,fresh ginger",pepper:"bell pepper,red bell pepper,green bell pepper,yellow bell pepper",jalapeno:"jalapeno,jalapeño",carrot:"carrot",celery:"celery,celery stalk",cucumber:"cucumber",ctomato:"cherry tomato,grape tomato",roma:"roma tomato",spinach:"spinach,baby spinach,fresh spinach",broccoli:"broccoli,broccoli floret",gbean:"green bean,fresh green bean",zucchini:"zucchini",mushroom:"mushroom",potato:"potato",spotato:"sweet potato",basil:"fresh basil",cilantro:"cilantro,fresh cilantro",apple:"apple",banana:"banana,ripe banana",lemon:"lemon",lime:"lime",avocado:"avocado",chicken:"chicken breast,boneless skinless chicken breast,boneless chicken breast",cooked:"cooked chicken,shredded cooked chicken",turkey:"ground turkey,lean ground turkey",beef:"ground beef,lean ground beef",egg:"egg",milk:"milk,whole milk,2% milk",yogurt:"greek yogurt,plain greek yogurt",butter:"butter,unsalted butter,salted butter",cheddar:"cheddar,cheddar cheese,shredded cheddar,shredded cheddar cheese",mozz:"mozzarella,shredded mozzarella,mozzarella cheese,shredded mozzarella cheese",feta:"feta,feta cheese",parm:"parmesan,grated parmesan,parmesan cheese,grated parmesan cheese",hummus:"hummus",black:"black bean",white:"white bean",chickpea:"chickpea,garbanzo bean",dtomato:"diced tomato,canned diced tomato",tuna:"tuna",salsa:"salsa",broth:"broth,chicken broth,vegetable broth,low-sodium chicken broth,low-sodium broth,chicken stock",oats:"rolled oat,oat,old-fashioned oat",lentil:"lentil,dry lentil",corn:"frozen corn,corn",peas:"frozen pea,pea",oil:"oil,olive oil,vegetable oil,cooking oil,extra virgin olive oil,extra-virgin olive oil",soy:"soy sauce,low-sodium soy sauce",honey:"honey",vanilla:"vanilla,vanilla extract",cinnamon:"cinnamon,ground cinnamon",cumin:"cumin,ground cumin",chili:"chili powder",curry:"curry powder",paprika:"paprika",spaprika:"smoked paprika",gpowder:"garlic powder",opowder:"onion powder",italian:"italian seasoning",oregano:"dried oregano,oregano",salt:"salt,kosher salt,sea salt,table salt",bpepper:"black pepper,ground black pepper,pepper,salt and pepper",bpowder:"baking powder",cstarch:"cornstarch",bsugar:"brown sugar",dijon:"dijon mustard",worc:"worcestershire sauce,worcestershire"},AL={};
Object.keys(ALIAS).forEach(function(k){ALIAS[k].split(",").forEach(function(a){AL[a]=k})});
var GS=[["frozen",/\bfrozen\b/],["spice",/powder|baking soda|flour|sugar|\bsalt\b|\boil\b|vinegar|vanilla|extract|yeast|cinnamon|cumin|paprika|oregano|thyme|\bdried\b|seasoning|nutmeg|cayenne|syrup|honey|mustard|soy sauce|cocoa|chocolate chip/],["cans",/broth|stock|\bcan(ned)?\b|sauce|salsa|paste|soup|jarred|pickle|olives?\b|coconut milk|peanut butter|\bjam\b|ketchup|mayo|\bbeans?\b|chickpea/],["dairy",/milk|cream|cheese|yogurt|butter|\beggs?\b/],["meat",/chicken|beef|pork|turkey|sausage|bacon|\bham\b|steak|fish|salmon|shrimp|tuna|roast|ribs?\b|lamb|tofu/],["bread",/bread|\bbuns?\b|tortilla|\brolls?\b|pita|bagel|cracker|biscuit/],["grains",/rice|pasta|noodle|spaghetti|macaroni|penne|quinoa|\boats?\b|cereal|lentil|\bnuts?\b|almond|pecan|walnut|raisin/],["produce",/onion|garlic|pepper|tomato|potato|carrot|celery|lettuce|spinach|kale|cabbage|broccoli|cauliflower|squash|zucchini|mushroom|corn|\bpeas?\b|green bean|cucumber|apple|banana|berr|lemon|lime|orange|avocado|fresh|parsley|cilantro|basil|ginger|fruit|vegetable/]];
var UF={"½":"1/2","¼":"1/4","¾":"3/4","⅓":"1/3","⅔":"2/3","⅛":"1/8","⅜":"3/8","⅝":"5/8","⅞":"7/8"},WN={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6};
function one(w){return /(ss|us|as)$/.test(w)?w:/ies$/.test(w)&&w.length>4?w.replace(/ies$/,"y"):/(toes|shes|ches)$/.test(w)?w.replace(/es$/,""):/s$/.test(w)&&w.length>3?w.slice(0,-1):w}
function num(x){var m=/^(\d+)\s+(\d+)\/(\d+)$/.exec(x);if(m&&+m[3])return +m[1]+m[2]/m[3];m=/^(\d+)\/(\d+)$/.exec(x);if(m)return +m[2]?m[1]/m[2]:0;return parseFloat(x)||0}
var NR="(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d*\\.?\\d+)";
function parseIng(line){var s=String(line).replace(/[½¼¾⅓⅔⅛⅜⅝⅞]/g,function(c){return " "+UF[c]}).replace(/\u2044/g,"/").replace(/^[\s\-\u2022*\u2013\u25a2\u2610]+/,"").trim(),low=s.toLowerCase(),opt=/\boptional\b/.test(low)?1:0;
low=low.replace(/\(.*?\)/g," ").replace(/\boptional\b:?/g," ").replace(/\s+/g," ").trim();var q=0,u="",m=new RegExp("^("+NR+")(?:\\s*(?:-|\u2013|to|or)\\s*("+NR+"))?\\s*").exec(low);
if(m){q=num(m[2]||m[1]);low=low.slice(m[0].length)}else if((m=/^(an?|one|two|three|four|five|six)\s+/.exec(low))){q=WN[m[1]];low=low.slice(m[0].length)}
if(q)low=low.replace(/^\d+(\.\d+)?[\s-]*(oz|ounces?|lb)\.?\s+(?=(cans?|jars?|bags?|packages?|pkgs?|box|boxes)\b)/,"");
low=low.replace(/^(small|medium|large|heaping|big)\s+/,"");m=/^([a-z]+)\.?(\s+|$)/.exec(low);if(q&&m){var w=UN[m[1]]||UN[one(m[1])]||(m[1]==="boxes"?"box":m[1]==="bunches"?"bunch":"");if(w){u=w;low=low.slice(m[0].length).replace(/^of\s+/,"")}}
var name=low.split(",")[0].replace(/\s+(to taste|for serving|for garnish|to serve|if desired|as needed|divided)\b.*$/,"").replace(/^(small|medium|large|fresh(?=ly))\s+/,"").replace(/\s+/g," ").trim();
var core=name.replace(/\b(finely|roughly|thinly|freshly|chopped|diced|minced|sliced|grated|peeled|crushed|cubed|drained|rinsed|softened|melted|beaten|cooled|halved|thawed)\b/g," ").replace(/\s+/g," ").trim();
var key=function(x){var p=x.split(" ");p[p.length-1]=one(p[p.length-1]);return p.join(" ")},k=AL[key(core)]||AL[key(name)];if(name==="diced tomatoes")k="dtomato";
if(k==="corn"&&u==="can")k="";if(k&&/^(black|white|chickpea|dtomato|tuna)$/.test(k)&&u!=="can")k="";if(k==="onion"&&/^(tsp|tbsp)$/.test(u)&&/dried/.test(low))k="";
if(k)return {k:k,q:q,u:u,o:opt};core=core||name;if(!core)return null;var sec="other";for(var i=0;i<GS.length;i++)if(GS[i][1].test(u+" "+core)){sec=GS[i][0];break}
return {k:"m:"+key(core),n:core.charAt(0).toUpperCase()+core.slice(1),s:u==="can"||u==="jar"?"cans":sec,q:q,u:u,o:opt}}
function syncMine(d){REC=REC.filter(function(r){return !r.my});Object.keys(RX.r).forEach(function(c){if(RX.r[c].my)delete RX.r[c]});Object.keys(RX.i).forEach(function(k){if(k.slice(0,2)==="m:")delete RX.i[k]});var P=phs();
REC=myList(d).map(function(r){var ks=(r.i||[]).map(parseIng).filter(Boolean).map(function(x){if(x.n&&!RX.i[x.k])RX.i[x.k]=[x.s,x.n];return [x.k,x.q,x.u,x.o]});
RX.r[r.id]={t:r.t,i:r.i||[],s:r.s||[],p:[r.sv,r.tm].filter(Boolean),a:"",w:"",f:"",k:ks,my:1,ph:P[r.id]||""};return {c:r.id,t:r.t,k:"my",m:r.m||["d"],img:P[r.id]||"",my:1}}).concat(REC)}
function lines(v){return String(v||"").split(/\n+/).map(function(x){return x.trim()}).filter(Boolean)}
function splitPaste(t){var o={i:[],s:[],t:""},m="";lines(t).forEach(function(l){var h=l.toLowerCase().replace(/[:*#]/g,"").trim();if(/^(ingredients|you'?ll need|what you'?ll need)$/.test(h)){m="i";return}if(/^(instructions|directions|method|steps|preparation|how to make it)$/.test(h)){m="s";return}if(/^(notes?|nutrition.*|tips?|video|equipment)$/.test(h)){m="x";return}
if(/^step \d+$/.test(h))return;if(m==="i")o.i.push(l.replace(/^[\-\u2022*\u25a2\u2610]\s*/,""));else if(m==="s")o.s.push(l.replace(/^\d+[.)]\s+/,""));else if(!m&&!o.t)o.t=l.slice(0,80)});return o}
var MN={b:"Breakfast",l:"Lunch",d:"Dinner"};
function drawMine(d){var L0=myList(d),P=phs(),el=document.getElementById("myList");el.innerHTML=L0.length?L0.map(function(r){return '<div class="myr">'+(P[r.id]?'<img src="'+esc(P[r.id])+'" alt="">':'')+'<div><b>'+esc(r.t)+'</b><span>'+(r.m||[]).map(function(f){return MN[f]}).join(", ")+'</span></div><button type="button" class="shb" data-myedit="'+esc(r.id)+'" aria-label="Edit '+esc(r.t)+'">Edit</button><button type="button" class="shb" data-mydel="'+esc(r.id)+'" aria-label="Delete '+esc(r.t)+'">Delete</button></div>'}).join(""):'<p class="note">No recipes of your own yet. Add a family favorite below.</p>'}
(function(){var F=document.getElementById("myForm"),msg=document.getElementById("myMsg"),pv=document.getElementById("myPv"),E=F.elements;
function showPh(){pv.innerHTML=myPh?'<img src="'+esc(myPh)+'" alt="Your recipe photo"><button type="button" class="shb" id="myNoPh">Remove photo</button>':''}
function fill(r){myEd=r?r.id:null;F.reset();myPh=r?phs()[r.id]||"":"";if(r){E.t.value=r.t;E.sv.value=r.sv||"";E.tm.value=r.tm||"";E.i.value=(r.i||[]).join("\n");E.s.value=(r.s||[]).join("\n");["b","l","d"].forEach(function(f){E["m"+f].checked=(r.m||[]).indexOf(f)>=0})}
document.getElementById("myFormH").textContent=r?"Edit "+r.t:"Add a recipe";document.getElementById("mySave").textContent=r?"Save changes":"Save my recipe";document.getElementById("myCancel").hidden=!r;showPh()}
document.getElementById("myCancel").onclick=function(){fill(null);msg.textContent=""};
document.getElementById("mySplit").onclick=function(){var t=document.getElementById("myPaste"),o=splitPaste(t.value);if(!o.i.length&&!o.s.length){msg.textContent="I couldn\u2019t find an \u201cIngredients\u201d or \u201cInstructions\u201d heading. Paste each part into its own box below.";return}
if(o.t&&!E.t.value)E.t.value=o.t;if(o.i.length)E.i.value=o.i.join("\n");if(o.s.length)E.s.value=o.s.join("\n");t.value="";msg.textContent="Filled in below. Check it, then save."};
pv.addEventListener("click",function(e){if(e.target.id==="myNoPh"){myPh="";E.ph.value="";showPh()}});
E.ph.onchange=function(){var f=E.ph.files[0];if(!f)return;var u=URL.createObjectURL(f),im=new Image();im.onload=function(){var k=Math.min(1,1100/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);myPh=c.toDataURL("image/jpeg",.72);URL.revokeObjectURL(u);showPh()};im.onerror=function(){URL.revokeObjectURL(u);E.ph.value="";msg.textContent="That photo couldn\u2019t be opened. Try a JPG or PNG."};im.src=u};
F.onsubmit=function(e){e.preventDefault();var r={t:E.t.value.trim(),sv:E.sv.value.trim(),tm:E.tm.value.trim(),i:lines(E.i.value),s:lines(E.s.value).map(function(x){return x.replace(/^\d+[.)]\s+/,"")}),m:["b","l","d"].filter(function(f){return E["m"+f].checked})};
if(!r.t){msg.textContent="Give your recipe a name.";E.t.focus();return}if(!r.m.length){msg.textContent="Choose breakfast, lunch or dinner.";return}if(!r.i.length&&!r.s.length&&!myPh){msg.textContent="Add the ingredients, the steps or a photo of the recipe.";return}
var d=L(),A=myList(d),P=phs(),old=myEd;r.id=old||"M"+(d.myN=(d.myN||0)+1);if(myPh)P[r.id]=myPh;else delete P[r.id];
try{localStorage.setItem(PK,JSON.stringify(P))}catch(x){msg.textContent="This device is out of room for photos. Remove a photo and save again.";return}
if(old)A=A.map(function(x){return x.id===old?r:x});else A=A.concat([r]);d.my=A;pickMeal(r.m[0]);S(d);fill(null);msg.innerHTML='Saved. <a href="#meals">Choose a day for '+esc(r.t)+' &#8250;</a>'};
document.getElementById("myList").addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;var d=L(),id=b.dataset.myedit||b.dataset.mydel,r=myList(d).filter(function(x){return x.id===id})[0];if(!r)return;
if(b.dataset.myedit){fill(r);msg.textContent="";document.getElementById("myFormH").scrollIntoView({block:"center"});E.t.focus({preventScroll:true});return}
if(!b.dataset.sure){b.dataset.sure=1;b.textContent="Tap again to delete";return}
d.my=myList(d).filter(function(x){return x.id!==id});[d.week].concat(Object.keys(obj(d.weeks)).map(function(k){return d.weeks[k].week})).forEach(function(W){DAYS.forEach(function(x){var w=obj(W)[x];if(w)["b","l","d"].forEach(function(f){if(code(w[f])===id)w[f]=r.t});if(w&&w.sn)w.sn=list(w.sn).map(function(v){return code(v)===id?r.t:v})})});var P=phs();delete P[id];try{localStorage.setItem(PK,JSON.stringify(P))}catch(x){}if(myEd===id)fill(null);S(d);msg.textContent=r.t+" was deleted. Days that used it still show its name."});
fill(null)})();

/* ---------- A whole week, as a file ---------- */
// People can save a week and open it on another device. The file format is plain JSON: {"format": "my-rhythm-week", "version": 1, "weekOf": "2027-01-11", "days": {...}}.
// Everything imported is plain text. It is cleaned here and escaped wherever it is shown or printed.
// Nothing is saved until the whole week has been checked, and one edit() saves it all, so Undo puts it all back.
var IMAX = 500 * 1024, SECT = RX.s.map(function (x) { return x[0]; }), RDN = {church: "", foundations: "f", rooted: "r", outward: "o"};
var CNTL = new RegExp("[\\u0000-\\u0008\\u000b\\u000c\\u000e-\\u001f\\u007f\\u200b\\u200e\\u200f\\u202a-\\u202e\\u2060-\\u2069\\ufeff]", "g");
function Oops(m) { this.plain = m; }
function low(s) { return String(s == null ? "" : s).replace(/\s+/g, " ").trim().toLowerCase(); }
function own1(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
function isObj(o) { return !!o && typeof o === "object" && !Array.isArray(o); }
function bytes(s) { return window.Blob ? new Blob([s]).size : s.length; }
function readJson(text) { // plain JSON, a code block, or JSON with other words around it
  var t = String(text).replace(/^\ufeff/, "").trim(), tries = [t], m, re = /```[^\n`]*\n?([\s\S]*?)```/g, good = [];
  while ((m = re.exec(t))) tries.push(m[1]);
  if (t.indexOf("{") >= 0) tries.push(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1));
  tries.forEach(function (x) { try { var v = JSON.parse(x); if (isObj(v)) good.push(v); } catch (e) {} });
  var ours = good.filter(function (v) { return v.format === "my-rhythm-week"; });
  return {v: ours[0] || good[0] || null, more: ours.length > 1 && JSON.stringify(ours[0]) !== JSON.stringify(ours[1])};
}
function readWeek(text) {
  if (!String(text).trim()) throw new Oops("Choose a week file first.");
  if (bytes(text) > IMAX) throw new Oops("That is too big to be one week. The limit is 500 KB. Try a smaller file.");
  var r = readJson(text), v = r.v, notes = [];
  function note(x) { if (notes.indexOf(x) < 0) notes.push(x); }
  if (!v) throw new Oops("We couldn\u2019t read that as a week. Part of it may be missing. Save the week again, then open the new file. Nothing was changed.");
  if (v.format !== "my-rhythm-week") throw new Oops("This isn\u2019t a My Rhythm week. Nothing was changed.");
  if (String(v.version) !== "1") throw new Oops("This week file is a different version, so we can\u2019t open it. Nothing was changed.");
  var x = typeof v.weekOf === "string" && /^\d{4}-\d\d-\d\d$/.test(v.weekOf) ? parse(v.weekOf) : null;
  if (!x || iso(x) !== v.weekOf) throw new Oops("This week file is missing its start date. Nothing was changed.");
  if (Math.abs(x - T) > 740 * 864e5) throw new Oops("That week is " + fmt(x, {month: "long", day: "numeric", year: "numeric"}) + ". Check the year and try again. Nothing was changed.");
  if (!isObj(v.days)) throw new Oops("There are no days in this week file. Nothing was changed.");
  var P = {to: iso(monOf(x)), days: {}, recipes: [], shopping: null, notes: notes};
  if (r.more) note("There was more than one week here. This is the first one.");
  if (P.to !== v.weekOf) note("The date wasn\u2019t a Monday, so we used the Monday of that week.");
  function text1(s, max, where, multi) { // one plain piece of text, or ""
    if (typeof s === "number" && isFinite(s)) s = String(s);
    if (typeof s !== "string") { if (s != null) note(where + ": skipped, because it wasn\u2019t text."); return ""; }
    s = s.replace(/\r\n?/g, "\n").replace(CNTL, ""); s = multi ? s.trim() : s.replace(/\s+/g, " ").trim();
    if (s.length > max) { s = Array.from(s).slice(0, max).join("").slice(0, max).trim(); note(where + ": shortened to " + max + " characters."); }
    return s;
  }
  // "M1 · " at the start means a saved recipe here, so plain text can't begin that way.
  function plain(s) { return s.replace(/^([A-Za-z]{1,3}\d+) \u00b7 /, "$1 - "); }
  function list1(a, where, fn, cap) {
    if (typeof a === "string") a = [a];
    if (!Array.isArray(a)) { note(where + ": skipped, because it wasn\u2019t a list."); return null; }
    if (a.length > cap) note(where + ": only the first " + cap + " were used.");
    return a.slice(0, cap).map(fn).filter(Boolean);
  }
  function texts(a, max, where) { var s = {}; return list1(a, where, function (y) { var t = plain(text1(y, max, where)), k = " " + low(t); if (!t || s[k]) return ""; s[k] = 1; return t; }, 50); }
  function unknown(o, ok, where) { Object.keys(o).forEach(function (k) { if (ok.indexOf(k) < 0) note(where + "\u201c" + k.replace(CNTL, "").slice(0, 40) + "\u201d isn\u2019t something My Rhythm uses, so we skipped it."); }); }
  unknown(v, ["format", "version", "weekOf", "reading", "feeding", "notes", "days", "recipes", "shopping"], "");
  if (v.reading != null) { var g = low(v.reading); if (typeof v.reading === "string" && own1(RDN, g)) P.rp = RDN[g]; else note("Bible reading: skipped. It can be church, foundations, rooted or outward."); }
  if (v.feeding != null) { var n = +v.feeding; if (typeof v.feeding !== "boolean" && !Array.isArray(v.feeding) && n >= 1 && n <= 40 && Math.floor(n) === n) P.hh = n; else note("People I\u2019m feeding: skipped. It needs to be a number from 1 to 40."); }
  if (v.notes != null) P.note = text1(v.notes, 2000, "Notes", 1);

  Object.keys(v.days).forEach(function (k) {
    var day = DAYS.filter(function (y) { return low(y) === low(k); })[0], o = v.days[k], q = {};
    if (!day) { note("\u201c" + k.replace(CNTL, "").slice(0, 40) + "\u201d isn\u2019t a day of the week, so we skipped it."); return; }
    if (o == null) return;
    if (!isObj(o)) { note(day + ": skipped, because we couldn\u2019t read it."); return; }
    if (P.days[day]) { note(day + ": listed twice, so we used the first one."); return; }
    unknown(o, ["breakfast", "lunch", "dinner", "snacks", "movement", "practices", "prayers"], "");
    [["b", "breakfast"], ["l", "lunch"], ["d", "dinner"]].forEach(function (f) { if (o[f[1]] != null) { var t = text1(o[f[1]], 80, day + " " + f[1]); if (t || o[f[1]] === "") q[f[0]] = t; } });
    if (o.snacks != null) q.sn = texts(o.snacks, 80, day + " snacks");
    if (o.movement != null) {
      var mo = typeof o.movement === "string" ? {title: o.movement} : o.movement;
      if (!isObj(mo)) note(day + " movement: skipped, because we couldn\u2019t read it.");
      else {
        unknown(mo, ["title", "exercises"], "");
        if (mo.title != null) { var tt = text1(mo.title, 60, day + " movement"); if (tt || mo.title === "") q.m = tt; }
        if (mo.exercises != null) q.ex = texts(mo.exercises, 120, day + " exercises");
      }
    }
    if (o.practices != null) q.t = list1(o.practices, day + " practices", function (y) { return practice(y, day); }, 50);
    if (o.prayers != null) q.p = texts(o.prayers, 120, day + " prayers");
    Object.keys(q).forEach(function (y) { if (q[y] == null) delete q[y]; });
    P.days[day] = q;
  });
  function practice(y, day) {
    if (typeof y === "string") y = {text: y};
    if (!isObj(y)) { note(day + " practices: one was skipped, because we couldn\u2019t read it."); return null; }
    unknown(y, ["text", "area", "minutes", "reminder"], "");
    var t = text1(y.text, 140, day + " practice"), a = "", m = 0, h;
    if (!t) { note(day + " practices: one was skipped, because it had no words."); return null; }
    if (y.area != null && y.area !== "") {
      a = Object.keys(AREA).filter(function (p) { return low(AREA[p].n) === low(y.area) || low(p) === low(y.area); })[0] || "";
      if (!a) note("\u201c" + String(typeof y.area === "string" ? y.area : "That area").replace(CNTL, "").slice(0, 40) + "\u201d isn\u2019t one of the practice areas, so \u201c" + t.slice(0, 40) + "\u201d has no area.");
    }
    if (y.minutes != null) { m = +y.minutes; if (typeof y.minutes === "boolean" || Array.isArray(y.minutes) || !(m >= 1 && m <= 600) || Math.floor(m) !== m) { m = 0; note("Minutes for \u201c" + t.slice(0, 40) + "\u201d: skipped. They need to be a number from 1 to 600."); } }
    if ((h = /^(Family|Work|Peace|Money|Generosity): (.+)$/.exec(t)) && (!a || a === PRE[h[1]])) { a = PRE[h[1]]; t = h[2]; }
    if ((h = /^(.+) \((\d{1,3}) min\)$/.exec(t)) && (!m || m === +h[2]) && +h[2] >= 1 && +h[2] <= 600) { m = +h[2]; t = h[1]; }
    if (t.length > 80) { t = t.slice(0, 80).trim(); note(day + " practice: shortened to 80 characters."); }
    t = plain(t);
    var end = m ? " (" + m + " min)" : "", v0 = a && IDEAS[a] && IDEAS[a].filter(function (i) { return low(i.n) === low(t) && (i.m || 0) === m; })[0];
    return {v: v0 ? idv(a, v0) : ownPre(a) + t + end, note: y.reminder == null ? "" : text1(y.reminder, 60, "Reminder for " + t.slice(0, 40))};
  }

  if (v.recipes != null) P.recipes = list1(v.recipes, "Recipes", function (y) {
    if (!isObj(y)) { note("A recipe was skipped, because we couldn\u2019t read it."); return null; }
    var o = {t: plain(text1(y.name, 80, "Recipe name"))}, w = "Recipe \u201c" + o.t.slice(0, 40) + "\u201d";
    if (!o.t) { note("A recipe was skipped, because it had no name."); return null; }
    unknown(y, ["name", "goodFor", "servings", "time", "ingredients", "steps"], "");
    if (y.goodFor != null) { var gf = typeof y.goodFor === "string" ? [y.goodFor] : Array.isArray(y.goodFor) ? y.goodFor : [], z = gf.map(low); o.m = ["b", "l", "d"].filter(function (f) { return z.indexOf(low(LAB[f])) >= 0; }); if (!o.m.length) delete o.m; }
    if (y.servings != null) o.sv = text1(y.servings, 30, w + " servings");
    if (y.time != null) o.tm = text1(y.time, 30, w + " time");
    if (y.ingredients != null) o.i = list1(y.ingredients, w + " ingredients", function (s) { return text1(s, 1000, w + " ingredients"); }, 100) || undefined;
    if (y.steps != null) o.s = list1(y.steps, w + " steps", function (s) { return text1(s, 2000, w + " steps").replace(/^\d+[.)]\s+/, ""); }, 100) || undefined;
    return o;
  }, 100) || [];
  if (v.shopping != null) P.shopping = list1(v.shopping, "Shopping", function (y) {
    if (typeof y === "string") y = {item: y};
    if (!isObj(y)) { note("A shopping item was skipped, because we couldn\u2019t read it."); return null; }
    unknown(y, ["item", "section"], "");
    var t = text1(y.item, 80, "Shopping item"), c = low(y.section); if (!t) { note("A shopping item was skipped, because it had no name."); return null; }
    if (SECT.indexOf(c) < 0) { if (y.section != null) note("\u201c" + t.slice(0, 40) + "\u201d is under Other, because we didn\u2019t know its store section."); c = "other"; }
    return {t: t, c: c};
  }, 300);
  return P;
}

function base(t) { return low(t).replace(/ \(\d+\)$/, ""); }
function sameList(a, b) { a = list(a).map(low); b = list(b).map(low); return a.join("\n") === b.join("\n"); }
function bare(s) { return list(s).map(function (x) { return String(x).replace(/^\d+[.)]\s+/, ""); }); }
function sameRec(o, r, deep) { // only what the import gives us is compared
  return (o.i === undefined || sameList(o.i, r.i)) && (o.s === undefined || sameList(bare(o.s), bare(r.s))) &&
    (!deep || ((o.sv === undefined || low(o.sv) === low(r.sv)) && (o.tm === undefined || low(o.tm) === low(r.tm)) && (o.m === undefined || ["b", "l", "d"].filter(function (f) { return list(r.m).indexOf(f) >= 0; }).join() === o.m.join())));
}
function builtIn(fn) { return REC.filter(function (r) { return !r.my && RX.r[r.c] && fn(r, RX.r[r.c]); })[0]; }
function practiceKey(d, v) { var h = habit(d, v); return h.p + "|" + low(h.x ? h.x.n : h.t) + "|" + h.m; }
function exs(w) { return (w.exm || "") === (w.m || "") ? list(w.ex) : []; }
function setExs(w, a) { if (a.length) { w.ex = a; w.exm = w.m || ""; } else { delete w.ex; delete w.exm; } }

// Puts a checked week onto d and says what it did. Used on a copy for the preview, then once for real.
function applyWeek(d, P, o) {
  var R = {n: 0, kept: [], over: [], clash: [], rec: 0, upd: 0, reuse: 0, shop: 0, skip: [], show: {}}, names = {}, full = !!o.full;
  if (d.wkOf !== P.to) { stash(d); unstash(d, P.to); delete d.wkNew; }
  // Recipes first, so the days can point to them.
  var mine = d.my = myList(d).slice(), seen = {};
  P.recipes.forEach(function (r, ix) {
    var k = " " + low(r.t), hit, c; if (seen[k]) { if (JSON.stringify(seen[k]) !== JSON.stringify(r)) R.skip.push("Recipe \u201c" + r.t + "\u201d was listed twice, so we used the first one."); return; } seen[k] = r;
    hit = mine.filter(function (x) { return low(x.t) === low(r.t) && sameRec(r, x, 1); })[0] || mine.filter(function (x) { return base(x.t) === base(r.t) && (x.t !== r.t) && r.i !== undefined && sameRec(r, x, 1); })[0];
    if (hit) { names[k] = hit.id + " \u00b7 " + hit.t; R.reuse++; return; }
    c = builtIn(function (x, y) { return base(y.t) === base(r.t) && sameRec(r, y); });
    if (c) { names[k] = c.c + " \u00b7 " + c.t; R.reuse++; return; }
    hit = mine.filter(function (x) { return low(x.t) === low(r.t); })[0];
    if (!hit && !list(r.i).length && !list(r.s).length) { R.skip.push("Recipe \u201c" + r.t + "\u201d was skipped, because it had no ingredients or steps."); return; }
    if (hit) {
      R.clash.push({t: hit.t, i: ix});
      if (o.pick && o.pick[ix] === "up") {
        var z = Object.assign({}, hit); ["sv", "tm", "i", "s", "m"].forEach(function (f) { if (r[f] !== undefined) z[f] = r[f]; });
        mine[mine.indexOf(hit)] = z; names[k] = z.id + " \u00b7 " + z.t; R.upd++; R.n++; return;
      }
    }
    var nm = r.t, q = 2; if (hit) { do { nm = r.t.slice(0, 74) + " (" + q++ + ")"; } while (mine.some(function (x) { return low(x.t) === low(nm); })); }
    do { d.myN = (+d.myN || 0) + 1; } while (mine.some(function (x) { return x.id === "M" + d.myN; }));
    var use = r.m || ["b", "l", "d"].filter(function (f) { return DAYS.some(function (x) { return P.days[x] && low(P.days[x][f]) === low(r.t); }); });
    if (!use.length && !DAYS.some(function (x) { return P.days[x] && list(P.days[x].sn).some(function (s) { return low(s) === low(r.t); }); })) use = ["d"];
    mine.push({id: "M" + d.myN, t: nm, sv: r.sv || "", tm: r.tm || "", i: r.i || [], s: r.s || [], m: use}); names[k] = "M" + d.myN + " \u00b7 " + nm; R.rec++; R.n++;
  });
  function meal(t) {
    var k = " " + low(t), x; if (!t) return "";
    if (names[k]) return names[k];
    x = mine.filter(function (r) { return low(r.t) === low(t); })[0]; if (x) return x.id + " \u00b7 " + x.t;
    x = builtIn(function (r) { return low(r.t) === low(t); }) || REC.filter(function (r) { return !r.my && low(r.t) === low(t); })[0];
    return x ? x.c + " \u00b7 " + x.t : t;
  }
  function nameOf(v) { var c = code(v), m = mine.filter(function (r) { return r.id === c; })[0]; return m ? m.t : mealName(v); }
  function spot(w, f, v, label) {
    var c = w[f] || ""; if (c === v) return true;
    if (c && v && f === "m" && low(c) === low(v)) return true;
    if (c && v && f !== "m" && low(nameOf(c)) === low(nameOf(v))) { if (code(c) !== code(v) && code(v) !== v) { w[f] = v; R.n++; } return true; }
    if (c && !full) { R.kept.push(label); return false; }
    if (!c && !v) return true;
    if (c) R.over.push(label);
    if (v) w[f] = v; else delete w[f]; R.n++; return true;
  }
  DAYS.forEach(function (day) {
    var q = P.days[day]; if (!q) return; var w = dayOf(d, day), sh = R.show[day] = {};
    ["b", "l", "d"].forEach(function (f) { if (q[f] === undefined) return; var v = meal(q[f]); sh[f] = nameOf(v); spot(w, f, v, day + " " + LAB[f].toLowerCase()); });
    if (q.sn) {
      var cur = list(w.t).filter(isFood).concat(list(w.sn)), want = q.sn.map(meal); sh.sn = want.map(nameOf);
      if (full) {
        if (cur.map(nameOf).map(low).join("\n") !== want.map(nameOf).map(low).join("\n")) { if (cur.length) R.over.push(day + " snacks"); w.t = list(w.t).filter(function (v) { return !isFood(v); }); if (want.length) w.sn = want; else delete w.sn; R.n++; }
      } else want.forEach(function (v) { if (!cur.some(function (y) { return low(nameOf(y)) === low(nameOf(v)); })) { w.sn = list(w.sn).concat([v]); cur.push(v); R.n++; } });
    }
    if (q.m !== undefined || q.ex) {
      sh.m = q.m; sh.ex = q.ex; var had = exs(w), ok = q.m === undefined || spot(w, "m", q.m, day + " movement");
      if (q.ex && ok) {
        if (!w.m && q.ex.length) w.m = "Workout";
        var now = exs(w);
        if (!sameList(now, q.ex)) { if (now.length && !full) R.kept.push(day + " exercises"); else { if (had.length) R.over.push(day + " exercises"); setExs(w, q.ex); R.n++; } }
      }
    }
    if (q.t) {
      sh.t = q.t.map(function (y) { var h = habit(d, y.v); return h.t + (h.m ? " (" + h.m + " min)" : "") + (y.note ? ", " + y.note : ""); });
      var hv = list(w.t).filter(function (v) { return !isFood(v); }), food = list(w.t).filter(isFood), ks = hv.map(function (v) { return practiceKey(d, v); }); if (w.r) ks.push("|" + low(w.r) + "|0");
      var nk = q.t.map(function (y) { return practiceKey(d, y.v); }), map = {};
      if (full && (ks.length !== nk.length || ks.some(function (k, i) { return k !== nk[i]; }))) { if (ks.length) R.over.push(day + " practices"); w.t = food; delete w.r; }
      q.t.forEach(function (y, i) {
        var at = list(w.t).filter(function (v) { return !isFood(v) && practiceKey(d, v) === nk[i]; })[0], v = at || y.v;
        if (!at && !(w.r && "|" + low(w.r) + "|0" === nk[i])) { w.t = list(w.t).concat([v]); R.n++; }
        if (y.note) { d.tnote = obj(d.tnote); var old = own1(d.tnote, v) ? d.tnote[v] : ""; if (!old) { d.tnote[v] = y.note; R.n++; } else if (old !== y.note) { var s = "You already have a reminder for \u201c" + habit(d, v).t + "\u201d, so we kept yours."; if (R.skip.indexOf(s) < 0) R.skip.push(s); } }
      });
    }
    if (q.p) {
      sh.p = q.p; var P0 = prayers(w), P1 = full ? q.p : P0.concat(q.p.filter(function (y) { return !P0.some(function (z) { return low(z) === low(y); }); }));
      if (P0.join("\n") !== P1.join("\n") && !(full && sameList(P0, P1))) { if (full && P0.length) R.over.push(day + " prayers"); setPrayers(w, P1); R.n++; }
    }
    if (!Object.keys(w).length) delete d.week[day];
  });
  if (P.shopping) {
    var S0 = shData(d), old = S0.extra.map(String);
    if (full && old.length && !sameList(old.slice().sort(), P.shopping.map(function (x) { return x.t; }).sort())) { R.over.push("the items you added to your shopping list"); old.forEach(function (t) { delete S0.sec[t]; if (!P.shopping.some(function (x) { return x.t === t; })) delete S0.have["x|" + t]; }); S0.extra = []; R.n++; }
    P.shopping.forEach(function (x) { if (S0.extra.some(function (t) { return low(t) === low(x.t); })) return; S0.extra.push(x.t); S0.sec[x.t] = x.c; R.shop++; R.n++; });
  }
  if (P.note !== undefined && P.note !== (d.wnote || "").trim()) {
    if ((d.wnote || "").trim() && !full) R.kept.push("your notes for the week"); else { if (d.wnote) R.over.push("your notes for the week"); d.wnote = P.note; R.n++; }
  }
  if (P.rp !== undefined && o.rp && (d.rp || "") !== P.rp) { d.rp = P.rp; delete d.rpw; R.n++; }
  if (P.hh && o.hh && +d.hh !== P.hh) { d.hh = P.hh; R.n++; }
  return R;
}

var imp = null;
function showDlg(t, sub, html) { dlg = null; $("mrDlgT").innerHTML = esc(t) + (sub ? "<small>" + esc(sub) + "</small>" : ""); $("mrDlgB").innerHTML = html; var x = $("mrDlg"); if (!x.open) { if (x.showModal) x.showModal(); else x.setAttribute("open", ""); } x.scrollTop = 0; closeName(t === "Check your week" ? "Cancel" : "Close"); $("mrToast").classList.remove("on"); }
function closeName(t) { $("mrDlg").querySelector(".dh [data-a=close]").textContent = t; }
function importFile(f) {
  if (!f) return; var e = $("mrImpE"), s = $("mrImpS"); e.textContent = s.textContent = ""; $("mrImpF").value = "";
  if (!/\.(json|txt)$/i.test(f.name)) { e.textContent = "Choose a file that ends in .json or .txt."; return; }
  if (f.size > IMAX) { e.textContent = "That file is too big. The limit is 500 KB. Nothing was changed."; return; }
  var r = new FileReader(); r.onerror = function () { e.textContent = "We couldn\u2019t open that file. Try again, or paste the words instead."; };
  r.onload = function () { if (!$("mrImpT")) return; $("mrImpT").value = String(r.result); s.textContent = "Opened " + f.name + ". Tap Next to check it."; $("mrDlgB").querySelector("[type=submit]").focus(); }; r.readAsText(f);
}
function tryWeek() { return applyWeek(JSON.parse(JSON.stringify(imp.d)), imp.P, imp); }
function importPreview(text) {
  imp = {text: text, pick: {}, full: false};
  try { imp.P = readWeek(text); } catch (x) { importErr(x); return; }
  var d = imp.d = L(), P = imp.P, t = d.wkOf === P.to ? {week: d.week, note: d.wnote, shop: d.shop} : obj(obj(d.weeks)[P.to]), cur;
  imp.has = !empty(t.week) || !!t.note || list(obj(t.shop).extra).length > 0;
  imp.rpAsk = P.rp !== undefined && (d.rp || "") !== P.rp; imp.rp = imp.rpAsk && d.rp === undefined;
  imp.hhAsk = !!P.hh && +d.hh !== P.hh; imp.hh = imp.hhAsk && !d.hh;
  var R; try { R = tryWeek(); } catch (x) { importErr(x); return; }
  if (!Object.keys(P.days).some(function (k) { return Object.keys(P.days[k]).length; }) && !P.recipes.length && !list(P.shopping).length && !P.note && !imp.rpAsk && !imp.hhAsk) { importErr(new Oops("There is nothing in this week to add yet. Nothing was changed.")); return; }
  var row = function (l, a) { a = list(Array.isArray(a) ? a : [a]); return a.length ? "<li><b>" + l + ":</b> " + a.map(esc).join("; ") + "</li>" : ""; };
  var days = DAYS.map(function (x, i) {
    var s = R.show[x]; if (!s) return "";
    var h = row("Breakfast", s.b) + row("Lunch", s.l) + row("Dinner", s.d) + row("Snacks", s.sn) + row("Movement", s.m) + row("Exercises", s.ex) + row("Practices", s.t) + row("Prayer", s.p);
    return h ? '<section class="impd"><h4>' + x + " <small>" + fmt(plus(parse(P.to), i)) + "</small></h4><ul>" + h + "</ul></section>" : "";
  }).join("");
  var rn = P.recipes.length, sn = list(P.shopping).length, rname = P.rp !== undefined && RD.filter(function (y) { return y[0] === P.rp; })[0][1];
  var ck = function (id, t, on) { return '<label class="ck"><input type="checkbox" id="' + id + '"' + (on ? " checked" : "") + "> <span>" + t + "<small>This is one setting for every week.</small></span></label>"; };
  showDlg("Check your week", range(parse(P.to), 1) + ", " + plus(parse(P.to), 6).getFullYear(), '<form data-form="impadd">' +
    (P.to < iso(monOf(T)) ? '<div class="mrnote"><p>This week has already passed. You can still add it.</p></div>' : "") +
    (imp.has ? '<fieldset><legend>You already have things on this week</legend><label class="ck"><input type="radio" name="full" value="" checked> <span>Fill open spots only<small>Keeps everything you have.</small></span></label><label class="ck"><input type="radio" name="full" value="1"> <span>Replace this week<small>Changes only this week, and only the days and spots listed below. Anything this plan leaves out stays.</small></span></label></fieldset>' : "") +
    '<div id="mrImpW" role="status"></div>' + days +
    '<p class="impn"><b>' + count(rn, "recipe", "recipes") + "</b> and <b>" + count(sn, "shopping item", "shopping items") + "</b>" + (P.note ? ", plus notes for the week" : "") + "</p>" +
    (rn ? '<details class="mrdt"><summary>See the recipes</summary><ul>' + P.recipes.map(function (r) { return "<li>" + esc(r.t) + "</li>"; }).join("") + "</ul></details>" : "") +
    (sn ? '<details class="mrdt"><summary>See the shopping items</summary><ul>' + P.shopping.map(function (r) { return "<li>" + esc(r.t) + "</li>"; }).join("") + "</ul></details>" : "") +
    (P.note ? '<details class="mrdt"><summary>See the notes</summary><p class="impt">' + esc(P.note) + "</p></details>" : "") +
    R.clash.map(function (c) { return '<fieldset><legend>You already have a recipe called \u201c' + esc(c.t) + '\u201d, and this one is different</legend><label class="ck"><input type="radio" name="rc' + c.i + '" data-rc="' + c.i + '" value="" checked> <span>Keep both<small>The new one gets a number after its name.</small></span></label><label class="ck"><input type="radio" name="rc' + c.i + '" data-rc="' + c.i + '" value="up"> <span>Update my recipe<small>It changes on every week that uses it. Your photo stays.</small></span></label></fieldset>'; }).join("") +
    (imp.rpAsk ? ck("mrImpR", "Change my daily Bible reading to " + esc(rname), imp.rp) : "") + (imp.hhAsk ? ck("mrImpH", "Set the people I\u2019m feeding to " + P.hh, imp.hh) : "") +
    '<div id="mrImpK"></div><p class="mrerr" id="mrImpE" role="alert"></p><div class="mrbt"><button type="submit" class="btn">Add to my week</button><button type="button" class="btn o" data-a="impback">Go back</button></div></form>');
  importSum(R); $("mrDlgT").tabIndex = -1; $("mrDlgT").focus({preventScroll: true});
}
function importErr(x) { if (!x.plain) { try { console.error(x); } catch (e) {} } easyDlg(null, imp.text, x.plain || "Something went wrong reading that week. Nothing was changed."); }
function importSum(R) {
  var k = imp.full ? R.over : R.kept;
  $("mrImpW").innerHTML = !R.n ? '<p class="mrnote">Everything in this plan is already on your week.</p>' : k.length ? '<p class="mrnote"><b>' + (imp.full ? "These will be replaced:" : "We\u2019ll keep what you already have for:") + "</b> " + esc(k.join(", ")) + ".</p>" : "";
  var s = imp.P.notes.concat(R.skip);
  $("mrImpK").innerHTML = s.length ? '<div class="mrnote impk"><b>Skipped or changed</b><ul>' + s.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>" : "";
}
function importChange(t) {
  if (!imp || !imp.P) return false;
  if (t.name === "full") imp.full = !!t.value; else if (t.dataset.rc) imp.pick[t.dataset.rc] = t.value; else if (t.id === "mrImpR") imp.rp = t.checked; else if (t.id === "mrImpH") imp.hh = t.checked; else return false;
  importSum(tryWeek()); return true;
}
function importAdd() {
  var P = imp.P, o = imp, R, want, b4 = localGet();
  try { imp.d = L(); var c = JSON.parse(JSON.stringify(imp.d)); R = applyWeek(c, P, o); want = JSON.stringify(c.week); } catch (x) { importErr(x); return; }
  imp = null; closeDlg();
  if (!R.n) { if (o.d.wkOf !== P.to) goWeek(P.to); say("Everything in this plan was already on your week"); go("week"); return; }
  edit("Your week of " + range(parse(P.to), 1) + " is ready", function (d) { applyWeek(d, P, o); MON = parse(P.to); lastMeal = null; });
  var now = L();
  if (now.wkOf !== P.to || JSON.stringify(now.week) !== want || (b4 !== null && localGet() === b4)) { // the browser refused to save, so show what is really there
    MON = parse(now.wkOf); saved = true; draw(); easyDlg(null, o.text, "This device is out of room, so nothing was added. Remove a recipe photo or two, then try again."); return;
  }
  go("week");
}
function localGet() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }

function weekOut(d, pray) { // the week on screen, in the same format
  var o = {format: "my-rhythm-week", version: 1, weekOf: d.wkOf}, rk = Object.keys(RDN).filter(function (k) { return RDN[k] === (d.rp || ""); })[0], ids = [], nm = {}, used = {};
  if (rk) o.reading = rk; if (+d.hh) o.feeding = +d.hh; if ((d.wnote || "").trim()) o.notes = d.wnote.trim();
  function name(v) {
    var c = code(v); if (!RX.r[c]) return mealName(v);
    if (!nm[c]) { var t = RX.r[c].t, n = t, q = 2; while (used[" " + low(n)]) n = t.slice(0, 74) + " (" + q++ + ")"; used[" " + low(n)] = 1; nm[c] = n; ids.push(c); }
    return nm[c];
  }
  // People's own recipes come first, so they keep their plain names if two share one.
  DAYS.forEach(function (x) { var w = obj(d.week[x]); [w.b, w.l, w.d].concat(list(w.t), list(w.sn)).forEach(function (v) { var c = code(v); if (RX.r[c] && RX.r[c].my) name(v); }); });
  o.days = {};
  DAYS.forEach(function (x) {
    var w = obj(d.week[x]), y = {}, e = exs(w), sn = list(w.t).filter(isFood).concat(list(w.sn)).map(name), p = prayers(w);
    if (w.b) y.breakfast = name(w.b); if (w.l) y.lunch = name(w.l); if (w.d) y.dinner = name(w.d);
    if (sn.length) y.snacks = sn.filter(function (s, i) { return sn.indexOf(s) === i; });
    if (w.m) { y.movement = {title: w.m}; if (e.length) y.movement.exercises = e; }
    var h = list(w.t).filter(function (v) { return !isFood(v); }).map(function (v) {
      var z = habit(d, v), a = z.p ? v.replace(/^\w+: /, "") : v, r = {text: z.m ? a.replace(/ \(\d+ min\)$/, "") : a};
      if (z.p) r.area = AREA[z.p].n; r.minutes = z.m || null; if (z.note) r.reminder = z.note; return r;
    });
    if (w.r) h.push({text: w.r, minutes: null});
    if (h.length) y.practices = h; if (pray && p.length) y.prayers = p;
    if (Object.keys(y).length) o.days[x] = y;
  });
  if (ids.length) o.recipes = ids.map(function (c) {
    var r = RX.r[c], z = REC.filter(function (y) { return y.c === c; })[0], m = ["b", "l", "d"].filter(function (f) { return mealList(f).some(function (y) { return y.c === c; }); }), q = {name: nm[c]}, mi = myList(d).filter(function (y) { return y.id === c; })[0];
    if (m.length) q.goodFor = m.map(function (f) { return LAB[f].toLowerCase(); });
    var sv = mi ? mi.sv : r.p[0], tm = mi ? mi.tm : r.p[1]; if (sv) q.servings = sv; if (tm) q.time = tm;
    if (r.i.length) q.ingredients = r.i; if (r.s.length) q.steps = r.s; return q;
  });
  var s = obj(d.shop), ex = list(s.extra).map(String);
  if (ex.length) o.shopping = ex.map(function (t) { var c = obj(s.sec)[t]; return {item: t, section: SECT.indexOf(c) >= 0 ? c : "other"}; });
  return o;
}
/* ---------- Import a recipe or a workout ---------- */
// People paste ordinary words from a website, an email or their notes. We sort them into a form they can
// fix, they choose the days, and one edit() saves it, so Undo puts everything back.
var QTY = /^(\d|[\u00bc-\u00be\u2150-\u215e]|(a|an|one|two|three|four|half)\s+(a\s+)?(cup|can|tsp|teaspoon|tbsp|tablespoon|pinch|dash|lb|pound|oz|ounce|clove|stick|package|handful|bunch|jar|bag)\b|(pinch|dash|handful)\b|salt\b)/i;
var HI = /^(ingredients?|you['\u2019]?ll need|what you['\u2019]?ll need)\b/i, HS = /^(instructions?|directions?|method|steps|preparation|how to make( it)?)\b/i, HX = /^(notes?|nutrition( facts| information)?|tips?|recipe notes|equipment|video)$/i;
var META = /^(serves|servings?|yields?|makes|total time|cook time|cooking time|prep time|preparation time|time|prep|cook|total)\b\s*:?\s*(.*)$/i;
function tidy(t) { return String(t).replace(/\r\n?/g, "\n").replace(CNTL, "").replace(/\*\*|__/g, "").replace(/\u00a0/g, " "); }
function unbullet(l) { return l.replace(/^[\s\-\u2013\u2022\u00b7\u25aa\u25cf\u25a2\u2610\u2611*]+(?=\S)/, "").trim(); }
function unhash(l) { return l.replace(/^#+\s*/, "").trim(); }
function headOf(l, re) { var h = unhash(l), m = re.exec(h); if (!m) return null; var r = h.slice(m[0].length); return !r.trim() || /^\s*(\(|:)/.test(r) ? r.replace(/^\s*(\([^)]*\))?\s*:?\s*/, "") : null; }
function metaOf(o, l) {
  var m = META.exec(unbullet(unhash(l))); if (!m || !/\d/.test(m[2]) || l.length > 60) return false;
  if (/^(serv|yield|make)/i.test(m[1])) o.sv = o.sv || (/^\d+(\s*[-\u2013]\s*\d+)?$/.test(m[2]) ? m[2] + " servings" : m[2]).slice(0, 30); else if (!o.tm || /^total/i.test(m[1])) o.tm = m[2].slice(0, 30); return true;
}
function parseRecipes(text) {
  var L0 = tidy(text).split("\n").map(function (x) { return x.trim(); }), at = [], out = [];
  L0.forEach(function (l, i) { if (headOf(l, HI) !== null) at.push(i); });
  if (at.length < 2) return [oneRecipe(L0)];
  var cut = [0]; at.slice(1).forEach(function (i, n) { // the next recipe starts at the name just above its ingredients
    var j = i - 1, o = {}; while (j > at[n] && (!L0[j] || metaOf(o, L0[j]))) j--; cut.push(j > at[n] ? j : i);
  });
  cut.forEach(function (c, n) { out.push(oneRecipe(L0.slice(c, cut[n + 1]))); });
  return out.slice(0, 20);
}
function oneRecipe(ls) {
  var o = {t: "", sv: "", tm: "", i: [], s: []}, mode = "", any = ls.some(function (l) { return headOf(l, HI) !== null || headOf(l, HS) !== null; });
  ls.forEach(function (l) {
    if (!l || /^[-=_*\s]+$/.test(l)) return; var r;
    if ((r = headOf(l, HI)) !== null) { mode = "i"; if (r) r.split(/[;,]\s*(?=[\d\u00bc-\u00be\u2150-\u215e])/).forEach(function (x) { o.i.push(x.trim()); }); return; }
    if ((r = headOf(l, HS)) !== null) { mode = "s"; if (r) o.s.push(r); return; }
    var h = unhash(l); if (HX.test(h.replace(/:$/, ""))) { mode = "x"; return; }
    if (mode !== "s" && metaOf(o, l)) return;
    if (mode === "x" || /^step \d+:?$/i.test(h)) return;
    if (mode === "i") { l = unbullet(l); if (l && !/:$/.test(l)) o.i.push(l); return; }
    if (mode === "s") { l = unbullet(l).replace(/^(step )?\d+[.):]\s+/i, ""); if (l) o.s.push(l); return; }
    if (!o.t) { o.t = unbullet(h).replace(/^(recipe|title)\s*:\s*/i, "").replace(/:$/, ""); return; }
    if (any) return; // words between the name and the ingredients
    if (/^(step )?\d+[.)]\s+[A-Za-z]/i.test(l)) o.s.push(l.replace(/^(step )?\d+[.)]\s+/i, "")); else { l = unbullet(l); if (QTY.test(l) && l.length < 90) o.i.push(l); else if (o.i.length || l.length > 40) o.s.push(l); else o.i.push(l); }
  });
  if (!any && QTY.test(o.t)) { o.i.unshift(o.t); o.t = ""; }
  o.t = o.t.slice(0, 80).trim(); return o;
}
var DN = "mon(?:day)?|tue(?:s(?:day)?)?|wed(?:s|nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?";
var DHEAD = new RegExp("^((?:" + DN + ")(?:\\s*(?:,|/|&|\\+|and|,\\s*and)\\s*(?:" + DN + "))*)s?\\b\\.?\\s*(?:[:\\-\\u2013\\u2014|(]\\s*(.*?)\\)?)?$", "i"), NHEAD = /^((?:day|workout|session)\s*(?:\d+|[a-g]))\b\s*(?:[:\-\u2013\u2014|(]\s*(.*?)\)?)?$/i;
var SUB = /^(warm|cool|main|super|circuit|finish|note|abs?\b|core|cardio|stretch|rest\b|round|block|part|set|week|equipment|optional|accessor)/i, DOSE = /\d\s*(?:x|\u00d7|sets?\b|reps?\b|min|sec|miles?\b|lbs?\b)/i;
function daysIn(s) { return DAYS.filter(function (x) { return new RegExp("(^|[^a-z])" + x.slice(0, 3), "i").test(s); }); }
function parseWorkouts(text) {
  var ls = tidy(text).split("\n").map(function (x) { return unbullet(x.replace(/\s*[\t|]+\s*/g, ", ").replace(/^[,\s]+|[,\s]+$/g, "")); }), raw = tidy(text).split("\n"), out = [], cur = null, top = "";
  ls = ls.map(function (l, i) { return /^[-=_:,\s]*$/.test(l) ? "" : {l: unhash(l), h: /^\s*#/.test(raw[i])}; }).filter(Boolean);
  var D1 = ls.some(function (x) { return DHEAD.test(x.l); }), N1 = ls.some(function (x) { return NHEAD.test(x.l); }), H1 = ls.filter(function (x) { return x.h; }).length > 1, C1 = ls.some(function (x, i) { return /:$/.test(x.l) && !SUB.test(x.l) && !DOSE.test(x.l); });
  function add(t, days, rest) { cur = {t: (t || "").slice(0, 60).trim(), ex: rest ? [rest] : [], days: days || [], n: !days}; out.push(cur); }
  ls.forEach(function (x) {
    var l = x.l, m, r;
    if (D1 && (m = DHEAD.exec(l))) { r = (m[2] || "").trim(); if (DOSE.test(r)) add("", daysIn(m[1]), r); else add(r, daysIn(m[1])); return; }
    if (!D1 && N1 && (m = NHEAD.exec(l))) { r = (m[2] || "").trim(); if (DOSE.test(r) && /,|x/i.test(r)) add(m[1], null, r); else add(r ? m[1] + ": " + r : m[1]); return; }
    if (!D1 && !N1 && H1 && x.h) { add(l.replace(/:$/, "")); return; }
    if (!D1 && !N1 && !H1 && C1 && /:$/.test(l) && !SUB.test(l) && !DOSE.test(l)) { add(l.replace(/:$/, "")); return; }
    if (!cur) { if (!top && !DOSE.test(l) && l.length <= 60) { top = l.replace(/:$/, ""); return; } if (D1 || N1 || H1 || C1) return; add(top); }
    l = l.replace(/^\d+[.)]\s+/, ""); if (l) cur.ex.push(l);
  });
  if (!out.length) add(top);
  out = out.slice(0, 14); var open = out.filter(function (w) { return w.n && !/^rest\b/i.test(w.t); });
  out.forEach(function (w) { if (!w.t) w.t = /^rest\b/i.test(w.ex[0] || "") && w.ex.length === 1 ? "Rest" : top && out.length === 1 ? top : w.ex.length ? "My workout" : "Workout"; });
  // Two different workouts can't share a name, or their days would look the same.
  var seen = {}; out.forEach(function (w) { var k = low(w.t); if (k !== "rest" && seen[k] && !sameList(seen[k].ex, w.ex)) w.t = (w.t.slice(0, 46) + " " + (w.days[0] || out.indexOf(w) + 1)).trim(); seen[low(w.t)] = w; });
  var plan = [[], [0], [0, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]][open.length] || [];
  if (open.length > 1) open.forEach(function (w, i) { if (plan[i] !== undefined) { w.days = [DAYS[plan[i]]]; w.guess = 1; } });
  return out;
}

var ez = null;
function easyDlg(kind, text, msg) {
  ez = {kind: kind || (ez && ez.kind) || "r", text: text || ""}; var r = function (v, t, n) { return '<label class="ck"><input type="radio" name="kind" value="' + v + '"' + (ez.kind === v ? " checked" : "") + "> <span>" + t + "<small>" + n + "</small></span></label>"; };
  showDlg("Import a recipe or workout", "", '<p>Copy it from a website, an email or your notes, and paste it here. You can fix anything and choose your days next.</p><form data-form="ez"><fieldset><legend>What are you adding?</legend>' + r("r", "A recipe", "One recipe, or a few at a time") + r("w", "A workout routine", "One workout, or a whole week of them") + '</fieldset><label class="f">Paste it here<textarea name="v" id="mrImpT" rows="8" aria-describedby="mrImpE"></textarea></label><p class="mrerr" id="mrImpE" role="alert"></p><p class="note" id="mrImpS" role="status"></p>' +
    '<div class="mrbt"><button type="submit" class="btn">Next</button><button type="button" class="btn o" data-a="impfile">Open a file</button></div><input type="file" id="mrImpF" accept=".txt,.json,text/plain,application/json" aria-label="Open a text file" tabindex="-1" hidden></form>' +
    '<p class="note">Have a PDF or Word document? Open it, copy the words, and paste them here. Everything stays on this device.</p>');
  hint(); $("mrImpT").value = ez.text; if (msg) { $("mrImpE").textContent = msg; $("mrImpT").focus({preventScroll: true}); } else if (!("ontouchstart" in window)) $("mrImpT").focus({preventScroll: true});
}
function hint() { var t = $("mrImpT"); if (t) t.placeholder = ez.kind === "r" ? "For example:\n\nGrandma\u2019s Chili\nServes 6\n\nIngredients\n1 lb ground beef\n2 cans beans\n\nDirections\nBrown the beef\u2026" : "For example:\n\nMonday: Legs\nSquats 3 x 10\nLunges 3 x 12\n\nWednesday: Push\nBench press 3 x 8"; }
function easyNext(text) {
  ez.text = text;
  if (!text.trim()) { $("mrImpE").textContent = "Paste your " + (ez.kind === "r" ? "recipe" : "workout") + " in the box first, or open a file."; $("mrImpT").focus(); return; }
  if (bytes(text) > IMAX) { $("mrImpE").textContent = "That is too long to import. Try one recipe or one week of workouts at a time."; return; }
  if (/"?format"?\s*:\s*"my-rhythm-week"/.test(text)) { importPreview(text); return; } // a saved week file
  ez.list = ez.kind === "r" ? parseRecipes(text) : parseWorkouts(text); ez.to = L().wkOf; easyCheck();
}
function easyCheck() {
  var R0 = ez.kind === "r", n = ez.list.length, a = iso(monOf(T)), b = iso(plus(monOf(T), 7)), W = [[a, "This week"], [b, "Next week"]], g = 0;
  if (ez.to !== a && ez.to !== b) W.push([ez.to, "The week I\u2019m on"]);
  var fld = function (k, i, label, v, max, small) { return '<label class="f">' + label + (small ? " <small>" + small + "</small>" : "") + '<input type="text" name="' + k + i + '" maxlength="' + max + '" value="' + esc(v) + '"></label>'; };
  var area = function (k, i, label, v, rows, small) { return '<label class="f">' + label + " <small>" + small + '</small><textarea name="' + k + i + '" rows="' + Math.min(10, Math.max(rows, v.length + 1)) + '">' + esc(v.join("\n")) + "</textarea></label>"; };
  showDlg("Check it and choose days", "", '<form data-form="ezadd">' + (n > 1 ? "<p>We found <b>" + n + (R0 ? " recipes" : " workouts") + "</b>. Fix anything that isn\u2019t right.</p>" : "<p>Fix anything that isn\u2019t right.</p>") +
    '<label class="f">Which week?<select name="wk">' + W.map(function (w) { return '<option value="' + w[0] + '"' + (w[0] === ez.to ? " selected" : "") + ">" + w[1] + ", " + range(parse(w[0])) + "</option>"; }).join("") + "</select></label>" +
    ez.list.map(function (o, i) {
      if (o.guess) g = 1;
      return '<section class="impd ezc" data-i="' + i + '"><h4>' + (R0 ? "Recipe" : "Workout") + (n > 1 ? " " + (i + 1) + " of " + n : "") + "</h4>" +
        (R0 ? fld("t", i, "Name", o.t, 80) + area("i", i, "Ingredients", o.i, 4, "One on each line. These go on your shopping list.") + area("s", i, "Steps", o.s, 3, "One on each line") + '<div class="mr2">' + fld("sv", i, "Servings", o.sv, 30, "Optional") + fld("tm", i, "Time", o.tm, 30, "Optional") + '</div><label class="f">Which meal?<select name="f' + i + '"><option value="b">Breakfast</option><option value="l">Lunch</option><option value="d" selected>Dinner</option></select></label>'
          : fld("t", i, "Name", o.t, 60) + area("x", i, "Exercises", o.ex, 3, "One on each line")) +
        '<fieldset class="dy"><legend>Which days?</legend>' + DAYS.map(function (x) { return '<label><input type="checkbox" name="dy' + i + '" value="' + x + '" aria-label="' + x + '"' + (list(o.days).indexOf(x) >= 0 ? " checked" : "") + "> " + x.slice(0, 3) + "</label>"; }).join("") + '</fieldset><p class="note ezh" role="status"></p>' + (n > 1 ? '<label class="ck"><input type="checkbox" name="no' + i + '"> <span>Leave this one out</span></label>' : "") + "</section>";
    }).join("") + (g ? '<p class="note">We picked days for you. Change them to fit your week.</p>' : "") + '<p class="mrerr" id="mrImpE" role="alert"></p><div class="mrbt"><button type="submit" class="btn">Add to my week</button><button type="button" class="btn o" data-a="ezback">Go back</button></div></form>');
  closeName("Cancel"); if (!R0) easyFree(); easyHints(); $("mrDlgT").tabIndex = -1; $("mrDlgT").focus({preventScroll: true});
}
function ezForm() { return $("mrDlgB").querySelector("[data-form=ezadd]"); }
function ezWeek(to) { var d = L(); return obj(d.wkOf === to ? d.week : obj(obj(d.weeks)[to]).week); }
function easyFree() { // never suggest a day that is already taken; only tick it if they named it
  var f = ezForm(), w = ezWeek(f.elements.wk.value); ez.list.forEach(function (o, i) { if (o.guess && obj(w[o.days[0]]).m) f.querySelector('[name="dy' + i + '"][value="' + o.days[0] + '"]').checked = false; });
}
function ticked(f, i) { return [].filter.call(f.querySelectorAll('[name="dy' + i + '"]'), function (c) { return c.checked; }).map(function (c) { return c.value; }); }
function easyHints() {
  var f = ezForm(), w = ezWeek(f.elements.wk.value);
  ez.list.forEach(function (o, i) {
    var k = ez.kind === "r" ? f.elements["f" + i].value : "m", nm = f.elements["t" + i].value, c = ticked(f, i).filter(function (x) { var v = obj(w[x])[k]; return v && low(mealName(v)) !== low(nm); });
    f.querySelector('.ezc[data-i="' + i + '"] .ezh').textContent = c.length ? "This will replace " + c.map(function (x) { return mealName(obj(w[x])[k]) + " on " + x; }).join(", ") + "." : "";
  });
}
function easyAdd(f) {
  var R0 = ez.kind === "r", P = {to: f.elements.wk.value, days: {}, recipes: [], shopping: null, notes: []}, bad = null, seen = {}, nDays = 0, names = [], meals = [];
  function err(m, el) { if (!bad) bad = [m, el]; }
  ez.list.forEach(function (o, i) {
    var E = f.elements; if (E["no" + i] && E["no" + i].checked) return;
    var t = E["t" + i].value.replace(CNTL, "").replace(/\s+/g, " ").trim().replace(/^([A-Za-z]{1,3}\d+) \u00b7 /, "$1 - "), ds = ticked(f, i), k = R0 ? E["f" + i].value : "m", of = ez.list.length > 1 ? " for number " + (i + 1) : "";
    if (!t) return err("Add a name" + of + ".", E["t" + i]);
    if (R0) {
      var g = lines(E["i" + i].value.replace(CNTL, "")).map(unbullet).filter(Boolean), s = bare(lines(E["s" + i].value.replace(CNTL, "")));
      if (!g.length && !s.length) return err("Add the ingredients or the steps" + of + ".", E["i" + i]);
      if (names.indexOf(low(t)) >= 0) return err("Two recipes have the same name. Change one of them.", E["t" + i]);
      P.recipes.push({t: t, i: g, s: s, sv: E["sv" + i].value.trim(), tm: E["tm" + i].value.trim(), m: [k]}); meals.push([t, k]);
    } else if (!ds.length) return err("Choose at least one day for " + t + ".", f.querySelector('[name="dy' + i + '"]'));
    names.push(low(t));
    ds.forEach(function (x) {
      if (seen[x + k]) return err(x + (R0 ? " " + LAB[k].toLowerCase() + " has two recipes" : " has two workouts") + ". Choose a different day for one of them.", f.querySelector('[name="dy' + i + '"][value="' + x + '"]'));
      seen[x + k] = 1; nDays++; var q = P.days[x] = P.days[x] || {}; q[k] = t; if (!R0) q.ex = few(E["x" + i].value.replace(CNTL, ""), 120);
    });
  });
  if (!bad && !names.length) bad = ["There is nothing to add. Keep at least one.", f.querySelector('[name^="no"]')];
  if (bad) { $("mrImpE").textContent = bad[0]; if (bad[1]) bad[1].focus(); return; }
  // A recipe they already have, word for word, is used again instead of saved twice.
  P.recipes.forEach(function (r) { var same = myList(L()).filter(function (x) { return low(x.t) === low(r.t) && sameRec(r, x); })[0]; if (same) { delete r.sv; delete r.tm; delete r.m; } });
  var R, run = function (d) { var z = applyWeek(d, P, {full: true}); meals.forEach(function (x) { var r = d.my.filter(function (y) { return low(y.t) === low(x[0]); })[0]; if (r && list(r.m).indexOf(x[1]) < 0) { d.my[d.my.indexOf(r)] = Object.assign({}, r, {m: list(r.m).concat([x[1]])}); z.n++; } }); return z; };
  try { R = run(JSON.parse(JSON.stringify(L()))); } catch (x) { try { console.error(x); } catch (y) {} $("mrImpE").textContent = "Something went wrong, so nothing was added. Please try again."; return; }
  var b4 = localGet(), keep = ez, what = names.length === 1 ? (R0 ? P.recipes[0].t : f.elements["t" + ez.list.map(function (o, i) { return i; }).filter(function (i) { return !(f.elements["no" + i] && f.elements["no" + i].checked); })[0]].value.trim()) : names.length + (R0 ? " recipes" : " workouts");
  if (!R.n) { $("mrImpE").textContent = "This is already on your week."; return; }
  closeDlg(); ez = null;
  edit(what + (nDays ? (names.length === 1 ? " is" : " are") + " on your week" : " saved to My recipes") + (R.clash.length ? ". You already had " + R.clash[0].t + ", so we kept both" : ""), function (d) { run(d); MON = parse(P.to); lastMeal = null; });
  if (b4 !== null && localGet() === b4) { MON = parse(L().wkOf); saved = true; draw(); easyDlg(keep.kind, keep.text, "This device is out of room, so nothing was added. Remove a recipe photo or two, then try again."); return; }
  go(nDays ? "week" : "recipes");
}
function saveWeekFile() { // for moving a week to another device; people never need to read what is inside
  var b = new Blob([JSON.stringify(weekOut(L(), $("mrCpP").checked), null, 1)], {type: "application/json"}), a = document.createElement("a");
  a.href = URL.createObjectURL(b); a.download = "My Rhythm week of " + iso(MON) + ".json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 60000); say("Your week file is ready");
}

/* ---------- Saved resources ---------- */
function drawSaved(d) {
  var a = Array.isArray(d.saved) ? d.saved : [];
  $("savedList").innerHTML = a.length ? a.map(function (x, i) { return '<div class="it"><a href="' + esc(x.s === "index" ? "body-temple" : x.s) + '.html">' + esc(x.t) + "<small>" + esc(x.c) + '</small></a><button class="lk" data-a="unsave" data-i="' + i + '" type="button" aria-label="Remove ' + esc(x.t) + '">Remove</button></div>'; }).join("") : '<div class="empty">Nothing saved yet. Tap <b>\u2661 Save to My Rhythm</b> at the top of any teaching or tool.</div>';
}

/* ---------- Drawing ---------- */
function sig(e) { return e.id || (e.dataset && Object.keys(e.dataset).length ? e.tagName + JSON.stringify(e.dataset) : ""); }
function draw() {
  var d = L(), at = document.activeElement, sg = at && at !== document.body ? sig(at) : "", pr = $("mrDlg").open ? $("mrDlg") : $("plan");
  syncMine(d); drawMine(d);
  var W = week(d);
  drawWeekbar(d); drawHome(d, W); drawWeek(d, W); drawRead(d, W); drawMeals(d); drawMove(d); drawIdeas(d, W); drawShop(d); drawSaved(d); drawDlg();
  if ($("mrDlg").open && dlg && $("mrDFind") && findWas) { $("mrDFind").value = findWas; filter($("mrDFind"), $("mrDMeals")); }
  $("mrState").innerHTML = saved ? icon("check") + "Saved on this device" : "This browser isn\u2019t saving";
  if ($("wnote") !== document.activeElement) $("wnote").value = d.wnote || "";
  $("mrCpPW").hidden = !W.some(function (x) { return x.pray.length; }); if ($("mrCpPW").hidden) $("mrCpP").checked = false;
  if (curV === "review" && window.RHYP) window.RHYP.preview();
  if (sg && !document.contains(at)) { var f = [].filter.call(pr.querySelectorAll("button,input,select,textarea,summary"), function (e) { return sig(e) === sg && e.offsetParent; })[0]; if (f) f.focus({preventScroll: true}); }
}
var findWas = "";

/* ---------- Moving around ---------- */
var VW = {home: "home", start: "home", week: "week", plan: "week", wpres: "week", reading: "read", read: "read", wps1: "read", wps2: "read", pray: "read", scripture: "read", meals: "meals", wps4: "meals", wps5: "meals", wps6: "meals", shopping: "shop", wpshop: "shop", wpshoph: "shop", shop: "shop", cooking: "cook", wpcook: "cook", wpcookh: "cook", recipes: "mine", move: "move", wps3: "move", ideas: "ideas", wps8: "ideas", habits: "ideas", saved: "saved", review: "review", print: "review"};
var STEPS = ["read", "meals", "move", "ideas", "review"], curV = "", gd = -1;
try { gd = +(sessionStorage.getItem("theway.guide") || -1); } catch (e) {}
function setGuide(n) { gd = n; try { if (n < 0) sessionStorage.removeItem("theway.guide"); else sessionStorage.setItem("theway.guide", n); } catch (e) {} }
function view(v, go) {
  var tabOf = {shop: "meals", cook: "meals", mine: "meals"}[v] || v, i = STEPS.indexOf(tabOf); curV = v;
  if (gd >= 0 && i >= 0) setGuide(i);
  var g = gd >= 0 && i >= 0;
  document.querySelectorAll("[data-view]").forEach(function (e) { e.classList.toggle("on", (" " + e.dataset.view + " ").indexOf(" " + v + " ") >= 0); });
  document.querySelectorAll(".rt a").forEach(function (a) { if (a.dataset.t === tabOf) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  document.querySelectorAll(".mt4 a").forEach(function (a) { if (a.dataset.t === v) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  document.body.dataset.v = v; document.body.classList.toggle("mrguided", g);
  $("mrGuideTop").hidden = !g; $("mrBar").hidden = v === "review" && !g; $("mrResume").hidden = !(gd >= 0 && !g);
  if (g) {
    $("mrGuideTop").innerHTML = "<div><b>Guided setup</b><span>" + (i < 4 ? "Step " + (i + 1) + " of 4: " + esc(CARD[i][1]) : "Review your week") + '</span><button type="button" class="lk" data-a="gexit">Leave guided setup</button></div><ol aria-hidden="true">' + STEPS.map(function (x, n) { return '<li class="' + (n < i ? "dn" : n === i ? "at" : "") + '"></li>'; }).join("") + "</ol>";
    $("mrGBack").textContent = i ? "Back" : "Close"; $("mrGSkip").hidden = i === 4; $("mrGNext").textContent = i < 3 ? "Continue" : i === 3 ? "Review my week" : "Finish";
  }
  if (v === "review" && window.RHYP) window.RHYP.preview();
  if (go) { var y = $("plan").getBoundingClientRect().top + window.scrollY - 8; if (v === "home") y = 0; window.scrollTo({top: Math.max(0, y), behavior: "instant"}); }
}
function vHash() {
  var h = location.hash.slice(1).toLowerCase(), v = VW[h], p = /^ideas-(\w+)$/.exec(h), m = {wps4: "b", wps5: "l", wps6: "d"}[h];
  if (m) { pickMeal(m); draw(); }
  if (p) { v = "ideas"; p = p[1].charAt(0).toUpperCase() + p[1].slice(1); if (IDEAS[p]) { idt = p; ido = ""; idn = 5; draw(); } }
  if (h === "meals" && !mode) draw();
  if (v) view(v, 1); else if (!curV) view("home");
}
function go(v) { var h = "#" + v; if (location.hash === h) vHash(); else location.hash = h; }
window.addEventListener("hashchange", function () { closeDlg(); vHash(); });
document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest('a[href^="#"]'); if (a && a.hash === location.hash && VW[a.hash.slice(1).toLowerCase()]) { closeDlg(); vHash(); } });
// Late fonts move things, so line the page up once more unless the person has already touched it.
var touched = 0; ["wheel", "touchstart", "keydown", "pointerdown"].forEach(function (n) { window.addEventListener(n, function () { touched = 1; }, {passive: true, once: true}); });
window.addEventListener("load", function () { if (!touched && VW[location.hash.slice(1).toLowerCase()]) vHash(); });
// Coming back from another page, or another tab changed the plan.
window.addEventListener("pageshow", function (e) { if (e.persisted) { ready(); draw(); } });
window.addEventListener("storage", function (e) { if (e.key === KEY || e.key === PK) { ready(); draw(); } });
document.addEventListener("visibilitychange", function () { if (!document.hidden && +mid(new Date()) !== +T) { ready(); draw(); } });

/* ---------- Taps ---------- */
function setMeal(days, f, v) {
  var was = days.filter(function (x) { var c = obj(L().week[x])[f]; return c && c !== v; }).length;
  edit(!v ? (days.length === 7 ? "Every " + LAB[f].toLowerCase() : days[0] + " " + LAB[f].toLowerCase()) + " is open" : (days.length === 7 ? "Saved for every day" : "Saved for " + days[0] + " " + LAB[f].toLowerCase()) + (was > 1 ? ". " + was + " meals were replaced" : ""), function (d) { days.forEach(function (x) { var w = dayOf(d, x); if (v) w[f] = v; else delete w[f]; }); });
}
var A = {
  undo: function () { if (!undoTo) return; var b = JSON.parse(undoTo); MON = parse(b.wkOf); S(b); say("Put back the way it was"); },
  week: function (b) { goWeek(b.dataset.w); },
  open: function (b) { findWas = ""; openDlg(b.dataset.k, b.dataset.day); },
  close: closeDlg,
  day: function (b) {
    var z = b.dataset, on = b.getAttribute("aria-pressed") !== "true", d0 = obj(L().week[z.day]), old = z.k !== "t" && z.k !== "p" && z.k !== "sn" && d0[z.k], from = z.k === "m" && dlg && dlg.k === "m" ? exs(obj(L().week[dlg.day])) : [];
    if (z.k !== "t" && z.k !== "p" && z.k !== "sn" && !on && lastMeal && lastMeal.v === z.v && daysWith(L(), function (w) { return w[z.k] === z.v; }).length === 1) lastMeal = null;
    edit(on ? (old ? z.day + " changed from " + what(z.k, old) + " to " + what(z.k, z.v) : what(z.k, z.v) + " added to " + z.day) : what(z.k, z.v) + " taken off " + z.day, function (d) { var w = dayOf(d, z.day); put(w, z.k, z.v, on); if (on && from.length && !exs(w).length) setExs(w, from.slice()); });
  },
  everyday: function (b) { var z = b.dataset, on = b.getAttribute("aria-pressed") !== "true"; edit(what(z.k, z.v) + (on ? " is on every day" : " is off your week"), function (d) { var from = z.k === "m" && dlg && dlg.k === "m" ? exs(obj(d.week[dlg.day])) : []; DAYS.forEach(function (x) { var w = dayOf(d, x); put(w, z.k, z.v, on); if (on && from.length && !exs(w).length) setExs(w, from.slice()); }); }); },
  rp: function (b) { var g = RD.filter(function (r) { return r[0] === b.dataset.v; })[0]; edit("Your daily reading: " + g[1], function (d) { if ((d.rp || "") !== b.dataset.v) delete d.rpw; d.rp = b.dataset.v; }); },
  prday: function (b) { var i = prDays.indexOf(b.dataset.day); if (i < 0) prDays.push(b.dataset.day); else prDays.splice(i, 1); draw(); },
  prall: function () { prDays = prDays.length === 7 ? [] : DAYS.slice(); draw(); },
  premove: function (b) { edit("Prayer removed", function (d) { DAYS.forEach(function (x) { if (d.week[x]) put(d.week[x], "p", b.dataset.v, false); }); }); },
  bkdone: function () { edit("Finished. Choose your next book when you are ready.", function (d) { d.readDone = list(d.readDone); d.readDone.unshift({b: d.reading.b, a: d.reading.a, take: d.reading.take, end: iso(T)}); delete d.reading; }); },
  mode: function (b) { mode = mode === b.dataset.v ? "" : b.dataset.v; draw(); if (mode) $(mode === "plan" ? "mrPre" : "mrPick").scrollIntoView({behavior: "smooth", block: "start"}); },
  meal: function (b) { pickMeal(b.dataset.v); draw(); },
  mtab: function (b) { tab[meal] = b.dataset.v; draw(); },
  pick: function (b) {
    var f = meal, t = tab[f], v = b.dataset.v, i = DAYS.indexOf(t); lastMeal = v ? {f: f, v: v} : null;
    if (t !== "all" && i < 6) tab[f] = DAYS[i + 1];
    setMeal(t === "all" ? DAYS : [t], f, v);
    if (t !== "all" && i < 6) say((v ? "Saved for " + t : t + " is open") + ". Now choosing " + DAYS[i + 1] + ".", undoTo);
  },
  dpick: function (b) { setMeal([dlg.day], dlg.k, b.dataset.v); $("mrDlg").scrollTop = 0; },
  pre: function (b) { preOpen = preOpen === +b.dataset.i ? -1 : +b.dataset.i; draw(); },
  preuse: function (b) { usePlan(+b.dataset.i, 1); }, prefill: function (b) { usePlan(+b.dataset.i, 0); },
  copy: function (b) { copyDlg(b.dataset.v); },
  clearmeals: function () { edit("This week\u2019s meals are cleared", function (d) { DAYS.forEach(function (x) { var w = obj(d.week[x]); delete w.b; delete w.l; delete w.d; }); }); },
  mv: function (b) { mvSel = mvSel === b.dataset.v ? "" : b.dataset.v; draw(); if (mvSel) $("mrMvDays").scrollIntoView({behavior: "smooth", block: "nearest"}); },
  dmv: function (b) { var v = b.dataset.v, x = dlg.day; edit(v ? v + " saved for " + x : x + " is open", function (d) { var w = dayOf(d, x); if (v) w.m = v; else delete w.m; }); },
  mvoff: function (b) { edit(b.dataset.v + " taken off your week", function (d) { DAYS.forEach(function (x) { if (d.week[x]) put(d.week[x], "m", b.dataset.v, false); }); }); },
  idt: function (b) { idt = b.dataset.v; ido = ""; idn = 5; draw(); },
  ido: function (b) { ido = ido === b.dataset.v ? "" : b.dataset.v; draw(); },
  idmore: function () { idn = 99; draw(); },
  toff: function (b) { edit(habit(L(), b.dataset.v).t + " taken off your week", function (d) { DAYS.forEach(function (x) { if (d.week[x]) put(d.week[x], "t", b.dataset.v, false); }); }); },
  roff: function (b) { edit("Removed", function (d) { delete d.week[b.dataset.day].r; }); },
  kidsoff: function () { closeDlg(); edit("Family ideas are off", function (d) { d.kids = false; }); },
  unsave: function (b) { edit("Removed from Saved", function (d) { d.saved.splice(+b.dataset.i, 1); }); },
  newkeep: function () { var d = L(); delete d.wkNew; S(d); },
  newdrop: function () { edit("Taken off this week", function (d) { list(d.wkNew).forEach(function (e) { var w = dayOf(d, e[0]); put(w, e[1], e[2], false); }); delete d.wkNew; }); },
  simple: function () { edit("A simple first week is on your plan. Change anything you like.", function (d) { DAYS.forEach(function (x) { var s = DATA.STARTER[x], w = dayOf(d, x); ["b", "l", "d", "m", "r"].forEach(function (f) { if (s[f] && !w[f]) w[f] = s[f]; }); }); }); go("week"); },
  fresh: function () { edit("This week is open again. Your other weeks are still saved.", function (d) { d.week = {}; d.shop = {have: {}, extra: []}; d.wnote = ""; }); },
  guide: function () { setGuide(0); go("read"); },
  resume: function () { go(STEPS[Math.max(0, gd)]); },
  gexit: function () { setGuide(-1); go("home"); },
  gback: function () { if (gd <= 0) A.gexit(); else go(STEPS[gd - 1]); },
  gnext: function () { if (gd >= 4) { var d = L(); d.guided = 1; S(d); setGuide(-1); go("week"); } else go(STEPS[gd + 1]); },
  "import": function (b) { easyDlg(b.dataset.v || "r"); },
  ezback: function () { easyDlg(ez.kind, ez.text); },
  weekfile: saveWeekFile,
  impfile: function () { $("mrImpF").click(); },
  impback: function () { easyDlg(null, imp && imp.text); },
  review: function (b) { if (b.dataset.f && window.RHYP) window.RHYP.pick(b.dataset.f); go("review"); }
};
function usePlan(i, over) {
  var d0 = L(), p = plans(d0)[i]; preOpen = -1; mode = "";
  edit(p.n + " plan is on your week, and your shopping list is ready", function (d) { DAYS.forEach(function (x) { ["b", "l", "d"].forEach(function (f) { var v = obj(p.w[x])[f], w = dayOf(d, x); if (v && (over || !w[f])) w[f] = v; }); }); });
  $("mrBoardW").scrollIntoView({behavior: "smooth", block: "start"});
}
document.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-a]"); if (b && A[b.dataset.a]) A[b.dataset.a](b); });
$("mrDlg").addEventListener("close", shut);
$("mrDlg").addEventListener("click", function (e) { if (e.target === this) closeDlg(); });
document.addEventListener("input", function (e) {
  var t = e.target, d;
  if (t.id === "mrFind") filter(t, $("mrMeals"));
  else if (t.id === "mrDFind") { findWas = t.value; filter(t, $("mrDMeals")); }
  else if (t.dataset.bk) { d = L(); if (d.reading) { d.reading[t.dataset.bk] = t.value; TW.save(d); } }
  else if (t.id === "wnote") { d = L(); d.wnote = t.value; TW.save(d); }
});
document.addEventListener("change", function (e) {
  var t = e.target, id = t.id, v = t.value, d, b;
  if (id === "mrOldSel" || id === "mrNextSel") { if (v) goWeek(v); }
  else if (id === "mrImpF") importFile(t.files[0]);
  else if (importChange(t)) return;
  else if (t.name === "kind" && ez) { ez.kind = t.value; hint(); }
  else if (ez && ezForm() && ezForm().contains(t)) easyHints();
  else if (id === "mrRpwI") edit("Saved", function (d) { d.rpw = v.trim(); });
  else if (id === "wpBook") {
    if (v === "+") { $("mrBkOwn").hidden = false; $("mrBkOwn").querySelector("input").focus(); return; }
    b = BK.filter(function (x) { return x.b === v; })[0]; $("mrBkOwn").hidden = true;
    if (v && !b) return;
    edit(b ? "Reading: " + (b.t || b.b).split(":")[0] : "No book right now", function (d) { if (b) d.reading = {b: b.b, a: b.a, c: b.c, since: iso(T), at: "", take: "", "with": ""}; else delete d.reading; });
  }
  else if (id === "mrMemOn" || id === "mrMemOwn") edit("Saved", function (d) { d.mem = {off: $("mrMemOn").checked ? 0 : 1, own: $("mrMemOwn").value.trim()}; });
  else if (id === "mrHh") edit("Saved. Your shopping list now fits your table.", function (d) { var n = Math.min(40, Math.max(0, parseInt(v, 10) || 0)); if (n) d.hh = n; else delete d.hh; });
  else if (id === "wpKids") edit(t.checked ? "Family ideas are on your week" : "Family ideas are off", function (d) { d.kids = t.checked; });
  else if (t.dataset.tnote) edit("Reminder saved", function (d) { d.tnote = obj(d.tnote); if (v.trim()) d.tnote[t.dataset.tnote] = v.trim(); else delete d.tnote[t.dataset.tnote]; });
  else if (id === "bbB" || id === "bbP" || id === "bbC") {
    edit("Saved", function (d) {
      var b = d.bb, r = b && BBR.at(b, T), t0 = iso(T);
      if (id === "bbB") { if (v) d.bb = {b: v, p: (b && b.p) || 1, from: 1, s: t0}; else delete d.bb; }
      else if (id === "bbP") { b.from = r.a || b.from; b.s = r.a ? t0 : b.s; b.p = +v; }
      else { b.from = +v; b.s = t0; }
    });
  }
  else if (id === "wnote") { d = L(); d.wnote = v; S(d); }
  else if (t.dataset.k && t.type === "checkbox") { d = L(); shData(d); if (t.checked) d.shop.have[t.dataset.k] = 1; else delete d.shop.have[t.dataset.k]; S(d); }
});
document.addEventListener("submit", function (e) {
  var f = e.target, k = f.dataset.form; if (!k) return; e.preventDefault();
  var v = f.elements.v ? f.elements.v.value.trim() : "", x = dlg && dlg.day;
  if (k === "own") { if (v) setMeal([x], dlg.k, v); }
  else if (k === "ownmove") { if (v) edit(v + " saved for " + x, function (d) { dayOf(d, x).m = v; }); }
  else if (k === "mymove") { if (v) { mvSel = v; edit(prettyList(moveNew) + ": " + v, function (d) { moveNew.forEach(function (y) { dayOf(d, y).m = v; }); }); f.reset(); } }
  else if (k === "ez") easyNext(f.elements.v.value);
  else if (k === "ezadd") easyAdd(f);
  else if (k === "impadd") importAdd();
  else if (k === "dex") { var xs = few(f.elements.v.value, 120); edit(xs.length ? "Exercises saved for " + x : "Exercises taken off " + x, function (d) { setExs(dayOf(d, x), xs); }); }
  else if (k === "dsnack") {
    var ss = few(f.elements.v.value, 80);
    edit(ss.length ? "Snacks saved for " + x : "Snacks I wrote are off " + x, function (d) { var w = dayOf(d, x), was = list(w.sn), a = ss.map(function (s) { return was.filter(function (v) { return low(mealName(v)) === low(s); })[0] || s.replace(/^([A-Za-z]{1,3}\d+) \u00b7 /, "$1 - "); }); if (a.length) w.sn = a; else delete w.sn; });
  }
  else if (k === "dpray") { if (v) edit("Prayer added to " + x, function (d) { put(dayOf(d, x), "p", v, true); }); }
  else if (k === "pray") {
    if (!v) { f.elements.v.focus(); return; }
    if (!prDays.length) { $("mrPrMsg").textContent = "Choose at least one day."; return; }
    $("mrPrMsg").textContent = ""; f.reset(); edit("Prayer added for " + shortDays(DAYS.filter(function (y) { return prDays.indexOf(y) >= 0; })), function (d) { prDays.forEach(function (y) { put(dayOf(d, y), "p", v, true); }); }); f.elements.v.focus();
  }
  else if (k === "dhab") { if (v) edit(v + " added to " + x, function (d) { put(dayOf(d, x), "t", ownPre(idt) + v, true); }); }
  else if (k === "habit") {
    if (!v) { f.elements.v.focus(); return; }
    var el = f.elements, m = Math.min(600, parseInt(el.m.value, 10) || 0), full = ownPre(el.p.value) + v + (m ? " (" + m + " min)" : ""), n = el.n.value.trim(), ds = [].filter.call(el.dy, function (c) { return c.checked; }).map(function (c) { return c.value; });
    if (!ds.length) { $("mrHabMsg").textContent = "Choose at least one day."; return; }
    $("mrHabMsg").textContent = ""; edit(v + " is on your week", function (d) { ds.forEach(function (y) { put(dayOf(d, y), "t", full, true); }); if (n) { d.tnote = obj(d.tnote); d.tnote[full] = n; } }); f.reset();
  }
  else if (k === "book") { if (!v) return; var a = f.elements.a.value.trim(); f.reset(); $("mrBkOwn").hidden = true; edit("Reading: " + v, function (d) { d.reading = {b: v, a: a, c: "My own choice", since: iso(T), at: "", take: "", "with": ""}; }); }
  else if (k === "copy") {
    var c = [].filter.call(f.elements.c, function (y) { return y.checked; }).map(function (y) { return y.value; }), over = !!f.elements.r.value, from = f.elements.w.value, n2 = 0;
    if (!c.length) return;
    var d = L(), was = JSON.stringify(d), src = d.weeks[from];
    DAYS.forEach(function (y) {
      var s = obj(obj(src.week)[y]), w = dayOf(d, y);
      ["b", "l", "d", "m"].forEach(function (g) { if (c.indexOf(g) >= 0 && s[g] && s[g] !== w[g] && (over || !w[g])) { w[g] = s[g]; n2++; } });
      if (c.indexOf("s") >= 0) list(s.sn).forEach(function (q) { if (!snacks(w).some(function (y) { return low(y.t) === low(mealName(q)); })) { put(w, "sn", q, true); n2++; } });
      if (c.indexOf("m") >= 0 && s.m === w.m && exs(s).length && (over || !exs(w).length) && !sameList(exs(s), exs(w))) { setExs(w, exs(s).slice()); n2++; }
      if (c.indexOf("t") >= 0) list(s.t).forEach(function (q) { if (!has(w, "t", q)) { put(w, "t", q, true); n2++; } });
      if (c.indexOf("p") >= 0) prayers(s).forEach(function (q) { if (!has(w, "p", q)) { put(w, "p", q, true); n2++; } });
    });
    if (c.indexOf("m") >= 0) { d.wbx = Object.assign({}, obj(src.wbx), obj(d.wbx)); d.wbd = Object.assign({}, obj(src.wbd), obj(d.wbd)); }
    if (c.indexOf("x") >= 0) { shData(d); list(obj(src.shop).extra).forEach(function (q) { if (d.shop.extra.indexOf(q) < 0) { d.shop.extra.push(q); var sc = obj(src.shop.sec)[q]; if (sc) d.shop.sec[q] = sc; n2++; } }); }
    closeDlg(); S(d); say(n2 ? count(n2, "thing", "things") + " copied to this week" : "Those spots were already filled", n2 ? was : null);
  }
});
function ownPre(p) { return p === "Money" ? "Generosity: " : p ? p + ": " : ""; }
function few(t, max) { var s = {}; return lines(t).map(function (x) { return x.replace(/\s+/g, " ").slice(0, max).trim(); }).filter(function (x) { var k = " " + low(x); return x && !s[k] && (s[k] = 1); }).slice(0, 50); }
function prettyList(a) { return a.length === 1 ? a[0] : shortDays(a); }
var moveNew = ["Monday"];
$("mrMvOwnDay").innerHTML = DAYS.map(function (x) { return "<option>" + x + "</option>"; }).join("");
$("mrMvOwnDay").addEventListener("change", function () { moveNew = [this.value]; });
var wipe = $("wipe");
wipe.onclick = function () {
  if (!wipe.dataset.sure) { wipe.dataset.sure = 1; wipe.textContent = "Tap again to erase everything"; setTimeout(function () { if (wipe.dataset.sure) { delete wipe.dataset.sure; wipe.textContent = "Erase everything in My Rhythm"; } }, 6000); return; }
  delete wipe.dataset.sure; try { localStorage.removeItem(PK); localStorage.removeItem(BACKUP); } catch (e) {}
  TW.save({saved: [], recipes: [], workouts: [], week: {}}); setGuide(-1); mvSel = ""; mode = ""; lastMeal = null; undoTo = null; ready(); S(L()); wipe.textContent = "Erased"; say("Everything in My Rhythm was erased");
};
// Keep the bottom bar out of the way of the phone keyboard.
document.addEventListener("focusin", function (e) { if (window.innerWidth < 700 && /^(INPUT|TEXTAREA)$/.test(e.target.tagName) && !/checkbox|radio|file/.test(e.target.type)) document.body.classList.add("mrtyping"); });
document.addEventListener("focusout", function () { document.body.classList.remove("mrtyping"); });

window.RHY = {L: L, S: S, week: week, DAYS: DAYS, LAB: LAB, RX: RX, IDX: IDX, DATA: DATA, INFO: INFO, VREF: VREF, VERSE: VERSE, icon: icon, ICON: ICON, esc: esc, fmt: fmt, dOf: dOf, range: function (l) { return range(MON, l); }, mon: function () { return iso(MON); }, readText: readText, memory: memory, bookName: bookName, code: code, mealName: mealName, shBuild: shBuild, shTimes: shTimes, shDays: shDays, shortDays: shortDays, daysWith: daysWith, mvInfo: mvInfo, obj: obj, list: list, isFood: isFood, exs: exs, curV: function () { return curV; }};
ready(); draw(); vHash();
})();
