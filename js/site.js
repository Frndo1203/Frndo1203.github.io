/* Site behaviour: render from content.js, then add motion when allowed.
   The same copy is already in index.html so the page is readable without JS. */
(function () {
  var D = window.PORTFOLIO, ICONS = window.ICONS;
  var NS = "http://www.w3.org/2000/svg";
  var MOTION = !!(window.matchMedia && !matchMedia("(prefers-reduced-motion: reduce)").matches);
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  };

  /* header nav */
  $("nav").innerHTML = D.nav.map(function (n) {
    return '<a href="' + esc(n.href) + '">' + esc(n.label) + "</a>";
  }).join("");

  /* hero */
  var p = D.person;
  $("hero-copy").innerHTML =
    '<h1 id="hero-title" class="reveal">' + esc(p.name) + "</h1>" +
    '<p class="role reveal">' + esc(p.title) + "</p>" +
    '<p class="tagline reveal">' + esc(p.tagline) + "</p>" +
    '<p class="summary reveal">' + esc(p.summary) + "</p>" +
    '<div class="actions reveal"><a class="btn btn-primary" href="#projects">See projects</a>' +
    '<a class="btn btn-secondary" href="#contact">Get in touch</a>' +
    '<a class="btn btn-ghost" href="' + esc(p.linkedin) + '" rel="me">LinkedIn</a></div>' +
    '<p class="location reveal">' + esc(p.location) + "</p>";

  $("titleblock").innerHTML =
    '<div><dt>Experience</dt><dd>' + esc(p.experienceNote) + '</dd></div>' +
    '<div><dt>Focus</dt><dd>Streaming, lakehouse and AI data engineering</dd></div>' +
    '<div><dt>Platforms</dt><dd>Databricks, Snowflake, Trino, Azure, AWS</dd></div>' +
    '<div><dt>Languages</dt><dd>Python, SQL</dd></div>';

  /* work */
  $("timeline").innerHTML = D.work.map(function (w) {
    var role = esc(w.role) + (w.meta ? ", " + esc(w.meta) : "");
    return '<li class="entry"><div class="dates">' + esc(w.dates) + "</div><div>" +
      "<h3>" + esc(w.company) + "</h3>" +
      '<p class="role">' + role + "</p>" +
      (w.bullets && w.bullets.length
        ? '<ul class="bullets">' + w.bullets.map(function (b) { return "<li>" + esc(b) + "</li>"; }).join("") + "</ul>"
        : '<p class="line">' + esc(w.line) + "</p>") + "</div></li>";
  }).join("");
  $("cv-link").innerHTML = '<a href="' + esc(p.cvLink) + '">Full CV</a>';

  /* diagrams */
  var NW = 136, NH = 56, PAD = 6;
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function clip(from, to, hw, hh, gap) {
    var dx = to.x - from.x, dy = to.y - from.y;
    var t = Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
    var len = Math.sqrt(dx * dx + dy * dy);
    var u = (t * len + (gap || 0)) / len;
    return { x: from.x + dx * u, y: from.y + dy * u };
  }
  function splitRole(r) {
    if (r.length <= 19) return [r];
    var words = r.split(" "), best = [r], bd = 1e9;
    for (var i = 1; i < words.length; i++) {
      var a = words.slice(0, i).join(" "), b = words.slice(i).join(" "), d = Math.abs(a.length - b.length);
      if (d < bd) { bd = d; best = [a, b]; }
    }
    return best;
  }
  function diagram(spec, tall, uid) {
    var GX = tall ? 40 : 24, GY = tall ? 34 : 40;
    var pos = {};
    spec.nodes.forEach(function (n) {
      var col = tall ? n.r : n.c, row = tall ? n.c : n.r;
      pos[n.id] = {
        x: PAD + col * (NW + (tall ? GX : GX)) + NW / 2,
        y: PAD + row * (NH + GY) + NH / 2
      };
    });
    var svg = el("svg", { role: "img", "aria-label": "Architecture diagram" });
    var defs = el("defs", {}, svg);
    ["", "hl"].forEach(function (k) {
      var m = el("marker", { id: uid + "-a" + k, viewBox: "0 0 8 8", refX: "7", refY: "4",
        markerWidth: "7", markerHeight: "7", orient: "auto" }, defs);
      el("path", { d: "M0.5 0.8 L7 4 L0.5 7.2 Z", "class": "d-arrow " + k }, m);
    });
    var minX = 1e9, minY = 1e9, maxX = 0, maxY = 0;
    function bound(x, y) { minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); }
    spec.nodes.forEach(function (n) {
      var c = pos[n.id]; bound(c.x - NW / 2, c.y - NH / 2); bound(c.x + NW / 2, c.y + NH / 2);
    });

    /* edges first so nodes sit on top */
    var edgeG = el("g", {}, svg);
    var routes = [], nodeG = {};
    spec.edges.forEach(function (e) {
      var a = pos[e.from], b = pos[e.to], d, cls = "d-edge" + (e.hl ? " hl" : "");
      if (e.loop) {
        var off = 26;
        var s, m1, m2, t;
        if (!tall) {
          s = { x: a.x, y: a.y + NH / 2 }; m1 = { x: a.x, y: a.y + NH / 2 + off };
          m2 = { x: b.x, y: b.y + NH / 2 + off }; t = { x: b.x, y: b.y + NH / 2 + 2 };
        } else {
          s = { x: a.x + NW / 2, y: a.y }; m1 = { x: a.x + NW / 2 + off, y: a.y };
          m2 = { x: b.x + NW / 2 + off, y: b.y }; t = { x: b.x + NW / 2 + 2, y: b.y };
        }
        d = "M" + s.x + " " + s.y + " L" + m1.x + " " + m1.y + " L" + m2.x + " " + m2.y + " L" + t.x + " " + t.y;
        bound(m1.x, m1.y); bound(m2.x, m2.y);
      } else {
        var p1 = clip(a, b, NW / 2, NH / 2, 0), p2 = clip(b, a, NW / 2, NH / 2, 2);
        d = "M" + p1.x + " " + p1.y + " L" + p2.x + " " + p2.y;
      }
      el("path", { d: d, "class": cls, "marker-end": "url(#" + uid + "-a" + (e.hl ? "hl" : "") + ")" }, edgeG);
      routes.push({ d: d, hl: !!e.hl, to: e.to });
    });

    spec.nodes.forEach(function (n) {
      var c = pos[n.id], g = el("g", { "class": "d-node" + (n.hl ? " hl" : "") }, svg);
      nodeG[n.id] = { g: g, hl: !!n.hl };
      el("rect", { x: c.x - NW / 2, y: c.y - NH / 2, width: NW, height: NH, rx: 2 }, g);
      var tx = c.x - NW / 2 + 10;
      var parts = splitRole(n.role), two = parts.length > 1, ny = two ? c.y - 10 : c.y - 5;
      if (n.icon) {
        var ig = el("g", { transform: "translate(" + tx + " " + (ny - 10) + ") scale(0.6)" }, g);
        el("path", { d: ICONS[n.icon], "class": "d-icon" }, ig);
        tx += 20;
        var nm = el("text", { x: tx, y: ny, "class": "d-name" }, g); nm.textContent = n.label;
      } else {
        var nm2 = el("text", { x: tx, y: ny, "class": "d-name" }, g); nm2.textContent = n.label;
      }
      parts.forEach(function (line, k) {
        var rl = el("text", { x: c.x - NW / 2 + 10, y: (two ? c.y + 8 : c.y + 14) + k * 13, "class": "d-role" }, g);
        rl.textContent = line;
      });
    });

    /* packets travel each edge in flow order; a node lights up when one arrives */
    if (MOTION && routes.length) {
      var SEG = 650, T = routes.length * SEG + 900, EPS = 0.002, arrive = {};
      var pg = el("g", { "aria-hidden": "true" }, svg);
      routes.forEach(function (r, i) {
        var s = i * SEG / T, f = (i + 1) * SEG / T;
        var c = el("circle", { r: r.hl ? "2" : "1.75", opacity: "0", "class": "d-packet" + (r.hl ? " hl" : "") }, pg);
        el("animateMotion", { dur: T + "ms", repeatCount: "indefinite", path: r.d, calcMode: "linear",
          keyPoints: "0;0;1;1", keyTimes: "0;" + s + ";" + f + ";1" }, c);
        el("animate", { attributeName: "opacity", dur: T + "ms", repeatCount: "indefinite", calcMode: "linear",
          values: "0;0;1;1;0;0", keyTimes: "0;" + s + ";" + (s + EPS * 4) + ";" + (f - EPS * 4) + ";" + f + ";1" }, c);
        (arrive[r.to] = arrive[r.to] || []).push(f);
      });
      Object.keys(arrive).forEach(function (id) {
        var n = nodeG[id], base = n.hl ? "#F47A50" : "#2A3D5E", lit = "#EEF1F5";
        var vals = [base], kt = [0], last = 0;
        arrive[id].sort().forEach(function (f) {
          var a = Math.max(f - 0.03, last + EPS), b = Math.min(f + 0.1, 1 - EPS);
          vals.push(base, lit, base); kt.push(a, f, b); last = b;
        });
        vals.push(base); kt.push(1);
        el("animate", { attributeName: "stroke", dur: T + "ms", repeatCount: "indefinite", calcMode: "linear",
          values: vals.join(";"), keyTimes: kt.join(";") }, n.g.firstChild);
      });
      svg.pauseAnimations && svg.pauseAnimations();
    }

    var pad = 6;
    var x0 = Math.min(0, minX - pad), w = maxX + pad - x0, h = maxY + pad;
    svg.setAttribute("viewBox", x0 + " 0 " + w + " " + h);
    svg.setAttribute("width", w); svg.setAttribute("height", h); svg.style.maxWidth = w + "px";
    return svg;
  }

  /* projects */
  var grid = $("grid");
  grid.innerHTML = "";
  D.projects.forEach(function (pr, i) {
    var card = document.createElement("article");
    card.className = "card";
    var links = pr.links.length
      ? pr.links.map(function (l) { return '<a href="' + esc(l.href) + '">' + esc(l.label) + "</a>"; }).join(" ")
      : '<span class="none">' + esc(pr.noLink || "") + "</span>";
    card.innerHTML =
      "<h3>" + esc(pr.name) + "</h3>" +
      '<p class="desc">' + esc(pr.description) + "</p>" +
      '<div class="diagram"></div>' +
      '<p class="stack"><b>Stack</b> ' + esc(pr.stack) + "</p>" +
      '<div class="foot"><p class="status"><span>Status</span> ' + esc(pr.status) + '</p><p class="links">' + links + "</p></div>";
    var holder = card.querySelector(".diagram");
    var w = diagram(pr.diagram, false, "p" + i + "w"), t = diagram(pr.diagram, true, "p" + i + "t");
    w.setAttribute("class", "wide"); t.setAttribute("class", "tall");
    holder.appendChild(w); holder.appendChild(t);
    grid.appendChild(card);
  });
  if (D.nextSlot) {
    var slot = document.createElement("div");
    slot.className = "card slot";
    slot.innerHTML = "<h3>" + esc(D.nextSlot.label) + "</h3><p>" + esc(D.nextSlot.hint) + "</p>";
    grid.appendChild(slot);
  }

  /* earlier work */
  if (D.earlier && D.earlier.length) {
    $("earlier").innerHTML = '<h3 class="earlier-title">Earlier work</h3><div class="earlier-groups">' +
      D.earlier.map(function (g) {
        return '<div class="earlier-group"><h4>' + esc(g.group) + '</h4><ul>' +
          g.repos.map(function (r) {
            return '<li><a href="https://github.com/Frndo1203/' + esc(r.name) + '"><span class="repo">' + esc(r.name) + '</span></a>' +
              '<span class="yr">' + esc(r.year) + '</span><p>' + esc(r.line) + '</p></li>';
          }).join("") + "</ul></div>";
      }).join("") + "</div>";
  }

  /* about */
  var A = D.about;
  $("about-body").innerHTML =
    '<div class="left"><p>' + esc(A.paragraph) + "</p></div>" +
    '<div class="right"><dl class="facts">' +
    "<div><dt>Experience</dt><dd>" + esc(A.experience) + "</dd></div>" +
    "<div><dt>Education</dt><dd>" + esc(A.education) + "</dd></div>" +
    "<div><dt>Certifications</dt>" + A.certifications.map(function (c) { return "<dd>" + esc(c) + "</dd>"; }).join("") + "</div>" +
    "<div><dt>Skills</dt><dd><ul class=\"skills\">" + A.skills.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul></dd></div>" +
    "</dl></div>";

  /* contact + footer */
  var C = D.contact;
  $("invite").textContent = C.line;
  $("contact-links").innerHTML = C.links.map(function (l) {
    return '<li><span class="k">' + esc(l.label) + '</span><a href="' + esc(l.href) + '">' + esc(l.text) + "</a></li>";
  }).join("");
  $("footer").innerHTML =
    '<img src="assets/svg/monograma-cor-escuro.svg" alt="">' +
    '<span class="name">' + esc(p.name) + '</span>' +
    '<span class="foot-links"><a href="' + esc(p.linkedin) + '" rel="me">LinkedIn</a><a href="https://github.com/Frndo1203" rel="me">GitHub</a></span>' +
    '<span class="year">' + esc(C.year) + "</span>";


  /* mobile menu */
  var header = document.querySelector(".site-header");
  var menuBtn = document.querySelector(".menu-btn");
  if (header && menuBtn) {
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-controls", "nav");
    function setOpen(open) {
      var was = header.classList.contains("is-open");
      header.classList.toggle("is-open", open);
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      if (open) {
        var first = $("nav").querySelector("a");
        if (first) first.focus();
      } else if (was) {
        menuBtn.focus();
      }
    }
    menuBtn.addEventListener("click", function () {
      setOpen(!header.classList.contains("is-open"));
    });
    $("nav").addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        header.classList.remove("is-open");
        menuBtn.setAttribute("aria-expanded", "false");
        menuBtn.setAttribute("aria-label", "Open menu");
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && header.classList.contains("is-open")) setOpen(false);
    });
  }

  /* motion: classes that hide things are only added here, when motion is allowed */
  if (!MOTION || !("IntersectionObserver" in window)) return;
  var rv = document.querySelectorAll(
    ".section h2, .entry, .cv-link, .card, .earlier-title, .earlier-group, .earlier-group li, " +
    ".about .left, .about .right, .invite, .links-list li");
  Array.prototype.forEach.call(rv, function (n) { n.classList.add("rv"); });
  var io = new IntersectionObserver(function (list) {
    var seen = [];
    list.filter(function (x) { return x.isIntersecting; }).forEach(function (x) {
      var par = x.target.parentNode, k = seen.indexOf(par);
      if (k < 0) { seen.push(par); k = seen.length - 1; par.__n = 0; }
      x.target.style.setProperty("--rd", Math.min(par.__n++ * 70, 420) + "ms");
      x.target.classList.add("in");
      io.unobserve(x.target);
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  Array.prototype.forEach.call(rv, function (n) { io.observe(n); });

  /* timeline: line follows scroll, markers fill when it arrives */
  var tl = $("timeline"), entries = tl.querySelectorAll(".entry"), tick = false;
  tl.classList.add("tl-anim");
  function drawTimeline() {
    tick = false;
    var r = tl.getBoundingClientRect(), vh = window.innerHeight, len = r.height - 24;
    var tip = vh * 0.7 - r.top - 12;
    tl.style.setProperty("--p", Math.max(0, Math.min(1, tip / len)).toFixed(4));
    Array.prototype.forEach.call(entries, function (e) {
      e.classList.toggle("on", e.getBoundingClientRect().top - r.top + 8 <= tip + 12);
    });
  }
  function onScroll() { if (!tick) { tick = true; requestAnimationFrame(drawTimeline); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  drawTimeline();

  /* diagrams run only while their card is on screen */
  var dio = new IntersectionObserver(function (list) {
    list.forEach(function (x) {
      var on = x.isIntersecting;
      x.target.classList.toggle("live", on);
      Array.prototype.forEach.call(x.target.querySelectorAll(".diagram svg"), function (s) {
        if (!s.pauseAnimations) return;
        if (on && s.getClientRects().length) s.unpauseAnimations(); else s.pauseAnimations();
      });
    });
  }, { threshold: 0.25 });
  Array.prototype.forEach.call(document.querySelectorAll(".card:not(.slot)"), function (c) { dio.observe(c); });
})();
