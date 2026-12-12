// Metro Dash — AAA 3D Endless Runner (Three.js)

(() => {
  const LANES = [-3.0, 0, 3.0];
  const SEGMENT_LENGTH = 24;
  const NUM_SEGMENTS = 10;
  const GRAVITY = -43;
  const JUMP_VEL = 16.4;
  const SNEAKER_JUMP_VEL = 22.8;
  const BASE_SPEED = 23;
  const MAX_SPEED = 52;

  // DOM Elements
  const container = document.getElementById('game-container');
  const hudEl = document.getElementById('hud');
  const startScreen = document.getElementById('start-screen');
  const settingsScreen = document.getElementById('settings-screen');
  const missionsScreen = document.getElementById('missions-screen');
  const pauseScreen = document.getElementById('pause-screen');
  const gameoverScreen = document.getElementById('gameover-screen');

  const hudScore = document.getElementById('hud-score');
  const hudCoins = document.getElementById('hud-coins');
  const hudMultiplier = document.getElementById('hud-multiplier');
  const timeBadge = document.getElementById('time-badge');
  const powerupBarsEl = document.getElementById('powerup-bars');
  const hbBadge = document.getElementById('hoverboard-hint');
  const hbCountEl = document.getElementById('hb-count');
  const missionHudText = document.getElementById('mission-hud-text');
  const stumbleWarnEl = document.getElementById('stumble-warning');
  const toastContainer = document.getElementById('toast-container');

  const menuHighScoreEl = document.getElementById('menu-highscore');
  const menuBankEl = document.getElementById('menu-bank');
  const charCardsEl = document.getElementById('char-cards');
  const missionsListEl = document.getElementById('missions-list');

  const finalScoreEl = document.getElementById('final-score');
  const finalCoinsEl = document.getElementById('final-coins');
  const finalDistEl = document.getElementById('final-distance');
  const finalNearMissEl = document.getElementById('final-nearmiss');
  const finalBestEl = document.getElementById('final-best');
  const newRecordBanner = document.getElementById('new-record-banner');

  const btnPlay = document.getElementById('btn-play');
  const btnMissions = document.getElementById('btn-missions');
  const btnCloseMissions = document.getElementById('btn-close-missions');
  const btnSettings = document.getElementById('btn-settings');
  const btnPauseSettings = document.getElementById('btn-pause-settings');
  const btnCloseSettings = document.getElementById('btn-close-settings');
  const btnPause = document.getElementById('btn-pause');
  const btnMute = document.getElementById('btn-mute');
  const btnResume = document.getElementById('btn-resume');
  const btnRestartPause = document.getElementById('btn-restart-pause');
  const btnRetry = document.getElementById('btn-retry');
  const btnMenu = document.getElementById('btn-menu');

  const qualityPills = document.querySelectorAll('.q-pill');
  const sliderMusic = document.getElementById('slider-music');
  const sliderSfx = document.getElementById('slider-sfx');
  const musicVolVal = document.getElementById('music-vol-val');
  const sfxVolVal = document.getElementById('sfx-vol-val');

  // Persistent Data
  let highScore = parseInt(localStorage.getItem('metrodash_highscore') || '0', 10);
  let coinBank = parseInt(localStorage.getItem('metrodash_bank') || '0', 10);
  let unlockedChars = JSON.parse(localStorage.getItem('metrodash_unlocked') || '["jake"]');
  let selectedCharId = localStorage.getItem('metrodash_char') || 'jake';
  let graphicsQuality = localStorage.getItem('metrodash_quality') || 'high';

  const CHARACTERS = [
    { id: 'jake', name: 'Jake', price: 0, hoodie: 0xff4757, cap: 0x1e90ff, pants: 0x2f3542, swatch: '#ff4757' },
    { id: 'tricky', name: 'Tricky', price: 150, hoodie: 0x9b59b6, cap: 0xf1c40f, pants: 0x1e272e, swatch: '#9b59b6' },
    { id: 'cyber', name: 'Cyber', price: 350, hoodie: 0x00d2d3, cap: 0x0a3d62, pants: 0x192a56, swatch: '#00d2d3' },
  ];

  // Missions
  let missions = JSON.parse(localStorage.getItem('metrodash_missions') || 'null') || [
    { id: 'coins', label: 'Collect 50 Coins', target: 50, progress: 0, reward: 100, done: false },
    { id: 'dist', label: 'Run 600m Distance', target: 600, progress: 0, reward: 120, done: false },
    { id: 'nearmiss', label: '3 Near Misses', target: 3, progress: 0, reward: 150, done: false },
  ];

  function saveMissions() {
    localStorage.setItem('metrodash_missions', JSON.stringify(missions));
  }

  let state = 'menu'; // 'menu' | 'playing' | 'paused' | 'gameover'
  let settingsReturnTo = 'menu';

  // ==================== PROCEDURAL TEXTURES ====================
  function makeNoiseTexture(baseHex, variance, repeatX, repeatY) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const c = new THREE.Color(baseHex);
    const r0 = Math.floor(c.r * 255), g0 = Math.floor(c.g * 255), b0 = Math.floor(c.b * 255);
    const img = ctx.createImageData(128, 128);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (Math.random() - 0.5) * variance;
      img.data[i] = Math.max(0, Math.min(255, r0 + n));
      img.data[i + 1] = Math.max(0, Math.min(255, g0 + n));
      img.data[i + 2] = Math.max(0, Math.min(255, b0 + n));
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    return tex;
  }

  function makeFacadeTexture(style) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    if (style === 'glass') {
      const grad = ctx.createLinearGradient(0, 0, 256, 512);
      grad.addColorStop(0, '#1e3c5a');
      grad.addColorStop(0.5, '#2b5876');
      grad.addColorStop(1, '#16293d');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 512);

      for (let y = 8; y < 504; y += 32) {
        for (let x = 8; x < 248; x += 32) {
          const lit = Math.random() > 0.35;
          ctx.fillStyle = lit ? 'rgba(180, 235, 255, 0.72)' : 'rgba(14, 28, 46, 0.85)';
          ctx.fillRect(x, y, 24, 24);
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 14, y);
          ctx.lineTo(x, y + 18);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#0f1c2e';
        ctx.fillRect(0, y + 26, 256, 4);
      }
    } else if (style === 'brick') {
      ctx.fillStyle = '#7c3f34';
      ctx.fillRect(0, 0, 256, 512);
      ctx.fillStyle = 'rgba(40, 18, 14, 0.25)';
      for (let y = 0; y < 512; y += 12) {
        ctx.fillRect(0, y, 256, 2);
        const offset = (y / 12) % 2 === 0 ? 0 : 14;
        for (let x = offset; x < 256; x += 28) ctx.fillRect(x, y, 2, 12);
      }
      for (let y = 24; y < 480; y += 56) {
        for (let x = 22; x < 230; x += 56) {
          ctx.fillStyle = '#d7ccc8';
          ctx.fillRect(x - 3, y - 3, 34, 42);
          ctx.fillStyle = Math.random() > 0.3 ? '#ffe082' : '#1b2638';
          ctx.fillRect(x, y, 28, 34);
          ctx.fillStyle = '#bcaaa4';
          ctx.fillRect(x - 5, y + 36, 38, 5);
        }
      }
    } else {
      ctx.fillStyle = '#4c5666';
      ctx.fillRect(0, 0, 256, 512);
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      for (let y = 0; y < 512; y += 44) ctx.fillRect(0, y, 256, 4);
      for (let y = 14; y < 490; y += 44) {
        for (let x = 16; x < 240; x += 44) {
          ctx.fillStyle = '#242c38';
          ctx.fillRect(x - 2, y - 2, 32, 30);
          ctx.fillStyle = Math.random() > 0.28 ? '#ffd54f' : '#1a2332';
          ctx.fillRect(x, y, 28, 26);
        }
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function makeSignTexture(text, bg, fg) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 56);
    ctx.fillStyle = fg;
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 34);
    return new THREE.CanvasTexture(canvas);
  }

  function makeHazardTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f4f7fc';
    ctx.fillRect(0, 0, 128, 64);
    ctx.fillStyle = '#ff2e4c';
    for (let x = -64; x < 192; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 16, 0);
      ctx.lineTo(x + 48, 64);
      ctx.lineTo(x + 32, 64);
      ctx.closePath();
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  const gravelTex = makeNoiseTexture(0x525a66, 48, 2, 10);
  const asphaltTex = makeNoiseTexture(0x3a414c, 26, 4, 8);
  const woodTex = makeNoiseTexture(0x5e3e27, 36, 1, 1);
  const hazardTex = makeHazardTexture();

  // ==================== THREE.JS CORE & QUALITY ====================
  const scene = new THREE.Scene();
  const skyColor = new THREE.Color(0x6ec6ff);
  scene.background = skyColor;
  scene.fog = new THREE.FogExp2(0x88d4ff, 0.0075);

  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 260);
  camera.position.set(0, 4.8, 8.6);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const hemiLight = new THREE.HemisphereLight(0xdff4ff, 0x3b4a66, 0.85);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff5e0, 1.05);
  dirLight.position.set(18, 34, 18);
  dirLight.shadow.camera.near = 5;
  dirLight.shadow.camera.far = 95;
  const d = 26;
  dirLight.shadow.camera.left = -d;
  dirLight.shadow.camera.right = d;
  dirLight.shadow.camera.top = d;
  dirLight.shadow.camera.bottom = -d;
  scene.add(dirLight);

  function applyGraphicsQuality(q) {
    graphicsQuality = q;
    localStorage.setItem('metrodash_quality', q);
    if (q === 'low') {
      renderer.setPixelRatio(1);
      renderer.shadowMap.enabled = false;
      dirLight.castShadow = false;
    } else if (q === 'medium') {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
      renderer.shadowMap.enabled = true;
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(512, 512);
    } else if (q === 'high') {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
      renderer.shadowMap.enabled = true;
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(1024, 1024);
    } else {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(2048, 2048);
    }
    if (dirLight.shadow.map) {
      dirLight.shadow.map.dispose();
      dirLight.shadow.map = null;
    }
    qualityPills.forEach(p => p.classList.toggle('active', p.dataset.q === q));
  }
  applyGraphicsQuality(graphicsQuality);

  // Materials
  const MAT = {
    ground: new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.9, metalness: 0.05 }),
    ballast: new THREE.MeshStandardMaterial({ map: gravelTex, roughness: 0.95 }),
    rail: new THREE.MeshStandardMaterial({ color: 0xcfd8e3, metalness: 0.85, roughness: 0.22 }),
    sleeper: new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.85 }),
    curb: new THREE.MeshStandardMaterial({ color: 0x8e99a8, roughness: 0.7 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x627084, metalness: 0.65, roughness: 0.35 }),
    coin: new THREE.MeshStandardMaterial({ color: 0xffd11a, emissive: 0x774e00, metalness: 0.85, roughness: 0.18 }),
    coinInner: new THREE.MeshStandardMaterial({ color: 0xffea70, emissive: 0x553300, metalness: 0.9, roughness: 0.15 }),
    hazard: new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.5 }),
    barrierYellow: new THREE.MeshStandardMaterial({ color: 0xffb800, roughness: 0.4 }),
    trainBodies: [
      new THREE.MeshStandardMaterial({ color: 0x1976d2, metalness: 0.4, roughness: 0.3 }),
      new THREE.MeshStandardMaterial({ color: 0xd32f2f, metalness: 0.4, roughness: 0.3 }),
      new THREE.MeshStandardMaterial({ color: 0x388e3c, metalness: 0.4, roughness: 0.3 }),
    ],
    trainRoof: new THREE.MeshStandardMaterial({ color: 0xcfd8dc, metalness: 0.45, roughness: 0.4 }),
    trainWindow: new THREE.MeshStandardMaterial({ color: 0x101c30, metalness: 0.75, roughness: 0.1 }),
    trainHeadlight: new THREE.MeshBasicMaterial({ color: 0xfff8b0 }),
    trainBeam: new THREE.MeshBasicMaterial({ color: 0xfff59d, transparent: true, opacity: 0.16, depthWrite: false }),
    ramp: new THREE.MeshStandardMaterial({ color: 0xff9100, roughness: 0.5 }),
    magnet: new THREE.MeshStandardMaterial({ color: 0xff2a55, emissive: 0x660015, metalness: 0.4 }),
    jetpack: new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x004466, metalness: 0.5 }),
    multiplier: new THREE.MeshStandardMaterial({ color: 0xaa00ff, emissive: 0x330055, metalness: 0.5 }),
    hoverPickup: new THREE.MeshStandardMaterial({ color: 0x2ee568, emissive: 0x004411, metalness: 0.4 }),
    sneakers: new THREE.MeshStandardMaterial({ color: 0xffea00, emissive: 0x554400 }),
    mystery: new THREE.MeshStandardMaterial({ color: 0xff6d00, emissive: 0x552200, metalness: 0.3, roughness: 0.3 }),
  };

  const bldgMats = [
    new THREE.MeshStandardMaterial({ map: makeFacadeTexture('glass'), metalness: 0.45, roughness: 0.25 }),
    new THREE.MeshStandardMaterial({ map: makeFacadeTexture('brick'), roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ map: makeFacadeTexture('concrete'), roughness: 0.75 }),
  ];

  const signMats = [
    new THREE.MeshBasicMaterial({ map: makeSignTexture('METRO MART', '#0d1b2a', '#00e5ff') }),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('CITY CAFE', '#2b1208', '#ffcf24') }),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('ARCADE 24H', '#1f0836', '#ff2a85') }),
    new THREE.MeshBasicMaterial({ map: makeSignTexture('SUBWAY PLAZA', '#0b2b18', '#39ef74') }),
  ];

  // Shared Geometries (Performance Optimization)
  const SHARED = {
    sleeper: new THREE.BoxGeometry(2.15, 0.1, 0.4),
    rail: new THREE.BoxGeometry(0.12, 0.15, SEGMENT_LENGTH),
    coinOuter: new THREE.CylinderGeometry(0.44, 0.44, 0.11, 16),
    coinInner: new THREE.CylinderGeometry(0.28, 0.28, 0.13, 12),
    particle: new THREE.BoxGeometry(0.2, 0.2, 0.2),
  };

  // Distant City Skyline (Horizon Backdrop)
  const skylineGroup = new THREE.Group();
  const skylineMat = new THREE.MeshBasicMaterial({ color: 0x1b2b48, transparent: true, opacity: 0.55 });
  for (let sx = -110; sx <= 110; sx += 14) {
    if (Math.abs(sx) < 12) continue;
    const sh = 26 + Math.random() * 44;
    const tower = new THREE.Mesh(new THREE.BoxGeometry(10, sh, 10), skylineMat);
    tower.position.set(sx, sh / 2 - 2, -210);
    skylineGroup.add(tower);
  }
  scene.add(skylineGroup);

  // ==================== REALISTIC BUILDINGS & TRACKS ====================
  function createRealisticBuilding(side, bz) {
    const bGroup = new THREE.Group();
    const styleIdx = Math.floor(Math.random() * bldgMats.length);
    const h = 13 + Math.random() * 18;
    const w = 6.0 + Math.random() * 3.5;
    const dLen = 7.4;

    const baseH = 3.2;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, baseH, dLen), MAT.curb);
    base.position.set(0, baseH / 2 - 0.2, 0);
    bGroup.add(base);

    const shopWin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.0, dLen * 0.7), MAT.trainWindow);
    shopWin.position.set(-side * (w / 2 + 0.14), 1.3, 0);
    bGroup.add(shopWin);

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.22, dLen * 0.78),
      MAT.trainBodies[styleIdx % MAT.trainBodies.length]
    );
    awning.position.set(-side * (w / 2 + 0.45), 2.55, 0);
    awning.rotation.z = side * 0.2;
    bGroup.add(awning);

    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.85, 3.6),
      signMats[Math.floor(Math.random() * signMats.length)]
    );
    sign.position.set(-side * (w / 2 + 0.2), 3.25, 0);
    bGroup.add(sign);

    const bodyH = h - baseH;
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, bodyH, dLen - 0.2), bldgMats[styleIdx]);
    bldg.position.set(0, baseH + bodyH / 2 - 0.2, 0);
    bGroup.add(bldg);

    const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.45, dLen + 0.1), MAT.curb);
    cornice.position.set(0, h - 0.1, 0);
    bGroup.add(cornice);

    const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 2.0), MAT.steel);
    hvac.position.set(-0.5, h + 0.55, -1.2);
    bGroup.add(hvac);

    if (h > 22) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 4.5, 6), MAT.steel);
      spire.position.set(0, h + 2.25, 0);
      bGroup.add(spire);
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff1744 })
      );
      beacon.position.set(0, h + 4.5, 0);
      bGroup.add(beacon);
    }

    bGroup.position.set(side * (9.8 + w / 2), 0, bz);
    return bGroup;
  }

  const segments = [];

  function createTrackSegment(zPos, index) {
    const group = new THREE.Group();
    group.position.z = zPos;

    const bed = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.4, SEGMENT_LENGTH), MAT.ground);
    bed.position.y = -0.2;
    bed.receiveShadow = true;
    group.add(bed);

    [-6.6, 6.6].forEach(cx => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.75, SEGMENT_LENGTH), MAT.curb);
      curb.position.set(cx, 0.18, 0);
      curb.receiveShadow = true;
      group.add(curb);
    });

    // Instanced sleepers for high performance (36 sleepers -> 1 draw call per segment)
    const sleeperInst = new THREE.InstancedMesh(SHARED.sleeper, MAT.sleeper, 36);
    const dummy = new THREE.Object3D();
    let sIdx = 0;

    LANES.forEach(lx => {
      const bal = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.06, SEGMENT_LENGTH), MAT.ballast);
      bal.position.set(lx, 0.02, 0);
      bal.receiveShadow = true;
      group.add(bal);

      for (let sz = -SEGMENT_LENGTH / 2 + 1; sz < SEGMENT_LENGTH / 2; sz += 2.0) {
        dummy.position.set(lx, 0.06, sz);
        dummy.updateMatrix();
        sleeperInst.setMatrixAt(sIdx++, dummy.matrix);
      }

      [-0.78, 0.78].forEach(rx => {
        const rail = new THREE.Mesh(SHARED.rail, MAT.rail);
        rail.position.set(lx + rx, 0.14, 0);
        group.add(rail);
      });
    });
    group.add(sleeperInst);

    // Overhead Steel Catenary Gantry
    const gantry = new THREE.Group();
    [-6.3, 6.3].forEach(px => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.28, 6.2, 0.28), MAT.steel);
      col.position.set(px, 3.1, 0);
      gantry.add(col);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.28, 0.3), MAT.steel);
    beam.position.set(0, 6.1, 0);
    gantry.add(beam);

    LANES.forEach(lx => {
      const wire = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, SEGMENT_LENGTH), MAT.steel);
      wire.position.set(lx, 5.75, 0);
      gantry.add(wire);
    });
    group.add(gantry);

    // Trackside Railway Signal Post on alternating segments
    if (index % 2 === 0) {
      const sigPost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 6), MAT.steel);
      sigPost.position.set(-5.8, 1.6, -4);
      const sigHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.75, 0.24), MAT.trainWindow);
      sigHead.position.set(-5.8, 3.1, -4);
      const sigGreen = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), MAT.hoverPickup);
      sigGreen.position.set(-5.8, 3.28, -3.86);
      const sigRed = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), MAT.magnet);
      sigRed.position.set(-5.8, 2.95, -3.86);
      group.add(sigPost, sigHead, sigGreen, sigRed);
    }

    [-1, 1].forEach(side => {
      for (let bz = -SEGMENT_LENGTH / 2 + 4; bz < SEGMENT_LENGTH / 2; bz += 8) {
        group.add(createRealisticBuilding(side, bz));
      }
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 5.8, 6), MAT.curb);
      pole.position.set(side * 6.5, 2.9, 6);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), MAT.trainHeadlight);
      lamp.position.set(side * 6.0, 5.7, 6);
      group.add(pole, lamp);
    });

    if (index % 4 === 2) {
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 4.5), MAT.curb);
      bridge.position.set(0, 7.2, -6);
      group.add(bridge);
    }

    scene.add(group);
    return group;
  }

  for (let i = 0; i < NUM_SEGMENTS; i++) {
    segments.push(createTrackSegment(-i * SEGMENT_LENGTH, i));
  }

  // ==================== ARTICULATED HUMANOID RUNNER ====================
  const playerGroup = new THREE.Group();
  scene.add(playerGroup);

  const playerVisual = new THREE.Group();
  playerGroup.add(playerVisual);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf5c29b, roughness: 0.55 });
  const hoodieMat = new THREE.MeshStandardMaterial({ color: 0xff4757, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2f3542, roughness: 0.75 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x1e272e, roughness: 0.8 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x1e90ff, roughness: 0.5 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0xffa502, roughness: 0.5 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2c1e16, roughness: 0.8 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });

  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 1.05;
  playerVisual.add(torsoGroup);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.68, 14), hoodieMat);
  chest.position.y = 0.34;
  chest.scale.set(1.15, 1, 0.72);
  chest.castShadow = true;
  torsoGroup.add(chest);

  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.33, 14, 10), hoodieMat);
  shoulders.position.y = 0.64;
  shoulders.scale.set(1.18, 0.45, 0.72);
  torsoGroup.add(shoulders);

  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.25, 0.24, 14), pantsMat);
  hips.position.y = -0.05;
  hips.scale.set(1.1, 1, 0.75);
  torsoGroup.add(hips);

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.22), packMat);
  backpack.position.set(0, 0.38, 0.26);
  backpack.castShadow = true;
  torsoGroup.add(backpack);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.16, 10), skinMat);
  neck.position.y = 0.76;
  torsoGroup.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.98;
  torsoGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), skinMat);
  head.scale.set(0.92, 1.05, 0.96);
  head.castShadow = true;
  headGroup.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.245, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.rotation.x = -0.2;
  headGroup.add(hair);

  [-0.08, 0.08].forEach(ex => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
    eye.position.set(ex, 0.02, -0.21);
    headGroup.add(eye);
  });

  const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.255, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), capMat);
  capDome.position.y = 0.04;
  headGroup.add(capDome);

  const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 12, 1, false, -0.9, 1.8), capMat);
  capBrim.position.set(0, 0.08, 0.16);
  capBrim.rotation.x = 0.15;
  headGroup.add(capBrim);

  function createArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.4, 0.62, 0);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.34, 10), hoodieMat);
    upper.position.y = -0.17;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.34;
    shoulder.add(elbow);

    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.32, 10), skinMat);
    fore.position.y = -0.16;
    fore.castShadow = true;
    elbow.add(fore);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), skinMat);
    hand.position.y = -0.33;
    elbow.add(hand);

    torsoGroup.add(shoulder);
    return { shoulder, elbow };
  }

  const leftArmRig = createArm(-1);
  const rightArmRig = createArm(1);
  const leftArm = leftArmRig.shoulder;
  const rightArm = rightArmRig.shoulder;

  function createLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.16, 0.94, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.095, 0.46, 10), pantsMat);
    thigh.position.y = -0.23;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.46;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.42, 10), pantsMat);
    shin.position.y = -0.21;
    shin.castShadow = true;
    knee.add(shin);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.13, 0.36), shoeMat);
    shoe.position.set(0, -0.42, -0.07);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.38), soleMat);
    sole.position.set(0, -0.47, -0.07);
    knee.add(shoe, sole);

    playerVisual.add(hip);
    return { hip, knee };
  }

  const leftLegRig = createLeg(-1);
  const rightLegRig = createLeg(1);
  const leftLeg = leftLegRig.hip;
  const rightLeg = rightLegRig.hip;

  const hoverboardMesh = new THREE.Group();
  const hbDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.1, 16),
    new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x0077aa, metalness: 0.6, roughness: 0.2 })
  );
  hbDeck.scale.set(1.0, 1, 2.3);
  const hbTrim = new THREE.Mesh(
    new THREE.BoxGeometry(0.98, 0.06, 1.7),
    new THREE.MeshBasicMaterial({ color: 0xff2a85 })
  );
  hoverboardMesh.add(hbDeck, hbTrim);
  hoverboardMesh.position.y = 0.12;
  hoverboardMesh.visible = false;
  playerVisual.add(hoverboardMesh);

  const shadowMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 16),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38 })
  );
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.04;
  scene.add(shadowMesh);

  function applyCharacterSkin(charId) {
    const ch = CHARACTERS.find(c => c.id === charId) || CHARACTERS[0];
    hoodieMat.color.setHex(ch.hoodie);
    capMat.color.setHex(ch.cap);
    pantsMat.color.setHex(ch.pants);
  }
  applyCharacterSkin(selectedCharId);

  // ==================== INSPECTOR & GUARD DOG ====================
  const guardGroup = new THREE.Group();
  const guardJacketMat = new THREE.MeshStandardMaterial({ color: 0x16325c, roughness: 0.7 });
  const guardVestMat = new THREE.MeshStandardMaterial({ color: 0xd4e157, roughness: 0.4 });
  const guardCapMat = new THREE.MeshStandardMaterial({ color: 0x0d2142, roughness: 0.5 });

  const gTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.72, 12), guardJacketMat);
  gTorso.position.y = 1.32;
  gTorso.scale.set(1.15, 1, 0.78);
  const gVest = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.35, 0.45, 12), guardVestMat);
  gVest.position.y = 1.3;
  gVest.scale.set(1.16, 1, 0.8);
  const gHead = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 12), skinMat);
  gHead.position.y = 1.94;
  const gCap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.16, 12), guardCapMat);
  gCap.position.y = 2.16;
  const gBrim = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.04, 0.22), guardCapMat);
  gBrim.position.set(0, 2.08, -0.2);
  const gLeftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.85, 8), guardCapMat);
  gLeftLeg.position.set(-0.17, 0.5, 0);
  const gRightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.85, 8), guardCapMat);
  gRightLeg.position.set(0.17, 0.5, 0);
  guardGroup.add(gTorso, gVest, gHead, gCap, gBrim, gLeftLeg, gRightLeg);

  const dogGroup = new THREE.Group();
  const dogMat = new THREE.MeshStandardMaterial({ color: 0x795548, roughness: 0.8 });
  const dogDarkMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.8 });
  const dogTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.78, 10), dogMat);
  dogTorso.rotation.x = Math.PI / 2;
  dogTorso.position.y = 0.48;
  const dogHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), dogMat);
  dogHead.position.set(0, 0.66, -0.44);
  const dogSnout = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.2, 8), dogDarkMat);
  dogSnout.rotation.x = Math.PI / 2;
  dogSnout.position.set(0, 0.62, -0.62);
  dogGroup.add(dogTorso, dogHead, dogSnout);

  [-0.1, 0.1].forEach(ex => {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), dogDarkMat);
    ear.position.set(ex, 0.84, -0.4);
    dogGroup.add(ear);
  });

  const dogLegs = [];
  [[-0.12, -0.26], [0.12, -0.26], [-0.12, 0.26], [0.12, 0.26]].forEach(([lx, lz]) => {
    const dl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.42, 8), dogMat);
    dl.position.set(lx, 0.22, lz);
    dogGroup.add(dl);
    dogLegs.push(dl);
  });
  dogGroup.position.set(0.95, 0, -0.3);
  guardGroup.add(dogGroup);
  guardGroup.position.set(0, 0, 13);
  scene.add(guardGroup);

  // ==================== PLAYER & GAME STATE ====================
  const player = {
    lane: 1,
    targetX: 0,
    x: 0,
    y: 0,
    vy: 0,
    groundY: 0,
    isGrounded: true,
    rollTimer: 0,
    landTimer: 0,
    hoverboards: 3,
    hoverboardTimer: 0,
    invulnTimer: 0,
    magnetTimer: 0,
    multiplierTimer: 0,
    jetpackTimer: 0,
    sneakerTimer: 0,
    stumbleTimer: 0,
    runCycle: 0,
    animState: 'idle',
  };

  let speed = BASE_SPEED;
  let distance = 0;
  let score = 0;
  let coins = 0;
  let nearMisses = 0;
  let cameraShake = 0;

  let obstacles = [];
  let collectibles = [];
  let particles = [];
  let spawnCursorZ = -48;

  // ==================== UI & MISSIONS ====================
  function showToast(text, cls = '') {
    const el = document.createElement('div');
    el.className = 'toast-msg ' + cls;
    el.textContent = text;
    toastContainer.appendChild(el);
    setTimeout(() => el.remove(), 1100);
  }

  function updateMissionProgress(type, amount) {
    let changed = false;
    missions.forEach(m => {
      if (m.done || m.id !== type) return;
      m.progress = Math.min(m.target, m.progress + amount);
      if (m.progress >= m.target) {
        m.done = true;
        coinBank += m.reward;
        localStorage.setItem('metrodash_bank', String(coinBank));
        showToast(`🎯 MISSION COMPLETE! +${m.reward} 🪙`, 'gold');
        window.soundEngine.playPowerup();
      }
      changed = true;
    });
    if (changed) saveMissions();
  }

  function renderMissionsModal() {
    missionsListEl.innerHTML = '';
    missions.forEach(m => {
      const pct = Math.min(100, (m.progress / m.target) * 100);
      const item = document.createElement('div');
      item.className = 'mission-item';
      item.innerHTML = `
        <div class="mission-top">
          <span>${m.label}</span>
          <span class="mission-reward">${m.done ? '✅ DONE' : `+${m.reward} 🪙`}</span>
        </div>
        <div class="mission-bar"><div class="mission-fill" style="width:${pct}%"></div></div>
      `;
      missionsListEl.appendChild(item);
    });
  }

  function renderCharacterSelector() {
    menuHighScoreEl.textContent = highScore.toLocaleString();
    menuBankEl.textContent = coinBank.toLocaleString();
    charCardsEl.innerHTML = '';

    CHARACTERS.forEach(ch => {
      const isUnlocked = unlockedChars.includes(ch.id);
      const isSelected = selectedCharId === ch.id;
      const card = document.createElement('div');
      card.className = 'char-card' + (isSelected ? ' selected' : '');
      card.innerHTML = `
        <div class="char-swatch" style="background:${ch.swatch}"></div>
        <div class="char-name">${ch.name}</div>
        <div class="char-status ${!isUnlocked ? 'price' : ''}">
          ${isSelected ? 'EQUIPPED' : (isUnlocked ? 'SELECT' : '🪙 ' + ch.price)}
        </div>
      `;
      card.addEventListener('click', () => {
        window.soundEngine.init();
        window.soundEngine.playClick();
        if (isUnlocked) {
          selectedCharId = ch.id;
          localStorage.setItem('metrodash_char', ch.id);
          applyCharacterSkin(ch.id);
          renderCharacterSelector();
        } else if (coinBank >= ch.price) {
          coinBank -= ch.price;
          unlockedChars.push(ch.id);
          selectedCharId = ch.id;
          localStorage.setItem('metrodash_bank', String(coinBank));
          localStorage.setItem('metrodash_unlocked', JSON.stringify(unlockedChars));
          localStorage.setItem('metrodash_char', ch.id);
          applyCharacterSkin(ch.id);
          window.soundEngine.playPowerup();
          renderCharacterSelector();
        } else {
          window.soundEngine.playSlide();
        }
      });
      charCardsEl.appendChild(card);
    });
  }
  renderCharacterSelector();

  // ==================== OBSTACLES & COLLECTIBLES ====================
  function createTrainMesh(bodyMat, withRamp = false, isMoving = false) {
    const group = new THREE.Group();
    const len = 15.2;
    const h = 3.25;

    const body = new THREE.Mesh(new THREE.BoxGeometry(2.52, h, len), bodyMat);
    body.position.y = h / 2 + 0.15;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.35, len + 0.02), MAT.trainRoof);
    stripe.position.y = 1.25;
    group.add(stripe);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.22, len - 0.2), MAT.trainRoof);
    roof.position.y = h + 0.25;
    roof.receiveShadow = true;
    group.add(roof);

    [-4, 4].forEach(az => {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 1.8), MAT.steel);
      ac.position.set(0, h + 0.45, az);
      group.add(ac);
    });

    [-5, 5].forEach(bz => {
      const bogie = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.4, 2.2), MAT.trainWindow);
      bogie.position.set(0, 0.25, bz);
      group.add(bogie);
    });

    const frontWin = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.0, 0.1), MAT.trainWindow);
    frontWin.position.set(0, 2.25, len / 2 + 0.02);
    const dest = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.24, 0.1), MAT.ramp);
    dest.position.set(0, 3.05, len / 2 + 0.02);
    group.add(frontWin, dest);

    [-0.75, 0.75].forEach(hx => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.12), MAT.trainHeadlight);
      hl.position.set(hx, 0.9, len / 2 + 0.03);
      group.add(hl);
    });

    if (isMoving) {
      const beam = new THREE.Mesh(new THREE.ConeGeometry(2.2, 10, 12, 1, true), MAT.trainBeam);
      beam.rotation.x = -Math.PI / 2;
      beam.position.set(0, 0.9, len / 2 + 5.0);
      group.add(beam);
    }

    for (let wz = -5.2; wz <= 5.2; wz += 3.4) {
      [-1.27, 1.27].forEach(wx => {
        const sw = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 2.0), MAT.trainWindow);
        sw.position.set(wx, 2.2, wz);
        group.add(sw);
      });
    }

    if (withRamp) {
      const rampLen = 5.6;
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.26, rampLen), MAT.ramp);
      ramp.position.set(0, h / 2 + 0.08, len / 2 + rampLen / 2 - 0.5);
      ramp.rotation.x = Math.atan2(h, rampLen);
      ramp.receiveShadow = true;
      group.add(ramp);
    }

    return group;
  }

  function createLowBarrier() {
    const group = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.45, 0.65, 0.45), MAT.hazard);
    bar.position.y = 0.85;
    bar.castShadow = true;
    group.add(bar);
    [-1.0, 1.0].forEach(px => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.6, 0.25), MAT.steel);
      leg.position.set(px, 0.3, 0);
      group.add(leg);
    });
    return group;
  }

  function createHighBarrier() {
    const group = new THREE.Group();
    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.35, 0.38), MAT.barrierYellow);
    sign.position.y = 2.38;
    sign.castShadow = true;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.3, 0.4), MAT.hazard);
    stripe.position.y = 1.95;
    group.add(sign, stripe);
    [-1.12, 1.12].forEach(px => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.0, 0.22), MAT.steel);
      post.position.set(px, 1.5, 0);
      group.add(post);
    });
    return group;
  }

  function createTallBarrier() {
    const group = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.35, 0.5), MAT.hazard);
    wall.position.y = 1.18;
    wall.castShadow = true;
    group.add(wall);
    return group;
  }

  function spawnCoin(x, y, z) {
    const group = new THREE.Group();
    const outer = new THREE.Mesh(SHARED.coinOuter, MAT.coin);
    const inner = new THREE.Mesh(SHARED.coinInner, MAT.coinInner);
    group.add(outer, inner);
    group.rotation.x = Math.PI / 2;
    group.position.set(x, y, z);
    scene.add(group);
    collectibles.push({ type: 'coin', mesh: group, x, baseY: y, y, z });
  }

  function spawnPowerup(type, x, y, z) {
    const group = new THREE.Group();
    if (type === 'magnet') {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.14, 10, 18, Math.PI), MAT.magnet);
      const tipL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 8), MAT.rail);
      tipL.position.set(-0.42, -0.1, 0);
      const tipR = tipL.clone();
      tipR.position.set(0.42, -0.1, 0);
      group.add(arch, tipL, tipR);
    } else if (type === 'jetpack') {
      const tankL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.8, 10), MAT.jetpack);
      tankL.position.x = -0.2;
      const tankR = tankL.clone();
      tankR.position.x = 0.2;
      group.add(tankL, tankR);
    } else if (type === 'multiplier') {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.48), MAT.multiplier);
      group.add(crystal);
    } else if (type === 'sneakers') {
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.3, 0.7), MAT.sneakers);
      s1.position.set(-0.2, 0, 0);
      const s2 = s1.clone();
      s2.position.set(0.2, 0.1, -0.1);
      group.add(s1, s2);
    } else if (type === 'mystery') {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.76, 0.76), MAT.mystery);
      group.add(box);
    } else {
      const board = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 12), MAT.hoverPickup);
      board.scale.set(1, 1, 2.1);
      group.add(board);
    }
    group.position.set(x, y, z);
    scene.add(group);
    collectibles.push({ type, mesh: group, x, baseY: y, y, z });
  }

  function spawnPattern(zStart) {
    const patternRoll = Math.random();
    const pickMat = () => MAT.trainBodies[Math.floor(Math.random() * MAT.trainBodies.length)];
    const openLane = Math.floor(Math.random() * 3);

    if (patternRoll < 0.38) {
      for (let l = 0; l < 3; l++) {
        if (l === openLane) {
          for (let cz = 0; cz < 12; cz += 2.4) spawnCoin(LANES[l], 0.85, zStart - cz);
          continue;
        }
        if (Math.random() < 0.78) {
          const withRamp = Math.random() < 0.45;
          const isMoving = !withRamp && Math.random() < 0.38;
          const mesh = createTrainMesh(pickMat(), withRamp, isMoving);
          mesh.position.set(LANES[l], 0, zStart - 7.6);
          scene.add(mesh);

          obstacles.push({
            kind: withRamp ? 'ramp_train' : (isMoving ? 'train_moving' : 'train'),
            lane: l,
            x: LANES[l],
            zMin: zStart - 15.2,
            zMax: zStart,
            rampZMax: withRamp ? zStart + 5.2 : zStart,
            height: 3.35,
            speed: isMoving ? 14 : 0,
            hornPlayed: false,
            nearMissed: false,
            mesh,
          });

          if (withRamp) {
            for (let cz = 2; cz <= 13; cz += 2.5) spawnCoin(LANES[l], 4.2, zStart - cz);
          }
        }
      }
      return 34;
    } else if (patternRoll < 0.74) {
      const types = ['low', 'high', 'tall'];
      for (let l = 0; l < 3; l++) {
        if (l === openLane && Math.random() < 0.5) {
          for (let cz = 0; cz < 8; cz += 2.2) spawnCoin(LANES[l], 0.85, zStart - cz);
          continue;
        }
        const t = (l === openLane) ? (Math.random() < 0.5 ? 'low' : 'high') : types[Math.floor(Math.random() * types.length)];
        let mesh;
        if (t === 'low') {
          mesh = createLowBarrier();
          spawnCoin(LANES[l], 1.8, zStart + 1.8);
          spawnCoin(LANES[l], 2.4, zStart);
          spawnCoin(LANES[l], 1.8, zStart - 1.8);
        } else if (t === 'high') {
          mesh = createHighBarrier();
          spawnCoin(LANES[l], 0.65, zStart);
        } else {
          mesh = createTallBarrier();
        }
        mesh.position.set(LANES[l], 0, zStart);
        scene.add(mesh);

        obstacles.push({
          kind: 'barrier_' + t,
          lane: l,
          x: LANES[l],
          zMin: zStart - 0.45,
          zMax: zStart + 0.45,
          height: t === 'low' ? 1.2 : (t === 'tall' ? 2.35 : 3.2),
          bottomY: t === 'high' ? 1.5 : 0,
          speed: 0,
          nearMissed: false,
          mesh,
        });
      }
      return 24;
    } else {
      const laneA = Math.floor(Math.random() * 3);
      for (let i = 0; i < 6; i++) spawnCoin(LANES[laneA], 0.85, zStart - i * 2.4);
      if (Math.random() < 0.65) {
        const pTypes = ['magnet', 'jetpack', 'multiplier', 'hover', 'sneakers', 'mystery'];
        const pt = pTypes[Math.floor(Math.random() * pTypes.length)];
        const pLane = (laneA + 1) % 3;
        spawnPowerup(pt, LANES[pLane], 1.15, zStart - 6);
      }
      return 22;
    }
  }

  function spawnSkyCoins(zStart) {
    const lane = Math.floor(Math.random() * 3);
    for (let i = 0; i < 8; i++) spawnCoin(LANES[lane], 9.2, zStart - i * 2.5);
  }

  // ==================== PARTICLES ====================
  function spawnBurst(x, y, z, color, count = 10) {
    const cap = graphicsQuality === 'low' ? Math.ceil(count * 0.4) : count;
    const mat = new THREE.MeshBasicMaterial({ color });
    for (let i = 0; i < cap; i++) {
      const m = new THREE.Mesh(SHARED.particle, mat);
      m.position.set(x, y, z);
      scene.add(m);
      particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 10,
        vy: Math.random() * 8 + 2,
        vz: (Math.random() - 0.5) * 10,
        life: 0.5 + Math.random() * 0.3,
      });
    }
  }

  // ==================== CONTROLS ====================
  function switchLane(dir) {
    if (state !== 'playing') return;
    const next = Math.max(0, Math.min(2, player.lane + dir));
    if (next !== player.lane) {
      for (const obs of obstacles) {
        if (obs.lane === player.lane && !obs.nearMissed && obs.zMin < 1.0 && obs.zMax > -5.5) {
          obs.nearMissed = true;
          nearMisses++;
          score += 50;
          updateMissionProgress('nearmiss', 1);
          window.soundEngine.playNearMiss();
          showToast('+50 NEAR MISS!');
          break;
        }
      }
      player.lane = next;
      player.targetX = LANES[player.lane];
      window.soundEngine.playLane();
    }
  }

  function doJump() {
    if (state !== 'playing' || player.jetpackTimer > 0) return;
    if (player.isGrounded) {
      player.vy = player.sneakerTimer > 0 ? SNEAKER_JUMP_VEL : JUMP_VEL;
      player.isGrounded = false;
      player.rollTimer = 0;
      window.soundEngine.playJump();
      spawnBurst(player.x, player.y + 0.1, 0, 0xdfe6e9, 5);
    }
  }

  function doRoll() {
    if (state !== 'playing' || player.jetpackTimer > 0) return;
    if (!player.isGrounded) player.vy = Math.min(player.vy, -25);
    player.rollTimer = 0.65;
    window.soundEngine.playSlide();
  }

  function activateHoverboard() {
    if (state !== 'playing') return;
    if (player.hoverboardTimer > 0 || player.hoverboards <= 0) return;
    player.hoverboards--;
    player.hoverboardTimer = 12.0;
    hoverboardMesh.visible = true;
    hbCountEl.textContent = player.hoverboards;
    hbBadge.classList.add('active');
    window.soundEngine.playHoverboard();
    spawnBurst(player.x, player.y + 0.4, 0, 0x00e5ff, 12);
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.code === 'KeyP' || e.code === 'Escape') {
      if (state === 'playing') pauseGame();
      else if (state === 'paused') resumeGame();
      return;
    }
    if (e.code === 'KeyM') { toggleMute(); return; }
    if (state !== 'playing') {
      if (e.code === 'Enter' || e.code === 'Space') {
        if (state === 'menu' || state === 'gameover') startGame();
      }
      return;
    }

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') switchLane(-1);
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') switchLane(1);
    else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'Space') doJump();
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') doRoll();
    else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyH') activateHoverboard();
  });

  let touchStartX = 0, touchStartY = 0, lastTapTime = 0;
  window.addEventListener('touchstart', (e) => {
    if (state !== 'playing') return;
    const t = e.touches[0];
    touchStartX = t.clientX;
    touchStartY = t.clientY;
    const now = performance.now();
    if (now - lastTapTime < 280) activateHoverboard();
    lastTapTime = now;
  }, { passive: true });

  window.addEventListener('touchend', (e) => {
    if (state !== 'playing') return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartX;
    const dy = t.clientY - touchStartY;
    if (Math.abs(dx) < 22 && Math.abs(dy) < 22) return;
    if (Math.abs(dx) > Math.abs(dy)) switchLane(dx > 0 ? 1 : -1);
    else if (dy < 0) doJump();
    else doRoll();
  }, { passive: true });

  hbBadge.addEventListener('click', activateHoverboard);

  // ==================== GAME FLOW ====================
  function clearWorld() {
    obstacles.forEach(o => scene.remove(o.mesh));
    collectibles.forEach(c => scene.remove(c.mesh));
    particles.forEach(p => scene.remove(p.mesh));
    obstacles = [];
    collectibles = [];
    particles = [];
  }

  function resetPlayer() {
    player.lane = 1;
    player.targetX = 0;
    player.x = 0;
    player.y = 0;
    player.vy = 0;
    player.groundY = 0;
    player.isGrounded = true;
    player.rollTimer = 0;
    player.landTimer = 0;
    player.hoverboards = 3;
    player.hoverboardTimer = 0;
    player.invulnTimer = 0;
    player.magnetTimer = 0;
    player.multiplierTimer = 0;
    player.jetpackTimer = 0;
    player.sneakerTimer = 0;
    player.stumbleTimer = 6.0;
    player.runCycle = 0;

    hoverboardMesh.visible = false;
    hbCountEl.textContent = player.hoverboards;
    hbBadge.classList.remove('active');
    stumbleWarnEl.classList.add('hidden');
    playerGroup.position.set(0, 0, 0);
    playerVisual.scale.set(1, 1, 1);
    playerVisual.rotation.set(0, 0, 0);
  }

  function startGame() {
    if (document.activeElement) document.activeElement.blur();
    window.soundEngine.init();
    window.soundEngine.playClick();
    window.soundEngine.startBeat();
    clearWorld();
    resetPlayer();

    speed = BASE_SPEED;
    distance = 0;
    score = 0;
    coins = 0;
    nearMisses = 0;
    cameraShake = 0;
    spawnCursorZ = -48;

    while (spawnCursorZ > -190) spawnCursorZ -= spawnPattern(spawnCursorZ);

    state = 'playing';
    startScreen.classList.add('hidden');
    settingsScreen.classList.add('hidden');
    missionsScreen.classList.add('hidden');
    pauseScreen.classList.add('hidden');
    gameoverScreen.classList.add('hidden');
    hudEl.classList.remove('hidden');
    updateHUD();
  }

  function pauseGame() {
    if (state !== 'playing') return;
    window.soundEngine.playClick();
    state = 'paused';
    window.soundEngine.stopBeat();
    pauseScreen.classList.remove('hidden');
  }

  function resumeGame() {
    if (state !== 'paused') return;
    window.soundEngine.playClick();
    state = 'playing';
    window.soundEngine.startBeat();
    pauseScreen.classList.add('hidden');
  }

  function animateScoreRoll(el, target) {
    const start = performance.now();
    const dur = 750;
    function step(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = Math.floor(target * eased).toLocaleString();
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function triggerGameOver() {
    state = 'gameover';
    window.soundEngine.playCrash();
    spawnBurst(player.x, player.y + 1.2, 0, 0xff3b5c, 22);

    const finalScore = Math.floor(score);
    coinBank += coins;
    localStorage.setItem('metrodash_bank', String(coinBank));

    const isNew = finalScore > highScore;
    if (isNew) {
      highScore = finalScore;
      localStorage.setItem('metrodash_highscore', String(highScore));
    }

    animateScoreRoll(finalScoreEl, finalScore);
    finalCoinsEl.textContent = coins.toLocaleString();
    finalDistEl.textContent = Math.floor(distance) + 'm';
    finalNearMissEl.textContent = nearMisses;
    finalBestEl.textContent = highScore.toLocaleString();
    newRecordBanner.classList.toggle('hidden', !isNew);

    hudEl.classList.add('hidden');
    gameoverScreen.classList.remove('hidden');
  }

  function toggleMute() {
    const m = window.soundEngine.toggleMute();
    btnMute.textContent = m ? '🔇' : '🔊';
    if (!m && state === 'playing') window.soundEngine.startBeat();
  }

  // UI Event Listeners
  btnPlay.addEventListener('click', startGame);
  btnRetry.addEventListener('click', startGame);
  btnPause.addEventListener('click', pauseGame);
  btnResume.addEventListener('click', resumeGame);
  btnRestartPause.addEventListener('click', startGame);
  btnMute.addEventListener('click', toggleMute);

  btnMenu.addEventListener('click', () => {
    window.soundEngine.playClick();
    gameoverScreen.classList.add('hidden');
    resetPlayer();
    renderCharacterSelector();
    startScreen.classList.remove('hidden');
    state = 'menu';
  });

  btnMissions.addEventListener('click', () => {
    window.soundEngine.init();
    window.soundEngine.playClick();
    renderMissionsModal();
    startScreen.classList.add('hidden');
    missionsScreen.classList.remove('hidden');
  });

  btnCloseMissions.addEventListener('click', () => {
    window.soundEngine.playClick();
    missionsScreen.classList.add('hidden');
    startScreen.classList.remove('hidden');
  });

  function openSettings(from) {
    window.soundEngine.init();
    window.soundEngine.playClick();
    settingsReturnTo = from;
    sliderMusic.value = Math.round(window.soundEngine.musicVol * 100);
    sliderSfx.value = Math.round(window.soundEngine.sfxVol * 100);
    musicVolVal.textContent = sliderMusic.value + '%';
    sfxVolVal.textContent = sliderSfx.value + '%';
    if (from === 'menu') startScreen.classList.add('hidden');
    else pauseScreen.classList.add('hidden');
    settingsScreen.classList.remove('hidden');
  }

  btnSettings.addEventListener('click', () => openSettings('menu'));
  btnPauseSettings.addEventListener('click', () => openSettings('pause'));
  btnCloseSettings.addEventListener('click', () => {
    window.soundEngine.playClick();
    settingsScreen.classList.add('hidden');
    if (settingsReturnTo === 'menu') startScreen.classList.remove('hidden');
    else pauseScreen.classList.remove('hidden');
  });

  qualityPills.forEach(p => {
    p.addEventListener('click', () => {
      window.soundEngine.playClick();
      applyGraphicsQuality(p.dataset.q);
    });
  });

  sliderMusic.addEventListener('input', () => {
    musicVolVal.textContent = sliderMusic.value + '%';
    window.soundEngine.setMusicVolume(sliderMusic.value / 100);
  });

  sliderSfx.addEventListener('input', () => {
    sfxVolVal.textContent = sliderSfx.value + '%';
    window.soundEngine.setSfxVolume(sliderSfx.value / 100);
  });

  // ==================== DAY / SUNSET / NIGHT ====================
  const cDay = new THREE.Color(0x6ec6ff);
  const cSunset = new THREE.Color(0xff7e5f);
  const cNight = new THREE.Color(0x0b1528);

  function updateAtmosphere() {
    const cycle = (distance % 1800) / 1800;
    let cur = new THREE.Color();
    if (cycle < 0.45) {
      cur.copy(cDay);
      timeBadge.textContent = '☀️ DAY';
      dirLight.intensity = 1.05;
    } else if (cycle < 0.65) {
      cur.copy(cDay).lerp(cSunset, (cycle - 0.45) / 0.2);
      timeBadge.textContent = '🌇 SUNSET';
      dirLight.intensity = 0.85;
    } else if (cycle < 0.9) {
      cur.copy(cSunset).lerp(cNight, Math.min(1, (cycle - 0.65) / 0.12));
      timeBadge.textContent = '🌙 NIGHT';
      dirLight.intensity = 0.55;
    } else {
      cur.copy(cNight).lerp(cDay, (cycle - 0.9) / 0.1);
      timeBadge.textContent = '🌅 DAWN';
      dirLight.intensity = 0.8;
    }
    scene.background.copy(cur);
    scene.fog.color.copy(cur);
  }

  // ==================== HUD UPDATE ====================
  function updateHUD() {
    const mult = player.multiplierTimer > 0 ? 2 : 1;
    hudMultiplier.textContent = 'x' + mult;
    hudScore.textContent = String(Math.floor(score)).padStart(6, '0');
    hudCoins.textContent = coins;
    stumbleWarnEl.classList.toggle('hidden', player.stumbleTimer <= 0 || player.stumbleTimer > 5.2);

    const activeMission = missions.find(m => !m.done) || missions[missions.length - 1];
    missionHudText.textContent = activeMission.done
      ? '🎯 All Missions Complete!'
      : `🎯 ${activeMission.label}: ${Math.floor(activeMission.progress)}/${activeMission.target}`;

    let barsHtml = '';
    const active = [
      { label: '🧲 Magnet', t: player.magnetTimer, max: 10 },
      { label: '🚀 Jetpack', t: player.jetpackTimer, max: 6 },
      { label: '👟 Sneakers', t: player.sneakerTimer, max: 10 },
      { label: '⚡ 2x Score', t: player.multiplierTimer, max: 10 },
      { label: '🛹 Hoverboard', t: player.hoverboardTimer, max: 12 },
    ];
    for (const item of active) {
      if (item.t > 0) {
        const pct = Math.max(0, Math.min(100, (item.t / item.max) * 100));
        barsHtml += `
          <div class="powerup-bar-item">
            <span>${item.label}</span>
            <div class="powerup-progress">
              <div class="powerup-fill" style="width:${pct}%"></div>
            </div>
          </div>`;
      }
    }
    powerupBarsEl.innerHTML = barsHtml;
  }

  // ==================== ANIMATION BLENDER (10 STATES) ====================
  function lerpAngle(cur, target, t) {
    return cur + (target - cur) * Math.min(1, t);
  }

  function updateCharacterAnimation(dt, activeSpeed) {
    const blend = dt * 15;
    let tLL = 0, tRL = 0, tLK = 0, tRK = 0;
    let tLA = 0, tRA = 0, tLE = 0.5, tRE = 0.5;
    let tTorsoX = 0, tScaleY = 1, tVisX = 0;

    if (state === 'gameover') {
      // 10. Death animation
      tVisX = -1.35;
      tLA = -1.6; tRA = -1.4;
      tLL = 0.4; tRL = -0.3;
    } else if (state === 'menu') {
      // 1. Idle breathing & subtle sway
      const breath = Math.sin(performance.now() * 0.003);
      torsoGroup.position.y = 1.05 + breath * 0.025;
      tLA = 0.08 + breath * 0.04;
      tRA = -0.08 - breath * 0.04;
      tLE = 0.25; tRE = 0.25;
    } else if (player.rollTimer > 0) {
      // 5. Sliding
      tScaleY = 0.54;
      tVisX = -0.45;
      tLL = -0.5; tRL = 0.4;
      tLA = -0.8; tRA = -0.8;
    } else if (player.hoverboardTimer > 0) {
      // Hoverboarding
      tLL = 0.28; tRL = -0.28;
      tLK = -0.3; tRK = -0.3;
      tLA = 0.2; tRA = -0.2;
      tTorsoX = 0.08;
    } else if (!player.isGrounded) {
      if (player.vy < -6 && player.jetpackTimer <= 0) {
        // 9. Falling
        const flail = Math.sin(performance.now() * 0.02);
        tLA = -1.3 + flail * 0.4;
        tRA = -1.3 - flail * 0.4;
        tLL = -0.35; tRL = 0.35;
      } else {
        // 3. Jumping / Jetpack
        tLL = -0.65; tRL = 0.45;
        tLK = -0.85; tRK = -0.25;
        tLA = -0.95; tRA = -0.95;
        tTorsoX = player.jetpackTimer > 0 ? 0.25 : 0.12;
      }
    } else if (player.landTimer > 0) {
      // 4. Landing squash
      tScaleY = 0.86;
      tLK = -0.6; tRK = -0.6;
      tLL = 0.35; tRL = 0.35;
      tTorsoX = 0.22;
    } else {
      // 2. Running (+ 8. Collision stumble wobble)
      player.runCycle += dt * activeSpeed * 0.58;
      const s = Math.sin(player.runCycle);
      tLL = s * 0.88;
      tRL = -s * 0.88;
      tLK = Math.min(0, -Math.cos(player.runCycle) * 0.85 - 0.2);
      tRK = Math.min(0, Math.cos(player.runCycle) * 0.85 - 0.2);
      tLA = -s * 0.78;
      tRA = s * 0.78;
      tLE = 0.75; tRE = 0.75;
      tTorsoX = player.stumbleTimer > 4.2 ? -0.15 : 0.14;
      torsoGroup.position.y = 1.05 + Math.abs(Math.cos(player.runCycle)) * 0.06;
    }

    // 6 & 7. Left / Right lane switching bank & head turn
    const dx = player.targetX - player.x;
    playerVisual.rotation.z = lerpAngle(playerVisual.rotation.z, -dx * 0.09, blend);
    headGroup.rotation.y = lerpAngle(headGroup.rotation.y, -dx * 0.12, blend);

    leftLeg.rotation.x = lerpAngle(leftLeg.rotation.x, tLL, blend);
    rightLeg.rotation.x = lerpAngle(rightLeg.rotation.x, tRL, blend);
    leftLegRig.knee.rotation.x = lerpAngle(leftLegRig.knee.rotation.x, tLK, blend);
    rightLegRig.knee.rotation.x = lerpAngle(rightLegRig.knee.rotation.x, tRK, blend);
    leftArm.rotation.x = lerpAngle(leftArm.rotation.x, tLA, blend);
    rightArm.rotation.x = lerpAngle(rightArm.rotation.x, tRA, blend);
    leftArmRig.elbow.rotation.x = lerpAngle(leftArmRig.elbow.rotation.x, tLE, blend);
    rightArmRig.elbow.rotation.x = lerpAngle(rightArmRig.elbow.rotation.x, tRE, blend);
    torsoGroup.rotation.x = lerpAngle(torsoGroup.rotation.x, tTorsoX, blend);
    playerVisual.scale.y += (tScaleY - playerVisual.scale.y) * Math.min(1, blend);
    playerVisual.rotation.x = lerpAngle(playerVisual.rotation.x, tVisX, blend);
  }

  // ==================== MAIN LOOP ====================
  let lastTime = performance.now();

  function update(dt) {
    speed = Math.min(MAX_SPEED, BASE_SPEED + distance * 0.016);
    const activeSpeed = player.jetpackTimer > 0 ? speed * 1.45 : speed;
    const dz = activeSpeed * dt;

    distance += dz;
    updateMissionProgress('dist', dz);
    const mult = player.multiplierTimer > 0 ? 2 : 1;
    score += dz * mult * 1.5;

    updateAtmosphere();

    if (player.rollTimer > 0) player.rollTimer = Math.max(0, player.rollTimer - dt);
    if (player.landTimer > 0) player.landTimer = Math.max(0, player.landTimer - dt);
    if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
    if (player.magnetTimer > 0) player.magnetTimer = Math.max(0, player.magnetTimer - dt);
    if (player.multiplierTimer > 0) player.multiplierTimer = Math.max(0, player.multiplierTimer - dt);
    if (player.sneakerTimer > 0) player.sneakerTimer = Math.max(0, player.sneakerTimer - dt);
    if (player.stumbleTimer > 0) player.stumbleTimer = Math.max(0, player.stumbleTimer - dt);
    if (cameraShake > 0) cameraShake = Math.max(0, cameraShake - dt * 3);

    if (player.hoverboardTimer > 0) {
      player.hoverboardTimer = Math.max(0, player.hoverboardTimer - dt);
      if (player.hoverboardTimer === 0) {
        hoverboardMesh.visible = false;
        hbBadge.classList.remove('active');
      }
    }

    if (player.jetpackTimer > 0) {
      player.jetpackTimer = Math.max(0, player.jetpackTimer - dt);
      if (Math.random() < 0.65) spawnBurst(player.x, player.y + 0.6, 0.4, 0xff9100, 1);
    }

    // Running dust particles
    if (player.isGrounded && graphicsQuality !== 'low' && Math.random() < 0.25) {
      spawnBurst(player.x, player.y + 0.05, 0.2, 0x95a5a6, 1);
    }

    for (const seg of segments) {
      seg.position.z += dz;
      if (seg.position.z > SEGMENT_LENGTH) seg.position.z -= NUM_SEGMENTS * SEGMENT_LENGTH;
    }

    spawnCursorZ += dz;
    while (spawnCursorZ > -195) {
      if (player.jetpackTimer > 1.2) {
        spawnSkyCoins(spawnCursorZ);
        spawnCursorZ -= 22;
      } else {
        spawnCursorZ -= spawnPattern(spawnCursorZ);
      }
    }

    player.x += (player.targetX - player.x) * Math.min(1, dt * 16);

    let supportY = 0;
    for (const obs of obstacles) {
      if (Math.abs(obs.x - player.x) < 1.32 && obs.kind.includes('train')) {
        if (0 >= obs.zMin && 0 <= obs.zMax && player.y >= obs.height - 0.68) {
          supportY = Math.max(supportY, obs.height);
        } else if (obs.kind === 'ramp_train' && 0 > obs.zMax && 0 <= obs.rampZMax) {
          const t = 1 - (0 - obs.zMax) / (obs.rampZMax - obs.zMax);
          const rampY = Math.max(0, t * obs.height);
          if (player.y >= rampY - 0.85) supportY = Math.max(supportY, rampY);
        }
      }
    }
    player.groundY = supportY;

    if (player.jetpackTimer > 0) {
      player.y += (8.8 - player.y) * Math.min(1, dt * 6);
      player.vy = 0;
      player.isGrounded = false;
    } else {
      player.vy += GRAVITY * dt;
      player.y += player.vy * dt;
      if (player.y <= player.groundY) {
        if (!player.isGrounded && player.vy < -10) {
          player.landTimer = 0.14;
          window.soundEngine.playLand();
          spawnBurst(player.x, player.groundY + 0.1, 0, 0xb2bec3, 5);
        }
        player.y = player.groundY;
        player.vy = 0;
        player.isGrounded = true;
      } else {
        player.isGrounded = false;
      }
    }

    playerGroup.position.set(player.x, player.y, 0);
    updateCharacterAnimation(dt, activeSpeed);
    playerVisual.visible = player.invulnTimer > 0 ? Math.floor(player.invulnTimer * 16) % 2 === 0 : true;

    const targetGuardZ = player.stumbleTimer > 0 ? 2.5 : 13.0;
    guardGroup.position.x += (player.x - guardGroup.position.x) * Math.min(1, dt * 8);
    guardGroup.position.z += (targetGuardZ - guardGroup.position.z) * Math.min(1, dt * 4);
    guardGroup.position.y = Math.abs(Math.sin(player.runCycle * 1.1)) * 0.14;
    const gs = Math.sin(player.runCycle * 1.1);
    gLeftLeg.rotation.x = gs * 0.75;
    gRightLeg.rotation.x = -gs * 0.75;
    dogLegs[0].rotation.x = gs * 0.85;
    dogLegs[1].rotation.x = -gs * 0.85;
    dogLegs[2].rotation.x = -gs * 0.85;
    dogLegs[3].rotation.x = gs * 0.85;

    shadowMesh.position.set(player.x, player.groundY + 0.05, 0);
    const heightAbove = Math.max(0, player.y - player.groundY);
    shadowMesh.scale.setScalar(Math.max(0.35, 1 - heightAbove * 0.08));

    const playerBottom = player.y;
    const playerTop = player.y + (player.rollTimer > 0 ? 0.95 : 2.1);

    for (let i = obstacles.length - 1; i >= 0; i--) {
      const obs = obstacles[i];
      const obsDz = dz + obs.speed * dt;
      obs.mesh.position.z += obsDz;
      obs.zMin += obsDz;
      obs.zMax += obsDz;
      if (obs.rampZMax !== undefined) obs.rampZMax += obsDz;

      if (obs.kind === 'train_moving' && !obs.hornPlayed && obs.zMax > -48) {
        obs.hornPlayed = true;
        window.soundEngine.playTrainHorn();
      }

      if (obs.zMin > 18) {
        scene.remove(obs.mesh);
        obstacles.splice(i, 1);
        continue;
      }

      if (player.invulnTimer <= 0 && player.jetpackTimer <= 0) {
        const zHit = obs.zMax > -0.45 && obs.zMin < 0.45;
        const xDist = Math.abs(obs.x - player.x);
        if (zHit && xDist < 1.15) {
          const obsBottom = obs.bottomY || 0;
          const obsTop = obs.height;
          const ridingTop = obs.kind.includes('train') && playerBottom >= obsTop - 0.68;

          if (!ridingTop && playerTop > obsBottom + 0.15 && playerBottom < obsTop - 0.15) {
            if (player.hoverboardTimer > 0) {
              player.hoverboardTimer = 0;
              hoverboardMesh.visible = false;
              hbBadge.classList.remove('active');
              player.invulnTimer = 1.6;
              cameraShake = 0.6;
              window.soundEngine.playShieldBreak();
              spawnBurst(player.x, player.y + 1, 0, 0x00e5ff, 20);
              scene.remove(obs.mesh);
              obstacles.splice(i, 1);
            } else if (xDist > 0.72 && player.stumbleTimer <= 0) {
              player.stumbleTimer = 5.0;
              player.invulnTimer = 1.1;
              cameraShake = 0.55;
              window.soundEngine.playStumble();
              showToast('STUMBLED! WATCH OUT!', 'warn');
            } else {
              cameraShake = 0.9;
              triggerGameOver();
              return;
            }
          }
        }
      }
    }

    const nowSec = performance.now() * 0.004;
    for (let i = collectibles.length - 1; i >= 0; i--) {
      const c = collectibles[i];
      c.z += dz;
      c.mesh.position.z = c.z;
      c.mesh.rotation.y += dt * 3.5;
      c.y = c.baseY + Math.sin(nowSec + c.z * 0.2) * 0.12;
      c.mesh.position.y = c.y;

      if (c.type === 'coin' && player.magnetTimer > 0 && c.z > -18 && c.z < 3) {
        const pullSpeed = dt * 19;
        c.x += (player.x - c.x) * Math.min(1, pullSpeed);
        c.baseY += (player.y + 1.1 - c.baseY) * Math.min(1, pullSpeed);
        c.y = c.baseY;
        c.mesh.position.set(c.x, c.y, c.z);
      }

      if (c.z > 12) {
        scene.remove(c.mesh);
        collectibles.splice(i, 1);
        continue;
      }

      const distSq = (c.x - player.x) ** 2 + (c.y - (player.y + 1.0)) ** 2 + c.z ** 2;
      if (distSq < 1.9) {
        if (c.type === 'coin') {
          coins++;
          score += 10 * mult;
          updateMissionProgress('coins', 1);
          window.soundEngine.playCoin();
          spawnBurst(c.x, c.y, c.z, 0xffd11a, 5);
        } else if (c.type === 'mystery') {
          window.soundEngine.playMystery();
          spawnBurst(c.x, c.y, c.z, 0xff9100, 16);
          const roll = Math.random();
          if (roll < 0.4) {
            coins += 50;
            updateMissionProgress('coins', 50);
            showToast('🎁 MYSTERY: +50 COINS!', 'gold');
          } else if (roll < 0.7) {
            player.hoverboards += 2;
            hbCountEl.textContent = player.hoverboards;
            showToast('🎁 MYSTERY: +2 BOARDS!', 'gold');
          } else {
            player.jetpackTimer = 6;
            showToast('🎁 MYSTERY: JETPACK!', 'gold');
          }
        } else {
          window.soundEngine.playPowerup();
          spawnBurst(c.x, c.y, c.z, 0x00e5ff, 12);
          if (c.type === 'magnet') player.magnetTimer = 10;
          else if (c.type === 'jetpack') player.jetpackTimer = 6;
          else if (c.type === 'multiplier') player.multiplierTimer = 10;
          else if (c.type === 'sneakers') {
            player.sneakerTimer = 10;
            showToast('👟 SUPER SNEAKERS!');
          } else if (c.type === 'hover') {
            player.hoverboards++;
            hbCountEl.textContent = player.hoverboards;
          }
        }
        scene.remove(c.mesh);
        collectibles.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        particles.splice(i, 1);
        continue;
      }
      p.vy -= 18 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(Math.max(0.05, p.life * 1.5));
    }

    const targetFov = 62 + ((activeSpeed - BASE_SPEED) / (MAX_SPEED - BASE_SPEED)) * 12;
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 5);
    camera.updateProjectionMatrix();

    const shakeX = cameraShake > 0 ? (Math.random() - 0.5) * cameraShake * 0.6 : 0;
    const shakeY = cameraShake > 0 ? (Math.random() - 0.5) * cameraShake * 0.6 : 0;
    camera.position.x += (player.x * 0.65 - camera.position.x) * Math.min(1, dt * 7) + shakeX;
    camera.position.y += (player.y + 5.0 - camera.position.y) * Math.min(1, dt * 6) + shakeY;
    camera.lookAt(player.x * 0.4, player.y + 1.8, -14);

    updateHUD();
  }

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (state === 'playing') {
      update(dt);
    } else if (state === 'menu') {
      updateCharacterAnimation(dt, 0);
      camera.position.x = Math.sin(now * 0.0005) * 1.4;
      camera.position.y = 3.8 + Math.cos(now * 0.0007) * 0.25;
      camera.lookAt(0, 1.6, -12);
    } else if (state === 'gameover') {
      updateCharacterAnimation(dt, 0);
    }

    renderer.render(scene, camera);
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  requestAnimationFrame(animate);
})();
