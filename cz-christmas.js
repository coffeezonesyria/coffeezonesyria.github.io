(() => {
  "use strict";
  if (window.__coffeeZoneChristmasAddonLoaded) return;
  window.__coffeeZoneChristmasAddonLoaded = true;

  const script = document.currentScript;
  const addonBase = script && script.src
    ? new URL(".", script.src).href
    : "./";

  const addImage = (id, file, alt) => {
    if (document.getElementById(id)) return;
    const img = document.createElement("img");
    img.id = id;
    img.src = new URL(file, addonBase).href;
    img.alt = alt;
    img.setAttribute("aria-hidden", "true");
    img.draggable = false;
    document.body.appendChild(img);
  };

  const start = () => {
    const gfile = (window.innerWidth < 700) ? "cz-garland-m.webp" : "cz-garland.webp";
    addImage("cz-christmas-garland", gfile, "زينة صنوبر وكرات عيد الميلاد");

    const g = document.getElementById("cz-christmas-garland");
    if (g) {
      const applyShift = () => {
        const h = Math.round(g.getBoundingClientRect().height || 0);
        document.documentElement.style.setProperty("--cz-garland-h", h + "px");
        document.body.classList.add("cz-deco-on");
      };
      if (g.complete && g.naturalWidth) applyShift();
      else g.addEventListener("load", applyShift, {once:true});
      window.addEventListener("resize", applyShift, {passive:true});
      setTimeout(applyShift, 400);
    }

    if (!document.getElementById("cz-christmas-snow")) {
      const canvas = document.createElement("canvas");
      canvas.id = "cz-christmas-snow";
      canvas.setAttribute("aria-hidden", "true");
      document.body.appendChild(canvas);
      makeSnow(canvas);
    }
  };

  function makeSnow(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const flakeImg = new Image();
    flakeImg.src = new URL("cz-snowflake.webp", addonBase).href;
    let w = 0, h = 0, flakes = [];
    const reduced = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(115, Math.max(38, Math.floor(w / 11)));
      flakes = Array.from({length: count}, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: .8 + Math.random() * 2.2,
        speed: .45 + Math.random() * 1.15,
        drift: -.35 + Math.random() * .7,
        alpha: .5 + Math.random() * .45
      }));
    };

    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += f.speed;
        f.x += f.drift + Math.sin(f.y * .012) * .22;
        if (f.y > h + 5) { f.y = -5; f.x = Math.random() * w; }
        if (f.x < -5) f.x = w + 5;
        if (f.x > w + 5) f.x = -5;
        const sz = f.r * 19;
        ctx.globalAlpha = f.alpha;
        if (flakeImg.complete && flakeImg.naturalWidth) {
          ctx.drawImage(flakeImg, f.x - sz / 2, f.y - sz / 2, sz, sz);
        } else {
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255,255,255,${f.alpha})`; ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize, {passive: true});
    draw();
    window.addEventListener("pagehide", () => cancelAnimationFrame(raf), {once:true});
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, {once:true});
  } else {
    start();
  }
})();

/* cz: قسم واحد مفتوح بس — ما ينفتح قسم مع قسم */
(function () {
  "use strict";
  function closeOthers(open) {
    var all = document.querySelectorAll(".secbody.open");
    for (var i = 0; i < all.length; i++) {
      var b = all[i];
      if (b === open) continue;
      b.classList.remove("open");
      var c = document.querySelector('.seccov[data-t="' + b.id + '"]');
      if (c) c.classList.remove("open");
    }
  }
  var mo = new MutationObserver(function (ms) {
    for (var i = 0; i < ms.length; i++) {
      var t = ms[i].target;
      if (t && t.classList && t.classList.contains("secbody") && t.classList.contains("open")) closeOthers(t);
    }
  });
  function bind() {
    var bs = document.querySelectorAll(".secbody");
    for (var i = 0; i < bs.length; i++) mo.observe(bs[i], { attributes: true, attributeFilter: ["class"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bind);
  else bind();
})();
