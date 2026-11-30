// Playlog: "Share" makes a 1080×1920 Instagram Story picture of the week in the browser.
// It opens a preview; "Share" there uses the phone's share sheet (pick Instagram → Story),
// and "Download" saves the PNG. The week's data comes from the JSON in .pl-share-data.
(function () {
  var btn = document.querySelector(".share-week");
  var dataEl = document.querySelector(".pl-share-data");
  if (!btn || !dataEl || !window.HTMLCanvasElement) return;
  var D = JSON.parse(dataEl.textContent);

  var W = 1080, H = 1920, M = 90;         // canvas size and side margin
  var DISPLAY = '"Archivo", "Helvetica Neue", Arial, sans-serif';
  var SERIF = '"Instrument Serif", Georgia, serif';
  var BODY = '"Inter", system-ui, sans-serif';
  var DEFAULT_PALETTE = ["#ff6b4a", "#ffc93c", "#4cd4b0", "#5aa9ff", "#c77dff", "#ff7ab6", "#9be15d"];

  var blob = null, overlay = null;

  function loadImage(src) {
    return new Promise(function (resolve) {
      if (!src) return resolve(null);
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }


  // Shrinks the font until the text fits in maxWidth; returns the size used.
  function fitFont(ctx, text, font, size, maxWidth) {
    while (size > 10) {
      ctx.font = font.replace("{s}", size + "px");
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 2;
    }
    return size;
  }

  function ellipsis(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    while (text.length > 1 && ctx.measureText(text + "…").width > maxWidth) text = text.slice(0, -1);
    return text.trimEnd() + "…";
  }

  function cover(ctx, img, x, y, size, ink, bg) {
    ctx.fillStyle = bg; ctx.fillRect(x, y, size, size);
    ctx.globalAlpha = 0.14; ctx.fillStyle = ink; ctx.fillRect(x, y, size, size); ctx.globalAlpha = 1;
    if (img) ctx.drawImage(img, x, y, size, size);
  }

  function draw(images) {
    var css = getComputedStyle(document.querySelector(".spread-page"));
    var bg = D.bg || css.getPropertyValue("--bg").trim();
    var ink = css.getPropertyValue("--ink").trim() || "#fbfaf7";
    var pal = (D.palette && D.palette.length ? D.palette : DEFAULT_PALETTE);
    var c = document.createElement("canvas");
    c.width = W; c.height = H;
    var ctx = c.getContext("2d");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = "alphabetic";

    var rest = D.rest || [];
    var CX = W / 2;
    function spaced(px) { if ("letterSpacing" in ctx) ctx.letterSpacing = px + "px"; }

    // Measure first, so the whole block can be centered in the part of the Story that
    // Instagram's header (top ~180px) and reply bar (bottom ~260px) leave free.
    ctx.font = "700 56px " + DISPLAY;
    var noW = ctx.measureText("NO.").width + 18;
    var numSize = fitFont(ctx, String(D.issue), "900 extra-condensed {s} " + DISPLAY, 380, W - 2 * M - noW);
    var numW = ctx.measureText(String(D.issue)).width;
    var leadSize = rest.length ? 640 : 740, small = 200, gap = 20;
    var pillH = 92, datesY = pillH + 80, base = datesY + 12 + numSize * 0.76, weekY = base + 80;
    var coverY = weekY + 54, nameY = coverY + leadSize + 76, artistY = nameY + 58;
    // The address sits at the very bottom. Above it, the wordmark pill and the block (dates, number,
    // week, covers, names) are spaced evenly: top edge → pill, pill → block and block → address
    // all get the same gap.
    var addrTop = H - 80 - 21;  // top of the address capitals (28px text, baseline at H - 80)
    var bodyTop = datesY - 26, bodyH = artistY + 16 - bodyTop;
    var space = Math.max(40, Math.round((addrTop - pillH - bodyH) / 3));
    var oy = space;
    var cy = oy + pillH + space - bodyTop;  // offset for the block

    // The wordmark pill.
    ctx.font = "italic 44px " + SERIF;
    var siteW = ctx.measureText("gravityblast").width;
    ctx.font = "900 extra-condensed 60px " + DISPLAY;
    var letters = "PLAYLOG".split(""), lw = letters.map(function (l) { return ctx.measureText(l).width + 2; });
    var wordW = lw.reduce(function (a, b) { return a + b; }, 0);
    var pillW = 28 + siteW + 24 + 2 + 22 + wordW + 30, px = (W - pillW) / 2, mid = oy + pillH / 2;
    ctx.fillStyle = "#121214";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(px, oy, pillW, pillH, pillH / 2); else ctx.rect(px, oy, pillW, pillH);
    ctx.fill();
    var gx = px + 28, grad = ctx.createLinearGradient(gx, 0, gx + siteW, 0);
    grad.addColorStop(0, pal[0]); grad.addColorStop(0.55, pal[3] || pal[1]); grad.addColorStop(1, pal[6] || pal[2]);
    ctx.font = "italic 44px " + SERIF; ctx.fillStyle = grad;
    ctx.fillText("gravityblast", gx, mid + 13);
    var lx = gx + siteW + 24;
    ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(lx, mid - 26, 2, 52);
    lx += 24; ctx.font = "900 extra-condensed 60px " + DISPLAY;
    letters.forEach(function (l, i) {
      ctx.fillStyle = pal[i % pal.length];
      ctx.fillText(l, lx, mid + 21 + (i % 2 ? 2 : -2));
      lx += lw[i];
    });

    // Dates, the big issue number and the week, centered.
    ctx.fillStyle = ink; ctx.textAlign = "center";
    ctx.globalAlpha = 0.8; ctx.font = "500 30px " + BODY; spaced(5);
    ctx.fillText(D.dates.toUpperCase(), CX + 2.5, cy + datesY);
    spaced(0); ctx.globalAlpha = 1; ctx.textAlign = "left";
    // The number is centered on its own; "NO." hangs to its left, top-aligned with the digits.
    ctx.font = "900 extra-condensed " + numSize + "px " + DISPLAY;
    var numM = ctx.measureText(String(D.issue)), numLeft = CX - numW / 2;
    var numTop = cy + base - (numM.actualBoundingBoxAscent || numSize * 0.72);
    ctx.fillText(String(D.issue), numLeft, cy + base);
    ctx.globalAlpha = 0.7; ctx.font = "700 56px " + DISPLAY;
    var noM = ctx.measureText("NO.");
    ctx.textAlign = "right";
    ctx.fillText("NO.", numLeft - 16, numTop + (noM.actualBoundingBoxAscent || 40));
    ctx.textAlign = "left";
    ctx.textAlign = "center"; ctx.globalAlpha = 0.75; ctx.font = "600 40px " + DISPLAY; spaced(6);
    ctx.fillText("WEEK " + D.week + "  ·  " + D.year, CX + 3, cy + weekY);
    spaced(0); ctx.globalAlpha = 1; ctx.textAlign = "left";

    // Covers: the lead large, up to three others stacked beside it ("+N" on the last if more).
    var blockW = leadSize + (rest.length ? 50 + small : 0), x0 = (W - blockW) / 2, y = cy + coverY;
    cover(ctx, images[0], x0, y, leadSize, ink, bg);
    var shown = Math.min(rest.length, 3), sx = x0 + leadSize + 50;
    for (var i = 0; i < shown; i++) {
      var sy = y + i * (small + gap);
      cover(ctx, images[i + 1], sx, sy, small, ink, bg);
      if (i === 2 && rest.length > 3) {
        ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.fillRect(sx, sy, small, small);
        ctx.fillStyle = "#fff"; ctx.font = "900 extra-condensed 84px " + DISPLAY;
        ctx.textAlign = "center"; ctx.fillText("+" + (rest.length - 2), sx + small / 2, sy + small / 2 + 30);
        ctx.textAlign = "left";
      }
    }

    // Lead album name and artist, centered under the covers.
    ctx.textAlign = "center"; ctx.fillStyle = ink;
    ctx.font = "800 extra-condensed 64px " + DISPLAY;
    ctx.fillText(ellipsis(ctx, (D.lead.name || "").toUpperCase(), W - 2 * M), CX, cy + nameY);
    ctx.globalAlpha = 0.8; ctx.font = "italic 46px " + SERIF;
    ctx.fillText(ellipsis(ctx, D.lead.artist || "", W - 2 * M), CX, cy + artistY);
    ctx.globalAlpha = 1; ctx.textAlign = "left";

    // The site address, small and faded near the bottom (above Instagram's reply bar; the link
    // sticker can go between it and the album name).
    var host = (D.url || "").replace(/^https?:\/\//, "").split("/")[0] || "gravityblast.com";
    ctx.textAlign = "center"; ctx.fillStyle = ink; ctx.globalAlpha = 0.6;
    ctx.font = "500 28px " + BODY; spaced(5);
    ctx.fillText((host + "/playlog").toUpperCase(), CX + 2.5, H - 80);
    spaced(0); ctx.globalAlpha = 1; ctx.textAlign = "left";

    return c;
  }

  function render() {
    var fonts = document.fonts ? Promise.all([
      document.fonts.load("900 100px Archivo"), document.fonts.load("700 100px Archivo"),
      document.fonts.load("italic 40px 'Instrument Serif'"), document.fonts.load("500 30px Inter")
    ]).catch(function () {}) : Promise.resolve();
    var srcs = [D.lead.cover].concat((D.rest || []).slice(0, 3).map(function (a) { return a.cover; }));
    return Promise.all([fonts, Promise.all(srcs.map(loadImage))]).then(function (r) {
      var canvas = draw(r[1]);
      return new Promise(function (resolve) { canvas.toBlob(resolve, "image/png"); });
    });
  }

  function fileName() { return "playlog-no-" + D.issue + "-week-" + D.week + "-" + D.year + ".png"; }

  function download() {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = fileName();
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  function share() {
    var file = new File([blob], fileName(), { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file] }).catch(function () {});
    } else {
      download();
    }
  }

  function copyLink(b) {
    var done = function () { b.textContent = "Link copied"; setTimeout(function () { b.textContent = "Copy link"; }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(D.url).then(done, function () { prompt("Week link:", D.url); });
    else prompt("Week link:", D.url);
  }

  function open() {
    if (overlay) { overlay.hidden = false; return; }
    overlay = document.createElement("div");
    overlay.className = "share-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-label", "Share this week as an Instagram Story");
    overlay.innerHTML =
      '<div class="share-box">' +
      '<div class="share-preview"><span class="share-wait">Making the picture…</span></div>' +
      '<p class="share-tip">Share it to your Instagram Story, then add a link sticker with the week\'s link.</p>' +
      '<div class="share-actions">' +
      '<button type="button" class="share-go" disabled>Share</button>' +
      '<button type="button" class="share-dl" disabled>Download</button>' +
      '<button type="button" class="share-link">Copy link</button>' +
      '<button type="button" class="share-close" aria-label="Close">Close</button>' +
      '</div></div>';
    document.body.appendChild(overlay);
    var go = overlay.querySelector(".share-go"), dl = overlay.querySelector(".share-dl");
    var close = function () { overlay.hidden = true; };
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
    overlay.querySelector(".share-close").addEventListener("click", close);
    overlay.querySelector(".share-link").addEventListener("click", function (e) { copyLink(e.currentTarget); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && overlay && !overlay.hidden) close(); });
    go.addEventListener("click", share);
    dl.addEventListener("click", download);
    if (!navigator.canShare) go.hidden = true;  // desktop browsers: Download only
    render().then(function (b) {
      blob = b;
      var img = new Image();
      img.alt = "Story picture for No. " + D.issue;
      img.src = URL.createObjectURL(b);
      var p = overlay.querySelector(".share-preview");
      p.innerHTML = ""; p.appendChild(img);
      go.disabled = false; dl.disabled = false;
    }, function () {
      overlay.querySelector(".share-wait").textContent = "Sorry, the picture couldn't be made.";
    });
  }

  btn.hidden = false;
  btn.addEventListener("click", function (e) { e.preventDefault(); open(); });
})();
