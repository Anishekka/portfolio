/* =========================================================
   Anish Raj Ekka — portfolio interactions
   - scroll-triggered reveals and journey progress
   - lightweight canvas 3D product ecosystem (no libraries)
   ========================================================= */

(function () {
  "use strict";

  var $$ = function (selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  };

  var clamp = function (value, min, max) {
    return Math.min(max, Math.max(min, value));
  };

  var pad = function (number) {
    return number < 10 ? "0" + number : String(number);
  };

  /* ---------------------------------------------------------
     Footer year
     --------------------------------------------------------- */

  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------------------------------------------------------
     Reveal-on-scroll
     --------------------------------------------------------- */

  function initReveals() {
    var elements = $$(".reveal");
    if (!elements.length) return;

    if (!("IntersectionObserver" in window)) {
      elements.forEach(function (el) {
        el.classList.add("is-visible");
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -7% 0px", threshold: 0.08 }
    );

    elements.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* ---------------------------------------------------------
     Persistent 10-stage journey progress
     --------------------------------------------------------- */

  function initJourney() {
    var track = document.getElementById("journey-track");
    if (!track) return;

    var stages = $$(".stage", track);
    if (!stages.length) return;

    var railItems = $$("[data-rail]");
    var line = track.querySelector(".journey-line");
    var lineFill = document.getElementById("journey-line-fill");
    var mobileFill = document.getElementById("mobile-progress-fill");
    var mobileLabel = document.getElementById("mobile-stage-label");
    var mobileCount = document.getElementById("mobile-stage-count");
    var railPercent = document.getElementById("rail-percent");

    var ticking = false;

    function update() {
      ticking = false;

      var anchor = window.innerHeight * (window.innerWidth <= 1080 ? 0.34 : 0.42);
      var currentIndex = 0;
      var allComplete = true;

      stages.forEach(function (stage, index) {
        var rect = stage.getBoundingClientRect();
        var complete = rect.bottom < anchor;
        var current = !complete && rect.top <= anchor;

        stage.classList.toggle("is-complete", complete);
        stage.classList.toggle("is-current", current);

        if (current) currentIndex = index;
        if (!complete) allComplete = false;
      });

      if (allComplete) currentIndex = stages.length - 1;

      // Continuous progress along the visible journey line.
      var lineTop = 0;
      var lineHeight = 0;
      if (line) {
        var trackRect = track.getBoundingClientRect();
        lineTop = trackRect.top + parseFloat(window.getComputedStyle(line).top || 0);
        lineHeight = line.offsetHeight;
      }

      var progress = lineHeight > 0 ? (anchor - lineTop) / lineHeight : 0;
      progress = clamp(progress, 0, 1);
      var percentText = (progress * 100).toFixed(2) + "%";

      if (lineFill) lineFill.style.height = percentText;
      if (mobileFill) mobileFill.style.width = percentText;
      if (railPercent) railPercent.textContent = Math.round(progress * 100) + "%";

      railItems.forEach(function (item, index) {
        item.classList.toggle("is-complete", index < currentIndex);
        item.classList.toggle("is-current", index === currentIndex);
      });

      if (mobileLabel) {
        mobileLabel.textContent =
          "Stage " + pad(currentIndex + 1) + " · " + (stages[currentIndex].dataset.title || "Journey");
      }
      if (mobileCount) {
        mobileCount.textContent = pad(currentIndex + 1) + " / " + pad(stages.length);
      }
    }

    function requestUpdate() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }

    window.addEventListener("scroll", requestUpdate, { passive: true });
    window.addEventListener("resize", requestUpdate);
    window.addEventListener("load", requestUpdate);
    update();
  }

  /* ---------------------------------------------------------
     Product ecosystem visual (Canvas 2D, dependency-free)
     --------------------------------------------------------- */

  function initEcosystem() {
    var canvas = document.getElementById("ecosystem-canvas");
    if (!canvas) return;

    var ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    var host = canvas.parentElement;
    var reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    var mobileQuery = window.matchMedia("(max-width: 700px)");

    var reduced = reducedQuery.matches;
    var mobile = mobileQuery.matches;
    var destroyed = false;

    var width = 0;
    var height = 0;
    var dpr = 1;
    var rafId = null;
    var lastFrame = 0;
    var running = false;
    var visible = true;
    var startTime = performance.now();
    var floatY = 0;

    var listeners = [];
    var resizeObserver = null;
    var intersectionObserver = null;
    var touchTimer = null;

    var pointer = { x: 0, y: 0, targetX: 0, targetY: 0, sx: -999, sy: -999, inside: false };
    var hoveredIndex = -1;
    var focusIndex = -1;
    var touchIndex = -1;
    var lastScene = null;

    var CYAN = [93, 224, 246];
    var BLUE = [106, 151, 255];
    var VIOLET = [169, 139, 255];
    var WHITE = [226, 248, 255];
    var TAU = Math.PI * 2;

    var nodes = [
      { label: "Users", note: "People & needs", x: -1.62, y: -0.68, z: 0.4, phase: 0.2 },
      { label: "Research", note: "Evidence & insight", x: -1.1, y: 0.96, z: -0.34, phase: 1.2 },
      { label: "Strategy", note: "Direction & trade-offs", x: 0.02, y: 1.54, z: 0.26, phase: 2.1 },
      { label: "Design", note: "Flows & interfaces", x: 1.16, y: 0.88, z: -0.22, phase: 3.0 },
      { label: "Development", note: "Build & handoff", x: 1.6, y: -0.66, z: 0.36, phase: 4.0 },
      { label: "Analytics", note: "Signals & learning", x: 0.04, y: -1.54, z: -0.3, phase: 5.1 }
    ].map(function (node, index) {
      node.index = index;
      node.energy = 0.18;
      node.screen = { x: 0, y: 0, r: 12 };
      return node;
    });

    var connections = [];
    nodes.forEach(function (node, index) {
      connections.push({
        type: "core",
        a: -1,
        b: index,
        offset: index * 0.13,
        speed: 0.00016 + index * 0.000008
      });
    });
    [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 2], [3, 5]].forEach(function (pair, index) {
      connections.push({
        type: "link",
        a: pair[0],
        b: pair[1],
        offset: 0.31 + index * 0.09,
        speed: 0.00009 + index * 0.000004
      });
    });

    var stars = [];
    for (var s = 0; s < 92; s += 1) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        size: 0.35 + Math.random() * 1.05,
        drift: 0.000003 + Math.random() * 0.000009,
        phase: Math.random() * TAU,
        twinkle: 0.0007 + Math.random() * 0.0016
      });
    }

    var coreParticles = [];
    for (var cp = 0; cp < 34; cp += 1) {
      coreParticles.push({
        x: (Math.random() - 0.5) * 1.3,
        y: (Math.random() - 0.5) * 1.3,
        z: (Math.random() - 0.5) * 1.3,
        vx: (Math.random() - 0.5) * 0.00007,
        vy: (Math.random() - 0.5) * 0.00007,
        vz: (Math.random() - 0.5) * 0.00007,
        size: 0.7 + Math.random() * 1.1,
        phase: Math.random() * TAU
      });
    }

    function clampValue(value, min, max) {
      return Math.min(max, Math.max(min, value));
    }

    function rgba(color, alpha) {
      return "rgba(" + color[0] + "," + color[1] + "," + color[2] + "," + clampValue(alpha, 0, 1).toFixed(3) + ")";
    }

    function lerp(a, b, t) {
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t };
    }

    function normalize(v) {
      var length = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]) || 1;
      return { x: v[0] / length, y: v[1] / length, z: v[2] / length };
    }

    function edgeKey(a, b) {
      return a < b ? a + "-" + b : b + "-" + a;
    }

    function buildPolyhedron(rawVertices, radius) {
      var vertices = rawVertices.map(normalize).map(function (v) {
        return { x: v.x * radius, y: v.y * radius, z: v.z * radius };
      });

      var distances = [];
      var edges = [];
      var edgeSet = {};
      var minDistance = Infinity;

      for (var i = 0; i < vertices.length; i += 1) {
        distances[i] = [];
        for (var j = i + 1; j < vertices.length; j += 1) {
          var dx = vertices[i].x - vertices[j].x;
          var dy = vertices[i].y - vertices[j].y;
          var dz = vertices[i].z - vertices[j].z;
          var distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
          distances[i][j] = distance;
          if (distance < minDistance) minDistance = distance;
        }
      }

      for (var a = 0; a < vertices.length; a += 1) {
        for (var b = a + 1; b < vertices.length; b += 1) {
          if (distances[a][b] < minDistance * 1.04) {
            edges.push([a, b]);
            edgeSet[edgeKey(a, b)] = true;
          }
        }
      }

      var faces = [];
      for (var x = 0; x < vertices.length; x += 1) {
        for (var y = x + 1; y < vertices.length; y += 1) {
          for (var z = y + 1; z < vertices.length; z += 1) {
            if (edgeSet[edgeKey(x, y)] && edgeSet[edgeKey(y, z)] && edgeSet[edgeKey(x, z)]) {
              faces.push([x, y, z]);
            }
          }
        }
      }

      return { vertices: vertices, edges: edges, faces: faces, radius: radius };
    }

    function buildIcosahedron(radius) {
      var t = (1 + Math.sqrt(5)) / 2;
      return buildPolyhedron(
        [
          [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
          [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
          [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]
        ],
        radius
      );
    }

    function buildOctahedron(radius) {
      return buildPolyhedron(
        [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
        radius
      );
    }

    var coreLayers = [
      {
        shape: buildIcosahedron(0.96),
        color: CYAN,
        alpha: 1,
        spinY: 1,
        spinX: 0.72,
        spinZ: 0.4,
        speedY: 0.000018,
        speedX: 0.000011,
        speedZ: 0.000006
      },
      {
        shape: buildOctahedron(0.68),
        color: BLUE,
        alpha: 0.78,
        spinY: -1.35,
        spinX: 1.1,
        spinZ: -0.55,
        speedY: -0.000026,
        speedX: 0.000019,
        speedZ: -0.000009
      },
      {
        shape: buildIcosahedron(0.42),
        color: VIOLET,
        alpha: 0.58,
        spinY: 1.8,
        spinX: -1.4,
        spinZ: 0.8,
        speedY: 0.000035,
        speedX: -0.000024,
        speedZ: 0.000013
      }
    ];

    function on(target, type, handler, options) {
      target.addEventListener(type, handler, options);
      listeners.push({ target: target, type: type, handler: handler, options: options });
    }

    function watchMedia(mediaQuery) {
      if (mediaQuery.addEventListener) {
        on(mediaQuery, "change", syncPreferences);
      } else if (mediaQuery.addListener) {
        mediaQuery.addListener(syncPreferences);
        listeners.push({ target: mediaQuery, type: "change", handler: syncPreferences, legacy: true });
      }
    }

    function removeListeners() {
      listeners.forEach(function (listener) {
        if (listener.legacy) {
          listener.target.removeListener(listener.type, listener.handler);
        } else {
          listener.target.removeEventListener(listener.type, listener.handler, listener.options);
        }
      });
      listeners = [];
    }

    function rotate(point, angleY, angleX, angleZ) {
      var cosY = Math.cos(angleY);
      var sinY = Math.sin(angleY);
      var x = point.x * cosY - point.z * sinY;
      var z = point.x * sinY + point.z * cosY;

      var cosX = Math.cos(angleX);
      var sinX = Math.sin(angleX);
      var y = point.y * cosX - z * sinX;
      z = point.y * sinX + z * cosX;

      var cosZ = Math.cos(angleZ);
      var sinZ = Math.sin(angleZ);
      var rotatedX = x * cosZ - y * sinZ;
      var rotatedY = x * sinZ + y * cosZ;

      return { x: rotatedX, y: rotatedY, z: z };
    }

    function project(point) {
      var scale = Math.min(width, height) * (mobile ? 0.262 : 0.292);
      var camera = 4.55;
      var factor = camera / (camera - point.z);
      return {
        x: width / 2 + point.x * scale * factor + pointer.x * 7,
        y: height / 2 + point.y * scale * factor + pointer.y * 5 + floatY,
        z: point.z
      };
    }

    function roundRect(x, y, w, h, radius) {
      var r = Math.min(radius, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    }

    function trackedWidth(text, spacing) {
      var total = 0;
      for (var i = 0; i < text.length; i += 1) total += ctx.measureText(text.charAt(i)).width;
      return total + spacing * Math.max(0, text.length - 1);
    }

    function trackedText(text, x, y, spacing) {
      var cursor = x;
      for (var i = 0; i < text.length; i += 1) {
        var character = text.charAt(i);
        ctx.fillText(character, cursor, y);
        cursor += ctx.measureText(character).width + spacing;
      }
    }

    function drawGlow(x, y, radius, color, alpha) {
      if (radius <= 0) return;
      var gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, rgba(color, alpha));
      gradient.addColorStop(0.42, rgba(color, alpha * 0.42));
      gradient.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = gradient;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    function drawGlowDot(x, y, radius, color, alpha) {
      drawGlow(x, y, radius, color, alpha);
      ctx.beginPath();
      ctx.fillStyle = rgba(WHITE, clampValue(alpha + 0.2, 0, 1));
      ctx.arc(x, y, 1.15, 0, TAU);
      ctx.fill();
    }

    function drawAtmosphere(time, intro) {
      var driftX = reduced ? 0 : Math.sin(time * 0.00008) * width * 0.05;
      var driftY = reduced ? 0 : Math.cos(time * 0.00007) * height * 0.04;
      var field = ctx.createRadialGradient(
        width / 2 + driftX,
        height * 0.46 + driftY,
        12,
        width / 2 + driftX,
        height * 0.46 + driftY,
        Math.max(width, height) * 0.62
      );
      field.addColorStop(0, "rgba(93,224,246,0.075)");
      field.addColorStop(0.34, "rgba(106,151,255,0.045)");
      field.addColorStop(0.68, "rgba(169,139,255,0.032)");
      field.addColorStop(1, "rgba(6,10,24,0)");
      ctx.fillStyle = field;
      ctx.fillRect(0, 0, width, height);

      var starCount = mobile ? 30 : 86;
      for (var i = 0; i < starCount; i += 1) {
        var star = stars[i];
        var x = ((star.x + (reduced ? 0 : time * star.drift)) % 1) * width;
        var y = star.y * height;
        var twinkle = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(time * star.twinkle + star.phase);
        ctx.beginPath();
        ctx.fillStyle = "rgba(178,214,255," + (0.08 + twinkle * 0.28).toFixed(3) + ")";
        ctx.arc(x, y, star.size * (0.75 + twinkle * 0.35), 0, TAU);
        ctx.fill();
      }

      if (reduced) return;

      var scan = ((time * 0.000055 + intro * 0.08) % 1) * (width + 260) - 130;
      var band = ctx.createLinearGradient(scan - 90, 0, scan + 90, 0);
      band.addColorStop(0, "rgba(93,224,246,0)");
      band.addColorStop(0.46, "rgba(93,224,246,0.028)");
      band.addColorStop(0.5, "rgba(200,240,255,0.05)");
      band.addColorStop(0.54, "rgba(169,139,255,0.024)");
      band.addColorStop(1, "rgba(169,139,255,0)");
      ctx.fillStyle = band;
      ctx.fillRect(scan - 90, 0, 180, height);

      ctx.beginPath();
      ctx.strokeStyle = "rgba(150,220,255,0.045)";
      ctx.lineWidth = 0.7;
      ctx.moveTo(scan, 0);
      ctx.lineTo(scan, height);
      ctx.stroke();
    }

    function drawSpatialGrid(angleY, angleX, angleZ) {
      ctx.save();
      ctx.lineWidth = 0.6;
      ctx.strokeStyle = "rgba(132,163,255,0.045)";
      var planeY = 1.02;
      var extent = 2.5;
      var step = 0.62;

      for (var i = -4; i <= 4; i += 1) {
        var lineA = rotate({ x: i * step, y: planeY, z: -extent }, angleY * 0.42, angleX * 0.28, angleZ * 0.2);
        var lineB = rotate({ x: i * step, y: planeY, z: extent }, angleY * 0.42, angleX * 0.28, angleZ * 0.2);
        var a = project(lineA);
        var b = project(lineB);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        var lineC = rotate({ x: -extent, y: planeY, z: i * step }, angleY * 0.42, angleX * 0.28, angleZ * 0.2);
        var lineD = rotate({ x: extent, y: planeY, z: i * step }, angleY * 0.42, angleX * 0.28, angleZ * 0.2);
        var c = project(lineC);
        var d = project(lineD);
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    function computeScene(time, activeIndex) {
      var angleY = (reduced ? 0.32 : time * 0.00007) + pointer.x * 0.5;
      var angleX = (reduced ? -0.1 : Math.sin(time * 0.00013) * 0.12) + pointer.y * 0.32;
      var angleZ = reduced ? 0.06 : time * 0.000026;

      var layers = coreLayers.map(function (layer) {
        var ry = angleY * layer.spinY + (reduced ? 0 : time * layer.speedY);
        var rx = angleX * layer.spinX + (reduced ? 0 : time * layer.speedX);
        var rz = angleZ * layer.spinZ + (reduced ? 0 : time * layer.speedZ);
        var rotated = layer.shape.vertices.map(function (vertex) {
          return rotate(vertex, ry, rx, rz);
        });
        return {
          layer: layer,
          rotated: rotated,
          projected: rotated.map(project)
        };
      });

      var sceneNodes = nodes.map(function (node) {
        var drift = reduced ? 0 : Math.sin(time * 0.00058 + node.phase) * 0.035;
        var rotated = rotate(
          { x: node.x, y: node.y + drift, z: node.z + Math.cos(time * 0.00049 + node.phase) * 0.018 },
          angleY * 0.78,
          angleX * 0.72,
          angleZ * 0.34
        );
        var point = project(rotated);
        var target = activeIndex === node.index ? 1 : 0.16;
        if (!reduced) target += 0.055 * (0.5 + 0.5 * Math.sin(time * 0.0011 + node.phase));
        node.energy += (target - node.energy) * (reduced ? 1 : 0.085);
        node.screen.x = point.x;
        node.screen.y = point.y;
        node.screen.r = (mobile ? 16 : 19) + node.energy * 4;

        return {
          node: node,
          point: point,
          depth: clampValue((rotated.z + 1.8) / 3.6, 0, 1)
        };
      });

      return {
        center: project({ x: 0, y: 0, z: 0 }),
        layers: layers,
        nodes: sceneNodes,
        angles: { y: angleY, x: angleX, z: angleZ }
      };
    }

    function drawConnections(scene, time, intro, activeIndex) {
      connections.forEach(function (connection, index) {
        var a = connection.type === "core" ? scene.center : scene.nodes[connection.a].point;
        var b = scene.nodes[connection.b].point;
        var energyA = connection.type === "core" ? 0.24 : scene.nodes[connection.a].node.energy;
        var energyB = scene.nodes[connection.b].node.energy;
        var boosted =
          activeIndex >= 0 &&
          (connection.type === "core"
            ? connection.b === activeIndex
            : connection.a === activeIndex || connection.b === activeIndex);
        var depth = clampValue(((a.z + b.z) / 2 + 1.8) / 3.6, 0, 1);
        var drawT = reduced ? 1 : clampValue(intro * 1.38 - index * 0.045, 0, 1);
        if (drawT <= 0) return;

        var end = lerp(a, b, drawT);
        var alpha = 0.1 + depth * 0.22 + Math.max(energyA, energyB) * 0.2 + (boosted ? 0.3 : 0);
        var gradient = ctx.createLinearGradient(a.x, a.y, end.x, end.y);
        gradient.addColorStop(0, rgba(CYAN, alpha * 0.42));
        gradient.addColorStop(0.52, rgba(BLUE, alpha));
        gradient.addColorStop(1, rgba(VIOLET, alpha * 0.72));

        ctx.strokeStyle = gradient;
        ctx.lineWidth = (connection.type === "core" ? 0.95 : 0.7) + depth * 0.5 + (boosted ? 0.55 : 0);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();

        if (reduced || drawT < 1) return;

        var t = (time * connection.speed + connection.offset) % 1;
        var head = lerp(a, b, t);
        var tail = lerp(a, b, Math.max(0, t - 0.075));

        ctx.strokeStyle = rgba(WHITE, 0.2 + depth * 0.18 + (boosted ? 0.42 : 0));
        ctx.lineWidth = 1 + (boosted ? 0.8 : 0);
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(head.x, head.y);
        ctx.stroke();

        drawGlowDot(head.x, head.y, 7 + (boosted ? 6 : 0), boosted ? CYAN : BLUE, 0.42 + (boosted ? 0.4 : 0));
      });
    }

    function drawCore(scene, time) {
      var center = scene.center;
      var pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(time * 0.0008);
      var glowRadius = Math.min(width, height) * (0.22 + pulse * 0.025);
      var glow = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, glowRadius);
      glow.addColorStop(0, "rgba(93,224,246," + (0.14 + pulse * 0.07).toFixed(3) + ")");
      glow.addColorStop(0.38, "rgba(106,151,255,0.07)");
      glow.addColorStop(0.7, "rgba(169,139,255,0.035)");
      glow.addColorStop(1, "rgba(106,151,255,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(center.x - glowRadius, center.y - glowRadius, glowRadius * 2, glowRadius * 2);

      scene.layers.forEach(function (entry) {
        var layer = entry.layer;
        var faces = layer.shape.faces
          .map(function (face) {
            return {
              face: face,
              z: (entry.rotated[face[0]].z + entry.rotated[face[1]].z + entry.rotated[face[2]].z) / 3
            };
          })
          .sort(function (a, b) {
            return a.z - b.z;
          });

        faces.forEach(function (item) {
          var depth = clampValue((item.z + 1) / 2, 0, 1);
          var a = entry.projected[item.face[0]];
          var b = entry.projected[item.face[1]];
          var c = entry.projected[item.face[2]];
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.lineTo(c.x, c.y);
          ctx.closePath();
          ctx.fillStyle = rgba(layer.color, (0.012 + depth * 0.03) * layer.alpha);
          ctx.fill();
        });

        var edges = layer.shape.edges
          .map(function (edge) {
            return {
              edge: edge,
              z: (entry.rotated[edge[0]].z + entry.rotated[edge[1]].z) / 2
            };
          })
          .sort(function (a, b) {
            return a.z - b.z;
          });

        edges.forEach(function (item) {
          var depth = clampValue((item.z + 1) / 2, 0, 1);
          var a = entry.projected[item.edge[0]];
          var b = entry.projected[item.edge[1]];
          var gradient = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
          gradient.addColorStop(0, rgba(CYAN, (0.16 + depth * 0.3) * layer.alpha));
          gradient.addColorStop(0.55, rgba(layer.color, (0.2 + depth * 0.38) * layer.alpha));
          gradient.addColorStop(1, rgba(VIOLET, (0.12 + depth * 0.26) * layer.alpha));
          ctx.strokeStyle = gradient;
          ctx.lineWidth = (0.7 + depth * 0.75) * (0.7 + layer.alpha * 0.3);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        });

        entry.rotated.forEach(function (vertex, index) {
          var depth = clampValue((vertex.z + 1) / 2, 0, 1);
          var point = entry.projected[index];
          ctx.beginPath();
          ctx.fillStyle = rgba(WHITE, (0.32 + depth * 0.5) * layer.alpha);
          ctx.arc(point.x, point.y, 0.9 + depth * 1.15, 0, TAU);
          ctx.fill();
        });
      });

      drawGlowDot(center.x, center.y, 18 + pulse * 5, CYAN, 0.35 + pulse * 0.2);

      ctx.beginPath();
      ctx.strokeStyle = rgba(CYAN, 0.28 + pulse * 0.12);
      ctx.lineWidth = 0.9;
      ctx.arc(center.x, center.y, 8 + pulse * 2, 0, TAU);
      ctx.stroke();
    }

    function drawCoreParticles(scene, time, delta) {
      var angles = scene.angles;
      var count = mobile ? 14 : 30;
      for (var i = 0; i < count; i += 1) {
        var particle = coreParticles[i];
        if (!reduced) {
          particle.x += particle.vx * delta;
          particle.y += particle.vy * delta;
          particle.z += particle.vz * delta;
          var radius = Math.sqrt(particle.x * particle.x + particle.y * particle.y + particle.z * particle.z);
          if (radius > 0.78) {
            particle.x *= 0.78 / radius;
            particle.y *= 0.78 / radius;
            particle.z *= 0.78 / radius;
            particle.vx *= -1;
            particle.vy *= -1;
            particle.vz *= -1;
          }
        }

        var rotated = rotate(particle, angles.y * 1.15, angles.x * 1.05, angles.z * 0.7);
        var point = project(rotated);
        var shimmer = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(time * 0.0018 + particle.phase);
        drawGlowDot(point.x, point.y, 5 + shimmer * 4, shimmer > 0.72 ? CYAN : BLUE, 0.28 + shimmer * 0.28);
      }
    }

    function drawNodes(scene, time) {
      var sorted = scene.nodes.slice().sort(function (a, b) {
        return a.depth - b.depth;
      });

      sorted.forEach(function (entry) {
        var node = entry.node;
        var point = entry.point;
        var energy = node.energy;
        var pulse = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(time * 0.0015 + node.phase);
        var radius = (mobile ? 5.2 : 6.2) + entry.depth * 2.1 + energy * 2.2;

        drawGlow(point.x, point.y, 26 + energy * 22 + pulse * 3, energy > 0.6 ? CYAN : BLUE, 0.16 + energy * 0.3 + entry.depth * 0.07);

        for (var ring = 0; ring < 2; ring += 1) {
          var ringRadius = radius + 5 + ring * 7 + pulse * 3;
          ctx.beginPath();
          ctx.strokeStyle = rgba(CYAN, (0.17 + energy * 0.28) * (1 - ring * 0.38));
          ctx.lineWidth = 0.75;
          ctx.arc(point.x, point.y, ringRadius, 0, TAU);
          ctx.stroke();
        }

        var body = ctx.createRadialGradient(point.x - radius * 0.3, point.y - radius * 0.3, 1, point.x, point.y, radius);
        body.addColorStop(0, rgba(WHITE, 0.34));
        body.addColorStop(0.42, "rgba(14,26,56,0.94)");
        body.addColorStop(1, "rgba(5,11,27,0.98)");
        ctx.beginPath();
        ctx.fillStyle = body;
        ctx.arc(point.x, point.y, radius, 0, TAU);
        ctx.fill();

        ctx.strokeStyle = rgba(CYAN, 0.48 + energy * 0.42 + entry.depth * 0.08);
        ctx.lineWidth = 1 + energy * 0.6;
        ctx.stroke();

        ctx.beginPath();
        ctx.fillStyle = rgba(WHITE, 0.72 + energy * 0.28);
        ctx.arc(point.x, point.y, 1.55 + energy * 0.7, 0, TAU);
        ctx.fill();

        var orbitAngle = reduced ? node.phase : time * 0.001 + node.phase;
        ctx.beginPath();
        ctx.fillStyle = rgba(VIOLET, 0.5 + energy * 0.4);
        ctx.arc(point.x + Math.cos(orbitAngle) * (radius + 5), point.y + Math.sin(orbitAngle) * (radius + 5), 1.2, 0, TAU);
        ctx.fill();

        ctx.font = '600 ' + (mobile ? 9 : 10) + 'px "JetBrains Mono", Consolas, monospace';
        ctx.textBaseline = "middle";
        var label = node.label.toUpperCase();
        var spacing = mobile ? 0.75 : 1.15;
        var textWidth = trackedWidth(label, spacing);
        var side = point.x > width * 0.6 ? -1 : 1;
        var labelX = side === 1 ? point.x + radius + 12 : point.x - radius - 12 - textWidth;
        labelX = clampValue(labelX, 10, Math.max(10, width - textWidth - 20));
        var labelY = clampValue(point.y - 10, 14, height - (mobile ? 46 : 38));

        ctx.save();
        if (energy > 0.6) {
          ctx.shadowColor = rgba(CYAN, 0.5);
          ctx.shadowBlur = 14;
        }
        roundRect(labelX - 8, labelY - 10, textWidth + 16, 21, 7);
        ctx.fillStyle = "rgba(5,10,24," + (0.76 + energy * 0.12).toFixed(3) + ")";
        ctx.fill();
        ctx.strokeStyle = rgba(CYAN, 0.18 + energy * 0.34);
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = rgba(WHITE, 0.72 + energy * 0.26);
        trackedText(label, labelX, labelY + 1, spacing);
      });
    }

    function drawTooltip(scene, activeIndex) {
      if (activeIndex < 0 || !scene || !scene.nodes[activeIndex]) return;

      var entry = scene.nodes[activeIndex];
      var node = entry.node;
      var point = entry.point;
      var boxWidth = mobile ? 154 : 184;
      var boxHeight = 62;
      var x = point.x + 24;
      if (x + boxWidth > width - 12) x = point.x - 24 - boxWidth;
      x = clampValue(x, 12, Math.max(12, width - boxWidth - 12));
      var y = clampValue(point.y - boxHeight - 16, 12, Math.max(12, height - boxHeight - 12));

      var connectorX = clampValue(point.x, x + 10, x + boxWidth - 10);
      var connectorY = clampValue(point.y, y + 10, y + boxHeight - 10);
      ctx.beginPath();
      ctx.strokeStyle = rgba(CYAN, 0.26);
      ctx.lineWidth = 0.8;
      ctx.moveTo(point.x, point.y);
      ctx.lineTo(connectorX, connectorY);
      ctx.stroke();

      ctx.save();
      ctx.shadowColor = "rgba(5,205,240,0.28)";
      ctx.shadowBlur = 22;
      roundRect(x, y, boxWidth, boxHeight, 13);
      ctx.fillStyle = "rgba(6,12,29,0.91)";
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      roundRect(x, y, boxWidth, boxHeight, 13);
      ctx.strokeStyle = "rgba(93,224,246,0.34)";
      ctx.lineWidth = 1;
      ctx.stroke();

      var accent = ctx.createLinearGradient(x + 14, y + 14, x + boxWidth - 14, y + 14);
      accent.addColorStop(0, "rgba(93,224,246,0.85)");
      accent.addColorStop(1, "rgba(169,139,255,0.35)");
      ctx.strokeStyle = accent;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + 14, y + 13);
      ctx.lineTo(x + boxWidth - 14, y + 13);
      ctx.stroke();

      ctx.textBaseline = "middle";
      ctx.font = '600 ' + (mobile ? 9 : 10) + 'px "JetBrains Mono", Consolas, monospace';
      ctx.fillStyle = rgba(CYAN, 0.95);
      trackedText(node.label.toUpperCase(), x + 14, y + 28, mobile ? 0.8 : 1.2);

      ctx.font = '500 ' + (mobile ? 10 : 11) + 'px "Inter", "Segoe UI", sans-serif';
      ctx.fillStyle = "rgba(214,228,250,0.86)";
      ctx.fillText(node.note, x + 14, y + 46);
    }

    function render(now) {
      if (!width || !height || destroyed) return;

      var delta = reduced ? 0 : Math.min(48, now - lastFrame || 16);
      lastFrame = now;

      pointer.x += (pointer.targetX - pointer.x) * (reduced ? 1 : 0.055);
      pointer.y += (pointer.targetY - pointer.y) * (reduced ? 1 : 0.055);
      floatY = reduced ? 0 : Math.sin(now * 0.00034) * 3;

      var time = reduced ? 2600 : now;
      var intro = reduced ? 1 : clampValue((now - startTime) / 2400, 0, 1);
      var activeIndex = touchIndex >= 0 ? touchIndex : focusIndex >= 0 ? focusIndex : hoveredIndex;

      ctx.clearRect(0, 0, width, height);
      drawAtmosphere(time, intro);

      var scene = computeScene(time, activeIndex);
      lastScene = scene;

      drawSpatialGrid(scene.angles.y, scene.angles.x, scene.angles.z);
      drawConnections(scene, time, intro, activeIndex);
      drawCore(scene, time);
      drawCoreParticles(scene, time, delta);
      drawNodes(scene, time);
      drawTooltip(scene, activeIndex);
    }

    function loop(now) {
      if (!running || destroyed) return;
      if (now - lastFrame >= (mobile ? 32 : 16)) render(now);
      rafId = window.requestAnimationFrame(loop);
    }

    function start() {
      if (running || reduced || !visible || document.hidden || destroyed) return;
      running = true;
      lastFrame = 0;
      rafId = window.requestAnimationFrame(loop);
    }

    function stop() {
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = null;
    }

    function resize() {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      width = rect.width;
      height = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      render(performance.now());
    }

    function findNodeAt(sx, sy) {
      var best = -1;
      var bestDistance = Infinity;
      nodes.forEach(function (node) {
        var dx = sx - node.screen.x;
        var dy = sy - node.screen.y;
        var distance = Math.sqrt(dx * dx + dy * dy);
        if (distance <= node.screen.r && distance < bestDistance) {
          best = node.index;
          bestDistance = distance;
        }
      });
      return best;
    }

    function setHovered(index) {
      if (index === hoveredIndex) return;
      hoveredIndex = index;
      canvas.style.cursor = index >= 0 ? "pointer" : "crosshair";
      if (reduced) render(performance.now());
    }

    function handlePointerMove(event) {
      if (destroyed) return;
      var rect = canvas.getBoundingClientRect();
      var sx = event.clientX - rect.left;
      var sy = event.clientY - rect.top;
      pointer.sx = sx;
      pointer.sy = sy;
      pointer.inside = true;

      if (!reduced && !mobile && event.pointerType !== "touch") {
        pointer.targetX = clampValue(((sx / rect.width) - 0.5) * 0.66, -0.33, 0.33);
        pointer.targetY = clampValue(((sy / rect.height) - 0.5) * 0.44, -0.22, 0.22);
      }

      if (event.pointerType !== "touch") setHovered(findNodeAt(sx, sy));
    }

    function handlePointerLeave() {
      pointer.inside = false;
      pointer.targetX = 0;
      pointer.targetY = 0;
      setHovered(-1);
    }

    function handlePointerDown(event) {
      if (event.pointerType !== "touch") return;
      var rect = canvas.getBoundingClientRect();
      var found = findNodeAt(event.clientX - rect.left, event.clientY - rect.top);
      touchIndex = found;
      if (touchTimer) window.clearTimeout(touchTimer);
      if (found >= 0) {
        touchTimer = window.setTimeout(function () {
          touchIndex = -1;
          touchTimer = null;
          if (reduced) render(performance.now());
        }, 2400);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        event.preventDefault();
        focusIndex = (focusIndex + 1) % nodes.length;
        if (reduced) render(performance.now());
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        event.preventDefault();
        focusIndex = focusIndex <= 0 ? nodes.length - 1 : focusIndex - 1;
        if (reduced) render(performance.now());
      } else if (event.key === "Escape") {
        focusIndex = -1;
        if (reduced) render(performance.now());
      }
    }

    function handleBlur() {
      focusIndex = -1;
      if (reduced) render(performance.now());
    }

    function handleVisibility() {
      if (document.hidden) stop();
      else start();
    }

    function syncPreferences() {
      var nextReduced = reducedQuery.matches;
      var nextMobile = mobileQuery.matches;
      var changed = nextReduced !== reduced || nextMobile !== mobile;

      reduced = nextReduced;
      mobile = nextMobile;

      if (changed) {
        if (touchTimer) {
          window.clearTimeout(touchTimer);
          touchTimer = null;
        }
        touchIndex = -1;
        resize();
        if (reduced) stop();
        else start();
      }
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true;
      stop();
      if (touchTimer) window.clearTimeout(touchTimer);
      if (resizeObserver) resizeObserver.disconnect();
      if (intersectionObserver) intersectionObserver.disconnect();
      removeListeners();
      if (canvas._ecosystemDestroy === destroy) delete canvas._ecosystemDestroy;
    }

    canvas._ecosystemDestroy = destroy;

    resize();
    watchMedia(reducedQuery);
    watchMedia(mobileQuery);

    if ("ResizeObserver" in window) {
      resizeObserver = new ResizeObserver(resize);
      resizeObserver.observe(canvas);
    } else {
      on(window, "resize", resize);
    }

    if ("IntersectionObserver" in window) {
      intersectionObserver = new IntersectionObserver(
        function (entries) {
          visible = entries[0].isIntersecting;
          if (visible) start();
          else stop();
        },
        { threshold: 0.02 }
      );
      intersectionObserver.observe(canvas);
    }

    if (host) {
      on(host, "pointermove", handlePointerMove, { passive: true });
      on(host, "pointerleave", handlePointerLeave);
      on(host, "pointerdown", handlePointerDown, { passive: true });
    }

    on(canvas, "keydown", handleKeyDown);
    on(canvas, "blur", handleBlur);
    on(document, "visibilitychange", handleVisibility);
    on(window, "pagehide", destroy);

    if (reduced) render(performance.now());
    else start();
  }


  initReveals();
  initJourney();
  initEcosystem();
})();
