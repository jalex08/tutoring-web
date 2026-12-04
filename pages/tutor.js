/* Google Ads landing page (/tutor/, /es/tutor/). Phones (< 960px): the sticky bottom bar shows once the hero's
   button has scrolled out of view and hides once the booking card's top is in the upper 85% of the screen (a margin, not a ratio: the card with the calendar is taller than the screen). Hidden = display:none, so it's
   never focusable while it isn't shown. Without IntersectionObserver (or without this script) the bar stays
   hidden; the hero and worked-problem buttons still lead to #book. WhatsApp taps are tracked by the shared
   analytics block (contact_click, link_location = data-loc: ad_hero, ad_sticky_bar, ad_book_card). */
(function () {
  try {
    var bar = document.getElementById("bar"), hero = document.getElementById("hero-cta"), book = document.getElementById("book");
    if (!bar || !hero || !book || !("IntersectionObserver" in window)) return;
    var heroOut = false, bookIn = false;
    var sync = function () { bar.classList.toggle("show", heroOut && !bookIn); };
    new IntersectionObserver(function (es) { heroOut = !es[es.length - 1].isIntersecting; sync(); }).observe(hero);
    new IntersectionObserver(function (es) { bookIn = es[es.length - 1].isIntersecting; sync(); }, { rootMargin: "0px 0px -15% 0px" }).observe(book);
  } catch (err) {}
})();
