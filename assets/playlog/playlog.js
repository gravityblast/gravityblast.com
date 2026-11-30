// Playlog: keyboard arrows move between weeks, matching the arrows on the page.
// The log opens on the newest week, so left goes to newer weeks and right to older ones.
document.addEventListener("keydown", function (e) {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  var t = e.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  var side = e.key === "ArrowLeft" ? "left" : e.key === "ArrowRight" ? "right" : null;
  if (!side) return;
  var link = document.querySelector(".side-arrow.side-" + side);
  if (link) window.location.href = link.href;
});

// "Random week": load the list of all weeks once and jump to a different one at random.
(function () {
  var link = document.querySelector(".random-week");
  if (!link) return;
  link.addEventListener("click", function (e) {
    e.preventDefault();
    fetch(link.getAttribute("data-weeks"))
      .then(function (r) { return r.json(); })
      .then(function (urls) {
        var current = link.getAttribute("data-current");
        var others = urls.filter(function (u) { return u !== current; });
        if (others.length) window.location.href = others[Math.floor(Math.random() * others.length)];
      })
      .catch(function () { window.location.href = link.href; });
  });
})();

// "↓ N more" chip: when albums (or the "Also heard" songs) start below the fold, a small pill
// above the player bar says how many are hidden. Tapping it scrolls to them; it goes away
// after the first scroll.
(function () {
  var page = document.querySelector(".spread-page");
  if (!page) return;
  var chip = document.createElement("button");
  chip.type = "button";
  chip.className = "more-chip";
  chip.hidden = true;
  page.appendChild(chip);
  var target = null;

  function bottomEdge() {
    var p = document.getElementById("pl-player");
    return window.innerHeight - (p ? p.getBoundingClientRect().height : 0);
  }
  function update() {
    if (window.scrollY > 40) { hide(); return; }
    var edge = bottomEdge(), hidden = 0;
    target = null;
    document.querySelectorAll(".rest .album").forEach(function (a) {
      var r = (a.querySelector(".art") || a).getBoundingClientRect();
      if (r.top + r.height / 2 > edge) { hidden++; if (!target) target = a; }  // less than half the cover visible
    });
    var label = hidden ? hidden + " more album" + (hidden > 1 ? "s" : "") : "";
    if (!hidden) {
      var heard = document.querySelector(".heard");
      if (heard && heard.getBoundingClientRect().top > edge - 40) { target = heard; label = "Also heard"; }
    }
    if (!target) { hide(); return; }
    chip.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span></span>';
    chip.lastChild.textContent = label;
    chip.style.bottom = (window.innerHeight - edge + 14) + "px";
    chip.hidden = false;
  }
  function hide() {
    chip.hidden = true;
    window.removeEventListener("scroll", onScroll);
  }
  function onScroll() { if (window.scrollY > 40) hide(); }

  chip.addEventListener("click", function () {
    if (!target) return;
    var y = target.getBoundingClientRect().top + window.scrollY - 24;
    window.scrollTo({ top: y, behavior: "smooth" });
    hide();
  });
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { if (!chip.hidden || window.scrollY <= 40) update(); });
  window.addEventListener("load", update);
  update();
})();

// Fade above the player bar while it floats over the page (there is more below).
// A 1px marker sits where the bar would be without sticky positioning; while that marker is
// below the screen, the bar is floating and the fade shows.
(function () {
  var player = document.getElementById("pl-player");
  if (!player || !("IntersectionObserver" in window)) return;
  var mark = document.createElement("div");
  mark.className = "player-mark";
  player.parentNode.insertBefore(mark, player);
  new IntersectionObserver(function (entries) {
    var e = entries[0];
    player.classList.toggle("is-floating", !e.isIntersecting && e.boundingClientRect.top > 0);
  }).observe(mark);
})();
