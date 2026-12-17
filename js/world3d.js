/* ==========================================================================
   SUNNY ENGLISH 3D - Thế Giới Đồ Chơi 3D (Three.js r128 + GSAP 3.12)
   Hỗ trợ cảm ứng đa thiết bị (Xoay 360°, Chạm nảy đàn hồi, Pháo hoa ngôi sao 3D)
   ========================================================================== */

class SunnyWorld3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.onModelTap = callbacks.onModelTap || (() => {});
    this.onQuizPick = callbacks.onQuizPick || (() => {});

    this.mode = 'explore'; // 'explore' | 'quiz' | 'spell'
    this.activeModel = null;
    this.quizGroups = []; // For 3-choice 3D islands
    this.confettiParticles = [];
    this.clouds = [];
    this.clock = new THREE.Clock();

    // Pointer interaction state
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.isDragging = false;
    this.dragMoved = false;
    this.prevPointer = { x: 0, y: 0 };
    this.pointerDownPos = { x: 0, y: 0 };

    this._initScene();
    this._initLights();
    this._initEnvironment();
    this._bindEvents();
    this._animate();
  }

  _initScene() {
    this.scene = new THREE.Scene();

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    this._updateCameraForAspect(w, h);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputEncoding = THREE.sRGBEncoding;

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);
  }

  _updateCameraForAspect(w, h) {
    const aspect = w / h;
    this.camera.aspect = aspect;

    // Smart framing so 3D toys sit cleanly in the open sky between top HUD & bottom card on Phone, Tablet & Laptop
    if (this.mode === 'quiz') {
      if (aspect < 0.7) {
        // Tall smartphone portrait
        this.camera.position.set(0, 1.85, 13.0);
        this.camera.lookAt(0, 0.05, 0);
      } else if (aspect < 1.15) {
        // Tablet / medium pane
        this.camera.position.set(0, 1.85, 11.2);
        this.camera.lookAt(0, 0.1, 0);
      } else {
        // Landscape tablet / laptop
        this.camera.position.set(0, 1.75, 9.4);
        this.camera.lookAt(0, 0.05, 0);
      }
    } else {
      if (aspect < 0.7) {
        this.camera.position.set(0, 1.75, 9.5);
        this.camera.lookAt(0, 0.0, 0);
      } else if (aspect < 1.45) {
        this.camera.position.set(0, 1.75, 8.5);
        this.camera.lookAt(0, 0.16, 0);
      } else {
        this.camera.position.set(0, 1.65, 7.5);
        this.camera.lookAt(0, 0.08, 0);
      }
    }
    this.camera.updateProjectionMatrix();
  }

  _initLights() {
    const hemi = new THREE.HemisphereLight(0xffffff, 0x90e0ef, 0.85);
    hemi.position.set(0, 12, 0);
    this.scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xfff8e7, 0.95);
    dirLight.position.set(5, 10, 7);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 25;
    const d = 6;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    this.scene.add(dirLight);

    const fillLight = new THREE.DirectionalLight(0xa2d2ff, 0.4);
    fillLight.position.set(-6, 3, -4);
    this.scene.add(fillLight);
  }

  _mat(color, opts = {}) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.35,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.05,
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity || 0
    });
  }

  _initEnvironment() {
    // Main Floating Island Pedestal
    this.mainIsland = this._createMiniIsland(1.75, 0x6dd47e);
    this.mainIsland.position.set(0, -1.25, 0);
    this.scene.add(this.mainIsland);

    // Gentle floating idle animation on main island
    gsap.to(this.mainIsland.position, {
      y: -1.17,
      duration: 2.2,
      repeat: -1,
      yoyo: true,
      ease: 'sine.inOut'
    });

    // Stage root for single hero 3D toy
    this.heroAnchor = new THREE.Group();
    this.heroAnchor.position.set(0, 0.2, 0);
    this.scene.add(this.heroAnchor);

    // Stage root for 3D quiz islands
    this.quizRoot = new THREE.Group();
    this.scene.add(this.quizRoot);

    // Drifting background puffy 3D clouds
    const cloudPositions = [
      { x: -5.5, y: 2.8, z: -6, s: 0.75 },
      { x: 5.2, y: 3.1, z: -7, s: 0.9 },
      { x: -2.2, y: 3.8, z: -8.5, s: 0.65 },
      { x: 3.0, y: 1.9, z: -5.8, s: 0.55 }
    ];
    cloudPositions.forEach((cp, idx) => {
      const c = this._createBgCloud();
      c.position.set(cp.x, cp.y, cp.z);
      c.scale.setScalar(cp.s);
      c.userData = { speed: 0.18 + idx * 0.05, baseY: cp.y, phase: idx * 1.4 };
      this.scene.add(c);
      this.clouds.push(c);
    });
  }

  _createMiniIsland(radius = 1.6, grassColor = 0x6dd47e) {
    const group = new THREE.Group();

    const grassGeo = new THREE.CylinderGeometry(radius, radius * 0.95, 0.34, 32);
    const grassMat = this._mat(grassColor, { roughness: 0.55 });
    const grass = new THREE.Mesh(grassGeo, grassMat);
    grass.receiveShadow = true;
    grass.name = 'islandGrass';
    group.add(grass);

    const ringGeo = new THREE.TorusGeometry(radius * 0.97, 0.09, 12, 36);
    const ringMat = this._mat(0xfff3b0, { roughness: 0.5 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.12;
    group.add(ring);

    const dirtGeo = new THREE.ConeGeometry(radius * 0.88, 0.95, 24);
    const dirtMat = this._mat(0xd4a373, { roughness: 0.7 });
    const dirt = new THREE.Mesh(dirtGeo, dirtMat);
    dirt.rotation.x = Math.PI;
    dirt.position.y = -0.62;
    group.add(dirt);

    return group;
  }

  _createBgCloud() {
    const g = new THREE.Group();
    const mat = this._mat(0xffffff, { roughness: 0.7 });
    const parts = [
      [0, 0, 0, 0.7],
      [-0.6, -0.1, 0, 0.52],
      [0.62, -0.08, 0, 0.55],
      [0.25, 0.28, 0, 0.5]
    ];
    parts.forEach(([x, y, z, r]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 16), mat);
      m.position.set(x, y, z);
      g.add(m);
    });
    return g;
  }

  setIslandColor(hexColor) {
    const grass = this.mainIsland.getObjectByName('islandGrass');
    if (grass) {
      grass.material.color.setHex(hexColor);
    }
  }

  /* ========================================================================
     MODE SWITCHING & DISPLAYING 3D TOYS
     ======================================================================== */

  showSingleWord(wordId) {
    this.mode = 'explore';
    this._clearQuiz();
    this.mainIsland.visible = true;
    this.heroAnchor.visible = true;
    this._updateCameraForAspect(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight
    );

    if (this.activeModel) {
      const old = this.activeModel;
      gsap.to(old.scale, {
        x: 0.01, y: 0.01, z: 0.01,
        duration: 0.18,
        ease: 'back.in(2)',
        onComplete: () => this.heroAnchor.remove(old)
      });
    }

    const model = this._buildToyModel(wordId);
    model.traverse(obj => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    model.scale.set(0.01, 0.01, 0.01);
    model.rotation.y = -0.35;
    this.heroAnchor.add(model);
    this.activeModel = model;

    // GSAP elastic toy pop-in!
    gsap.to(model.scale, {
      x: 1, y: 1, z: 1,
      duration: 0.65,
      delay: 0.08,
      ease: 'elastic.out(1.1, 0.55)'
    });
    gsap.fromTo(model.position,
      { y: 0.8 },
      { y: 0, duration: 0.55, delay: 0.08, ease: 'bounce.out' }
    );
  }

  showQuizChoices(wordItems) {
    this.mode = 'quiz';
    this.mainIsland.visible = false;
    this.heroAnchor.visible = false;
    this._clearQuiz();

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this._updateCameraForAspect(w, h);
    const aspect = w / h;

    // Responsive 3D arrangement: triangle on narrow portrait phones, horizontal row on tablets & laptops
    const positions = aspect < 0.75
      ? [
          { x: -1.65, y: 1.05, z: 0 },
          { x: 1.65, y: 1.05, z: 0 },
          { x: 0, y: -1.15, z: 0.4 }
        ]
      : [
          { x: -2.85, y: 0.15, z: 0 },
          { x: 0, y: 0.35, z: 0.3 },
          { x: 2.85, y: 0.15, z: 0 }
        ];

    const islandColors = [0xffadad, 0xa0c4ff, 0xcaffbf];

    wordItems.forEach((item, idx) => {
      const slot = new THREE.Group();
      const pos = positions[idx];
      slot.position.set(pos.x, pos.y, pos.z);

      const pedestal = this._createMiniIsland(1.12, islandColors[idx % 3]);
      pedestal.position.y = -1.05;
      slot.add(pedestal);

      const toy = this._buildToyModel(item.id);
      toy.scale.setScalar(0.76);
      toy.traverse(obj => {
        if (obj.isMesh) {
          obj.castShadow = true;
          obj.userData.quizWordId = item.id;
        }
      });
      pedestal.traverse(obj => {
        if (obj.isMesh) {
          obj.userData.quizWordId = item.id;
        }
      });
      slot.add(toy);

      slot.userData = { wordId: item.id, toy, baseY: pos.y };
      slot.scale.set(0.01, 0.01, 0.01);
      this.quizRoot.add(slot);
      this.quizGroups.push(slot);

      gsap.to(slot.scale, {
        x: 1, y: 1, z: 1,
        duration: 0.6,
        delay: idx * 0.1,
        ease: 'back.out(1.7)'
      });

      // Gentle floating bob
      gsap.to(slot.position, {
        y: pos.y + 0.14,
        duration: 1.7 + idx * 0.25,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut'
      });
    });
  }

  _clearQuiz() {
    this.quizGroups.forEach(g => {
      gsap.killTweensOf(g.position);
      gsap.killTweensOf(g.scale);
      gsap.killTweensOf(g.rotation);
      this.quizRoot.remove(g);
    });
    this.quizGroups = [];
  }

  /* ========================================================================
     GSAP JUICY TOY ANIMATIONS & 3D STAR CONFETTI
     ======================================================================== */

  triggerHeroBounce(withConfetti = false) {
    if (!this.activeModel) return;
    const m = this.activeModel;
    gsap.killTweensOf(m.scale);
    gsap.killTweensOf(m.position);

    const tl = gsap.timeline();
    tl.to(m.scale, { x: 1.22, y: 0.78, z: 1.22, duration: 0.11, ease: 'power2.out' })
      .to(m.scale, { x: 0.88, y: 1.2, z: 0.88, duration: 0.16, ease: 'power2.out' })
      .to(m.position, { y: 0.85, duration: 0.22, ease: 'power2.out' }, '<')
      .to(m.rotation, { y: m.rotation.y + Math.PI * 2, duration: 0.62, ease: 'power2.inOut' }, '<')
      .to(m.position, { y: 0, duration: 0.42, ease: 'bounce.out' })
      .to(m.scale, { x: 1, y: 1, z: 1, duration: 0.35, ease: 'elastic.out(1, 0.4)' }, '-=0.35');

    if (withConfetti) {
      this.spawnStarBurst(new THREE.Vector3(0, 0.5, 0), 26);
    } else {
      this.spawnStarBurst(new THREE.Vector3(0, 0.5, 0), 10);
    }
  }

  animateQuizResult(wordId, isCorrect) {
    const target = this.quizGroups.find(g => g.userData.wordId === wordId);
    if (!target) return;

    if (isCorrect) {
      this.spawnStarBurst(target.position.clone().add(new THREE.Vector3(0, 0.4, 0)), 28);
      gsap.to(target.userData.toy.rotation, {
        y: target.userData.toy.rotation.y + Math.PI * 2,
        duration: 0.65,
        ease: 'back.out(1.6)'
      });
      gsap.fromTo(target.scale,
        { x: 1.25, y: 1.25, z: 1.25 },
        { x: 1.08, y: 1.08, z: 1.08, duration: 0.5, ease: 'elastic.out(1.2, 0.4)' }
      );
    } else {
      // Gentle playful wobble
      gsap.fromTo(target.rotation,
        { z: -0.22 },
        { z: 0, duration: 0.5, ease: 'elastic.out(1.5, 0.25)' }
      );
    }
  }

  spawnStarBurst(origin, count = 20) {
    const colors = [0xffd166, 0xff6b6b, 0x06d6a0, 0x4cc9f0, 0xc77dff, 0xff9f1c];
    const geo = new THREE.OctahedronGeometry(0.14, 0);

    for (let i = 0; i < count; i++) {
      const mat = this._mat(colors[i % colors.length], {
        emissive: colors[i % colors.length],
        emissiveIntensity: 0.35
      });
      const p = new THREE.Mesh(geo, mat);
      p.position.copy(origin);

      const angle = Math.random() * Math.PI * 2;
      const spread = 1.2 + Math.random() * 2.0;
      const vx = Math.cos(angle) * spread;
      const vy = 1.4 + Math.random() * 2.4;
      const vz = (Math.random() - 0.5) * 2.2;

      this.scene.add(p);

      gsap.to(p.position, {
        x: origin.x + vx,
        y: origin.y + vy - 1.2,
        z: origin.z + vz,
        duration: 0.85 + Math.random() * 0.35,
        ease: 'power2.out'
      });
      gsap.to(p.rotation, {
        x: Math.random() * 8,
        y: Math.random() * 8,
        duration: 1.0
      });
      gsap.to(p.scale, {
        x: 0.01,
        y: 0.01,
        z: 0.01,
        duration: 0.9,
        delay: 0.15,
        ease: 'power2.in',
        onComplete: () => {
          this.scene.remove(p);
          mat.dispose();
        }
      });
    }
  }

  /* ========================================================================
     HELPER PRIMITIVES FOR CUTE TOY CHARACTERS
     ======================================================================== */

  _addCuteEyes(parent, { y = 0.2, z = 0.85, spacing = 0.32, size = 0.11 } = {}) {
    const eyeMat = this._mat(0x1d1e2c, { roughness: 0.15 });
    const shineMat = this._mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 });
    const blushMat = this._mat(0xff8fab, { roughness: 0.5 });

    [-1, 1].forEach(dir => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(size, 16, 16), eyeMat);
      eye.position.set(dir * spacing, y, z);
      parent.add(eye);

      const shine = new THREE.Mesh(new THREE.SphereGeometry(size * 0.36, 10, 10), shineMat);
      shine.position.set(dir * spacing + size * 0.3, y + size * 0.3, z + size * 0.78);
      parent.add(shine);

      const blush = new THREE.Mesh(new THREE.SphereGeometry(size * 0.65, 12, 12), blushMat);
      blush.scale.set(1.3, 0.7, 0.5);
      blush.position.set(dir * (spacing + size * 1.15), y - size * 1.05, z - 0.04);
      parent.add(blush);
    });
  }

  _createCapsule(radius, length, color) {
    const g = new THREE.Group();
    const mat = this._mat(color);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 20), mat);
    const top = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 20), mat);
    top.position.y = length / 2;
    const bot = new THREE.Mesh(new THREE.SphereGeometry(radius, 20, 20), mat);
    bot.position.y = -length / 2;
    g.add(cyl, top, bot);
    return g;
  }

  /* ========================================================================
     25 HANDCRAFTED ADORABLE 3D TOY MODELS
     ======================================================================== */

  _buildToyModel(id) {
    const g = new THREE.Group();

    switch (id) {
      /* ---------------- 1. ANIMALS ---------------- */
      case 'cat': {
        const orange = this._mat(0xff9f1c);
        const cream = this._mat(0xfff3b0);
        const pink = this._mat(0xff758f);

        const body = new THREE.Mesh(new THREE.SphereGeometry(0.78, 24, 24), orange);
        body.position.y = -0.35;
        body.scale.set(1, 0.9, 0.95);
        g.add(body);

        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.55, 20, 20), cream);
        belly.position.set(0, -0.38, 0.32);
        g.add(belly);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.75, 26, 26), orange);
        head.position.y = 0.55;
        g.add(head);

        [-1, 1].forEach(dir => {
          const ear = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.55, 16), orange);
          ear.position.set(dir * 0.48, 1.18, 0);
          ear.rotation.z = -dir * 0.35;
          g.add(ear);

          const inner = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.35, 12), pink);
          inner.position.set(dir * 0.48, 1.16, 0.1);
          inner.rotation.z = -dir * 0.35;
          g.add(inner);
        });

        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), pink);
        nose.position.set(0, 0.48, 0.74);
        g.add(nose);

        const tail = this._createCapsule(0.12, 0.7, 0xff9f1c);
        tail.position.set(0.65, -0.25, -0.45);
        tail.rotation.z = -0.7;
        g.add(tail);

        this._addCuteEyes(g, { y: 0.62, z: 0.68, spacing: 0.28, size: 0.1 });
        break;
      }

      case 'dog': {
        const brown = this._mat(0xd4a373);
        const darkBrown = this._mat(0x7f4f24);
        const red = this._mat(0xff595e);

        const body = new THREE.Mesh(new THREE.SphereGeometry(0.8, 24, 24), brown);
        body.position.y = -0.38;
        g.add(body);

        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.09, 12, 24), red);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 0.1;
        g.add(collar);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.74, 26, 26), brown);
        head.position.y = 0.56;
        g.add(head);

        const snout = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 20), this._mat(0xfaedcd));
        snout.position.set(0, 0.42, 0.62);
        g.add(snout);

        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), this._mat(0x222222));
        nose.position.set(0, 0.5, 0.9);
        g.add(nose);

        [-1, 1].forEach(dir => {
          const ear = this._createCapsule(0.18, 0.55, 0x7f4f24);
          ear.position.set(dir * 0.72, 0.48, 0.05);
          ear.rotation.z = dir * 0.25;
          g.add(ear);
        });

        this._addCuteEyes(g, { y: 0.68, z: 0.65, spacing: 0.27, size: 0.1 });
        break;
      }

      case 'duck': {
        const yellow = this._mat(0xffd60a);
        const orange = this._mat(0xfb8500);

        const body = new THREE.Mesh(new THREE.SphereGeometry(0.85, 26, 26), yellow);
        body.scale.set(0.95, 0.82, 1.15);
        body.position.y = -0.32;
        g.add(body);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 24), yellow);
        head.position.set(0, 0.55, 0.22);
        g.add(head);

        const bill = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 18), orange);
        bill.scale.set(1.05, 0.42, 1.2);
        bill.position.set(0, 0.45, 0.82);
        g.add(bill);

        [-1, 1].forEach(dir => {
          const wing = new THREE.Mesh(new THREE.SphereGeometry(0.38, 18, 18), yellow);
          wing.scale.set(0.35, 0.7, 1.1);
          wing.position.set(dir * 0.82, -0.25, 0);
          g.add(wing);
        });

        this._addCuteEyes(g, { y: 0.65, z: 0.76, spacing: 0.25, size: 0.095 });
        break;
      }

      case 'bear': {
        const brown = this._mat(0x9c6644);
        const tan = this._mat(0xe6ccb2);

        const body = new THREE.Mesh(new THREE.SphereGeometry(0.85, 24, 24), brown);
        body.position.y = -0.38;
        g.add(body);

        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 20), tan);
        belly.position.set(0, -0.38, 0.36);
        g.add(belly);

        const head = new THREE.Mesh(new THREE.SphereGeometry(0.74, 24, 24), brown);
        head.position.y = 0.56;
        g.add(head);

        const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 18), tan);
        muzzle.position.set(0, 0.44, 0.62);
        g.add(muzzle);

        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), this._mat(0x2b2d42));
        nose.position.set(0, 0.5, 0.88);
        g.add(nose);

        [-1, 1].forEach(dir => {
          const ear = new THREE.Mesh(new THREE.SphereGeometry(0.27, 18, 18), brown);
          ear.position.set(dir * 0.56, 1.12, 0);
          g.add(ear);
          const inner = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 14), tan);
          inner.position.set(dir * 0.56, 1.12, 0.15);
          g.add(inner);
        });

        this._addCuteEyes(g, { y: 0.66, z: 0.66, spacing: 0.27, size: 0.095 });
        break;
      }

      case 'fish': {
        const orange = this._mat(0xff6b35);
        const white = this._mat(0xffffff);

        const body = new THREE.Mesh(new THREE.SphereGeometry(0.85, 26, 26), orange);
        body.scale.set(1.25, 0.88, 0.68);
        g.add(body);

        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.11, 12, 28), white);
        stripe.rotation.y = Math.PI / 2;
        stripe.scale.set(0.78, 1.05, 1);
        g.add(stripe);

        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.78, 4), orange);
        tail.rotation.z = -Math.PI / 2;
        tail.position.x = -1.25;
        tail.scale.set(1, 1, 0.35);
        g.add(tail);

        const topFin = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.5, 12), orange);
        topFin.position.set(-0.1, 0.82, 0);
        topFin.rotation.z = 0.35;
        g.add(topFin);

        // Side eyes for fish
        const eyeMat = this._mat(0x1d1e2c);
        const shineMat = this._mat(0xffffff);
        [-1, 1].forEach(dir => {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), eyeMat);
          eye.position.set(0.62, 0.16, dir * 0.45);
          g.add(eye);
          const shine = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), shineMat);
          shine.position.set(0.68, 0.2, dir * 0.53);
          g.add(shine);
        });
        break;
      }

      /* ---------------- 2. FRUITS ---------------- */
      case 'apple': {
        const red = this._mat(0xff3b30, { roughness: 0.2 });
        const apple = new THREE.Mesh(new THREE.SphereGeometry(0.95, 28, 28), red);
        apple.scale.set(1.05, 0.96, 1.05);
        g.add(apple);

        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.45, 12), this._mat(0x6f4e37));
        stem.position.y = 0.98;
        stem.rotation.z = -0.15;
        g.add(stem);

        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), this._mat(0x38b000));
        leaf.scale.set(1.4, 0.35, 0.7);
        leaf.position.set(0.28, 1.05, 0);
        leaf.rotation.z = 0.35;
        g.add(leaf);

        this._addCuteEyes(g, { y: 0.1, z: 0.92, spacing: 0.3, size: 0.11 });
        break;
      }

      case 'banana': {
        const yellow = this._mat(0xffea00, { roughness: 0.28 });
        const tipMat = this._mat(0x7f4f24);
        const arc = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.34, 20, 32, Math.PI * 0.78), yellow);
        arc.rotation.z = Math.PI * 0.62;
        arc.position.set(0.25, 0.1, 0);
        g.add(arc);

        const topTip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.25, 12), tipMat);
        topTip.position.set(-0.2, 1.12, 0);
        topTip.rotation.z = 0.5;
        g.add(topTip);

        this._addCuteEyes(g, { y: 0.1, z: 0.34, spacing: 0.2, size: 0.09 });
        break;
      }

      case 'orange': {
        const orangeMat = this._mat(0xff8800, { roughness: 0.38 });
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.98, 28, 28), orangeMat);
        g.add(sphere);

        const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), this._mat(0x2dc653));
        leaf.scale.set(1.4, 0.32, 0.75);
        leaf.position.set(0.2, 1.0, 0);
        leaf.rotation.z = 0.25;
        g.add(leaf);

        this._addCuteEyes(g, { y: 0.1, z: 0.92, spacing: 0.32, size: 0.11 });
        break;
      }

      case 'grape': {
        const purple = this._mat(0x9d4edd, { roughness: 0.22 });
        const coords = [
          [-0.38, 0.48, 0], [0, 0.52, 0.12], [0.38, 0.48, 0],
          [-0.48, 0.1, 0.05], [-0.15, 0.12, 0.25], [0.18, 0.12, 0.25], [0.48, 0.1, 0.05],
          [-0.28, -0.28, 0.1], [0.05, -0.26, 0.24], [0.3, -0.28, 0.1],
          [-0.12, -0.62, 0.12], [0.15, -0.62, 0.12],
          [0, -0.92, 0.08]
        ];
        coords.forEach(([x, y, z]) => {
          const b = new THREE.Mesh(new THREE.SphereGeometry(0.31, 18, 18), purple);
          b.position.set(x, y, z);
          g.add(b);
        });

        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.45, 12), this._mat(0x52b788));
        stem.position.y = 0.95;
        g.add(stem);

        this._addCuteEyes(g, { y: 0.18, z: 0.53, spacing: 0.24, size: 0.09 });
        break;
      }

      case 'pear': {
        const green = this._mat(0xaacc00, { roughness: 0.28 });
        const bottom = new THREE.Mesh(new THREE.SphereGeometry(0.85, 26, 26), green);
        bottom.position.y = -0.28;
        g.add(bottom);

        const top = new THREE.Mesh(new THREE.SphereGeometry(0.56, 24, 24), green);
        top.position.y = 0.5;
        g.add(top);

        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.35, 12), this._mat(0x6f4e37));
        stem.position.y = 1.12;
        g.add(stem);

        this._addCuteEyes(g, { y: -0.1, z: 0.78, spacing: 0.28, size: 0.1 });
        break;
      }

      /* ---------------- 3. VEHICLES ---------------- */
      case 'car': {
        const red = this._mat(0xff4d6d, { roughness: 0.2 });
        const glass = this._mat(0x90e0ef, { roughness: 0.1 });
        const wheelMat = this._mat(0x2b2d42);

        const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.62, 1.15), red);
        base.position.y = -0.2;
        g.add(base);

        const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.58, 0.98), glass);
        cabin.position.set(-0.1, 0.35, 0);
        g.add(cabin);

        const roof = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 1.02), red);
        roof.position.set(-0.1, 0.66, 0);
        g.add(roof);

        [[-0.65, -0.52, 0.58], [0.65, -0.52, 0.58], [-0.65, -0.52, -0.58], [0.65, -0.52, -0.58]].forEach(([x, y, z]) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 20), wheelMat);
          w.rotation.x = Math.PI / 2;
          w.position.set(x, y, z);
          g.add(w);
        });

        // Headlights
        [-0.35, 0.35].forEach(z => {
          const hl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), this._mat(0xfff3b0, { emissive: 0xffd166, emissiveIntensity: 0.5 }));
          hl.position.set(1.05, -0.15, z);
          g.add(hl);
        });
        break;
      }

      case 'bus': {
        const yellow = this._mat(0xffbe0b, { roughness: 0.28 });
        const glass = this._mat(0xa2d2ff, { roughness: 0.12 });
        const wheelMat = this._mat(0x2b2d42);

        const body = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.15, 1.12), yellow);
        body.position.y = 0.08;
        g.add(body);

        const winStrip = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.42, 1.16), glass);
        winStrip.position.y = 0.28;
        g.add(winStrip);

        [[-0.75, -0.55, 0.56], [0.75, -0.55, 0.56], [-0.75, -0.55, -0.56], [0.75, -0.55, -0.56]].forEach(([x, y, z]) => {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 20), wheelMat);
          w.rotation.x = Math.PI / 2;
          w.position.set(x, y, z);
          g.add(w);
        });
        break;
      }

      case 'plane': {
        const white = this._mat(0xffffff);
        const blue = this._mat(0x00b4d8);
        const red = this._mat(0xff595e);

        const fuselage = this._createCapsule(0.42, 1.4, 0xffffff);
        fuselage.rotation.z = Math.PI / 2;
        g.add(fuselage);

        const wings = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.1, 2.35), blue);
        wings.position.set(0.1, 0, 0);
        g.add(wings);

        const tailFin = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.65, 4), red);
        tailFin.position.set(-0.85, 0.45, 0);
        g.add(tailFin);

        const prop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.14), red);
        prop.position.set(1.18, 0, 0);
        prop.name = 'propeller';
        g.add(prop);
        break;
      }

      case 'rocket': {
        const bodyMat = this._mat(0xf8f9fa, { roughness: 0.2 });
        const red = this._mat(0xff4757);
        const glass = this._mat(0x48cae4);

        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.55, 1.35, 24), bodyMat);
        g.add(cyl);

        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.7, 24), red);
        nose.position.y = 1.02;
        g.add(nose);

        const porthole = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 18), glass);
        porthole.position.set(0, 0.2, 0.4);
        g.add(porthole);

        for (let i = 0; i < 3; i++) {
          const angle = (i * Math.PI * 2) / 3;
          const fin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.45), red);
          fin.position.set(Math.sin(angle) * 0.58, -0.5, Math.cos(angle) * 0.58);
          fin.rotation.y = angle;
          g.add(fin);
        }

        const flame = new THREE.Mesh(
          new THREE.ConeGeometry(0.32, 0.62, 16),
          this._mat(0xffbe0b, { emissive: 0xfb5607, emissiveIntensity: 0.6 })
        );
        flame.rotation.x = Math.PI;
        flame.position.y = -0.95;
        g.add(flame);
        break;
      }

      case 'boat': {
        const hullMat = this._mat(0xe63946);
        const hull = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.7, 0.55, 20), hullMat);
        hull.scale.set(1.2, 1, 0.68);
        hull.position.y = -0.45;
        g.add(hull);

        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 12), this._mat(0x8d5524));
        mast.position.y = 0.5;
        g.add(mast);

        const sailShape = new THREE.Shape();
        sailShape.moveTo(0, 0);
        sailShape.lineTo(0.95, 0.1);
        sailShape.lineTo(0, 1.25);
        sailShape.closePath();
        const sailGeo = new THREE.ExtrudeGeometry(sailShape, { depth: 0.06, bevelEnabled: false });
        const sail = new THREE.Mesh(sailGeo, this._mat(0xffffff));
        sail.position.set(0.05, -0.05, -0.03);
        g.add(sail);
        break;
      }

      /* ---------------- 4. NATURE ---------------- */
      case 'sun': {
        const gold = this._mat(0xffd60a, { emissive: 0xffaa00, emissiveIntensity: 0.28 });
        const core = new THREE.Mesh(new THREE.SphereGeometry(0.82, 28, 28), gold);
        g.add(core);

        const rayMat = this._mat(0xff9e00, { emissive: 0xff8800, emissiveIntensity: 0.25 });
        for (let i = 0; i < 10; i++) {
          const angle = (i * Math.PI * 2) / 10;
          const ray = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 12), rayMat);
          ray.position.set(Math.cos(angle) * 1.08, Math.sin(angle) * 1.08, 0);
          ray.rotation.z = angle - Math.PI / 2;
          g.add(ray);
        }

        this._addCuteEyes(g, { y: 0.1, z: 0.76, spacing: 0.28, size: 0.1 });
        break;
      }

      case 'moon': {
        const yellow = this._mat(0xffe66d, { emissive: 0xf4a261, emissiveIntensity: 0.18 });
        const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.34, 20, 36, Math.PI * 1.25), yellow);
        crescent.rotation.z = Math.PI * 0.4;
        g.add(crescent);

        const miniStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), this._mat(0xffffff, { emissive: 0xfff3b0, emissiveIntensity: 0.5 }));
        miniStar.position.set(0.45, 0.35, 0.15);
        g.add(miniStar);
        break;
      }

      case 'star': {
        const shape = new THREE.Shape();
        const outer = 1.12;
        const inner = 0.52;
        for (let i = 0; i < 10; i++) {
          const r = i % 2 === 0 ? outer : inner;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          const x = Math.cos(a) * r;
          const y = -Math.sin(a) * r;
          if (i === 0) shape.moveTo(x, y);
          else shape.lineTo(x, y);
        }
        shape.closePath();

        const starGeo = new THREE.ExtrudeGeometry(shape, {
          depth: 0.36,
          bevelEnabled: true,
          bevelThickness: 0.12,
          bevelSize: 0.1,
          bevelSegments: 4
        });
        starGeo.center();
        const starMesh = new THREE.Mesh(
          starGeo,
          this._mat(0xffd166, { roughness: 0.22, emissive: 0xffb703, emissiveIntensity: 0.2 })
        );
        g.add(starMesh);

        this._addCuteEyes(g, { y: 0.05, z: 0.28, spacing: 0.24, size: 0.095 });
        break;
      }

      case 'tree': {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.0, 16), this._mat(0x8d5524));
        trunk.position.y = -0.58;
        g.add(trunk);

        const leafMat = this._mat(0x38b000);
        [[0, 0.28, 0, 0.82], [-0.45, 0.05, 0.2, 0.55], [0.45, 0.08, 0.15, 0.55], [0, 0.78, 0, 0.6]].forEach(([x, y, z, r]) => {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 20), leafMat);
          puff.position.set(x, y, z);
          g.add(puff);
        });

        // Little red apples on tree
        const red = this._mat(0xff4d6d);
        [[-0.35, 0.35, 0.65], [0.38, 0.2, 0.6], [0.05, 0.75, 0.55]].forEach(([x, y, z]) => {
          const ap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), red);
          ap.position.set(x, y, z);
          g.add(ap);
        });
        break;
      }

      case 'cloud': {
        const white = this._mat(0xffffff, { roughness: 0.35 });
        [[0, 0.15, 0, 0.72], [-0.62, -0.05, 0, 0.54], [0.62, -0.05, 0, 0.54], [0.22, 0.45, 0, 0.5], [-0.25, 0.42, 0, 0.48]].forEach(([x, y, z, r]) => {
          const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 22), white);
          puff.position.set(x, y, z);
          g.add(puff);
        });
        this._addCuteEyes(g, { y: 0.12, z: 0.68, spacing: 0.28, size: 0.1 });
        break;
      }

      /* ---------------- 5. TOYS ---------------- */
      case 'ball': {
        const colors = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93, 0xffffff];
        for (let i = 0; i < 6; i++) {
          const slice = new THREE.Mesh(
            new THREE.SphereGeometry(0.98, 24, 24, (i * Math.PI) / 3, Math.PI / 3),
            this._mat(colors[i], { roughness: 0.2 })
          );
          g.add(slice);
        }
        const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 16), this._mat(0xffffff));
        capTop.position.y = 0.86;
        g.add(capTop);
        break;
      }

      case 'robot': {
        const teal = this._mat(0x4cc9f0, { metalness: 0.25, roughness: 0.25 });
        const silver = this._mat(0xe2e8f0, { metalness: 0.3, roughness: 0.3 });
        const yellow = this._mat(0xffd166, { emissive: 0xffb703, emissiveIntensity: 0.5 });

        const body = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.0, 0.82), teal);
        body.position.y = -0.35;
        g.add(body);

        const screen = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.48, 0.08), this._mat(0x1d3557));
        screen.position.set(0, -0.32, 0.42);
        g.add(screen);

        const head = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.76, 0.76), silver);
        head.position.y = 0.62;
        g.add(head);

        const antennaStick = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.35, 10), silver);
        antennaStick.position.y = 1.15;
        g.add(antennaStick);

        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), this._mat(0xff595e, { emissive: 0xff595e, emissiveIntensity: 0.6 }));
        bulb.position.y = 1.34;
        g.add(bulb);

        [-0.22, 0.22].forEach(x => {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 14, 14), yellow);
          eye.position.set(x, 0.64, 0.39);
          g.add(eye);
        });

        [-0.75, 0.75].forEach(x => {
          const arm = this._createCapsule(0.13, 0.48, 0xe2e8f0);
          arm.position.set(x, -0.25, 0);
          g.add(arm);
        });
        break;
      }

      case 'cake': {
        const sponge = this._mat(0xffcad4);
        const cream = this._mat(0xffffff);
        const pink = this._mat(0xff5d8f);

        const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.62, 28), sponge);
        tier1.position.y = -0.45;
        g.add(tier1);

        const icing1 = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.16, 28), cream);
        icing1.position.y = -0.12;
        g.add(icing1);

        const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.52, 26), pink);
        tier2.position.y = 0.2;
        g.add(tier2);

        const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.46, 14), this._mat(0x4cc9f0));
        candle.position.y = 0.68;
        g.add(candle);

        const flame = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 14, 14),
          this._mat(0xffd166, { emissive: 0xff9f1c, emissiveIntensity: 0.8 })
        );
        flame.scale.set(0.8, 1.4, 0.8);
        flame.position.y = 1.0;
        g.add(flame);
        break;
      }

      case 'crown': {
        const gold = this._mat(0xffd166, { metalness: 0.45, roughness: 0.2 });
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.78, 0.55, 28), gold);
        band.position.y = -0.25;
        g.add(band);

        const gems = [0xff595e, 0x06d6a0, 0x4cc9f0, 0x9b5de5, 0xff595e, 0x06d6a0];
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI * 2) / 6;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.62, 12), gold);
          spike.position.set(Math.sin(a) * 0.76, 0.3, Math.cos(a) * 0.76);
          g.add(spike);

          const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), gold);
          pearl.position.set(Math.sin(a) * 0.76, 0.62, Math.cos(a) * 0.76);
          g.add(pearl);

          const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), this._mat(gems[i]));
          gem.position.set(Math.sin(a) * 0.85, -0.22, Math.cos(a) * 0.85);
          g.add(gem);
        }
        break;
      }

      case 'heart':
      default: {
        const s = new THREE.Shape();
        s.moveTo(0, -0.85);
        s.bezierCurveTo(0.95, -0.25, 1.25, 0.55, 0.62, 0.92);
        s.bezierCurveTo(0.25, 1.12, 0, 0.82, 0, 0.62);
        s.bezierCurveTo(0, 0.82, -0.25, 1.12, -0.62, 0.92);
        s.bezierCurveTo(-1.25, 0.55, -0.95, -0.25, 0, -0.85);

        const heartGeo = new THREE.ExtrudeGeometry(s, {
          depth: 0.42,
          bevelEnabled: true,
          bevelThickness: 0.16,
          bevelSize: 0.14,
          bevelSegments: 6
        });
        heartGeo.center();
        const heart = new THREE.Mesh(heartGeo, this._mat(0xff4d6d, { roughness: 0.18 }));
        g.add(heart);

        this._addCuteEyes(g, { y: 0.1, z: 0.34, spacing: 0.28, size: 0.1 });
        break;
      }
    }

    return g;
  }

  /* ========================================================================
     TOUCH & MOUSE INTERACTION + RENDER LOOP
     ======================================================================== */

  _bindEvents() {
    const el = this.renderer.domElement;

    el.addEventListener('pointerdown', e => {
      this.isDragging = true;
      this.dragMoved = false;
      this.prevPointer = { x: e.clientX, y: e.clientY };
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('pointermove', e => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.prevPointer.x;
      const dy = e.clientY - this.prevPointer.y;
      if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 8) {
        this.dragMoved = true;
      }
      this.prevPointer = { x: e.clientX, y: e.clientY };

      if (this.mode !== 'quiz' && this.activeModel) {
        this.activeModel.rotation.y += dx * 0.012;
        this.activeModel.rotation.x = Math.max(-0.45, Math.min(0.45, this.activeModel.rotation.x + dy * 0.006));
      }
    });

    window.addEventListener('pointerup', e => {
      if (!this.isDragging) return;
      this.isDragging = false;

      // Smoothly level X tilt after drag
      if (this.activeModel) {
        gsap.to(this.activeModel.rotation, { x: 0, duration: 0.4, ease: 'power2.out' });
      }

      if (!this.dragMoved) {
        this._handleTap(e.clientX, e.clientY);
      }
    });

    window.addEventListener('resize', () => {
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this._updateCameraForAspect(w, h);
      this.renderer.setSize(w, h);
    });
  }

  _handleTap(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);

    if (this.mode === 'quiz') {
      const hits = this.raycaster.intersectObjects(this.quizRoot.children, true);
      if (hits.length > 0) {
        let obj = hits[0].object;
        while (obj && !obj.userData.quizWordId && !obj.userData.wordId) {
          obj = obj.parent;
        }
        const pickedId = obj && (obj.userData.quizWordId || obj.userData.wordId);
        if (pickedId) {
          this.onQuizPick(pickedId);
        }
      }
    } else if (this.activeModel) {
      const hits = this.raycaster.intersectObjects([this.activeModel, this.mainIsland], true);
      if (hits.length > 0) {
        this.onModelTap();
      }
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const t = this.clock.getElapsedTime();

    // Gentle idle toy rotation when user isn't dragging
    if (!this.isDragging && this.activeModel && this.mode !== 'quiz') {
      this.activeModel.rotation.y += 0.008;
      const prop = this.activeModel.getObjectByName('propeller');
      if (prop) prop.rotation.x += 0.35;
    }

    // Quiz choices gentle rotation
    if (this.mode === 'quiz') {
      this.quizGroups.forEach((slot, idx) => {
        if (slot.userData.toy) {
          slot.userData.toy.rotation.y = Math.sin(t * 1.1 + idx) * 0.45;
        }
      });
    }

    // Drifting sky clouds
    this.clouds.forEach(c => {
      c.position.x += c.userData.speed * 0.012;
      c.position.y = c.userData.baseY + Math.sin(t * 0.8 + c.userData.phase) * 0.12;
      if (c.position.x > 8.5) c.position.x = -8.5;
    });

    this.renderer.render(this.scene, this.camera);
  }
}

window.SunnyWorld3D = SunnyWorld3D;
