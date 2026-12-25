import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { isLowPowerDevice } from '../../app/device';
import { CHARACTERS } from '../../content/characters';
import type { HotspotVisualState, InteractiveObject, Point, Rect, RoomDefinition } from '../../types/models';
import type { GameBridge, SceneCommand } from '../bridge';
import { buildShell } from './architecture';
import { buildDecor, buildHotspot, type BuiltHotspot } from './builders';
import { CharacterRig } from './characterRig';
import { contactShadow, mergeStatic, type Animator } from './kit';
import { audioManager } from '../audio';
import { wardrobeStats } from '../wardrobe';
import { FOOTSTEP_CADENCE } from '../audio/audioConfig';
import type { LoopHandle, LoopId } from '../audio/audioTypes';
import { lightFigures } from './figure';
import { buildAtmosphere, Bursts } from './fx';
import { ACCELERATION, approach, brakingSpeed, DECELERATION, findPath, WALK_SPEED } from './locomotion';
import { FrameGovernor, qualityLadder, shouldRenderFrame } from './quality';
import { RoomLight, SUN_DIR } from './roomLight';
import { clampToWalkable, faceFrom, footRect, fromX, fromZ, intersects, PX_PER_M, toX, toZ } from './space';
import * as tex from './textures';

const INTERACT_RADIUS = 56;
const INTRO_SECONDS = 1.6;
const MARKER_W = 0.5;
const MARKER_H = 0.62;
const CAMERA_POS = new THREE.Vector3(0, 6.1, 13.9);
const CAMERA_TARGET = new THREE.Vector3(0, 1.2, 3.05);
const CAMERA_START = new THREE.Vector3(-3.2, 9.5, 20);

const MOVE_KEYS: Record<string, Point> = {
  ArrowUp: { x: 0, y: -1 },
  KeyW: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  KeyS: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  KeyA: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  KeyD: { x: 1, y: 0 },
};

interface HotspotEntry {
  def: InteractiveObject;
  built: BuiltHotspot;
  marker: THREE.Sprite;
  badge: THREE.Sprite;
  ring: THREE.Mesh;
  box: THREE.Box3;
  state: HotspotVisualState;
  visited: boolean;
  badgeAge: number;
  hop: number;
  seed: number;
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutBack = (t: number) => 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2);

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable;
}

function isNeutralTarget(target: EventTarget | null, container: HTMLElement): boolean {
  return target === document.body || target === null || (target instanceof Node && container.contains(target) && !(target instanceof HTMLButtonElement));
}

function disposeObject(root: THREE.Object3D): void {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    // Chiroqning soya xaritasi ham GPU xotirasida turadi
    if ((o as THREE.Light).isLight) (o as THREE.Light).dispose();
    mesh.geometry?.dispose();
    const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
    (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((m) => m.dispose());
  });
}

/**
 * Three.js sahnasi: 3D ofis + 2D illyustratsiyali qahramonlar («HD-2D»).
 * O‘yin mantig‘i (yurish, to‘qnashuv, yaqinlik) mantiqiy 2D koordinatalarda — missiya ma’lumotlari o‘zgarmaydi.
 */
