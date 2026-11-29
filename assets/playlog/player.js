// Playlog week player: a queue that lives only on this page, played through one
// Spotify embedded player using Spotify's iFrame API.
//
// Queue: every element with data-track, in page order (the lead album's top song, the
// other albums' top songs, then the "Also heard" songs). Nothing from Spotify loads until
// the visitor presses play. Visitors logged into Spotify hear full songs; others get
// Spotify's 30-second previews.
(function () {
  var bar = document.getElementById("pl-player");
  if (!bar) return;
  var items = Array.prototype.slice.call(document.querySelectorAll("[data-track]"));
  if (!items.length) { bar.hidden = true; return; }

  var playBtn = bar.querySelector(".pc-play");
  var prevBtn = bar.querySelector(".pc-prev");
  var nextBtn = bar.querySelector(".pc-next");
  var titleEl = bar.querySelector(".pn-title");
  var fromEl = bar.querySelector(".pn-from");
  var slot = document.getElementById("pl-embed");

  var controller = null;   // Spotify EmbedController once loaded
  var apiLoading = false;
  var index = -1;
  var paused = true;
  var advancing = false;   // guards against double "next" at the end of a song
  var wantPlay = false;    // play as soon as the embed reports it is ready

  function uri(i) { return "spotify:track:" + items[i].getAttribute("data-track"); }

  function show(i) {
    items.forEach(function (el, k) { el.classList.toggle("is-playing", k === i); });
    refreshButtons();
    titleEl.textContent = items[i].getAttribute("data-song") || "";
    fromEl.textContent = items[i].getAttribute("data-from") || "";
    bar.classList.add("is-active");
  }

  var ICON_PLAY = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
  var ICON_PAUSE = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.5h3.6v13H7zM13.4 5.5H17v13h-3.6z"/></svg>';

  // Every play button shows pause while its own song is playing, play otherwise.
  function refreshButtons() {
    items.forEach(function (el, k) {
      var btn = el.querySelector(".art-play, .heard-play");
      if (!btn) return;
      var on = k === index && !paused;
      if (btn.getAttribute("data-on") === String(on)) return;
      btn.setAttribute("data-on", String(on));
      btn.innerHTML = on ? ICON_PAUSE : ICON_PLAY;
      var label = btn.getAttribute("aria-label").replace(/^(Play|Pause) /, "");
      btn.setAttribute("aria-label", (on ? "Pause " : "Play ") + label);
    });
  }

  function setPaused(p) {
    paused = p;
    playBtn.innerHTML = p ? ICON_PLAY : ICON_PAUSE;
    playBtn.setAttribute("aria-label", p ? "Play" : "Pause");
    bar.classList.toggle("is-playing", !p);
    refreshButtons();
  }

  function onUpdate(e) {
    var d = e && e.data;
    if (!d) return;
    if (d.isBuffering) return;
    setPaused(!!d.isPaused);
    // The embed reports position and duration in milliseconds; near the end, move on.
    if (!d.isPaused && d.duration > 0 && d.position >= d.duration - 700 && !advancing) {
      advancing = true;
      setTimeout(function () { next(); }, 300);
    }
  }

  function loadApi(first) {
    if (apiLoading) return;
    apiLoading = true;
    window.onSpotifyIframeApiReady = function (IFrameAPI) {
      IFrameAPI.createController(slot, { uri: uri(first), width: "100%", height: 80 }, function (ctrl) {
        controller = ctrl;
        ctrl.addListener("ready", function () {
          if (wantPlay) { wantPlay = false; ctrl.play(); }
        });
        ctrl.addListener("playback_update", onUpdate);
      });
    };
    var s = document.createElement("script");
    s.src = "https://open.spotify.com/embed/iframe-api/v1";
    s.async = true;
    document.body.appendChild(s);
  }

  function playIndex(i) {
    if (i < 0 || i >= items.length) { return; }
    index = i;
    advancing = false;
    show(i);
    wantPlay = true;
    if (!controller) { loadApi(i); return; }
    controller.loadUri(uri(i));
    // Some embeds fire "ready" after loadUri, some don't: try playing shortly after too.
    setTimeout(function () { if (wantPlay && controller) { wantPlay = false; controller.play(); } }, 600);
  }

  function next() {
    if (index + 1 < items.length) playIndex(index + 1);
    else { advancing = false; setPaused(true); }
  }
  function prev() { playIndex(Math.max(0, index - 1)); }

  playBtn.addEventListener("click", function () {
    if (index < 0) { playIndex(0); return; }
    if (controller) controller.togglePlay();
  });
  nextBtn.addEventListener("click", next);
  prevBtn.addEventListener("click", function () { if (index < 0) playIndex(0); else prev(); });

  // The whole cover (or the whole "Also heard" row) plays/pauses; the small round button
  // in the corner is the visible sign and the keyboard target.
  items.forEach(function (el, i) {
    var target = el.querySelector(".art") || el;
    target.classList.add("is-clickable");
    target.addEventListener("click", function (e) {
      e.preventDefault();
      if (i === index && controller) controller.togglePlay();
      else playIndex(i);
    });
  });
})();
