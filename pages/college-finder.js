/* College course finder (/college/physics/, /college/calculus/ and their Spanish twins). scripts/build.js inlines this
   after the page's analytics block (LANG, track) and fills D below with the page language's names and
   strings. Every course card is already in the HTML (grouped by school, see build.js); this script only shows
   and hides them and sets their order, it never re-renders them. Without JavaScript the <noscript> style shows
   every card and hides the controls.
   State: one of school (+ optional group), group, course (a "Browse by school" link) or a typed query.
   Analytics (dataLayer, no personal data, never the typed text):
     select_content  content_type course_finder_school | course_finder_group | course_finder_search, item_id
     contact_click   contact_method book_from_course, item_id = course id ("Get help with …")
     contact_click   contact_method whatsapp_from_course, item_id = course id (the card's WhatsApp link; never the message) */
(function () {
  "use strict";
  var D = __CP_DATA__;
  var results = document.getElementById("results");
  if (!results) return;
  var cards = [].slice.call(results.querySelectorAll(".card"));
  var empty = document.getElementById("empty"), none = document.getElementById("none"), showall = document.getElementById("showall");
  var status = document.getElementById("status"), input = document.getElementById("q");
  var chips = [].slice.call(document.querySelectorAll("#schools .chip")), steps = [].slice.call(document.querySelectorAll(".step[data-group]"));
  var school = null, group = null, course = null, query = "";
  var norm = function (s) { return String(s).toLowerCase().replace(/[^a-z0-9]/g, ""); };
  var fmt = function (s, v) { return s.replace(/\{(\w+)\}/g, function (m, k) { return v[k] !== undefined ? v[k] : m; }); };
  var send = function (type, id) { (window.dataLayer = window.dataLayer || []).push({ event: "select_content", content_type: type, item_id: id, page_language: LANG }); };

  /** A card matches the query: its code (any spacing/case), a lab code exactly, or its title (3+ characters). */
  function hit(c, q) {
    if (norm(c.dataset.code).indexOf(q) >= 0) return true;
    if (c.dataset.lab && norm(c.dataset.lab) === q) return true;
    return q.length >= 3 && norm(c.dataset.title).indexOf(q) >= 0;
  }

  function visible() {
    if (query) { var q = norm(query); return q ? cards.filter(function (c) { return hit(c, q); }) : []; }
    if (course) return cards.filter(function (c) { return c.id === course; });
    if (school) return cards.filter(function (c) { return c.dataset.school === school && (!group || c.dataset.group === group); });
    if (group) return cards.filter(function (c) { return c.dataset.group === group; });
    return null;
  }

  function render() {
    var list = visible(), on = new Set(list || []);
    cards.forEach(function (c) {
      var s = D.schoolOrder.indexOf(c.dataset.school), g = D.order[c.dataset.group];
      // across schools: a group or the cards of one code read school by school; a search reads group by group
      c.style.order = query ? g * 10 + s : (school || course) ? "" : s * 10 + g;
      c.classList.toggle("on", on.has(c));
    });
    chips.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.school === school)); });
    steps.forEach(function (b) { b.setAttribute("aria-pressed", String(!query && !course && b.dataset.group === group)); });
    empty.hidden = list !== null;
    none.hidden = !(list && !list.length);
    if (list && !list.length) none.textContent = fmt(D.s.none, { q: query });
    var where = "";
    if (query) where = fmt(D.s.matching, { q: query });
    else if (course) where = fmt(D.s.at, { school: D.schools[list[0] ? list[0].dataset.school : ""] || "" });
    else if (school) where = fmt(D.s.at, { school: D.schools[school] });
    if (!query && !course && group) where += (where ? " " : "") + fmt(D.s.ofGroup, { group: D.groups[group] });
    // no match: the same message in the live status line, so screen readers announce it
    status.textContent = !list ? "" : list.length ? fmt(list.length === 1 ? D.s.count1 : D.s.countN, { n: list.length, where: where }).trim() : none.textContent;
    var back = !query && (course || (school && group));
    var backSchool = course && list[0] ? list[0].dataset.school : school;
    showall.hidden = !back;
    if (back) showall.textContent = fmt(D.s.showAll, { school: D.schools[backSchool] });
    showall.dataset.school = back ? backSchool : "";
  }

  var smooth = function () { return !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches); };
  function toFind() { document.getElementById("find").scrollIntoView({ behavior: smooth() ? "smooth" : "auto" }); }
  function clearQuery() { query = ""; input.value = ""; }

  chips.forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.dataset.school;
      school = school === k ? null : k; group = null; course = null; clearQuery();
      render();
      if (school) send("course_finder_school", school);
    });
  });
  steps.forEach(function (b) {
    b.addEventListener("click", function () {
      group = b.dataset.group; course = null; clearQuery();
      render(); toFind();
      send("course_finder_group", group);
    });
  });
  showall.addEventListener("click", function () {
    school = showall.dataset.school || null; group = null; course = null;
    render();
  });
  // "Browse by school": the link goes to the card (#id) without JavaScript; here it filters the finder to it
  [].forEach.call(document.querySelectorAll("#browse a[data-course]"), function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      course = a.dataset.course; school = null; group = null; clearQuery();
      render(); toFind();
    });
  });

  // search: results as you type; one analytics event per distinct query that finds something (800 ms debounce)
  var timer = null, sent = {};
  input.addEventListener("input", function () {
    query = input.value.trim();
    if (query) { school = null; group = null; course = null; }
    render();
    clearTimeout(timer);
    var q = norm(query);
    if (!q) return;
    timer = setTimeout(function () {
      var list = visible() || [];
      if (!list.length || sent[q]) return;
      sent[q] = true;
      var first = list.slice().sort(function (a, b) { return (+a.style.order || 0) - (+b.style.order || 0); })[0];
      send("course_finder_search", first.id);
    }, 800);
  });

  // "Get help with PHY 2048" / "MAC 2311" -> the booking page with ?course=<id>; the card's WhatsApp link (prefilled message)
  results.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-course]");
    if (a) track("contact_click", { contact_method: "book_from_course", item_id: a.dataset.course, link_location: "course_card" });
    var w = e.target.closest && e.target.closest("a[data-wa-course]");
    if (w) track("contact_click", { contact_method: "whatsapp_from_course", item_id: w.dataset.waCourse, link_location: "course_card" });
  });

  // a link straight to a card (#fiu-phy2048 or #fiu-mac2311, e.g. from another page) shows that card
  var hash = location.hash.slice(1);
  if (hash && cards.some(function (c) { return c.id === hash; })) course = hash;
  render();
  if (course) document.getElementById(course).scrollIntoView();
})();