export function createScene(container: HTMLElement, bridge: GameBridge): () => void {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  } catch (err) {
    console.error('[scene] WebGL ishga tushmadi', err);
    queueMicrotask(() => bridge.emit({ type: 'error' }));
    return () => {};
  }

  const lowPower = isLowPowerDevice();
  const basePixelRatio = Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2);
  // Kuchsiz qurilmada bloom ham, burchak soyasi va pol aksi ham yo‘q; sekinlik davom etsa aniqlik pasayadi
  const governor = new FrameGovernor(qualityLadder(basePixelRatio, !lowPower), lowPower ? 1 : 0);
  renderer.setPixelRatio(basePixelRatio);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Xona deyarli qimirlamaydi (qahramon soyasi — alohida dog‘): soya xaritasi faqat o‘zgarishda qayta chiziladi
  renderer.shadowMap.autoUpdate = false;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  renderer.domElement.style.display = 'block';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070b1a);
  // Muhit xaritasi: metall va shisha haqiqiy aks ettiradi, yuzalar yumshoq qaytgan nur oladi
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envMap;
  const camera = new THREE.PerspectiveCamera(33, 16 / 9, 0.1, 80);
  camera.position.copy(CAMERA_POS);
  camera.lookAt(CAMERA_TARGET);

  const target = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: lowPower ? 0 : basePixelRatio > 1.5 ? 2 : 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.3, 0.5, 0.93);
  bloom.enabled = governor.current.bloom;
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const roomLight = new RoomLight(camera, CAMERA_POS, CAMERA_TARGET, governor.current.ambient);
  const bursts = new Bursts(scene);
  const raycaster = new THREE.Raycaster();

  // ---------- Holat ----------
  let alive = true;
  let room: RoomDefinition | null = null;
  let roomGroup: THREE.Group | null = null;
  let floorMesh: THREE.Object3D | null = null;
  let animators: Animator[] = [];
  let atmosphere: ((t: number, dt: number) => void) | null = null;
  let player: CharacterRig | null = null;
  let pos: Point = { x: 0, y: 0 };
  let blockers: Rect[] = [];
  const hotspots = new Map<string, HotspotEntry>();
  const keys = new Set<string>();
  let paused = true;
  let reducedMotion = false;
  /** Qolgan yo‘l nuqtalari; birinchisi — hozirgi nishon */
  let path: Point[] = [];
  const velocity = { x: 0, y: 0 };
  let sinceRender = Infinity;
  let forceRender = true;
  let targetHotspot: string | null = null;
  let stuckTime = 0;
  let nearId: string | null = null;
  let time = 0;
  let introLeft = 0;
  let stepTimer = 0;
  /** Xonadagi 3D tovush manbalari (xona almashganda to‘xtatiladi) */
  let emitters: LoopHandle[] = [];
  /** Stol telefoni: faqat «kutilayotgan» holatda titraydi */
  const phoneBuzz = new Map<string, LoopHandle>();
  let lastListener = { x: NaN, z: NaN };
  let lastLayoutAt = 0;
  let layoutDirty = true;
  let loadToken = 0;
  let size = { w: 1, h: 1 };
  let tint = 0xffffff;
  /** Ishlab chiqishda o‘lchanadi: xona qurish va birinchi kadr (shader, tekstura yuklash) vaqti, ms */
  const loadCost = { build: 0, firstFrame: 0, total: 0 };
  let loadStarted = 0;
  /** Shaderlar fonda (parallel) tayyorlanmoqda — bu paytda sahna chizilmaydi, sahifa esa qotmaydi */
  let warming = false;

  // ---------- O‘lcham va layout ----------
  const resize = () => {
    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    size = { w, h };
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = `${w}px`;
    renderer.domElement.style.height = `${h}px`;
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    bloom.resolution.set(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    roomLight.invalidate(camera.aspect);
    layoutDirty = true;
    forceRender = true; // setSize kanvasni tozalaydi — kutish rejimida ham darhol qayta chizilsin
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  const corners = Array.from({ length: 8 }, () => new THREE.Vector3());
  const projectBox = (b: THREE.Box3): Rect => {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let i = 0;
    for (const x of [b.min.x, b.max.x])
      for (const y of [b.min.y, b.max.y])
        for (const z of [b.min.z, b.max.z]) {
          const v = corners[i++]!.set(x, y, z).project(camera);
          const sx = ((v.x + 1) / 2) * size.w;
          const sy = ((1 - v.y) / 2) * size.h;
          minX = Math.min(minX, sx);
          maxX = Math.max(maxX, sx);
          minY = Math.min(minY, sy);
          maxY = Math.max(maxY, sy);
        }
    return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
  };

  const emitLayout = () => {
    const rects: Record<string, Rect> = {};
    for (const [id, h] of hotspots) {
      if (h.state === 'hidden') continue;
      rects[id] = projectBox(h.box);
    }
    bridge.emit({ type: 'hotspotLayout', rects });
  };

  // ---------- Yorug‘lik ----------
  const buildLights = (r: RoomDefinition): THREE.Group => {
    const g = new THREE.Group();
    const night = r.theme.night ?? false;
    // Muhit xaritasi va osmon yorug‘ligi yumshoq asos beradi; shakl va issiqlikni derazadan tushgan quyosh hamda chiroqlar chizadi
    scene.environmentIntensity = r.theme.envIntensity ?? (night ? 0.14 : 0.3);
    g.add(new THREE.HemisphereLight(night ? 0x5068a8 : 0xeaf3ff, night ? 0x1d160f : 0xb99a78, night ? 0.5 : 0.7));
    const key = new THREE.DirectionalLight(night ? 0x9fb4ff : 0xfff3e0, night ? 0.4 : 0.95);
    key.target.position.set(0.4, 0, 3.6);
    key.position.copy(key.target.position).addScaledVector(SUN_DIR, -9);
    key.castShadow = true;
    key.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
    key.shadow.camera.left = -8;
    key.shadow.camera.right = 8;
    key.shadow.camera.top = 7;
    key.shadow.camera.bottom = -7;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 30;
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 5;
    g.add(key, key.target);
    // Oldindan yumshoq to‘ldiruvchi nur (qahramonlar va old yuzalar uchun)
    const fill = new THREE.DirectionalLight(night ? 0x6c7cc8 : 0xe6eeff, night ? 0.3 : 0.55);
    fill.position.set(3, 6, 14);
    g.add(fill);
    renderer.toneMappingExposure = night ? 1.25 : 0.95;
    // Kunduzi faqat haqiqiy yorug‘lik manbalari (chiroq, ekran) porlaydi — oq devorlar emas
    bloom.strength = night ? 0.38 : 0.14;
    // Kunduzi poldagi quyosh dog‘i chaqnab, yonidagi odam oyog‘ini oqartirmasin
    bloom.threshold = night ? 0.95 : 2.2;
    scene.fog = new THREE.Fog(0x070b1a, 22, 45);
    tint = night ? 0xc3cbeb : 0xffffff;
    return g;
  };

  // ---------- Xona qurish ----------
  const clearRoom = () => {
    if (roomGroup) {
      scene.remove(roomGroup);
      disposeObject(roomGroup);
    }
    if (player) {
      scene.remove(player.root);
      player.dispose();
      player = null;
    }
    hotspots.forEach((h) => h.built.npc?.dispose());
    hotspots.clear();
    animators = [];
    emitters.forEach((e) => e.stop());
    emitters = [];
    phoneBuzz.forEach((e) => e.stop());
    phoneBuzz.clear();
    lastListener = { x: NaN, z: NaN };
  };

  const loadRoom = (cmd: Extract<SceneCommand, { type: 'loadRoom' }>) => {
    const token = ++loadToken;
    loadStarted = performance.now();
    loadCost.firstFrame = 0;
    warming = true;
    clearRoom();
    room = cmd.room;
    const r = cmd.room;
    renderer.shadowMap.needsUpdate = true;
    roomGroup = new THREE.Group();
    scene.add(roomGroup);

    const shell = buildShell(r);
    floorMesh = shell.getObjectByName('floor') ?? null;
    // Harakatsiz jihozlar bitta guruhda yig‘ilib, birlashtiriladi
    const still = new THREE.Group();
    still.add(shell);
    roomGroup.add(still, buildLights(r));

    roomLight.setRoom(r);
    lightFigures(r);
    r.decor.forEach((item, i) => {
      const built = buildDecor(item, r, i + 1);
      if (!built) return;
      (built.animate ? roomGroup! : still).add(built.object);
      if (item.solid) roomGroup!.add(contactShadow(item.rect, r));
      if (built.animate) animators.push(built.animate);
    });
    mergeStatic(still);
    roomLight.attach(roomGroup);
    const atmosphereGroup = new THREE.Scene();
    atmosphere = buildAtmosphere(r, atmosphereGroup as unknown as THREE.Scene);
    roomGroup.add(...atmosphereGroup.children);

    blockers = r.decor.filter((d) => d.solid).map((d) => d.rect);
    let seed = 0;
    for (const def of cmd.hotspots) {
      const npcTex = def.kind === 'npc' && def.npc ? tex.npcTexture(def.npc.look, def.id) : undefined;
      const built = buildHotspot(def, r, r.decor, npcTex, tint);
      if (def.kind === 'npc') {
        const b = def.bounds;
        blockers.push({ x: b.x + b.width / 2 - 16, y: b.y + b.height - 14, width: 32, height: 14 });
      }
      if (def.kind === 'printer') {
        const b = def.bounds;
        const base = { x: b.x + b.width / 2 - 32, y: b.y + b.height - 18, width: 64, height: 36 };
        blockers.push(base);
        roomGroup.add(contactShadow(base, r));
      }
      roomGroup.add(built.object);
      if (def.kind !== 'npc') roomLight.attach(built.object);
      if (built.animate) animators.push(built.animate);

      const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.marker(), color: 0xe6e6e6, transparent: true, depthTest: false }));
      marker.scale.set(MARKER_W, MARKER_H, 1);
      marker.position.copy(built.top);
      marker.renderOrder = 20;
      const badge = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.checkBadge(), color: 0xe6e6e6, transparent: true, depthTest: false }));
      badge.position.copy(built.top).add(new THREE.Vector3(0, -0.05, 0));
      badge.visible = false;
      badge.renderOrder = 20;
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.4, 48),
        new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, depthWrite: false, toneMapped: false }),
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(toX(def.interactPoint.x), 0.02, toZ(def.interactPoint.y, r));
      ring.visible = false;
      roomGroup.add(marker, badge, ring);

      built.object.updateWorldMatrix(true, true);
      const box = new THREE.Box3().setFromObject(built.object);
      // Sayr qiladigan hamkasbni butun yo‘li bo‘ylab bosish mumkin
      if (def.npc?.pace) box.expandByVector(new THREE.Vector3(def.npc.pace / PX_PER_M, 0, 0));
      if (box.isEmpty()) box.setFromCenterAndSize(built.top, new THREE.Vector3(0.4, 0.4, 0.4));
      hotspots.set(def.id, { def, built, marker, badge, ring, box, state: 'idle', visited: false, badgeAge: 1, hop: 0, seed: seed++ });
    }

    // 3D tovush manbalari: obyektlar o‘z joyidan «eshitiladi»
    const emitAt = (id: LoopId, p: THREE.Vector3, spatial?: { refDistance?: number; maxDistance?: number }) =>
      emitters.push(audioManager.playLoop(id, { position: { x: p.x, y: p.y, z: p.z }, spatial }));
    for (const [, h] of hotspots) {
      const c = h.box.getCenter(new THREE.Vector3());
      if (h.def.kind === 'computer') emitAt('computerHum', c, { refDistance: 0.7, maxDistance: 8 });
      if (h.def.kind === 'coffee') emitAt('coffeeMachine', c, { refDistance: 0.9 });
    }
    for (const d of r.decor) {
      const x = toX(d.rect.x + d.rect.width / 2);
      if (d.kind === 'cooler') emitAt('waterCooler', new THREE.Vector3(x, 1, toZ(d.rect.y + d.rect.height, r)));
      if (d.kind === 'clock') emitAt('clockTick', new THREE.Vector3(x, 2.6, 0.1), { refDistance: 0.6, maxDistance: 9 });
    }

    stopWalking();
    nearId = null;
    pos = { ...r.spawn };
    loadCost.build = performance.now() - loadStarted;

    const character = CHARACTERS[cmd.characterId];
    CharacterRig.create(character, tint)
      .then(async (rig) => {
        if (!alive || token !== loadToken) {
          rig.dispose();
          return;
        }
        player = rig;
        rig.root.position.set(toX(pos.x), 0, toZ(pos.y, r));
        rig.uploadTextures(renderer);
        scene.add(rig.root);
        await warmUp();
        if (!alive || token !== loadToken) return;
        warming = false;
        introLeft = reducedMotion ? 0 : INTRO_SECONDS;
        camera.position.copy(reducedMotion ? CAMERA_POS : CAMERA_START);
        camera.lookAt(CAMERA_TARGET);
        layoutDirty = true;
        bridge.emit({ type: 'ready' });
      })
      .catch((err: unknown) => {
        console.error('[scene] qahramon rasmi yuklanmadi', err);
        if (alive && token === loadToken) bridge.emit({ type: 'error' });
      });
  };

  /** Barcha materiallar dasturini oldindan tuzadi; chizish nishoni va chiroqlar haqiqiy kadrdagidek */
  const warmUp = () => {
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(composer.renderTarget1);
    const ready = renderer.compileAsync(scene, camera);
    renderer.setRenderTarget(before);
    return ready;
  };

  const setHotspotStates = (states: Record<string, HotspotVisualState>) => {
    for (const [id, state] of Object.entries(states)) {
      const h = hotspots.get(id);
      if (!h) continue;
      const center = h.box.getCenter(new THREE.Vector3());
      if (state === 'done' && h.state !== 'done') {
        h.badgeAge = 0;
        if (h.state !== 'hidden') bursts.sparkle(center, 14, 0x34d399);
      }
      if (state === 'hidden' && h.state !== 'hidden') bursts.sparkle(center, 10);
      if ((h.state === 'hidden') !== (state === 'hidden')) layoutDirty = true;
      if (h.state !== state) renderer.shadowMap.needsUpdate = true;
      if ((h.state === 'hidden') !== (state === 'hidden')) roomLight.invalidate();
      if (state === 'done' && h.state !== 'done' && h.def.kind === 'coffee') {
        // Kofe tayyorlanishi: qahramon kutadi, so‘ng ☕
        window.setTimeout(() => player?.showEmote('☕', 2.4), reducedMotion ? 0 : 1600);
      }
      if (h.def.kind === 'phone') {
        const buzzing = phoneBuzz.get(id);
        if (state === 'idle' && !buzzing) phoneBuzz.set(id, audioManager.playLoop('phoneBuzz', { position: center, spatial: { refDistance: 0.8 } }));
        else if (state !== 'idle' && buzzing) {
          buzzing.stop();
          phoneBuzz.delete(id);
        }
      }
      h.state = state;
      h.built.object.visible = state !== 'hidden';
      h.badge.visible = state === 'done';
      h.built.setState?.(state);
    }
  };

  /** Obyektga qarab, sakrab, uchqun chiqarib — React’ga xabar beradi */
  const activate = (id: string) => {
    const h = hotspots.get(id);
    if (h && h.state === 'idle') h.visited = true;
    if (h && player) {
      const c = h.box.getCenter(new THREE.Vector3());
      player.faceTowards(c.x - toX(pos.x), room ? c.z - toZ(pos.y, room) : 0);
      player.playInteract();
      if (!reducedMotion) bursts.sparkle(c, 8);
    }
    bridge.emit({ type: 'hotspotActivated', hotspotId: id });
  };

  const stopWalking = () => {
    path = [];
    targetHotspot = null;
    velocity.x = 0;
    velocity.y = 0;
  };

  const arrive = () => {
    const id = targetHotspot;
    stopWalking();
    if (id) activate(id);
  };

  const walkTo = (goal: Point, hotspotId: string | null) => {
    if (!room) return;
    path = findPath(pos, goal, blockers, room.walkable);
    targetHotspot = hotspotId;
    stuckTime = 0;
  };

  bridge.attach((cmd) => {
    switch (cmd.type) {
      case 'loadRoom':
        loadRoom(cmd);
        break;
      case 'setPaused':
        paused = cmd.paused;
        if (paused) {
          keys.clear();
          stopWalking();
        }
        break;
      case 'walkToHotspot': {
        const h = hotspots.get(cmd.hotspotId);
        if (paused || !h || h.state === 'hidden' || !player) break;
        if (reducedMotion) {
          pos = { ...h.def.interactPoint };
          targetHotspot = cmd.hotspotId;
          arrive();
        } else walkTo(h.def.interactPoint, cmd.hotspotId);
        break;
      }
      case 'setHotspotStates':
        setHotspotStates(cmd.states);
        break;
      case 'setReducedMotion':
        reducedMotion = cmd.value;
        break;
      case 'emote':
        player?.showEmote(cmd.symbol);
        break;
      case 'talk':
        for (const [, h] of hotspots) h.built.npc?.setTalking(cmd.speaker !== null && h.def.npc?.name === cmd.speaker);
        break;
    }
  });

  // ---------- Harakat (mantiqiy 2D) ----------
  const blocked = (p: Point) => blockers.some((b) => intersects(footRect(p), b));
  const tryMove = (dx: number, dy: number): boolean => {
    if (!room) return false;
    const start = { ...pos };
    const nx = clampToWalkable({ x: pos.x + dx, y: pos.y }, room);
    if (!blocked(nx)) pos.x = nx.x;
    else velocity.x = 0;
    const ny = clampToWalkable({ x: pos.x, y: pos.y + dy }, room);
    if (!blocked(ny)) pos.y = ny.y;
    else velocity.y = 0;
    return Math.hypot(pos.x - start.x, pos.y - start.y) > 0.01;
  };

  // ---------- Kadr sikli ----------
  const timer = new THREE.Timer();
  timer.connect(document); // yashirin tabdan qaytganda katta «sakrash» bo‘lmasin
  renderer.setAnimationLoop((timestamp) => {
    timer.update(timestamp);
    const rawDt = timer.getDelta();
    sinceRender += rawDt;
    if (!room || warming) return;

    // Oyna ochiq: sahna xiralashgan fon xolos — sekundiga ~10 kadr yetarli
    // Gapirayotgan hamkasb silliq harakatlansin (kuchsiz qurilmada tejamkor rejim qoladi)
    const talking = !lowPower && !reducedMotion && [...hotspots.values()].some((h) => h.built.npc?.isTalking);
    const idle = paused && introLeft <= 0 && !bursts.active && !talking;
    if (!forceRender && !shouldRenderFrame({ idle, sinceLastRender: sinceRender })) return;
    const dt = Math.min(idle ? sinceRender : rawDt, idle ? 0.12 : 0.05);
    sinceRender = 0;
    forceRender = false;
    time += dt;

    if (!idle && introLeft <= 0 && governor.sample(rawDt)) {
      const quality = governor.current;
      bloom.enabled = quality.bloom;
      roomLight.setEnabled(quality.ambient);
      renderer.setPixelRatio(quality.pixelRatio);
      composer.setPixelRatio(quality.pixelRatio);
      composer.setSize(size.w, size.h);
    }

    let speed = 0;
    let moving = false;

    if (player && !paused) {
      let vx = 0;
      let vy = 0;
      for (const k of keys) {
        const v = MOVE_KEYS[k];
        if (v) {
          vx += v.x;
          vy += v.y;
        }
      }
      let wantX = 0;
      let wantY = 0;
      if (vx !== 0 || vy !== 0) {
        path = [];
        targetHotspot = null;
        const len = Math.hypot(vx, vy);
        wantX = (vx / len) * WALK_SPEED;
        wantY = (vy / len) * WALK_SPEED;
      } else if (path.length > 0) {
        const goal = path[0]!;
        const last = path.length === 1;
        const dx = goal.x - pos.x;
        const dy = goal.y - pos.y;
        const dist = Math.hypot(dx, dy);
        const reach = Math.max(last ? 3 : 10, Math.hypot(velocity.x, velocity.y) * dt);
        if (dist <= reach) {
          path.shift();
          if (last) {
            pos = { ...goal };
            arrive();
          }
        } else {
          const cruise = last ? Math.max(40, Math.min(WALK_SPEED, brakingSpeed(dist, DECELERATION))) : WALK_SPEED;
          wantX = (dx / dist) * cruise;
          wantY = (dy / dist) * cruise;
        }
      }

      if (reducedMotion) {
        velocity.x = wantX;
        velocity.y = wantY;
      } else {
        const speedingUp = Math.hypot(wantX, wantY) > Math.hypot(velocity.x, velocity.y);
        const rate = speedingUp ? ACCELERATION : DECELERATION;
        velocity.x = approach(velocity.x, wantX, rate, dt);
        velocity.y = approach(velocity.y, wantY, rate, dt);
      }

      if (velocity.x !== 0 || velocity.y !== 0) {
        const start = { ...pos };
        tryMove(velocity.x * dt, velocity.y * dt);
        speed = Math.hypot(pos.x - start.x, pos.y - start.y) / Math.max(dt, 1e-3);
        moving = speed > 6;
        if (Math.abs(velocity.x) > 8) player.setDirection(faceFrom(velocity.x, 0));
      }
      if (path.length > 0) {
        stuckTime = moving ? 0 : stuckTime + dt;
        if (stuckTime > 0.35) arrive();
      }

      let best: string | null = null;
      let bestDist = INTERACT_RADIUS;
      for (const [id, h] of hotspots) {
        if (h.state === 'hidden') continue;
        const d = Math.hypot(h.def.interactPoint.x - pos.x, h.def.interactPoint.y - pos.y);
        if (d < bestDist) {
          best = id;
          bestDist = d;
        }
      }
      if (best !== nearId) {
        nearId = best;
        const h = best ? hotspots.get(best) : undefined;
        if (h?.def.kind === 'npc') {
          h.hop = 0.45;
          h.built.npc?.greet();
        }
        bridge.emit({ type: 'nearHotspotChanged', hotspotId: best });
      }
    }

    if (player) {
      player.root.position.set(toX(pos.x), 0, toZ(pos.y, room));
      // Tinglovchi qahramon bilan yuradi (faqat joy o‘zgarganda yangilanadi)
      const lx = player.root.position.x;
      const lz = player.root.position.z;
      if (Math.abs(lx - lastListener.x) + Math.abs(lz - lastListener.z) > 0.02 || Number.isNaN(lastListener.x)) {
        lastListener = { x: lx, z: lz };
        audioManager.setListener({ x: lx, y: 1.6, z: lz });
      }
      // Qadam tovushi: yurish animatsiyasidagi oyoq tegish kadrlarida; animatsiya bo‘lmasa — vaqt bo‘yicha
      const contact = player.animate(dt, { speed, lateral: moving ? velocity.x : 0 }, reducedMotion, camera, FOOTSTEP_CADENCE.contactFrames);
      if (player.hasWalkCycle) {
        if (contact) {
          bridge.emit({ type: 'footstep' });
          // Chang — oyoq polga tekkan zahoti
          if (!reducedMotion) bursts.puff(player.root.position.x, player.root.position.z, room.theme.night);
        }
      } else if (moving) {
        stepTimer -= dt;
        if (stepTimer <= 0) {
          bridge.emit({ type: 'footstep' });
          stepTimer = FOOTSTEP_CADENCE.walkInterval;
        }
      } else stepTimer = 0;
    }

    // Hotspotlar: «!» belgisi, yaqinlik halqasi, bajarilgan nishoni, NPC salomi
    for (const [id, h] of hotspots) {
      const near = id === nearId && !paused;
      if (h.built.npc) {
        h.built.npc.sense(toX(pos.x), Math.hypot(h.def.interactPoint.x - pos.x, h.def.interactPoint.y - pos.y), paused);
        h.marker.position.x = h.badge.position.x = h.built.top.x + h.built.npc.offsetX;
      }
      const markerOn = h.state === 'idle' && !h.visited;
      h.marker.visible = markerOn;
      if (markerOn) {
        h.marker.position.y = h.built.top.y + (reducedMotion ? 0 : Math.sin(time * 3 + h.seed) * 0.06);
        const s = near ? 1.25 : 1;
        h.marker.scale.x += (MARKER_W * s - h.marker.scale.x) * Math.min(1, dt * 10);
        h.marker.scale.y += (MARKER_H * s - h.marker.scale.y) * Math.min(1, dt * 10);
      }
      h.ring.visible = near;
      if (near) {
        const pulse = reducedMotion ? 1 : 1 + Math.sin(time * 5) * 0.08;
        h.ring.scale.setScalar(pulse);
        (h.ring.material as THREE.MeshBasicMaterial).opacity = 0.75 + Math.sin(time * 5) * 0.2;
      }
      if (h.badge.visible) {
        h.badgeAge += dt;
        const k = reducedMotion ? 1 : easeOutBack(Math.min(1, h.badgeAge / 0.45));
        h.badge.scale.set(0.42 * k, 0.42 * k, 1);
      }
      if (h.hop > 0 && h.def.kind === 'npc') {
        h.hop -= dt;
        h.built.object.position.y = reducedMotion ? 0 : Math.sin((1 - Math.max(0, h.hop) / 0.45) * Math.PI) * 0.04;
      }
    }

    for (const a of animators) a(time, dt, reducedMotion);
    if (!reducedMotion) atmosphere?.(time, dt);
    bursts.update(dt);

    // Kamera: kirish animatsiyasi, so‘ng qahramonga yengil ergashish
    if (introLeft > 0) {
      introLeft -= dt;
      const k = easeOutCubic(1 - Math.max(0, introLeft) / INTRO_SECONDS);
      camera.position.lerpVectors(CAMERA_START, CAMERA_POS, k);
      camera.lookAt(CAMERA_TARGET);
      layoutDirty = true;
    }

    const frameStart = performance.now();
    composer.render(dt);
    // Soya xaritasi tayyor bo‘lgach: burchak soyasi va pol aksi (faqat xona o‘zgarganda)
    if (roomGroup) roomLight.update(renderer, scene, roomGroup, size);

    const now = performance.now();
    if (loadCost.firstFrame === 0) {
      loadCost.firstFrame = now - frameStart;
      loadCost.total = now - loadStarted;
    }
    if (layoutDirty && now - lastLayoutAt > 90) {
      emitLayout();
      lastLayoutAt = now;
      layoutDirty = introLeft > 0;
    }
  });

  // ---------- Input ----------
  const onKeyDown = (e: KeyboardEvent) => {
    if (paused || e.altKey || e.ctrlKey || e.metaKey || isTypingTarget(e.target)) return;
    if (MOVE_KEYS[e.code]) {
      keys.add(e.code);
      e.preventDefault();
      return;
    }
    const interact = e.code === 'KeyE' || ((e.code === 'Enter' || e.code === 'Space') && isNeutralTarget(e.target, container));
    if (interact && nearId) {
      e.preventDefault();
      activate(nearId);
    }
  };
  const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
  const onBlur = () => keys.clear();
  const ndc = new THREE.Vector2();
  const onPointer = (e: PointerEvent) => {
    if (paused || !player || !room || !floorMesh) return;
    const rect = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObject(floorMesh, false)[0];
    if (!hit) return;
    walkTo(clampToWalkable({ x: fromX(hit.point.x), y: fromZ(hit.point.z, room) }, room), null);
    const end = path[path.length - 1];
    if (end) bursts.ripple(toX(end.x), toZ(end.y, room));
  };
  // Faqat ishlab chiqishda: xona og‘irligini o‘lchash (docs/PROJECT-OPTIMIZATION.md)
  if (import.meta.env.DEV) {
    const stats = () => {
      const { info } = renderer;
      info.autoReset = false;
      info.reset();
      composer.render(0);
      const { calls, triangles } = info.render;
      info.autoReset = true;
      return { room: room?.id, calls, triangles, geometries: info.memory.geometries, textures: info.memory.textures, quality: governor.current, loadCost, wardrobe: wardrobeStats() };
    };
    (window as unknown as { __scene?: { stats: typeof stats; loadCost: typeof loadCost } }).__scene = { stats, loadCost };
  }
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  renderer.domElement.addEventListener('pointerdown', onPointer);

  return () => {
    alive = false;
    bridge.detach();
    observer.disconnect();
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', onBlur);
    renderer.domElement.removeEventListener('pointerdown', onPointer);
    renderer.setAnimationLoop(null);
    timer.dispose();
    clearRoom();
    composer.dispose();
    roomLight.dispose();
    envMap.dispose();
    pmrem.dispose();
    target.dispose();
    tex.disposeTextures();
    renderer.dispose();
    renderer.domElement.remove();
  };
}
