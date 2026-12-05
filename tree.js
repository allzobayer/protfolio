/* Realistic Old Tree — interactive 3D in the hero.
   Model: the user's exact USDZ tree, converted to an optimized GLB
   (3.4 MB) and stored base64-encoded in tree-part-*.txt because the
   GitHub push path only carries UTF-8 text files. Decoded in-browser
   and handed to THREE.GLTFLoader.parse(). */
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
    if (fallbackEl) {
      fallbackEl.hidden = false;
      if (msg) fallbackEl.textContent = msg;
    }
    stage.setAttribute("data-tree-state", "failed");
  }

  if (typeof THREE === "undefined" || !THREE.GLTFLoader || !THREE.OrbitControls) {
    fail("3D viewer could not start on this device.");
    return;
  }

  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isSmall = Math.min(window.innerWidth, window.innerHeight) < 700;
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    fail("WebGL is not available on this device, so the 3D tree cannot be shown.");
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  stage.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xd7e3ec, 26, 80);
  var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 300);
  camera.position.set(10, 5, 13);

  try {
    var pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
  } catch (e) { /* environment lighting is optional */ }

  scene.add(new THREE.HemisphereLight(0xdfeaf5, 0x5c6650, 0.5));
  var keyLight = new THREE.DirectionalLight(0xfff1dd, 1.5);
  keyLight.position.set(8, 14, 6);
  keyLight.castShadow = true;
  var shadowSize = isSmall ? 1024 : 2048;
  keyLight.shadow.mapSize.set(shadowSize, shadowSize);
  keyLight.shadow.bias = -0.0004;
  scene.add(keyLight);
  var fillLight = new THREE.DirectionalLight(0xbcd3e8, 0.5);
  fillLight.position.set(-9, 6, -8);
  scene.add(fillLight);

  var ground = new THREE.Mesh(
    new THREE.CircleGeometry(45, 48),
    new THREE.MeshStandardMaterial({ color: 0x8aa07c, roughness: 1, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  var controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.autoRotate = !reducedMotion;
  controls.autoRotateSpeed = 1.0;
  controls.maxPolarAngle = Math.PI * 0.55;
  controls.addEventListener("start", function () { controls.autoRotate = false; });
  controls.addEventListener("end", function () { controls.autoRotate = !reducedMotion; });

  function resize() {
    var w = stage.clientWidth || 1;
    var h = stage.clientHeight || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  resize();
  window.addEventListener("resize", resize);

  function frameModel(obj) {
    var rawBox = new THREE.Box3().setFromObject(obj);
    var rawSize = rawBox.getSize(new THREE.Vector3());
    if (rawSize.y > 0) obj.scale.multiplyScalar(10 / rawSize.y);
    obj.updateMatrixWorld(true);
    var box = new THREE.Box3().setFromObject(obj);
    obj.position.y -= box.min.y;
    box = new THREE.Box3().setFromObject(obj);
    var size = box.getSize(new THREE.Vector3());
    var center = box.getCenter(new THREE.Vector3());
    var radius = box.getBoundingSphere(new THREE.Sphere()).radius;
    var vFov = THREE.MathUtils.degToRad(camera.fov) / 2;
    var hFov = Math.atan(Math.tan(vFov) * camera.aspect);
    var dist = Math.max((size.y / 2) / Math.tan(vFov), (size.x / 2) / Math.tan(hFov)) * 1.08 + size.z * 0.45;
    var dir = new THREE.Vector3(0.85, 0.36, 1.2).normalize();
    camera.position.copy(center).addScaledVector(dir, dist);
    camera.near = Math.max(0.1, dist / 100);
    camera.far = dist * 14;
    camera.updateProjectionMatrix();
    scene.fog.near = dist * 1.35;
    scene.fog.far = dist * 3.6;
    controls.target.set(center.x, center.y * 0.88, center.z);
    controls.minDistance = radius * 0.55;
    controls.maxDistance = dist * 2.4;
    controls.update();
    keyLight.target.position.copy(center);
    scene.add(keyLight.target);
    var s = radius * 1.5;
    keyLight.shadow.camera.left = -s;
    keyLight.shadow.camera.right = s;
    keyLight.shadow.camera.top = s;
    keyLight.shadow.camera.bottom = -s;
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

  /* Model data is split into 8 text parts (push size limit); fetch in
     parallel, join in order, decode, parse. */
  var PARTS = 8;
  var partText = new Array(PARTS);
  var partLoaded = new Array(PARTS).fill(0);
  var partTotal = new Array(PARTS).fill(0);
  var partsDone = 0;
  var failed = false;

  function updateProgress() {
    var loaded = 0, total = 0;
    for (var i = 0; i < PARTS; i++) { loaded += partLoaded[i]; total += partTotal[i]; }
    if (total > 0) setProgress(Math.min(99, Math.round((loaded / total) * 100)));
  }

  function allPartsReady() {
    setProgress(100);
    var buffer;
    try {
      buffer = decodeBase64(partText.join(""));
    } catch (e) {
      fail("The 3D tree data could not be read.");
      return;
    }
    new THREE.GLTFLoader().parse(buffer, "", function (gltf) {
      var tree = gltf.scene;
      tree.traverse(function (node) {
        if (node.isMesh) {
          node.castShadow = true;
          var mats = Array.isArray(node.material) ? node.material : [node.material];
          mats.forEach(function (m) { if (m) m.envMapIntensity = 0.3; });
        }
      });
      scene.add(tree);
      resize();
      frameModel(tree);
      if (loaderEl) loaderEl.hidden = true;
      stage.setAttribute("data-tree-state", "loaded");
    }, function () {
      fail("The 3D tree model could not be parsed.");
    });
  }

  for (var pi = 0; pi < PARTS; pi++) {
    (function (idx) {
      var xhr = new XMLHttpRequest();
      xhr.open("GET", "tree-part-" + idx + ".txt?v=20261205-tree1", true);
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
          failed = true;
          fail("The 3D tree could not be loaded (HTTP " + xhr.status + ").");
          return;
        }
        partText[idx] = xhr.responseText;
        partsDone++;
        if (partsDone === PARTS) allPartsReady();
      };
      xhr.send();
    })(pi);
  }

  /* Render only while the panel is on screen and the tab is visible. */
  var onScreen = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      onScreen = entries[0].isIntersecting;
    }).observe(stage);
  }
  function tick() {
    requestAnimationFrame(tick);
    if (!onScreen || document.hidden) return;
    controls.update();
    renderer.render(scene, camera);
  }
  tick();
})();
