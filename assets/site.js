/* Filippo Girivetto — 3D portfolio
   Stack: Lenis smooth scroll + GSAP ScrollTrigger.
   All motion is additive: without JS the page is fully readable
   and the work gallery degrades to a vertical stack (no-hscroll is
   added by JS only when the horizontal pin actually initializes). */

(function () {
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarse = window.matchMedia("(pointer: coarse)").matches;

  var header = document.getElementById("header");
  window.addEventListener("scroll", function () {
    header.classList.toggle("scrolled", window.scrollY > 40);
  }, { passive: true });

  // Videos: play/pause when in view (cheap, works with or without GSAP)
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && !reduceMotion) v.play().catch(function () {});
        else v.pause();
      });
    }, { threshold: 0.25 });
    document.querySelectorAll(".work-card video").forEach(function (v) { io.observe(v); });
  }

  if (reduceMotion || !window.gsap || !window.ScrollTrigger) return;

  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "power3.out", duration: 0.85 });
  document.documentElement.classList.add("has-motion");

  /* ---------- Lenis ---------- */
  var lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({ lerp: 0.08, smoothWheel: true, wheelMultiplier: 0.9 });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    document.documentElement.classList.add("lenis");
  }

  // Anchor links through Lenis
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (ev) {
      var target = document.querySelector(a.getAttribute("href"));
      if (!target) return;
      ev.preventDefault();
      if (lenis) lenis.scrollTo(target, { offset: -60 });
      else target.scrollIntoView({ behavior: "smooth" });
    });
  });

  /* ---------- text splitting ---------- */
  function splitWords(el) {
    if (el.dataset.motionSplit === "true") return;
    var text = el.textContent || "";
    var parts = text.split(/(\s+)/);
    el.textContent = "";
    el.setAttribute("aria-label", text.trim());
    parts.forEach(function (part) {
      if (!part.trim()) { el.appendChild(document.createTextNode(part)); return; }
      var mask = document.createElement("span");
      var word = document.createElement("span");
      mask.className = "motion-word-mask";
      mask.setAttribute("aria-hidden", "true");
      word.className = "motion-word";
      word.textContent = part;
      mask.appendChild(word);
      el.appendChild(mask);
    });
    el.dataset.motionSplit = "true";
  }

  /* hero headline: lines rise in on load */
  gsap.utils.toArray("[data-motion-text='lines']").forEach(function (el) {
    var html = el.innerHTML;
    var text = el.textContent.trim();
    el.textContent = "";
    el.setAttribute("aria-label", text);
    var mask = document.createElement("span");
    var inner = document.createElement("span");
    mask.className = "motion-line-mask";
    mask.setAttribute("aria-hidden", "true");
    inner.className = "motion-line";
    inner.innerHTML = html; // keep accent/outline spans
    mask.appendChild(inner);
    el.appendChild(mask);

    gsap.set(el, { autoAlpha: 1 });
    gsap.fromTo(inner,
      { yPercent: 110, autoAlpha: 0, filter: "blur(8px)" },
      { yPercent: 0, autoAlpha: 1, filter: "blur(0px)", duration: 1, ease: "power4.out",
        scrollTrigger: { trigger: el, start: "top 92%", once: true } });
  });

  /* ---------- scroll reveals ---------- */
  var presets = {
    "fade-up":    { from: { y: 32, autoAlpha: 0 }, to: { y: 0, autoAlpha: 1 } },
    "blur-in":    { from: { y: 18, autoAlpha: 0, filter: "blur(10px)" }, to: { y: 0, autoAlpha: 1, filter: "blur(0px)" } },
    "scale":      { from: { scale: 0.96, autoAlpha: 0 }, to: { scale: 1, autoAlpha: 1 } },
    "slide-left": { from: { x: 48, autoAlpha: 0 }, to: { x: 0, autoAlpha: 1 } },
    "slide-right":{ from: { x: -48, autoAlpha: 0 }, to: { x: 0, autoAlpha: 1 } }
  };

  gsap.utils.toArray("[data-reveal-group]").forEach(function (group) {
    gsap.set(group, { autoAlpha: 1 });
    gsap.fromTo(group.querySelectorAll("[data-reveal-item]"),
      { y: 36, autoAlpha: 0, filter: "blur(8px)" },
      { y: 0, autoAlpha: 1, filter: "blur(0px)", duration: 0.95, ease: "power4.out",
        stagger: 0.075, scrollTrigger: { trigger: group, start: "top 82%", once: true } });
  });

  gsap.utils.toArray("[data-reveal]:not([data-reveal-item])").forEach(function (el) {
    var preset = presets[el.dataset.reveal] || presets["fade-up"];
    gsap.set(el, { autoAlpha: 1 });
    gsap.fromTo(el, preset.from, Object.assign({}, preset.to, {
      duration: 0.9, ease: "power4.out",
      delay: Number(el.dataset.revealDelay || 0),
      scrollTrigger: { trigger: el, start: "top 84%", once: true }
    }));
  });

  /* ---------- about: scrubbed word highlight ---------- */
  var aboutCopy = document.getElementById("about-copy");
  if (aboutCopy) {
    var keys = ["architecture", "events", "video content", "product visualization", "renders", "animations", "motion design"];
    var raw = aboutCopy.textContent.trim();
    aboutCopy.textContent = "";
    aboutCopy.setAttribute("aria-label", raw);
    var keyRe = new RegExp("(" + keys.map(function (k) {
      return k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }).join("|") + ")", "gi");
    var addWord = function (text) {
      text.split(/(\s+)/).forEach(function (t) {
        if (!t) return;
        if (!t.trim()) { aboutCopy.appendChild(document.createTextNode(t)); return; }
        var w = document.createElement("span");
        w.className = "w";
        w.textContent = t;
        aboutCopy.appendChild(w);
      });
    };
    raw.split(keyRe).forEach(function (part) {
      if (!part) return;
      if (keys.indexOf(part.toLowerCase()) > -1) {
        var k = document.createElement("span");
        k.className = "w key";
        k.textContent = part;
        aboutCopy.appendChild(k);
      } else {
        addWord(part);
      }
    });
    var words = aboutCopy.querySelectorAll(".w");
    // toggle .lit class via scrub progress
    ScrollTrigger.create({
      trigger: ".about",
      start: "top 70%",
      end: "bottom 85%",
      scrub: 0.8,
      onUpdate: function (self) {
        var n = Math.floor(self.progress * words.length);
        words.forEach(function (w, i) { w.classList.toggle("lit", i <= n); });
      }
    });
  }

  /* ---------- horizontal pinned gallery ---------- */
  var gallerySection = document.querySelector("[data-horizontal-gallery]");
  var track = document.querySelector("[data-horizontal-track]");
  var progressBar = document.querySelector("[data-work-progress]");

  if (gallerySection && track) {
    var horizontal = function () {
      return Math.max(0, track.scrollWidth - window.innerWidth);
    };
    gsap.to(track, {
      x: function () { return -horizontal(); },
      ease: "none",
      scrollTrigger: {
        trigger: gallerySection,
        start: "top top",
        end: function () { return "+=" + (horizontal() + window.innerHeight * 0.5); },
        scrub: 1,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onUpdate: function (self) {
          if (progressBar) progressBar.style.transform = "scaleX(" + self.progress + ")";
        }
      }
    });

    // card media: subtle parallax inside frames while track moves
    gsap.utils.toArray(".work-card .media img, .work-card .media video").forEach(function (media) {
      gsap.fromTo(media, { xPercent: -4 }, {
        xPercent: 4, ease: "none",
        scrollTrigger: {
          trigger: gallerySection, start: "top top",
          end: function () { return "+=" + (horizontal() + window.innerHeight * 0.5); },
          scrub: 1.2
        }
      });
    });
  }

  /* ---------- hero canvas: morphing wireframe, scroll-driven ---------- */
  var canvas = document.getElementById("hero-canvas");
  if (canvas) {
    var ctx = canvas.getContext("2d");
    var DPR = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0;

    // Build a unit-icoSphere, subdivide once -> 42 verts / 120 edges
    function buildIco() {
      var t = (1 + Math.sqrt(5)) / 2;
      var v = [
        [-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],
        [0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],
        [t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]
      ].map(function (p) { var l = Math.hypot(p[0],p[1],p[2]); return [p[0]/l,p[1]/l,p[2]/l]; });
      var f = [
        [0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],
        [1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
        [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],
        [4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]
      ];
      // subdivide
      var cache = {};
      function mid(a, b) {
        var key = Math.min(a,b) + "_" + Math.max(a,b);
        if (cache[key] !== undefined) return cache[key];
        var m = [ (v[a][0]+v[b][0])/2, (v[a][1]+v[b][1])/2, (v[a][2]+v[b][2])/2 ];
        var l = Math.hypot(m[0],m[1],m[2]);
        v.push([m[0]/l,m[1]/l,m[2]/l]);
        cache[key] = v.length - 1;
        return cache[key];
      }
      var faces = [];
      f.forEach(function (tri) {
        var a = mid(tri[0],tri[1]), b = mid(tri[1],tri[2]), c = mid(tri[2],tri[0]);
        faces.push([tri[0],a,c],[tri[1],b,a],[tri[2],c,b],[a,b,c]);
      });
      var eset = {};
      var edges = [];
      faces.forEach(function (tri) {
        [[tri[0],tri[1]],[tri[1],tri[2]],[tri[2],tri[0]]].forEach(function (e) {
          var key = Math.min(e[0],e[1]) + "_" + Math.max(e[0],e[1]);
          if (!eset[key]) { eset[key] = 1; edges.push(e); }
        });
      });
      return { verts: v, edges: edges };
    }

    // torus knot-ish parametric cloud (same vertex count target: 42)
    function buildTorus(n) {
      var v = [];
      for (var i = 0; i < n; i++) {
        var u = (i / n) * Math.PI * 2;
        var ring = (i % 7) / 7 * Math.PI * 2; // 6 rings of 7
        var R = 0.72, r = 0.3;
        v.push([
          (R + r * Math.cos(ring)) * Math.cos(u),
          r * Math.sin(ring),
          (R + r * Math.cos(ring)) * Math.sin(u)
        ]);
      }
      var edges = [];
      for (var j = 0; j < n; j++) {
        edges.push([j, (j + 1) % n]);                    // main ring
        if ((j % 7) !== 6) edges.push([j, j + 7]);       // along tube
      }
      return { verts: v, edges: edges };
    }

    // cube wireframe: 8 corners + 34 extra verts on edges (fill to 42)
    function buildCube(n) {
      var s = 0.78;
      var corners = [];
      for (var i = 0; i < 8; i++) {
        corners.push([ (i&1?s:-s), (i&2?s:-s), (i&4?s:-s) ]);
      }
      var v = corners.slice();
      var ce = [[0,1],[1,3],[3,2],[2,0],[4,5],[5,7],[7,6],[6,4],[0,4],[1,5],[2,6],[3,7]];
      var per = Math.floor((n - 8) / 12); // 2 or 3 intermediate points per edge
      for (var e = 0; e < ce.length; e++) {
        var a = corners[ce[e][0]], b = corners[ce[e][1]];
        for (var k = 1; k <= per; k++) {
          var t = k / (per + 1);
          v.push([ a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t ]);
        }
      }
      while (v.length < n) v.push(corners[v.length % 8]); // pad with corners, not origin
      return { verts: v, edges: ce };
    }

    var N = 42;
    var ico = buildIco();
    // Hero shape = constellation mesh baked from a photo (assets/face-mesh.js).
    if (window.FACE_MESH) {
      var fv = [], fe = [], fV = window.FACE_MESH.v, fE = window.FACE_MESH.e;
      for (var fi = 0; fi < fV.length; fi += 3) fv.push([fV[fi], fV[fi + 1], fV[fi + 2]]);
      for (var fj = 0; fj < fE.length; fj += 2) fe.push([fE[fj], fE[fj + 1]]);
      N = fv.length;
      ico = { verts: fv, edges: fe };
    }
    var torus = buildTorus(N);
    var cube = buildCube(N);
    var shapes = [ico, torus, cube];

    // interpolate vertex positions between shape i and i+1
    function lerpShape(from, to, t, out) {
      for (var i = 0; i < N; i++) {
        var a = from.verts[i], b = to.verts[i % to.verts.length];
        out[i*3]   = a[0] + (b[0]-a[0]) * t;
        out[i*3+1] = a[1] + (b[1]-a[1]) * t;
        out[i*3+2] = a[2] + (b[2]-a[2]) * t;
      }
    }

    var pts = new Float32Array(N * 3);
    var proj = new Float32Array(N * 2);
    var spin = 0;
    var mouseX = 0, mouseY = 0, tmx = 0, tmy = 0;
    var visible = true;
    var scrollT = 0; // 0..2 across hero scroll

    function resize() {
      var rect = canvas.parentElement.getBoundingClientRect();
      W = rect.width; H = rect.height;
      canvas.width = W * DPR; canvas.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    // scroll drives morph + rotation
    ScrollTrigger.create({
      trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.6,
      onUpdate: function (self) { scrollT = self.progress * 2; }
    });

    // pointer parallax (throttled by rAF anyway)
    if (!coarse) {
      window.addEventListener("pointermove", function (e) {
        tmx = (e.clientX / window.innerWidth - 0.5) * 2;
        tmy = (e.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });
    }

    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(canvas);

    function draw() {
      requestAnimationFrame(draw);
      if (!visible || document.hidden) return;

      mouseX += (tmx - mouseX) * 0.06;
      mouseY += (tmy - mouseY) * 0.06;
      spin += 0.0016;

      // shape stage: 0=ico, 1=torus, 2=cube
      var stage = Math.min(Math.floor(scrollT), 1);
      var local = scrollT - stage;
      var ease = local * local * (3 - 2 * local); // smoothstep
      lerpShape(shapes[stage], shapes[stage + 1], ease, pts);

      ctx.clearRect(0, 0, W, H);

      // place: right side on desktop, center-faded on mobile
      var desktop = W > 760;
      var cx = desktop ? W * 0.79 + mouseX * 24 : W * 0.5 + mouseX * 14;
      var cy = H * 0.5 + mouseY * 18;
      var scale = Math.min(W, H) * (desktop ? 0.22 : 0.3);

      var ax = spin * 1.3 + mouseY * 0.35 + scrollT * 0.9;
      var ay = spin * 1.9 + mouseX * 0.45 + scrollT * 1.4;
      var az = spin * 0.6;
      var ca = Math.cos(ax), sa = Math.sin(ax);
      var cb = Math.cos(ay), sb = Math.sin(ay);
      var cc = Math.cos(az), sc = Math.sin(az);

      for (var i = 0; i < N; i++) {
        var x = pts[i*3], y = pts[i*3+1], z = pts[i*3+2];
        // rotate X
        var y1 = y * ca - z * sa, z1 = y * sa + z * ca;
        // rotate Y
        var x2 = x * cb + z1 * sb, z2 = -x * sb + z1 * cb;
        // rotate Z
        var x3 = x2 * cc - y1 * sc, y3 = x2 * sc + y1 * cc;
        var persp = 2.6 / (2.6 + z2);
        proj[i*2]   = cx + x3 * persp * scale;
        proj[i*2+1] = cy + y3 * persp * scale;
        pts[i*3+2] = z2; // reuse slot as depth for edge shading
      }

      // stage 0 morphs ico->torus (draw ico topology); stage 1 morphs torus->cube (draw cube edges: corners snap into place)
      var edges = stage === 0 ? ico.edges : cube.edges;
      ctx.lineWidth = 1;
      for (var e = 0; e < edges.length; e++) {
        var a = edges[e][0], b = edges[e][1];
        if (a >= N || b >= N) continue;
        var depth = (pts[a*3+2] + pts[b*3+2]) / 2;
        var alpha = 0.5 - depth * 0.32;
        if (alpha <= 0.02) continue;
        ctx.strokeStyle = "rgba(232,54,42," + alpha.toFixed(3) + ")";
        ctx.beginPath();
        ctx.moveTo(proj[a*2], proj[a*2+1]);
        ctx.lineTo(proj[b*2], proj[b*2+1]);
        ctx.stroke();
      }
      // vertex dots on front hemisphere (squares when the mesh is dense: ~600 arcs/frame is too slow)
      ctx.fillStyle = "rgba(240,237,230,.5)";
      var dense = N > 120;
      for (var j = 0; j < N; j++) {
        if (pts[j*3+2] > 0.4) continue;
        if (dense) {
          ctx.fillRect(proj[j*2] - 1.2, proj[j*2+1] - 1.2, 2.4, 2.4);
        } else {
          ctx.beginPath();
          ctx.arc(proj[j*2], proj[j*2+1], 1.3, 0, 6.2832);
          ctx.fill();
        }
      }
    }
    requestAnimationFrame(draw);
  }

  /* ---------- marquee: slow autonomous drift ---------- */
  var marqueeTrack = document.querySelector("[data-marquee]");
  if (marqueeTrack) {
    var marqueeTween;
    var buildMarquee = function () {
      if (marqueeTween) marqueeTween.kill();
      var half = marqueeTrack.scrollWidth / 2;
      if (!half) return;
      gsap.set(marqueeTrack, { x: 0 });
      marqueeTween = gsap.to(marqueeTrack, {
        x: -half, ease: "none", duration: Math.max(30, half / 45), repeat: -1,
        scrollTrigger: {
          trigger: ".marquee", start: "top bottom", end: "bottom top",
          onToggle: function (self) { self.isActive ? marqueeTween.play() : marqueeTween.pause(); }
        }
      });
    };
    buildMarquee();
    window.addEventListener("load", buildMarquee);
    window.addEventListener("resize", function () {
      clearTimeout(buildMarquee._t);
      buildMarquee._t = setTimeout(buildMarquee, 200);
    });
  }

  /* ---------- parallax layers ---------- */
  gsap.utils.toArray("[data-parallax-layer]").forEach(function (layer) {
    var speed = Number(layer.dataset.parallaxSpeed || 0.15);
    gsap.to(layer, {
      y: function () { return window.innerHeight * speed * -1; },
      ease: "none",
      scrollTrigger: {
        trigger: layer.closest("section") || layer,
        start: "top bottom", end: "bottom top", scrub: 1.2, invalidateOnRefresh: true
      }
    });
  });

  /* ---------- magnetic ---------- */
  if (!coarse) {
    gsap.utils.toArray("[data-magnetic]").forEach(function (el) {
      var strength = Number(el.dataset.magneticStrength || 0.18);
      var xTo = gsap.quickTo(el, "x", { duration: 0.45, ease: "power3.out" });
      var yTo = gsap.quickTo(el, "y", { duration: 0.45, ease: "power3.out" });
      el.addEventListener("pointermove", function (event) {
        var rect = el.getBoundingClientRect();
        xTo((event.clientX - rect.left - rect.width / 2) * strength);
        yTo((event.clientY - rect.top - rect.height / 2) * strength);
      });
      el.addEventListener("pointerleave", function () { xTo(0); yTo(0); });
    });
  }

  /* ---------- custom cursor: grows on anything clickable ---------- */
  /* Animated as an SVG radius, not a transform scale, so it stays crisp when enlarged. */
  var cursor = document.querySelector("[data-cursor]");
  var cursorDot = cursor && cursor.querySelector("circle");
  if (cursor && cursorDot && !coarse) {
    gsap.set(cursor, { xPercent: -50, yPercent: -50 });
    var cxTo = gsap.quickTo(cursor, "x", { duration: 0.3, ease: "power3.out" });
    var cyTo = gsap.quickTo(cursor, "y", { duration: 0.3, ease: "power3.out" });
    document.addEventListener("pointermove", function (e) { cxTo(e.clientX); cyTo(e.clientY); });

    var interactive = 'a, button, input, textarea, select, [data-cursor-label]';
    document.addEventListener("pointerover", function (e) {
      if (e.target.closest && e.target.closest(interactive)) {
        gsap.to(cursorDot, { attr: { r: 20 }, duration: 0.35, ease: "power3.out" });
      }
    });
    document.addEventListener("pointerout", function (e) {
      if (!e.target.closest || !e.target.closest(interactive)) return;
      if (e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(interactive)) return;
      gsap.to(cursorDot, { attr: { r: 6 }, duration: 0.35, ease: "power3.out" });
    });
  }

  /* ---------- hero mouse parallax ---------- */
  if (!coarse) {
    var hero = document.querySelector("[data-mouse-parallax]");
    if (hero) {
      var setters = Array.prototype.map.call(hero.querySelectorAll("[data-mouse-depth]"), function (layer) {
        return {
          layer: layer,
          depth: Number(layer.dataset.mouseDepth || 0.04),
          xTo: gsap.quickTo(layer, "x", { duration: 0.8, ease: "power3.out" }),
          yTo: gsap.quickTo(layer, "y", { duration: 0.8, ease: "power3.out" })
        };
      });
      hero.addEventListener("pointermove", function (event) {
        var rect = hero.getBoundingClientRect();
        var x = event.clientX - rect.left - rect.width / 2;
        var y = event.clientY - rect.top - rect.height / 2;
        setters.forEach(function (s) { s.xTo(x * s.depth); s.yTo(y * s.depth); });
      });
      hero.addEventListener("pointerleave", function () {
        setters.forEach(function (s) { s.xTo(0); s.yTo(0); });
      });
    }
  }

  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();