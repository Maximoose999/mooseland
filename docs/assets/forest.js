(function () {
  var mount = document.querySelector("[data-forest]");
  if (!mount) return;

  var BLOBS = [
    { left: "-14%", top: "4%", size: "54vh", opacity: 0.55 },
    { left: "16%", top: "-6%", size: "44vh", opacity: 0.42 },
    { left: "56%", top: "0%", size: "58vh", opacity: 0.46 },
    { left: "80%", top: "12%", size: "48vh", opacity: 0.38 },
    { left: "34%", top: "18%", size: "34vh", opacity: 0.3 }
  ];

  var RAYS = [
    { left: "18%", rotate: "-14deg", width: "9vw" },
    { left: "34%", rotate: "-5deg", width: "13vw" },
    { left: "50%", rotate: "3deg", width: "16vw" },
    { left: "66%", rotate: "11deg", width: "11vw" },
    { left: "80%", rotate: "18deg", width: "7vw" }
  ];

  var CANOPY = [
    { cx: 92, cy: 176, rx: 112, ry: 86, trunk: [86, 180, 13, 240] },
    { cx: 304, cy: 132, rx: 142, ry: 102, trunk: [298, 140, 14, 280] },
    { cx: 560, cy: 212, rx: 122, ry: 90, trunk: [554, 216, 12, 204] },
    { cx: 820, cy: 122, rx: 152, ry: 106, trunk: [814, 128, 16, 292] },
    { cx: 1082, cy: 196, rx: 126, ry: 92, trunk: [1076, 200, 13, 220] },
    { cx: 1332, cy: 156, rx: 132, ry: 96, trunk: [1326, 160, 14, 260] }
  ];

  var html = [];
  html.push('<div class="forest-sky"></div>');
  html.push('<div class="anim-glow forest-glow-core"></div>');
  html.push(
    '<div class="forest-rays-wrap"><div class="anim-rays forest-rays">' +
      RAYS.map(function (ray) {
        return (
          '<div class="forest-ray" style="left:' +
          ray.left +
          ";width:" +
          ray.width +
          ";transform:rotate(" +
          ray.rotate +
          ')"></div>'
        );
      }).join("") +
      "</div></div>"
  );

  html.push(
    '<div class="forest-blobs parallax-slow">' +
      BLOBS.map(function (blob, i) {
        return (
          '<div class="anim-sway-slow forest-blob" style="left:' +
          blob.left +
          ";top:" +
          blob.top +
          ";width:" +
          blob.size +
          ";height:" +
          blob.size +
          ";opacity:" +
          blob.opacity +
          ";animation-delay:" +
          i * 1.7 +
          's"></div>'
        );
      }).join("") +
      "</div>"
  );

  html.push(
    '<div class="forest-canopy"><div class="anim-sway-slow forest-canopy__inner">' +
      '<svg viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice">' +
      '<g class="foliage-mid">' +
      CANOPY.map(function (t) {
        return (
          '<ellipse cx="' + t.cx + '" cy="' + t.cy + '" rx="' + t.rx + '" ry="' + t.ry + '"></ellipse>'
        );
      }).join("") +
      "</g>" +
      '<g class="foliage-near">' +
      CANOPY.map(function (t) {
        return (
          '<rect x="' +
          t.trunk[0] +
          '" y="' +
          t.trunk[1] +
          '" width="' +
          t.trunk[2] +
          '" height="' +
          t.trunk[3] +
          '"></rect>'
        );
      }).join("") +
      "</g></svg></div></div>"
  );

  var petals = [];
  for (var i = 0; i < 20; i += 1) {
    var left = (i * 41 + 9) % 100;
    var size = 4 + ((i * 5) % 6);
    petals.push(
      '<span class="petal anim-drift" style="left:' +
        left +
        "%;width:" +
        size +
        "px;height:" +
        size * 0.72 +
        "px;animation-delay:-" +
        ((i * 1.9) % 16) +
        "s;animation-duration:" +
        (18 + ((i * 3) % 16)) +
        's"></span>'
    );
  }
  html.push(petals.join(""));

  var pollen = [];
  for (var j = 0; j < 24; j += 1) {
    var dot = 2 + (j % 3);
    pollen.push(
      '<span class="pollen-dot anim-float" style="left:' +
        ((j * 57 + 13) % 100) +
        "%;top:" +
        ((j * 31 + 7) % 100) +
        "%;width:" +
        dot +
        "px;height:" +
        dot +
        "px;animation-delay:-" +
        ((j * 1.3) % 14) +
        "s;animation-duration:" +
        (14 + ((j * 5) % 12)) +
        's"></span>'
    );
  }
  html.push(pollen.join(""));

  html.push(
    '<div class="forest-trunks parallax-fast"><svg viewBox="0 0 1440 260" preserveAspectRatio="none">' +
      '<g class="foliage-near">' +
      '<path d="M0 260V120c60 6 96 40 108 84 12-46 52-74 116-78v134z"></path>' +
      '<path d="M1440 260V104c-70 8-110 44-124 92-14-52-58-82-128-86v150z"></path>' +
      "</g></svg></div>"
  );

  html.push('<div class="forest-vignette"></div>');
  html.push('<div class="forest-fade"></div>');

  mount.innerHTML = html.join("");

  var raf = 0;
  function apply() {
    raf = 0;
    mount.style.setProperty("--sy", String(window.scrollY));
  }
  function onScroll() {
    if (!raf) raf = window.requestAnimationFrame(apply);
  }

  apply();
  window.addEventListener("scroll", onScroll, { passive: true });
})();