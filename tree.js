/* fullscreen-tree 20261205-day1 (tree13 + Day meadow skybox)
   Exact Realistic Old Tree model (base64 parts) + cherry blossom
   cards sampled from the model's own upper-canopy vertices, with a
   tip-weighted pass so empty branch tips get blossom too. */
(function () {
  "use strict";
  var stage = document.getElementById("tree-stage");
  var loaderEl = document.getElementById("tree-loader");
  var fillEl = document.getElementById("tree-progress-fill");
  var pctEl = document.getElementById("tree-progress-text");
  var fallbackEl = document.getElementById("tree-fallback");
  if (!stage) return;
  function fail(msg) {
    if (loaderEl) loaderEl.hidden = true;
    if (fallbackEl) { fallbackEl.hidden = false; if (msg) fallbackEl.textContent = msg; }
    stage.setAttribute("data-tree-state", "failed");
  }
  if (typeof THREE === "undefined" || !THREE.GLTFLoader || !THREE.OrbitControls) {
    fail("3D viewer could not start on this device."); return;
  }
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var coarse = window.matchMedia("(pointer: coarse)").matches;
  var isSmall = coarse || Math.min(window.innerWidth, window.innerHeight) < 700;
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
  catch (e) { fail("WebGL is not available on this device, so the 3D tree cannot be shown."); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  stage.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 400);
  camera.position.set(10, 1, 14);
  try {
    var pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  } catch (e) {}
  scene.add(new THREE.HemisphereLight(0xeaf3fb, 0x6b725c, 0.55));
  var keyLight = new THREE.DirectionalLight(0xfff1dd, 1.6);
  keyLight.position.set(8, 15, 7);
  keyLight.castShadow = true;
  var shadowSize = isSmall ? 1024 : 2048;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);
  var fillLight = new THREE.DirectionalLight(0xcfe0f2, 0.5);
  fillLight.position.set(-9, 7, -8);
  scene.add(fillLight);
  var ground = new THREE.Mesh(
    new THREE.CircleGeometry(30, 48),
    new THREE.ShadowMaterial({ opacity: 0.16 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  /* Day environment (added on top; tree/leaves/camera/controls
     above and below are untouched): meadow skybox panorama so the
     full 360 degrees around the tree is covered when rotating.
     Sky-blue fallback shows while it loads or if it fails. */
  scene.background = new THREE.Color(0x8fd0f7);
  /* Seamless panorama sphere from the four side panels (sky
     above, meadow/hills below; plain sky-blue at the very top,
     no Top panel image) so rotating shows no cubemap corners. */
  try {
    var panoTex = new THREE.TextureLoader().load((window.DAY_SKYBOX || {}).panorama);
    panoTex.encoding = THREE.sRGBEncoding;
    var panoSphere = new THREE.Mesh(
      new THREE.SphereGeometry(90, 48, 32),
      new THREE.MeshBasicMaterial({ map: panoTex, side: THREE.BackSide, fog: false, toneMapped: false })
    );
    panoSphere.rotation.y = Math.PI * 0.75 + 0.45;
    scene.add(panoSphere);
  } catch (e) { /* keep sky-blue fallback */ }
  /* Real meadow ground under the tree (bottom panel texture,
     tiled) so the roots sit on the math and the tree shadow
     falls on it; light fog blends the meadow edge into the
     skybox horizon. Existing shadow catcher stays on top. */
  scene.fog = new THREE.Fog(0xcfe8f7, 55, 140);
  try {
    var meadowTex = new THREE.TextureLoader().load((window.DAY_SKYBOX || {}).bottom);
    meadowTex.encoding = THREE.sRGBEncoding;
    meadowTex.wrapS = meadowTex.wrapT = THREE.MirroredRepeatWrapping;
    meadowTex.repeat.set(9, 9);
    meadowTex.anisotropy = 4;
    var meadow = new THREE.Mesh(
      new THREE.CircleGeometry(46, 48),
      new THREE.MeshStandardMaterial({ map: meadowTex, color: 0x93cf6e, roughness: 1, metalness: 0, envMapIntensity: 0 })
    );
    meadow.rotation.x = -Math.PI / 2;
    meadow.position.y = -0.03;
    meadow.receiveShadow = true;
    scene.add(meadow);
  } catch (e) { /* skybox meadow still shows */ }

  /* Wheel controls (mouse + laptop trackpad), registered before
     OrbitControls so its own wheel zoom never double-applies:
       scroll up   (deltaY < 0) = zoom in
       scroll down (deltaY > 0) = zoom out
       horizontal scroll right (deltaX > 0) = rotate tree right
       horizontal scroll left  (deltaX < 0) = rotate tree left
     Drag rotate and pinch zoom stay with OrbitControls. */
  var wheelResumeTimer = null;
  renderer.domElement.addEventListener("wheel", function (ev) {
    ev.preventDefault();
    ev.stopImmediatePropagation();
    cancelIntro();
    if (!controls) return;
    var unit = ev.deltaMode === 1 ? 16 : (ev.deltaMode === 2 ? window.innerHeight : 1);
    var dx = ev.deltaX * unit, dy = ev.deltaY * unit;
    var offset = camera.position.clone().sub(controls.target);
    if (Math.abs(dx) > Math.abs(dy)) {
      /* Same direction as dragging right/left. */
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), -dx * 0.003);
    } else if (dy !== 0) {
      var dist = offset.length() * Math.exp(dy * 0.0012);
      dist = Math.max(controls.minDistance, Math.min(controls.maxDistance, dist));
      offset.setLength(dist);
    } else {
      return;
    }
    camera.position.copy(controls.target).add(offset);
    interacted = true;
    controls.autoRotate = false;
    if (wheelResumeTimer) clearTimeout(wheelResumeTimer);
    wheelResumeTimer = setTimeout(function () {
      controls.autoRotate = !reducedMotion;
    }, 2500);
    controls.update();
  }, { passive: false });

  var controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.autoRotate = !reducedMotion;
  /* Slow cinematic turn (was 0.7, felt too fast). */
  controls.autoRotateSpeed = 0.35;
  controls.maxPolarAngle = Math.PI * 0.55;
  controls.minPolarAngle = Math.PI * 0.12;
  var interacted = false;
  /* Intro dolly: start a little farther out, ease slowly into the
     default mid-range view, then stop. Any user interaction
     cancels it immediately; reduced motion skips it entirely. */
  var intro = null;
  function cancelIntro() { intro = null; }
  renderer.domElement.addEventListener("pointerdown", cancelIntro);
  renderer.domElement.addEventListener("touchstart", cancelIntro, { passive: true });
  controls.addEventListener("start", function () { cancelIntro(); interacted = true; controls.autoRotate = false; });
  controls.addEventListener("end", function () { controls.autoRotate = !reducedMotion; });

  var fit = null; /* {center, size, radial, radius} */
  function fitDistance() {
    var vTan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
    var hTan = vTan * camera.aspect;
    /* Tight margin so the tree fills the screen; portrait needs the
       closest fit because the radial bound overestimates width. */
    var margin = camera.aspect < 0.8 ? 1.14 : (camera.aspect < 1.2 ? 1.22 : 1.30);
    return Math.max((fit.size.y / 2) / vTan, fit.radial / hTan) * margin;
  }
  function applyFit() {
    if (!fit) return;
    var dist = fitDistance();
    var dir = camera.position.clone().sub(controls.target);
    if (dir.lengthSq() < 0.001) dir.set(0.85, -0.12, 1.2);
    dir.normalize();
    controls.target.copy(fit.center);
    camera.position.copy(fit.center).addScaledVector(dir, dist);
    camera.near = Math.max(0.1, dist / 100);
    camera.far = dist * 12;
    camera.updateProjectionMatrix();
    controls.minDistance = Math.max(3.5, fit.radius * 0.35);
    controls.maxDistance = dist * 2.2;
    controls.update();
  }
  function resize() {
    var w = stage.clientWidth || 1, h = stage.clientHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    if (fit && intro) {
      /* Keep the intro running toward the new fit distance. */
      intro.to = fitDistance();
      intro.from = intro.to * 1.35;
    } else if (fit && !interacted) applyFit();
  }
  resize();
  window.addEventListener("resize", resize);

  /* Seeded RNG so the blossom layout is stable. */
  var seed = 20261205;
  function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }

  function addBlossom(tree, box) {
    tree.updateMatrixWorld(true);
    var size = box.getSize(new THREE.Vector3());
    var center = box.getCenter(new THREE.Vector3());
    var yMin = box.min.y + size.y * 0.50;
    var candidates = [];
    var maxRadial = 0.001;
    var v = new THREE.Vector3();
    tree.traverse(function (node) {
      if (!node.isMesh || !node.geometry || !node.geometry.attributes.position) return;
      var pos = node.geometry.attributes.position;
      for (var i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(node.matrixWorld);
        if (v.y < yMin) continue;
        var dx = v.x - center.x, dz = v.z - center.z;
        var radial = Math.sqrt(dx * dx + dz * dz);
        if (radial > maxRadial) maxRadial = radial;
        candidates.push({ x: v.x, y: v.y, z: v.z, radial: radial });
      }
    });
    if (!candidates.length) return maxRadial;
    var target = isSmall ? 700 : 1150;
    var chosen = [];
    var seen = {};
    function voxelKey(c, cell) {
      return Math.round(c.x / cell) + "," + Math.round(c.y / cell) + "," + Math.round(c.z / cell);
    }
    /* Pass 1 — branch tips: thin tips have few vertices, so plain
       random sampling starves them. Score every candidate by how
       extremal it is (outer radial + height), then greedily take
       the most extremal points with spacing so tips all over the
       canopy get covered, not just the single widest branch. */
    candidates.forEach(function (c) {
      var hFrac = (c.y - yMin) / Math.max(0.001, box.max.y - yMin);
      c.tipScore = (c.radial / maxRadial) * 1.15 + hFrac * 0.85;
    });
    var byTip = candidates.slice().sort(function (a, b) { return b.tipScore - a.tipScore; });
    var tipQuota = Math.round(target * 0.38);
    var tipCells = {};
    for (var ti = 0; ti < byTip.length && chosen.length < tipQuota; ti++) {
      var tc = byTip[ti];
      var tKey = voxelKey(tc, 0.34);
      if (tipCells[tKey]) continue;
      tipCells[tKey] = 1;
      seen[voxelKey(tc, 0.18)] = 1;
      tc.tip = true;
      chosen.push(tc);
    }
    /* Pass 2 — fill the canopy body with weighted random sampling,
       biased to the top and outer branches as before. */
    var guard = 0;
    while (chosen.length < target && guard < target * 80) {
      guard++;
      var c = candidates[Math.floor(rand() * candidates.length)];
      var hFrac2 = (c.y - yMin) / Math.max(0.001, box.max.y - yMin);
      var weight = 0.22 + Math.pow(hFrac2, 1.3) * 0.9 + (c.radial / maxRadial) * 0.7;
      if (rand() > weight / 1.85) continue;
      var key = voxelKey(c, 0.18);
      if (seen[key]) continue;
      seen[key] = 1;
      chosen.push(c);
    }
    /* Drawn cherry-blossom texture: many small 5-petal flowers on one
       alpha card, like the reference picture (not round blobs). */
    function blossomTexture() {
      var cv = document.createElement("canvas");
      cv.width = cv.height = 256;
      var ctx = cv.getContext("2d");
      ctx.clearRect(0, 0, 256, 256);
      var petalCols = ["#ff3d9a", "#ff57ab", "#ff74bc", "#f92f8f", "#ff8ac2", "#ff4da6"];
      function flower(cx, cy, r, rot) {
        for (var i = 0; i < 5; i++) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot + i * (Math.PI * 2 / 5));
          var grad = ctx.createRadialGradient(0, -r * 0.15, r * 0.1, 0, -r * 0.62, r * 0.85);
          grad.addColorStop(0, "#ffc2dd");
          grad.addColorStop(0.45, petalCols[Math.floor(rand() * petalCols.length)]);
          grad.addColorStop(1, "#e91e7f");
          ctx.fillStyle = grad;
          ctx.strokeStyle = "rgba(190,25,95,0.45)";
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          /* Notched sakura petal shape. */
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(-r * 0.52, -r * 0.28, -r * 0.46, -r * 0.92, -r * 0.13, -r * 1.02);
          ctx.lineTo(0, -r * 0.86);
          ctx.lineTo(r * 0.13, -r * 1.02);
          ctx.bezierCurveTo(r * 0.46, -r * 0.92, r * 0.52, -r * 0.28, 0, 0);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.fillStyle = "#fff3b0";
        for (var d = 0; d < 6; d++) {
          var a = rand() * Math.PI * 2, rr = r * 0.16 * rand();
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, Math.max(1.2, r * 0.07), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(cx, cy, Math.max(1.4, r * 0.09), 0, Math.PI * 2); ctx.fill();
      }
      for (var f = 0; f < 34; f++) {
        var ang = rand() * Math.PI * 2;
        var dist = Math.pow(rand(), 0.6) * 92;
        flower(128 + Math.cos(ang) * dist, 128 + Math.sin(ang) * dist,
               15 + rand() * 17, rand() * Math.PI * 2);
      }
      var tex = new THREE.CanvasTexture(cv);
      tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = 4;
      return tex;
    }
    var geo = new THREE.PlaneGeometry(1, 1);
    var mat = new THREE.MeshBasicMaterial({
      map: blossomTexture(), alphaTest: 0.32, side: THREE.DoubleSide,
      toneMapped: false
    });
    var cardsPerPoint = 3;
    var inst = new THREE.InstancedMesh(geo, mat, chosen.length * cardsPerPoint);
    var palette = [0xffffff, 0xffe3f0, 0xffc9de, 0xfff0f6, 0xffd7e8]
      .map(function (hex) { return new THREE.Color(hex); });
    var m = new THREE.Matrix4(), q = new THREE.Quaternion(),
        e = new THREE.Euler(), sc = new THREE.Vector3(), pv = new THREE.Vector3();
    var instIdx = 0;
    chosen.forEach(function (c) {
      var base = (0.46 + rand() * 0.34) * (c.tip ? 1.18 : 1);
      var yaw = rand() * Math.PI;
      /* Tip cards sit slightly outward/up so they cap the bare tip. */
      var outX = 0, outZ = 0;
      if (c.tip && c.radial > 0.001) {
        outX = ((c.x - center.x) / c.radial) * 0.09;
        outZ = ((c.z - center.z) / c.radial) * 0.09;
      }
      for (var k = 0; k < cardsPerPoint; k++) {
        e.set((rand() - 0.5) * 0.9, yaw + k * Math.PI / 3, (rand() - 0.5) * 0.9);
        q.setFromEuler(e);
        sc.set(base, base * (0.9 + rand() * 0.2), 1);
        pv.set(c.x + outX + (rand() - 0.5) * 0.12,
               c.y + (c.tip ? 0.05 : 0) + (rand() - 0.5) * 0.12,
               c.z + outZ + (rand() - 0.5) * 0.12);
        m.compose(pv, q, sc);
        inst.setMatrixAt(instIdx, m);
        inst.setColorAt(instIdx, palette[Math.floor(rand() * palette.length)]);
        instIdx++;
      }
    });
    inst.castShadow = false;
    inst.receiveShadow = false;
    scene.add(inst);
    /* Sparkle glints in the canopy. */
    var sparkCount = isSmall ? 120 : 260;
    var sparkPos = new Float32Array(sparkCount * 3);
    for (var k = 0; k < sparkCount; k++) {
      var sc2 = chosen[Math.floor(rand() * chosen.length)];
      sparkPos[k * 3] = sc2.x + (rand() - 0.5) * 0.5;
      sparkPos[k * 3 + 1] = sc2.y + (rand() - 0.5) * 0.5;
      sparkPos[k * 3 + 2] = sc2.z + (rand() - 0.5) * 0.5;
    }
    var sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
    var spark = new THREE.Points(sparkGeo, new THREE.PointsMaterial({
      color: 0xfff0f6, size: 0.055, transparent: true, opacity: 0.85,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    scene.add(spark);
    /* Extra density layer (added on top; the blossom above is
       untouched): ~80% more points with slightly smaller cards so
       the canopy feels full and deep without turning into a solid
       blob. Inner cards are tinted deeper pink, outer cards lighter,
       which gives the canopy depth. Mobile gets fewer for speed. */
    var extraTarget = isSmall ? 550 : 900;
    var extraChosen = [];
    var extraSeen = {};
    var extraGuard = 0;
    while (extraChosen.length < extraTarget && extraGuard < extraTarget * 90) {
      extraGuard++;
      var ec = candidates[Math.floor(rand() * candidates.length)];
      var ehFrac = (ec.y - yMin) / Math.max(0.001, box.max.y - yMin);
      var eWeight = 0.18 + Math.pow(ehFrac, 1.2) * 0.95 + (ec.radial / maxRadial) * 0.85;
      if (rand() > eWeight / 2.0) continue;
      var eKey = voxelKey(ec, 0.13);
      if (extraSeen[eKey]) continue;
      extraSeen[eKey] = 1;
      extraChosen.push(ec);
    }
    var extraInst = new THREE.InstancedMesh(geo, mat, extraChosen.length * cardsPerPoint);
    var deepPalette = [0xffa8cc, 0xff93c2, 0xffb7d5, 0xff8fbe]
      .map(function (hex) { return new THREE.Color(hex); });
    var eIdx = 0;
    extraChosen.forEach(function (c) {
      var radialFrac = c.radial / maxRadial;
      var base = (0.34 + rand() * 0.26) * (radialFrac > 0.75 ? 1.12 : 1);
      var yaw = rand() * Math.PI;
      for (var k = 0; k < cardsPerPoint; k++) {
        e.set((rand() - 0.5) * 0.9, yaw + k * Math.PI / 3, (rand() - 0.5) * 0.9);
        q.setFromEuler(e);
        sc.set(base, base * (0.9 + rand() * 0.2), 1);
        pv.set(c.x + (rand() - 0.5) * 0.16,
               c.y + 0.03 + (rand() - 0.5) * 0.16,
               c.z + (rand() - 0.5) * 0.16);
        m.compose(pv, q, sc);
        extraInst.setMatrixAt(eIdx, m);
        var tintPool = radialFrac < 0.55 ? deepPalette : palette;
        extraInst.setColorAt(eIdx, tintPool[Math.floor(rand() * tintPool.length)]);
        eIdx++;
      }
    });
    extraInst.castShadow = false;
    extraInst.receiveShadow = false;
    scene.add(extraInst);
    /* Extra top blossom fill, leaves only (added on top;
       everything above is untouched): from above, the crown
       centre looked bald/empty. Invisible curved guides rise
       from the upper trunk upward/outward at varied heights and
       directions, and the same drawn blossom cards sit densely
       along them, densest near the top centre and tips, so the
       top view is filled with a natural silhouette (no flat
       cap, no added branch meshes). Tips stay inside the
       existing fit bounds, so framing/camera do not change. */
    var topPoints = [];
    function blossomAlong(curve, count, tStart, spread, sizeMul) {
      var pt = new THREE.Vector3();
      for (var i = 0; i < count; i++) {
        var t = tStart + (1 - tStart) * Math.pow(rand(), 0.75);
        curve.getPointAt(t, pt);
        var jitter = spread * (0.35 + t * 0.65);
        topPoints.push({
          x: pt.x + (rand() - 0.5) * 2 * jitter,
          y: pt.y + (rand() - 0.5) * 2 * jitter * 0.8,
          z: pt.z + (rand() - 0.5) * 2 * jitter,
          s: sizeMul * (0.85 + t * 0.35)
        });
      }
    }
    var branchCount = 9;
    for (var bi = 0; bi < branchCount; bi++) {
      var central = bi === 0;
      var ang = (bi / (branchCount - 1)) * Math.PI * 2 + (rand() - 0.5) * 0.45;
      var dirX = central ? (rand() - 0.5) * 0.4 : Math.cos(ang);
      var dirZ = central ? (rand() - 0.5) * 0.4 : Math.sin(ang);
      var reach = central ? 1.15 + rand() * 0.5 : 2.5 + rand() * 1.0;
      var rise = central ? 3.15 + rand() * 0.35 : 2.45 + rand() * 0.65;
      var originY = box.min.y + size.y * (central ? 0.66 : 0.60 + rand() * 0.12);
      var bend = (rand() - 0.5) * 0.9;
      var tipY = Math.min(originY + rise, box.max.y + 0.15);
      var p0 = new THREE.Vector3(center.x + dirX * 0.35, originY, center.z + dirZ * 0.35);
      var p1 = new THREE.Vector3(
        center.x + dirX * reach * 0.34 - dirZ * bend * 0.3,
        originY + (tipY - originY) * 0.38,
        center.z + dirZ * reach * 0.34 + dirX * bend * 0.3);
      var p2 = new THREE.Vector3(
        center.x + dirX * reach * 0.72 - dirZ * bend * 0.7,
        originY + (tipY - originY) * 0.74,
        center.z + dirZ * reach * 0.72 + dirX * bend * 0.7);
      var p3 = new THREE.Vector3(
        center.x + dirX * reach - dirZ * bend,
        tipY,
        center.z + dirZ * reach + dirX * bend);
      var curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
      blossomAlong(curve, isSmall ? 30 : 56, 0.42, 0.34, 1);
      /* Two forked twigs near the tip of each branch. */
      for (var tw = 0; tw < 2; tw++) {
        var t0 = 0.58 + tw * 0.2 + rand() * 0.08;
        var start = curve.getPointAt(t0);
        var side = tw === 0 ? 1 : -1;
        var twigAng = ang + side * (0.55 + rand() * 0.45);
        var twigReach = 0.85 + rand() * 0.55;
        var twigTip = new THREE.Vector3(
          start.x + Math.cos(twigAng) * twigReach,
          Math.min(start.y + 0.65 + rand() * 0.5, box.max.y + 0.12),
          start.z + Math.sin(twigAng) * twigReach);
        var twigMid = start.clone().lerp(twigTip, 0.5);
        twigMid.y += 0.12;
        var twigCurve = new THREE.CatmullRomCurve3([start, twigMid, twigTip]);
        blossomAlong(twigCurve, isSmall ? 12 : 24, 0.2, 0.27, 0.92);
      }
    }
    var topInst = new THREE.InstancedMesh(geo, mat, topPoints.length * cardsPerPoint);
    var topIdx = 0;
    topPoints.forEach(function (c) {
      var base = (0.44 + rand() * 0.32) * c.s;
      var yaw = rand() * Math.PI;
      for (var k = 0; k < cardsPerPoint; k++) {
        e.set((rand() - 0.5) * 0.9, yaw + k * Math.PI / 3, (rand() - 0.5) * 0.9);
        q.setFromEuler(e);
        sc.set(base, base * (0.9 + rand() * 0.2), 1);
        pv.set(c.x, c.y, c.z);
        m.compose(pv, q, sc);
        topInst.setMatrixAt(topIdx, m);
        topInst.setColorAt(topIdx, palette[Math.floor(rand() * palette.length)]);
        topIdx++;
      }
    });
    topInst.castShadow = false;
    topInst.receiveShadow = false;
    scene.add(topInst);
    /* Extra head/top density layer (added on top; everything
       above is untouched): the crown/head still showed gaps
       from above, and a real cherry-blossom crown is fuller
       at the top. Smaller cards with varied tint sit between
       the existing top-fill points and on the uppermost model
       vertices, so the head reads denser without becoming a
       solid blob. Points stay inside the existing bounds, so
       framing/camera/speed do not change. Mobile gets fewer. */
    var headTarget = isSmall ? 380 : 650;
    var headPoints = [];
    var headSeen = {};
    var headGuard = 0;
    var headYMin = box.min.y + size.y * 0.72;
    while (headPoints.length < headTarget && headGuard < headTarget * 90) {
      headGuard++;
      var hp;
      if (rand() < 0.55 && topPoints.length) {
        var tp = topPoints[Math.floor(rand() * topPoints.length)];
        hp = {
          x: tp.x + (rand() - 0.5) * 0.85,
          y: Math.min(tp.y + (rand() - 0.5) * 0.5, box.max.y + 0.12),
          z: tp.z + (rand() - 0.5) * 0.85
        };
      } else {
        var hc = candidates[Math.floor(rand() * candidates.length)];
        if (hc.y < headYMin) continue;
        var hhFrac = (hc.y - headYMin) / Math.max(0.001, box.max.y - headYMin);
        if (rand() > 0.25 + hhFrac * 0.75) continue;
        hp = {
          x: hc.x + (rand() - 0.5) * 0.3,
          y: hc.y + 0.04 + (rand() - 0.5) * 0.24,
          z: hc.z + (rand() - 0.5) * 0.3
        };
      }
      var hKey = voxelKey(hp, 0.15);
      if (headSeen[hKey]) continue;
      headSeen[hKey] = 1;
      headPoints.push(hp);
    }
    var headInst = new THREE.InstancedMesh(geo, mat, headPoints.length * cardsPerPoint);
    var headIdx = 0;
    headPoints.forEach(function (c) {
      var base = 0.3 + rand() * 0.22;
      var yaw = rand() * Math.PI;
      for (var k = 0; k < cardsPerPoint; k++) {
        e.set((rand() - 0.5) * 0.9, yaw + k * Math.PI / 3, (rand() - 0.5) * 0.9);
        q.setFromEuler(e);
        sc.set(base, base * (0.9 + rand() * 0.2), 1);
        pv.set(c.x, c.y, c.z);
        m.compose(pv, q, sc);
        headInst.setMatrixAt(headIdx, m);
        var headTint = rand() < 0.45 ? deepPalette : palette;
        headInst.setColorAt(headIdx, headTint[Math.floor(rand() * headTint.length)]);
        headIdx++;
      }
    });
    headInst.castShadow = false;
    headInst.receiveShadow = false;
    scene.add(headInst);
    /* Extra gap branches (added on top; everything above is
       untouched): visible curved, tapered, bark-coloured
       branches grow from the upper trunk into the empty gaps
       seen from above, each forking into two twigs, with
       noticeably larger, denser blossom along them so the
       crown/head gaps clearly fill. Counts are exact:
       13 branches x (52 main + 2 x 18 twig) = 1144 points
       desktop; 13 x (30 + 2 x 11) = 676 points mobile.
       Tips stay inside the existing fit bounds, so framing,
       camera and speed do not change. */
    var gapPoints = [];
    var barkMat = new THREE.MeshStandardMaterial({
      color: 0x71684c, roughness: 0.96, metalness: 0
    });
    function taperedBranch(curve, radius) {
      var tubeGeo = new THREE.TubeGeometry(curve, 22, radius, 7, false);
      var tPos = tubeGeo.attributes.position;
      var tUv = tubeGeo.attributes.uv;
      var cPt = new THREE.Vector3(), vPt = new THREE.Vector3();
      for (var vi = 0; vi < tPos.count; vi++) {
        var tt = tUv.getX(vi);
        curve.getPointAt(tt, cPt);
        vPt.fromBufferAttribute(tPos, vi);
        vPt.sub(cPt).multiplyScalar(1 - tt * 0.78).add(cPt);
        tPos.setXYZ(vi, vPt.x, vPt.y, vPt.z);
      }
      tubeGeo.computeVertexNormals();
      var branchMesh = new THREE.Mesh(tubeGeo, barkMat);
      branchMesh.castShadow = true;
      branchMesh.receiveShadow = true;
      scene.add(branchMesh);
    }
    function gapBlossomAlong(curve, count, tStart, spread, sizeMul) {
      var pt = new THREE.Vector3();
      for (var i = 0; i < count; i++) {
        var t = tStart + (1 - tStart) * Math.pow(rand(), 0.7);
        curve.getPointAt(t, pt);
        var jitter = spread * (0.35 + t * 0.75);
        gapPoints.push({
          x: pt.x + (rand() - 0.5) * 2 * jitter,
          y: Math.min(pt.y + (rand() - 0.5) * 2 * jitter * 0.75, box.max.y + 0.18),
          z: pt.z + (rand() - 0.5) * 2 * jitter,
          s: sizeMul * (0.9 + t * 0.4)
        });
      }
    }
    var gapBranchCount = 13;
    for (var gi = 0; gi < gapBranchCount; gi++) {
      var gCentral = gi < 3;
      var gAng = gCentral
        ? gi * (Math.PI * 2 / 3) + 0.5 + (rand() - 0.5) * 0.4
        : ((gi - 3) / (gapBranchCount - 3)) * Math.PI * 2 + 0.26 + (rand() - 0.5) * 0.35;
      var gDirX = Math.cos(gAng), gDirZ = Math.sin(gAng);
      var gReach = gCentral ? 1.3 + rand() * 0.9 : 3.0 + rand() * 1.5;
      var gOriginY = box.min.y + size.y * (gCentral ? 0.64 : 0.57 + rand() * 0.11);
      var gTipY = Math.min(
        gOriginY + (gCentral ? 3.3 + rand() * 0.4 : 2.7 + rand() * 0.8),
        box.max.y + 0.15);
      var gBend = (rand() - 0.5) * 1.1;
      var gp0 = new THREE.Vector3(center.x + gDirX * 0.3, gOriginY, center.z + gDirZ * 0.3);
      var gp1 = new THREE.Vector3(
        center.x + gDirX * gReach * 0.32 - gDirZ * gBend * 0.3,
        gOriginY + (gTipY - gOriginY) * 0.36,
        center.z + gDirZ * gReach * 0.32 + gDirX * gBend * 0.3);
      var gp2 = new THREE.Vector3(
        center.x + gDirX * gReach * 0.7 - gDirZ * gBend * 0.7,
        gOriginY + (gTipY - gOriginY) * 0.72,
        center.z + gDirZ * gReach * 0.7 + gDirX * gBend * 0.7);
      var gp3 = new THREE.Vector3(
        center.x + gDirX * gReach - gDirZ * gBend,
        gTipY,
        center.z + gDirZ * gReach + gDirX * gBend);
      var gCurve = new THREE.CatmullRomCurve3([gp0, gp1, gp2, gp3]);
      taperedBranch(gCurve, gCentral ? 0.085 : 0.105);
      gapBlossomAlong(gCurve, isSmall ? 30 : 52, 0.34, 0.46, 1.18);
      for (var gtw = 0; gtw < 2; gtw++) {
        var gt0 = 0.55 + gtw * 0.22 + rand() * 0.07;
        var gStart = gCurve.getPointAt(gt0);
        var gSide = gtw === 0 ? 1 : -1;
        var gTwigAng = gAng + gSide * (0.5 + rand() * 0.5);
        var gTwigReach = 1.0 + rand() * 0.7;
        var gTwigTip = new THREE.Vector3(
          gStart.x + Math.cos(gTwigAng) * gTwigReach,
          Math.min(gStart.y + 0.7 + rand() * 0.55, box.max.y + 0.14),
          gStart.z + Math.sin(gTwigAng) * gTwigReach);
        var gTwigMid = gStart.clone().lerp(gTwigTip, 0.5);
        gTwigMid.y += 0.14;
        gTwigMid.x += (rand() - 0.5) * 0.25;
        gTwigMid.z += (rand() - 0.5) * 0.25;
        var gTwigCurve = new THREE.CatmullRomCurve3([gStart, gTwigMid, gTwigTip]);
        taperedBranch(gTwigCurve, 0.045);
        gapBlossomAlong(gTwigCurve, isSmall ? 11 : 18, 0.18, 0.38, 1.08);
      }
    }
    var gapInst = new THREE.InstancedMesh(geo, mat, gapPoints.length * cardsPerPoint);
    var gapIdx = 0;
    gapPoints.forEach(function (c) {
      var base = (0.52 + rand() * 0.34) * c.s;
      var yaw = rand() * Math.PI;
      for (var k = 0; k < cardsPerPoint; k++) {
        e.set((rand() - 0.5) * 0.9, yaw + k * Math.PI / 3, (rand() - 0.5) * 0.9);
        q.setFromEuler(e);
        sc.set(base, base * (0.9 + rand() * 0.2), 1);
        pv.set(c.x, c.y, c.z);
        m.compose(pv, q, sc);
        gapInst.setMatrixAt(gapIdx, m);
        gapInst.setColorAt(gapIdx, palette[Math.floor(rand() * palette.length)]);
        gapIdx++;
      }
    });
    gapInst.castShadow = false;
    gapInst.receiveShadow = false;
    scene.add(gapInst);
    return maxRadial;
  }

  function frameModel(obj) {
    var rawBox = new THREE.Box3().setFromObject(obj);
    var rawSize = rawBox.getSize(new THREE.Vector3());
    if (rawSize.y > 0) obj.scale.multiplyScalar(10 / rawSize.y);
    obj.updateMatrixWorld(true);
    var box = new THREE.Box3().setFromObject(obj);
    obj.position.y -= box.min.y;
    obj.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(obj);
    var radial = addBlossom(obj, box);
    /* Blossom puffs extend a little beyond the branch tips. */
    radial += 0.35;
    var size = box.getSize(new THREE.Vector3());
    size.y += 0.5;
    fit = {
      /* Target slightly below centre: roots project lower than the
         box, so this keeps roots and canopy both in frame. */
      center: box.getCenter(new THREE.Vector3()).add(new THREE.Vector3(0, -0.35, 0)),
      size: size,
      radial: radial,
      radius: box.getBoundingSphere(new THREE.Sphere()).radius
    };
    /* Default view: mid-range with a slight low angle (not from
       above), so the tree feels cinematic and the middle branches
       where hanging boards will go are clearly visible. Visitors
       can still drag/scroll to view the top and sides themselves. */
    camera.position.copy(fit.center).add(new THREE.Vector3(0.85, -0.12, 1.2).normalize().multiplyScalar(20));
    controls.target.copy(fit.center);
    applyFit();
    if (!reducedMotion && !interacted) {
      var endDist = camera.position.distanceTo(controls.target);
      /* Clock starts on the first rendered frame (in tick), so a
         slow device does not spend the intro before first paint. */
      intro = { last: null, elapsed: 0, duration: 2800, from: endDist * 1.35, to: endDist };
      var dirNow = camera.position.clone().sub(controls.target).normalize();
      camera.position.copy(controls.target).addScaledVector(dirNow, intro.from);
    }
    keyLight.target.position.copy(fit.center);
    scene.add(keyLight.target);
    var s = fit.radius * 1.5;
    keyLight.shadow.camera.left = -s; keyLight.shadow.camera.right = s;
    keyLight.shadow.camera.top = s; keyLight.shadow.camera.bottom = -s;
    keyLight.shadow.camera.far = 80;
    keyLight.shadow.camera.updateProjectionMatrix();
  }

  function setProgress(p) {
    if (fillEl) fillEl.style.width = p + "%";
    if (pctEl) pctEl.textContent = p + "%";
  }
  function decodeBase64(text) {
    var clean = text.replace(/\s+/g, "");
    var binary = atob(clean);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  }
  var PARTS = 8;
  var partText = new Array(PARTS);
  var partLoaded = new Array(PARTS).fill(0);
  var partTotal = new Array(PARTS).fill(0);
  var partsDone = 0, failed = false;
  function updateProgress() {
    var loaded = 0, total = 0;
    for (var i = 0; i < PARTS; i++) { loaded += partLoaded[i]; total += partTotal[i]; }
    if (total > 0) setProgress(Math.min(99, Math.round((loaded / total) * 100)));
  }
  function allPartsReady() {
    setProgress(100);
    var buffer;
    try { buffer = decodeBase64(partText.join("")); }
    catch (e) { fail("The 3D tree data could not be read."); return; }
    new THREE.GLTFLoader().parse(buffer, "", function (gltf) {
      var tree = gltf.scene;
      tree.traverse(function (node) {
        if (node.isMesh) {
          node.castShadow = true;
          var mats = Array.isArray(node.material) ? node.material : [node.material];
          mats.forEach(function (mm) { if (mm) mm.envMapIntensity = 0.3; });
        }
      });
      scene.add(tree);
      resize();
      frameModel(tree);
      if (loaderEl) loaderEl.hidden = true;
      stage.setAttribute("data-tree-state", "loaded");
    }, function () { fail("The 3D tree model could not be parsed."); });
  }
  for (var pi = 0; pi < PARTS; pi++) {
    (function (idx) {
      var xhr = new XMLHttpRequest();
      xhr.open("GET", "tree-part-" + idx + ".txt?v=20261205-tree5", true);
      xhr.onprogress = function (e) {
        partLoaded[idx] = e.loaded;
        if (e.lengthComputable) partTotal[idx] = e.total;
        updateProgress();
      };
      xhr.onerror = function () {
        if (!failed) { failed = true; fail("The 3D tree could not be loaded. Check your connection and reload."); }
      };
      xhr.onload = function () {
        if (failed) return;
        if (xhr.status < 200 || xhr.status >= 300) {
          failed = true; fail("The 3D tree could not be loaded (HTTP " + xhr.status + ")."); return;
        }
        partText[idx] = xhr.responseText;
        partsDone++;
        if (partsDone === PARTS) allPartsReady();
      };
      xhr.send();
    })(pi);
  }
  function tick() {
    requestAnimationFrame(tick);
    if (document.hidden) return;
    if (intro) {
      /* Advance by capped frame delta so slow first frames do not
         consume the whole intro before it is ever painted. */
      var now = performance.now();
      if (intro.last !== null) intro.elapsed += Math.min(100, now - intro.last);
      intro.last = now;
      var t = Math.min(1, intro.elapsed / intro.duration);
      var eased = 1 - Math.pow(1 - t, 3);
      var dist = intro.from + (intro.to - intro.from) * eased;
      var offset = camera.position.clone().sub(controls.target);
      if (offset.lengthSq() > 0.001) {
        offset.setLength(dist);
        camera.position.copy(controls.target).add(offset);
      }
      if (t >= 1) intro = null;
    }
    controls.update();
    renderer.render(scene, camera);
  }
  tick();
})();
