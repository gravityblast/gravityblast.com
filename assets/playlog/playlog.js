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
