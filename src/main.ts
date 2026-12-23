import '@fontsource/anton/latin.css'
import '@fontsource/anton/latin-ext.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-ext-600.css'
import '@fontsource/caveat/latin-600.css'
import '@fontsource/caveat/latin-ext-600.css'
import './style.css'
import * as THREE from 'three'
import { actions } from './actions'
import { type Bike, Clock, DT, type Hit, spawn, step, swap, velocity } from './bike'
import { makeBike } from './bikeModel'
import { Birds, birdsModel } from './birds'
import { Bottles, type Smash } from './bottles'
import { makeCar } from './carModel'
import { ChaseCamera, type View } from './camera'
import { Dark } from './dark'
import { BEER, Chatter, KAMIL, MOON } from './chatter'
import { signSheet } from './decals'
import { makeEffects } from './effects'
import { clamp, lerp, smooth } from './frame'
import { HILL } from './scenes'
import { Fort } from './fort'
import { aim, GUN, Gun, Life, trace } from './gun'
import { tracerModel } from './tracers'
import { fortModel } from './fortModel'
import { garageModel } from './garageModel'
import { Hud } from './hud'
import { Input } from './input'
import { Interactions } from './interact'
import { DUST, EMBER, GLASS, GLOW, Juice, SMOKE, SODA, SOOT, SPARK } from './juice'
import { Landing } from './landing'
import { Letter } from './letter'
import { loadWorld } from './load'
import { Loose } from './loose'
import { Minimap } from './minimap'
import { Human, loadPeople } from './cast'
import { Drama } from './drama'
import { Flow, HOLD, type FlowEvent } from './flow'
import { Jukebox } from './jukebox'
import { studio } from './studio'
import { Looks } from './look'
import { COURIERS, PEOPLE, SEATS, SOMEBODY, speaker as nameOf } from './names'
import { Post } from './post'
import { People, type Kind, type Person } from './people'
import { peopleModels } from './peopleModel'
import { bottleModels, crossGeometry, looseModels, rampGeometry } from './propModels'
import { Camp } from './camp'
import { Couriers } from './ciuchex'
import { ciuchexModel, pistolGeometry } from './ciuchexModel'
import { Estate } from './tomaszowo2'
import { estateModel } from './tomaszowo2Model'
import { hatGeometry } from './truckModel'
import { Warehouse, YARD } from './hangar'
import { hangarModel } from './hangarModel'
import { Ending } from './ending'
import { Choice, Cinema, Finis, GameOver, Pause } from './cinema'
import { campModel } from './campModel'
import { Campfire } from './strum'
import { AIM_FROM, BUZZER, EXTRAS, GOOD_END, INTRO, MONOLOGUE, ROCKET, STEPS, TAG_LINE, THE_END } from './quests'
import { Playground } from './playground'
import { playgroundModel } from './playgroundModel'
import { Speech, type Step, Story, type Line } from './story'
import { jacketGeometry, rollGeometry, wallModels } from './storyModels'
import { Ufos } from './ufo'
import { ufoModel } from './ufoModel'
import { CAMPFIRE, COMPLAINTS, WRECKS } from './words'
import { Governor, LEVELS } from './quality'
import { buildScene, material } from './scene'
import { PROPS, VS } from './shaders'
import { AT as STICKERS, stickers } from './stickers'
import { flight, open, PLACES, showroom } from './showroom'
import { IMPACT, type Met, Sidearm } from './sidearm'
import { Sound } from './sound'
import { TUNE } from './tune'

type Speaker = Pick<Person, 'x' | 'y' | 'z'> & { look: { height: number; kind?: Kind }; name?: string }
const KEPT = 'tomaszowo.story'
const FLIGHT = 1.1, STAY = 6

async function start() {
  const hud = new Hud(), say = (t: string, seconds?: number, own?: boolean) => hud.say(t, seconds, own)
  const landing = new Landing(), sound = new Sound(), jukebox = new Jukebox(sound, import.meta.env.BASE_URL + 'music/'), query = new URLSearchParams(location.search), canvas = document.getElementById('view') as HTMLCanvasElement
  if (!document.createElement('canvas').getContext('webgl2')) return landing.fail('Ta gra potrzebuje WebGL 2. Spróbuj w aktualnym Chrome, Firefoxie albo Edge, z włączoną akceleracją sprzętową.')
  // While the world downloads: the GL context and the sticker sheet (which waits for its fonts) need nothing from it
  const sheet = stickers(), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  let mode: 'landing' | 'ride' = 'landing'
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { sound.start(); jukebox.wake() })
  landing.sound(!sound.muted); addEventListener('keydown', e => { if (e.code !== 'KeyV' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; sound.mute(); landing.sound(!sound.muted); if (mode === 'ride') say(sound.muted ? 'Dźwięk wyłączony' : 'Dźwięk włączony') })
  const CAST = import.meta.env.BASE_URL + 'people/', [data, folk] = await landing.load(p => Promise.all([loadWorld(import.meta.env.BASE_URL + 'world/', p), loadPeople(CAST, 'domel')])), { world, manifest } = data; landing.credits(manifest.credits); performance.mark('world')
  const village = buildScene(data, renderer, await signSheet(data.images.signs)), { scene, casters } = village, camera = new THREE.PerspectiveCamera(62, 1, 0.3, 3500); camera.up.set(0, 0, 1)

  const row = query.has('cast') ? studio({ ...folk, ...await loadPeople(CAST, 'cast') }, village.shared, scene, casters, k => { const x = 262 + (k % 12) * 1.1, y = 120 + Math.floor(k / 12) * 3; return [x, y, world.ground(x, y)] }, Math.PI) : null
  const s = manifest.spawn, bike = spawn(world, s.x, s.y, s.heading), before: Bike = { ...bike }, seen: Bike = { ...bike }
  const model = makeBike(landing.colour, village.props, village.depth, village.shared, folk); scene.add(model.group); casters.add(model.shadow)
  const loose = new Loose(data.loose, world), drawn = looseModels(data.loose, village.props, village.depth); scene.add(drawn.group); casters.add(drawn.shadow); loose.items.forEach(drawn.place)
  const bottles = new Bottles(data.map.buildings), glass = bottleModels(village.props, village.depth); scene.add(glass.group); casters.add(glass.shadow)
  const seed = Number(query.get('seed')) || Math.floor(Math.random() * 1e9), people = new People(world, data.map.roads, { count: TUNE.people.count, seed, x: s.x, y: s.y }), crowd = peopleModels(people.list, village.shared); scene.add(crowd.group); casters.add(crowd.shadow)
  const X = manifest.cross, cross = crossGeometry(X.h); for (const [m, to] of [[village.props, scene], [village.depth, casters]] as const) { const q = new THREE.Mesh(cross, m); q.position.set(X.x, X.y, world.ground(X.x, X.y)); q.rotation.z = X.heading; to.add(q) }
  const dark = new Dark({ ...manifest.dark, z: world.ground(manifest.dark.x, manifest.dark.y) }), him = new Human(village.shared); him.glow(1); him.group.position.set(dark.at.x, dark.at.y, dark.at.z); him.group.rotation.z = dark.at.heading; scene.add(him.group); casters.add(him.shadow)
  const camp = new Camp(manifest.camp, world), fireside = campModel(camp, world, village.props, village.depth, village.shared), campfire = new Campfire(sound); scene.add(fireside.group, fireside.fire); casters.add(fireside.shadow); let spark = 0
  const kept = (() => { try { return localStorage.getItem(KEPT) } catch { return null } })(), story = new Story(STEPS, EXTRAS, manifest.story.spots, manifest.story.tags, kept), speech = new Speech(), walls = wallModels(manifest.story.tags, world, village.shared); scene.add(walls.group)
  const J = manifest.story.spots.jacket, lying = jacketGeometry(), jacket = new THREE.Mesh(lying, village.props), jacketShade = new THREE.Mesh(lying, village.depth); for (const m of [jacket, jacketShade]) { m.position.set(J.x, J.y, world.floor(J.x, J.y)); m.rotation.z = J.heading ?? 0 } scene.add(jacket); casters.add(jacketShade); const roll = model.load(rollGeometry())
  const playground = new Playground(manifest.playground, world), toys = playgroundModel(playground, world, village.props, village.depth, village.shared); scene.add(toys.group); casters.add(toys.shadow)
  const kit = material(village.shared, VS, PROPS, { signs: { value: await sheet } }, { side: THREE.DoubleSide }), note = new Letter(), tins = (await sheet).image as HTMLCanvasElement
  const fort = new Fort(manifest.fort, world), yard = fortModel(fort, world, kit, village.depth), garage = garageModel(manifest.story.garage, kit, village.depth), car = makeCar(kit, village.depth, village.shared, folk); const ufos = new Ufos(manifest.ufo, world), wrecks = ufoModel(ufos, world, kit, village.depth); for (const m of [yard, garage, car, wrecks]) { scene.add(m.group); casters.add(m.shadow) }
  const couriers = new Couriers(manifest.ciuchex, world), yellow = ciuchexModel(couriers, world, kit, village.depth, village.shared); scene.add(yellow.group); casters.add(yellow.shadow)
  const courier = (k: number): Speaker => ({ ...couriers.people[k], look: { height: 1 }, name: COURIERS[k] })
  const estate = new Estate(manifest.tomaszowo2, world), t2 = estateModel(estate, world, kit, village.depth, village.shared); scene.add(t2.group); casters.add(t2.shadow)
  const szelma: Speaker = { ...estate.szelma, look: { height: 0.76 }, name: nameOf('szelma') }
  const warehouse = new Warehouse(manifest.hangar, world), den = hangarModel(warehouse, world, kit, village.depth, village.shared); scene.add(den.group); casters.add(den.shadow)
  const pick = new Choice(), cinema = new Cinema(), gameOver = new GameOver(), finis = new Finis(), pause = new Pause()
  // Escape pauses, unless it closes the letter or the map: decided in the capture phase, before the map hears the key
  addEventListener('keydown', e => { if (e.code === 'Escape' && !e.repeat && mode === 'ride' && !note.open && !map.open && !pick.open && !gameOver.open && !finis.open && !ending && !drama.busy) pause.show(!pause.open) }, true)
  pause.onChange = on => { if (on) { bests(); keep() } jukebox.pause(on); input.forget(); if (!on) canvas.focus({ preventScroll: true }) }; let ending: Ending | null = null; const campLight = new THREE.Vector3()
  const BEST = 'tomaszowo.best', flow = new Flow((() => { try { return localStorage.getItem(BEST) } catch { return null } })()); let drank = false
  const gun = new Gun(), life = new Life(), bullets = tracerModel(), sidearm = new Sidearm(new THREE.Mesh(pistolGeometry(), kit)); model.aim = car.aim = sidearm.aim; scene.add(bullets.mesh, sidearm.mesh); let told = false, loading = false
  const horn = (() => { const [x, y] = fort.at(manifest.fort.gate[1] + 0.3, manifest.fort.fence[1] - 0.2); return { x, y, z: world.ground(x, y) + 0.9, look: { height: 1 }, name: nameOf('man') } })()
  const birds = new Birds(), pigeons = birdsModel(birds, kit); scene.add(pigeons.group)
  const ramps = rampGeometry(manifest.ramps, world); scene.add(new THREE.Mesh(ramps, village.props)); casters.add(new THREE.Mesh(ramps, village.depth))

  const input = new Input(window), clock = new Clock(), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches, chase = new ChaseCamera({ reduced }), governor = new Governor(), juice = new Juice({ reduced }), effects = makeEffects(juice, village.shared, scene), post = new Post(renderer), looks = new Looks()
  document.addEventListener('visibilitychange', () => { sound.pause(document.hidden); jukebox.hide(document.hidden) })
  const fit = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5) * LEVELS[governor.level].ratio); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix() }
  addEventListener('resize', fit); fit()
  const mouth = (l: Line): Human | null => l.who === 'domel' ? drama.stage.on ? drama.stage.domel.body : bike.car ? car.kid : model.kid : l.who === 'harnas' ? drama.robber.man.body : l.who === 'szelma' ? t2.szelma : l.who === 'boss' ? den.boss : l.who === 'lizard' ? den.lizard : l.who === 'man' ? null : typeof l.who === 'string' ? /^c\d$/.test(l.who) ? yellow.people[Number(l.who.slice(1))] : null : fireside.people[l.who]
  const drama = new Drama({
    bike, world, village, hud, sound, looks, juice, story, pick, cinema, kit, canvas, speech, camp, garage: manifest.story.garage, fort, couriers, estate, spots: manifest.story.spots, road: manifest.hangar.road, night: manifest.night, hill: HILL, roof: manifest.roof, yard: { at: (u, v) => warehouse.at(u, v), a: manifest.hangar.a }, barrel: warehouse.at(...YARD.barrel), moon: on => moonrise(on), harnas: manifest.harnas, rocketry: manifest.rocket, catch: n => { flow.trick('beer', 40 + 10 * n, n) }, incoming: q => incoming(q), ready: () => { life.heal(); flow.fuel = 1 }, quiet: on => jukebox.set(on ? 'quiet' : 'ride'), cheer: on => jukebox.set(on ? 'cheer' : 'ride'), who: mouth, kid: () => bike.car ? car.kid : model.kid, before: on => { walls.group.visible = !on; if (on) { garage.shut(); fort.shut() } else { if (story.passed('kick')) garage.kick(true); if (story.passed('tins')) fort.open(true) } },
    rider: on => { riding = on }, moved: () => { Object.assign(before, bike); chase.snap(bike); dress() }, shake: k => { chase.trauma = Math.min(1, chase.trauma + k) }, siren: () => { fort.alarm = 3; sound.siren(0.9, 2.6) }, gate: () => { fort.open(); sound.motor(2.8) }, turn: (k, to) => { const q = couriers.people[k]; q.heading = Math.atan2(-(to.x - q.x), to.y - q.y); q.look = 0 },
    kick: () => { const g = manifest.story.garage, n = [-Math.sin(g.heading), Math.cos(g.heading)]; sound.kick(); garage.kick(); chase.trauma = Math.min(1, chase.trauma + 0.7); juice.freeze(90); juice.flash = 0.7; juice.particles.burst(DUST, 30, g.x, g.y, g.bottom + 0.9, -n[0] * 1.6, -n[1] * 1.6, 0.5, 2, 1.6, 0.6); juice.particles.burst(SPARK, 16, g.x, g.y, g.bottom + 1.1, -n[0] * 2, -n[1] * 2, 1.2, 3, 0.5, 0.03); scare(g.x, g.y, 20) },
  }, scene, casters); drama.dress(folk, null); drama.robber.strap(g => model.load(g)); const tall = model.load(hatGeometry(), -0.772, 1.012); let riding = true
  const map = new Minimap(data.map, manifest.points), places = new Interactions(manifest.points)
  const chatter = new Chatter()
  /** What to do now, or how it ended. */
  const aimNow = () => story.goal ?? (story.passed('finale') ? GOOD_END : THE_END)
  /** Puts the state of the story into the world, on the map and into the browser's memory. */
  function tell() {
    const now = story.points().reverse(); places.points = map.points = [...manifest.points.filter(p => !now.some(q => Math.hypot(p.x - q.x, p.y - q.y) < 15)), ...now];   // a place of the story hides the ordinary one next to it
    map.goal = aimNow()
    drama.stage.owner = story.passed('watch') && !story.passed('jump'); fort.calm = story.passed('launch'); drama.liftoff(story); drama.settle(story.passed('finale')); drama.robber.settle(story); tall.visible = story.passed('finale'); chatter.topic([...(story.passed('beers') ? BEER : []), ...(story.passed('launch') ? MOON : [])], story.passed('finale') ? KAMIL : []); hud.tin(tins, story.passed('photos') ? STICKERS.kompot : STICKERS.can, story.passed('photos') ? 'Kompot' : 'Ciuchex Soda');
    jacket.visible = jacketShade.visible = story.passed('campfire') && !story.passed('jacket'); roll.visible = story.passed('jacket') && !story.passed('finale'); document.getElementById('swap')!.hidden = !story.passed('car'); document.getElementById('shoot')!.hidden = !story.passed('couriers'); walls.cross(story.crossed); try { localStorage.setItem(KEPT, story.saved) } catch { /* private window */ }
  }
  /** Shows what is being driven. Until Domel has it, the car waits in the yard. */
  function dress() {
    model.group.visible = model.shadow.visible = !bike.car; if (bike.car) { car.show(true); return }
    if (story.passed('car')) { car.show(false); return }
    const [x, y] = fort.at(...manifest.fort.car); car.park(x, y, world.floor(x, y), fort.south)
  }
  /** Doors and gates as the story left them. */
  function doors() { if (story.passed('shootout')) couriers.lieDown(); else couriers.calm(); if (story.passed('kick')) garage.kick(true); else garage.shut(); if (story.passed('tins')) fort.open(true); else fort.shut(); dress() }
  tell(); doors(); landing.again(!!kept && story.told); landing.onAgain = () => { story.reset(); speech.clear(); tell(); doors() }
  const game = { bike, model, world, loose, bottles, people, dark, camp, playground, fort, garage, car, note, story, jacket, ufos, couriers, estate, warehouse, flow, drama, folk: drama.folk, pick, pause, jukebox, get ending() { return ending }, finis, gun, life, juice, sound, ready: false, cast: false, governor, levels: LEVELS, post, crowd, village, camera, fps: 0, cost: 0, frozen: false, flying: false, look: null as null | number[] }; window.__game = game

  let last = performance.now(), time = 0, quiet = 0
  function shade(t: number) {
    him.group.visible = him.shadow.visible = dark.here; if (dark.here) him.pose({ state: 'dark', t: time, phase: 0, stride: 0, squat: false, look: dark.look, timer: 0 }, t)
    village.shared.hell.value.set(dark.at.x, dark.at.y, dark.at.z, dark.aura * (0.85 + 0.15 * Math.sin(time * 5.2) * Math.sin(time * 2.1))); if (dark.here) juice.smoulder(dark.at.x, dark.at.y, dark.at.z, dark.at.heading, dark.aura, t); sound.aura(dark.aura)
  }
  const moving = new Set<number>()
  const scare = (x: number, y: number, r: number) => people.scare(x, y, r), toggleNight = (seconds = 0) => village.setNight(village.light === 'night' ? 0 : 1, seconds), swing = () => { model.swing(); sound.swish() }
  const context = { bike, loose, bottles, sound, say: (t: string, seconds?: number, own?: boolean) => { say(t, seconds, own); chatter.hush(time) }, scare, fade: (f: () => void) => hud.fade(f), toggleNight: () => toggleNight(), toggleSunset: () => { const on = village.light !== 'sunset'; village.setLight(on ? 'sunset' : 'morning', 2.2); return on }, swing, pushSeat: () => { playground.push(bike); sound.creak(1) }, buzz: () => { sound.buzz(); speech.clear(); speech.add([BUZZER[rings++ % BUZZER.length]]) },
    answer: (name: string, text: string, after: number) => { window.setTimeout(() => { if (halted) return; sound.voice(0.55); hud.say(text, 3.4, false, name); chatter.hush(time) }, after * 1000) }, later: (after: number, f: () => void) => { window.setTimeout(() => { if (!halted) f() }, after * 1000) },
    birds: (x: number, y: number, up: number, n: number) => birds.flush(x, y, world.ground(x, y) + up, n), dust: (x: number, y: number, up: number, n: number) => juice.particles.burst(DUST, n, x, y, world.ground(x, y) + up, 0, 0, -0.2, 1.6, 1.5, 0.45), picture: () => { juice.flash = Math.max(juice.flash, 0.8); sound.shutter() } }; let rings = 0, halted = false
  function smash(s: Smash) {
    juice.particles.burst(GLASS, 12, s.x, s.y, s.z + 0.08, s.on === 'wall' ? -s.vx * 0.15 : s.vx * 0.2, s.on === 'wall' ? -s.vy * 0.15 : s.vy * 0.2, 1.4, 3.2, 0.9, 0.035)
    const d = Math.hypot(s.x - bike.x, s.y - bike.y); sound.smash(clamp(1.1 - d / 70, 0, 1)); if (s.on === 'person' || s.on === 'loose') flow.trick('bottle', 24 + 3 * d, d); if (s.on !== 'ground' && d < 30) { juice.freeze(40); chase.trauma = Math.min(1, chase.trauma + 0.12) }
    scare(s.x, s.y, 5); if (drama.tins.on) drama.missed(s.on !== 'person' && Math.hypot(s.x - fort.plan.x, s.y - fort.plan.y) < 26); else shouts(() => fort.glass(s.x, s.y))
  }
  /** The man with the cameras is upset: siren, lights and a remark. */
  function shouts(what: () => string | null) {
    const calm = fort.alarm === 0, l = what(); if (!l) return
    if (calm) sound.siren(clamp(1.15 - Math.hypot(horn.x - bike.x, horn.y - bike.y) / 80, 0, 1), 4.3); if (!speech.talking(time)) { speech.clear(); speech.add([{ who: 'man', text: l }]) }
  }
  /** A click throws the bottle to the place under the pointer, or that way if it points at the sky. */
  renderer.domElement.addEventListener('contextmenu', e => e.preventDefault())
  renderer.domElement.addEventListener('pointerdown', e => {
    if (e.button !== 0) return
    const d = new THREE.Vector3(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 0.5).unproject(camera).sub(camera.position).normalize(), far = d.z < -0.02 ? (bike.z - camera.position.z) / d.z : Infinity
    if (halted) return; const tin = drama.tins.on ? drama.tins.list.find(q => q.up && new THREE.Vector3(q.x, q.y, q.z).sub(camera.position).normalize().dot(d) > 0.9975) : null; if (tin) { if (bottles.throwAt(bike, tin, clamp(Math.hypot(tin.x - bike.x, tin.y - bike.y) / 15, 0.35, 1.1))) swing(); return }
    const t = { x: camera.position.x + d.x * far, y: camera.position.y + d.y * far, z: bike.z }, r = Math.hypot(t.x - bike.x, t.y - bike.y)
    if (far < 60 && r > 1 ? bottles.throwAt(bike, { ...t, z: world.ground(t.x, t.y) }, clamp(r / 22, 0.35, 1.5)) : bottles.throwFrom(bike, Math.atan2(-d.x, d.y))) swing()
  })
  const everyone = { struck: (x: number, y: number, z: number, vx = 0, vy = 0) => drama.sky.run.on && !!drama.sky.run.guards.shot(x, y, z) || drama.tins.struck(x, y, z, vx, vy) || people.struck(x, y, z) || dark.struck(x, y, z) || camp.struck(x, y, z) || ufos.struck(x, y, z) || couriers.struck(x, y, z) }
  /** Smoke and sparks from the torn side of the fresh one, green light on the ground, and a compass that has had enough. */
  let fume = 0, spark2 = 1
  function haunt(t: number) {
    const [f] = ufos.sites, s = Math.sin(f.heading), c = Math.cos(f.heading), x = f.x + s * 4.3, y = f.y - c * 4.3, z = f.z + 1.9, d = Math.hypot(f.x - bike.x, f.y - bike.y), a = ufos.at
    village.shared.alien.value.set(a.x, a.y, a.z, Math.hypot(a.x - bike.x, a.y - bike.y) < 200 ? 0.8 + 0.2 * Math.sin(time * 2.3) * Math.sin(time * 5.7) : 0); sound.hum(mode === 'ride' ? ufos.hum : 0)
    if (d > 190) return
    for (fume += t * 3.2; fume > 1; fume--) juice.particles.add(SOOT, x + (Math.random() - 0.5) * 1.4, y + (Math.random() - 0.5) * 0.8, z, 0.5 + Math.random() * 0.3, 0.2, 1.1 + Math.random() * 0.5, 3.2 + Math.random() * 1.6, 0.8 + Math.random() * 0.5)
    if ((spark2 -= t) < 0) { spark2 = 0.5 + Math.random() * 2.6; juice.particles.burst(SPARK, 12, x + (Math.random() - 0.5) * 2, y, z, s * 1.6, -c * 1.6, 1.4, 1.6, 0.7, 0.03); if (d < 40) sound.burst(5200, 1.5, 0.06, 0.3 * (1 - d / 40)) }
  }
  function slip() {
    const q = ufos.small; juice.particles.burst(GLOW, 34, q.x, q.y, q.z + 0.6, 0, 0, 1.2, 2, 0.8, 0.03); sound.blink(); if (!slipped) { slipped = true; if (!speech.talking(time)) speech.add([{ who: 'domel', text: WRECKS.gone }]) }
  }
  let slipped = false
  function vanish() {
    const { x, y, z } = dark.at; juice.particles.burst(SOOT, 46, x, y, z + 1, 0, 0, 0.6, 1.6, 1.6, 0.5); juice.particles.burst(EMBER, 60, x, y, z + 0.9, 0, 0, 1, 2.4, 1.8, 0.024)
    sound.vanish(); chase.trauma = Math.min(1, chase.trauma + 0.35); juice.freeze(60)
  }
  // Lines float over the nearest villager in view; with nobody about they are printed on the screen.
  const head = new THREE.Vector3(); let speaker: Speaker | null = null
  function over(q: Speaker) { head.set(q.x, q.y, q.z + 1.95 * q.look.height); const d = Math.hypot(q.x - bike.x, q.y - bike.y); head.project(camera); return d < 45 && head.z < 1 && Math.abs(head.x) < 1.05 && Math.abs(head.y) < 1.1 ? { x: (head.x * 0.5 + 0.5) * innerWidth, y: (0.5 - head.y * 0.5) * innerHeight, d } : null }
  function talk(line: string, who?: Speaker, tin = false) {
    if (!who) { let best = 26; for (const q of people.list) { const at = q.state !== 'down' ? over(q) : null; if (at && at.d < best && Math.abs(head.x) < 0.85) { best = at.d; who = q } } }
    const name = who?.name ?? (who?.look.kind ? PEOPLE[who.look.kind] : SOMEBODY)
    if (!who || Math.hypot(bike.vf, bike.vs) > 13 || !over(who)) { speaker = null; hud.say(line, 3.6, false, name); if (tin) sound.radio(0.8, line.length); return }
    const near = clamp(1.1 - Math.hypot(who.x - bike.x, who.y - bike.y) / 45, 0, 1); speaker = who; hud.speak(line, undefined, name); tin ? sound.radio(near, line.length) : sound.voice(near)
  }
  function line(l: Line) { mouth(l)?.say(Speech.time(l.text) - 0.3); if (l.who === 'domel') hud.say(l.text, Speech.time(l.text), true, nameOf(l.who)); else if (l.who === 'man') talk(l.text, horn, true); else if (l.who === 'szelma') talk(l.text, szelma); else if (l.who === 'driver') { hud.say(l.text, Speech.time(l.text), false, nameOf(l.who)); sound.voice(0.5) } else if (l.who === 'harnas') { const a = drama.robber.man; a.body.say(Speech.time(l.text) - 0.3); talk(l.text, { x: a.x, y: a.y, z: a.z ?? world.ground(a.x, a.y), look: { height: 1.12 }, name: nameOf(l.who) }) } else if (typeof l.who === 'string' && !/^c\d$/.test(l.who)) { const a = drama.folk.actor(l.who); a?.body.say(Speech.time(l.text) - 0.3); talk(l.text, a ? { x: a.x, y: a.y, z: world.ground(a.x, a.y), look: { height: l.who === 'skinder' ? 0.72 : /^k\d/.test(l.who) ? 0.85 : 1 }, name: nameOf(l.who) } : undefined) } else if (typeof l.who === 'string') talk(l.text, courier(Number(l.who.slice(1)))); else talk(l.text, { ...camp.seats[l.who], look: { height: 0.72 }, name: nameOf(l.who) }) }
  function ask(id: string) {
    const s = story.step, l = story.use(id); if (!l) return
    const done = s !== story.step ? s : null, after = () => { speech.clear(); speech.add(l, true); if (done) hud.goal(aimNow()); tell() }
    if (paperOf(id, done)) { const paper = paperOf(id, done)!; if (done?.sound) sound[done.sound](); else sound.paper(); map.locked = true; note.show(paper, () => { map.locked = false; input.forget(); canvas.focus({ preventScroll: true }); if (!done || !drama.play(done.id, l, () => { speech.clear(); after2(done.id); input.forget() })) after() }); return }
    if (done?.id === 'garage' && drama.play('garage', [...l, ...STEPS.find(q => q.id === 'kick')!.lines], () => { story.use('story:kick'); after2('kick'); input.forget(); canvas.focus({ preventScroll: true }) })) return   // the key and the boot are one press
    if (done && drama.play(done.id, l, () => { after2(done.id); input.forget(); canvas.focus({ preventScroll: true }) })) return
    if (done?.sound) sound[done.sound]()
    after()
  }
  const paperOf = (id: string, done: Step | null) => done ? done.letter : EXTRAS.find(e => 'story:' + e.id === id)?.letter
  /** After a scene: the next goal, and what follows from it. */
  function after2(id: string) {
    speech.clear(); places.rest(time); hud.goal(aimNow()); tell(); if (id === 'gate') drama.startTins(); if (id === 'harnas') window.setTimeout(() => say('Wjeżdżaj w złote kółka. Czerwone krzyżyki omijaj.', 6), 400)
    if (id === 'gnome') { const [x, y] = fort.at(8.8, -4.6); Object.assign(bike, spawn(world, x, y, fort.south, bike.car)); Object.assign(before, bike); chase.snap(bike); dress() }   // his nose to the gate: he has twelve seconds
    if (id === 'car') hud.fade(() => { const [x, y] = fort.at(...manifest.fort.car); Object.assign(bike, spawn(world, x, y, fort.south, true)); Object.assign(before, bike); chase.snap(bike); dress(); sound.swap(true); jukebox.set('radio'); tip = true })
  }
  let tip = false
  /** The bad end begins: night falls at once, Domel stops in the yard, the black bars come down. */
  function badEnd() {
    story.finish('hangar'); story.back('choice'); const seen = story.dreamt; story.dreamt = true; tell(); ending = new Ending(MONOLOGUE, AIM_FROM); if (seen) ending.skip();   // who has heard him before hears only the count
    jukebox.set('quiet'); speech.clear(); input.forget()
    hud.fade(() => {
      const s = warehouse.stop; Object.assign(bike, spawn(world, s.x, s.y, s.heading, bike.car)); Object.assign(before, bike); chase.snap(bike); dress(); village.setNight(1, 0); cinema.on(true, true)
      const f = village.shared.fire.value as THREE.Vector4, [x, y] = warehouse.at(...YARD.barrel); campLight.set(f.x, f.y, f.z); f.set(x, y, world.ground(x, y) + 1, f.w)
      moonrise(true)
    })
  }
  /** A moon behind the man at the warehouse. */
  function moonrise(on: boolean) { const c = yardAt(...CAMERAS.final.from), d = yardAt(...CAMERAS.final.to).sub(c).normalize(), m = den.moon; d.applyAxisAngle(new THREE.Vector3(0, 0, 1), -0.3); d.z += 0.22; d.normalize(); m.position.copy(c).addScaledVector(d, 230); m.lookAt(c); m.visible = on }
  /** A point of the yard, `h` metres above its ground. */
  function yardAt(u: number, v: number, h: number) { const [x, y] = warehouse.at(u, v); return new THREE.Vector3(x, y, world.ground(x, y) + h) }
  /** Where the camera stands and what it looks at in each shot of the cutscene: u, v and height on the yard. */
  const CAMERAS = {
    wide: { from: [1.5, -18.5, 6.2] as const, to: [8, -2.5, 1.7] as const, push: [3, -15, 4.2] as const, fov: 50 },
    boss: { from: [7.6, -6.4, 1.5] as const, to: [9, -3, 1.78] as const, push: [8, -5.6, 1.55] as const, fov: 38 },
    close: { from: [9.7, -4.9, 1.8] as const, to: [9, -3, 1.88] as const, push: [9.55, -4.55, 1.82] as const, fov: 30 },
    over: { from: [9.75, -1.55, 2.02] as const, to: [8.95, -11, 0.95] as const, push: [9.6, -1.85, 2.0] as const, fov: 34 },
    lizard: { from: [9.9, -4.8, 1.55] as const, to: [10.9, -2.3, 1.62] as const, push: [10.2, -4.2, 1.58] as const, fov: 32 },
    final: { from: [9.05, -5.9, 1.3] as const, to: [9.45, -3, 1.72] as const, push: [9.05, -5.5, 1.33] as const, fov: 44 },
  }
  function shot(e: Ending) { const k = CAMERAS[e.shot], p = e.progress * (2 - e.progress) * 0.5; const [a, b, c] = k.from, [d, e2, f] = k.push, [g, h, i] = k.to; return { pos: yardAt(a, b, c).lerp(yardAt(d, e2, f), p), look: yardAt(g, h, i), fov: k.fov } }
  /** One frame of the cutscene: words, the fire in the barrel, the shot, the black. */
  function film(dt: number) {
    const e = ending!, r = e.step(dt), [x, y] = warehouse.at(...YARD.barrel), zb = world.ground(x, y) + 0.95
    if (r.line) { cinema.say(r.line.text, nameOf(r.line.who)); mouth(r.line)?.say(Speech.time(r.line.text)); sound.voice(0.8); if (r.line.text.startsWith('Brawo')) sound.claps() }   // three slow claps
    if (Math.random() < dt * 22) juice.particles.add(EMBER, x + (Math.random() - 0.5) * 0.4, y + (Math.random() - 0.5) * 0.4, zb, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, 1 + Math.random(), 1 + Math.random(), 0.02)
    if (Math.random() < dt * 6) juice.particles.add(SMOKE, x, y, zb + 0.3, 0.1, 0.1, 0.8, 2.5, 0.5)
    if (Math.random() < dt * 14) juice.particles.add(GLOW, x + (Math.random() - 0.5) * 0.3, y + (Math.random() - 0.5) * 0.3, zb, 0, 0, 0.9 + Math.random() * 0.6, 0.45, 0.16)
    if (r.bang) { const b = warehouse.boss; sound.fatal(); juice.flash = 1; chase.trauma = 1; cinema.say(null); juice.particles.burst(EMBER, 12, b.x, b.y, b.z + 1.5, 0, 0, 1, 2, 0.15, 0.05) }
    if (r.over) gameOver.show(retry)
  }
  /** He hangs in the net: over the village, to the hill and the stamp, and then he is on the road from Bukowina, at the edge of the map. */
  /** Three aerials look at the airfield, and it is 3:33. */
  function arrive() { speech.clear(); chatter.hush(time + 5); story.finish('antennas'); tell(); drama.play('arrive', [], () => { input.forget(); canvas.focus({ preventScroll: true }) }) }
  function land() { speech.clear(); chatter.hush(time + 5); drama.soar(() => { story.finish('jump'); hud.fade(() => { const j = manifest.story.spots.jacket; Object.assign(bike, spawn(world, j.x - 3, j.y + 5, 0.75, false)); Object.assign(before, bike); chase.snap(bike); dress() }); after2('jump'); speech.add(ROCKET.call); input.forget(); canvas.focus({ preventScroll: true }) }) }
  /** Both ways meet at the warehouse; then a television, a fence and a fire, and the last card. */
  function goodEnd() { speech.clear(); drama.play('finale', [], () => drama.play('congrats', [], () => drama.play('after', [], () => { story.finish('finale'); window.setTimeout(() => sound.stamp(), 950); finis.show(() => { jukebox.set('ride'); after2('finale'); input.forget(); canvas.focus({ preventScroll: true }) }) }))) }
  /** Back to plot 3 in the morning, with the choice still to make. */
  function retry() {
    ending = null; jukebox.set('ride'); cinema.on(false); den.moon.visible = false; (village.shared.fire.value as THREE.Vector4).setX(campLight.x).setY(campLight.y).setZ(campLight.z); village.setNight(0, 0)
    const v = manifest.story.spots.villa; Object.assign(bike, spawn(world, v.x, v.y - 4, 0, bike.car)); Object.assign(before, bike); chase.snap(bike); dress(); juice.flash = 0; tell(); hud.goal(aimNow()); input.forget(); canvas.focus({ preventScroll: true })
  }
  /** F: one shot, helped a little toward whoever is in front. Nobody bleeds: they stagger, fly and lie. What it does to the screen and to the ear depends on what it met. */
  function shoot() {
    if (!story.passed('couriers') || bike.thrown) return
    if (!gun.pull()) { if (!gun.loading) sound.empty(); return }
    const s = Math.sin(bike.heading), c = Math.cos(bike.heading), roof = drama.sky.run, targets = roof.on ? roof.guards.men.filter(q => q.state !== 'down').map(q => ({ x: q.x, y: q.y, z: q.z + 1.15 })) : [...couriers.targets, ...people.list.filter(q => q.state !== 'down').map(q => ({ x: q.x, y: q.y, z: q.z + 1.1 * q.look.height }))], k = aim(bike, targets), z = bike.z + (bike.car ? 1.12 : 1.46), t = k === null ? { x: bike.x - s * 60, y: bike.y + c * 60, z } : targets[k]
    const to = Math.atan2(-(t.x - bike.x), t.y - bike.y), yaw = Math.atan2(Math.sin(to - bike.heading), Math.cos(to - bike.heading)), side = bike.car ? -1.0 : 0.2, x0 = bike.x + c * side - Math.sin(to) * 0.95, y0 = bike.y + s * side + Math.cos(to) * 0.95, z0 = z, dir = [t.x - x0, t.y - y0] as const; sidearm.fire(yaw)
    let met: Met = 'miss'; const r = trace(world, x0, y0, z0, dir[0], dir[1], t.z - z0, GUN.range, (x, y, z) => { const h = roof.on ? roof.guards.shot(x, y, z, dir) : couriers.shot(x, y, z, dir); if (h) { met = h; return true } if (people.shot(x, y, z)) { met = 'down'; return true } return dark.struck(x, y, z) || ufos.struck(x, y, z) }), I = IMPACT[met], near = clamp(1.15 - Math.hypot(r.x - bike.x, r.y - bike.y) / 55, 0.3, 1), p = juice.particles
    sound.bang(1); chase.trauma = Math.min(1, chase.trauma + 0.10 + I.trauma); chase.kick(0.035); bullets.add(x0, y0, z0, r.x, r.y, r.z); p.burst(EMBER, 9, x0, y0, z0, -Math.sin(to) * 4, Math.cos(to) * 4, 0.4, 0.8, 0.10, 0.05); for (let k = 0; k < 3; k++) p.add(EMBER, x0 - Math.sin(to) * 0.12 * k, y0 + Math.cos(to) * 0.12 * k, z0, 0, 0, 0, 0.07, 0.34 - 0.08 * k); p.burst(SMOKE, 3, x0, y0, z0, -Math.sin(to), Math.cos(to), 0.4, 0.3, 0.5, 0.16); p.burst(EMBER, 1, bike.x + c * side, bike.y + s * side, z0, c * 1.6, s * 1.6, 0.2, 1.6, 0.5, 0.018);   // the empty case
    scare(x0, y0, 28)
    if (r.hit === 'wall' || r.hit === 'ground') { p.burst(SPARK, I.sparks, r.x, r.y, r.z, 0, 0, 1.2, 2, 0.3, 0.028); p.burst(DUST, I.dust, r.x, r.y, r.z, 0, 0, 0.4, 0.7, 0.6, 0.22); sound.ricochet(near * I.loud) }
    if (met !== 'miss') hurt(met, r.x, r.y, r.z, dir, near)
    if (!couriers.fighting && !roof.on) { const l = chatter.about('shot', time); if (l) window.setTimeout(() => talk(l), 900) }
  }
  /** Somebody has been hit, by a bullet or by the motorbike. */
  function hurt(met: 'hit' | 'down', x: number, y: number, z: number, dir: readonly [number, number], near: number) {
    const I = IMPACT[met], p = juice.particles, l = Math.hypot(...dir) || 1, dx = dir[0] / l, dy = dir[1] / l; juice.freeze(I.freeze); if (I.slow) juice.savour(I.slow, 0.35); sound.thud(near * I.loud, met === 'down'); p.burst(DUST, I.dust, x, y, z, dx * 2, dy * 2, 0.9, 1.3, 0.6, 0.2); p.burst(SPARK, I.sparks, x, y, z, dx * 1.5, dy * 1.5, 1.5, 1.6, 0.4, 0.03)
    if (met === 'down') p.burst(SODA, 30, x, y, z + 0.1, dx * 2.6, dy * 2.6, 2, 2.6, 1.1, 0.024); head.set(x, y, z).project(camera); if (head.z < 1) hud.struck({ x: (head.x * 0.5 + 0.5) * innerWidth, y: (0.5 - head.y * 0.5) * innerHeight }, met === 'down')
  }
  /** One of theirs: a streak, a bang, and maybe Domel. */
  function incoming(q: { x0: number; y0: number; z0: number; x: number; y: number; z: number; hit: boolean }) {
    const d = Math.hypot(q.x0 - bike.x, q.y0 - bike.y); bullets.add(q.x0, q.y0, q.z0, q.x, q.y, q.z); sound.bang(clamp(1.1 - d / 70, 0.15, 0.9)); juice.particles.burst(EMBER, 5, q.x0, q.y0, q.z0, 0, 0, 0.3, 1.2, 0.1, 0.05)
    if (!q.hit) { if (Math.hypot(q.x - bike.x, q.y - bike.y) < 3) sound.whiz(); juice.particles.burst(SPARK, 5, q.x, q.y, Math.max(q.z, world.floor(q.x, q.y)), 0, 0, 1, 1.6, 0.3, 0.025); return }
    const h = life.hit(time); if (!h) return; sound.ouch(); chase.trauma = Math.min(1, chase.trauma + 0.55); juice.flash = Math.max(juice.flash, 0.7); juice.freeze(60)
    if (h === 'beaten' && drama.sky.run.on) drama.again('beaten')
    else if (h === 'beaten') hud.fade(() => { const w = manifest.ciuchex.wake; Object.assign(bike, spawn(world, w.x, w.y, w.heading, bike.car)); Object.assign(before, bike); chase.snap(bike); dress(); life.heal(); couriers.calm(); speech.clear(); speech.add([{ who: 'domel', text: 'Au. Wszystko boli. No to jeszcze raz.' }]) })
  }
  /** C: from the bike into the car and back, at any time once he has it. */
  function change() {
    if (!story.passed('car') || bike.thrown) return
    if (!swap(bike, world)) { say('Tu się auto nie zmieści.', 2.4); return }
    dress(); Object.assign(before, bike); sound.swap(bike.car); chase.trauma = Math.min(1, chase.trauma + 0.2); const [vx, vy] = velocity(bike)
    for (let k = 0; k < 26; k++) { const a = k * 2.4, d = 0.5 + 1.5 * Math.random(); juice.particles.add(SMOKE, bike.x + Math.cos(a) * d, bike.y + Math.sin(a) * d, bike.z + 0.2 + Math.random() * 0.8, Math.cos(a) * 2.2 + vx * 0.6, Math.sin(a) * 2.2 + vy * 0.6, 0.5 + Math.random(), 0.5 + 0.4 * Math.random(), 0.55) }
  }
  /** What the ride has to say about itself. */
  function cheer(e: FlowEvent) {
    if (e.kind === 'trick') { const n = flow.chain?.list.length ?? 1; sound.trick(n - 1); if (e.trick === 'close') { const k = clamp(e.points / 90, 0, 1); sound.whoosh(k, bike.lean < 0 ? -1 : 1); chase.trauma = Math.min(1, chase.trauma + 0.10 + 0.10 * k); if (e.text === 'O WŁOS') juice.savour(0.16, 0.35); const [vx, vy] = velocity(bike); juice.leaves(bike.x, bike.y, bike.z + 0.8, vx, vy, 5) } if (e.trick === 'air' && e.points > 120) { juice.savour(0.10, 0.4); post.swell(0.6) } }
    else if (e.kind === 'paid') { hud.settled('paid', e.points >= 160 ? e.text : undefined); sound.paid(clamp(e.points / 1000, 0, 1)); post.swell(clamp(e.points / 600, 0.25, 1)); if (e.full) say(story.passed('photos') ? 'Przytrzymaj Shift. Babcia byłaby dumna.' : 'Przytrzymaj Shift. Twoje zęby to zapamiętają.', 4); keep() }
    else if (e.kind === 'lost') { hud.settled('lost'); sound.lostChain(); if (bike.thrown <= 0) { sound.wobble(); chase.trauma = Math.min(1, chase.trauma + 0.35) } }
    else window.setTimeout(() => { if (mode === 'ride') hud.praise(`REKORD ${{ slide: 'POŚLIZGU', air: 'SKOKU', chain: 'KOMBO', speed: 'PRĘDKOŚCI' }[e.what]}: ${{ slide: `${e.value} m`, air: `${e.value.toFixed(1)} s`, chain: String(e.value), speed: `${e.value} km/h` }[e.what]}`) }, e.what === 'chain' ? 1500 : 500)
  }
  const keep = () => { try { localStorage.setItem(BEST, flow.saved) } catch { /* private window */ } }
  /** Pause: the best of everything so far. */
  function bests() { const b = flow.best, dl = document.getElementById('best')!; dl.replaceChildren(...([['Najdłuższy poślizg', b.slide ? `${b.slide} m` : '-'], ['Najdłuższy skok', b.air ? `${b.air.toFixed(1)} s` : '-'], ['Najlepsze kombo', b.chain ? String(b.chain) : '-'], ['Największa prędkość', b.speed ? `${b.speed} km/h` : '-']] as const).map(([t, d]) => { const q = document.createElement('div'); q.append(Object.assign(document.createElement('dt'), { textContent: t }), Object.assign(document.createElement('dd'), { textContent: d })); return q })) }
  function impact(h: Hit, speed: [number, number]) {
    chase.trauma = Math.min(1, chase.trauma + juice.on(h, bike, world)); sound.hit(h); if (h.kind === 'wall') shouts(() => fort.bump(h.x, h.y, h.force))
    if (h.kind === 'shift' && bike.car && bike.gear > 2) { const s = Math.sin(bike.heading), c = Math.cos(bike.heading), [vx, vy] = velocity(bike); sound.pop(); juice.particles.burst(EMBER, 16, bike.x + s * 2.15 + c * 0.48, bike.y - c * 2.15 + s * 0.48, bike.z + 0.28, vx * 0.75 + s * 3, vy * 0.75 - c * 3, 0.1, 1, 0.22, 0.09) }
    if (h.kind === 'land') chase.kick(0.12 * clamp(h.force / 8, 0, 1))
    if (h.kind === 'throw') model.fling(speed[0] * 0.45 + h.nx * 1.5, speed[1] * 0.45 + h.ny * 1.5, 4.5)
    if (h.kind === 'throw') { const l = chatter.about('fall', time); if (l) window.setTimeout(() => talk(l), 700) }
    if (h.kind === 'recover') { model.sit(); Object.assign(before, bike) }
  }
  // Landing screen: the bike stands at four places in turn. Ride starts from the one on screen.
  const keysOf = { pressed: (c: string) => input.pressed(c), held: (c: string) => input.down(c), forget: () => input.forget() }; let lag = 0
  let place = 0, cut = 0, air = 0, left = 0, way: 1 | -1 | 0 = 0; const solid = (x: number, y: number) => world.solid(x, y)
  function park(k: number) { place = k; cut = time; const p = PLACES[k]; Object.assign(bike, spawn(world, p.x, p.y, p.heading)); Object.assign(before, bike); chase.snap(bike); dress() }
  function begin() {
    if (mode === 'ride') return
    mode = 'ride'; left = reduced ? 0 : time - cut; air = reduced ? 0.01 : FLIGHT; landing.hide(); jukebox.set('ride'); sound.blip(0.45); input.forget(); hud.show(); map.show(); village.setLight('morning', 1.6); canvas.focus({ preventScroll: true })
    window.setTimeout(() => say('Trzymaj W. I odstaw go w jednym kawałku.'), 1300)
    window.setTimeout(() => { hud.goal(aimNow()); if (!story.told) { story.told = true; speech.add(INTRO); tell() } }, 4600)
  }
  landing.onColour = c => { model.paint(c, 0.35); sound.blip() }; landing.onRide = begin
  if (query.has('ride')) { mode = 'ride'; jukebox.set('ride'); landing.hide(); hud.show(); map.show(); hud.goal(aimNow()) } else { village.setLight('sunset'); park(Number(query.get('place')) % PLACES.length || 0) }

  const blend = ['x', 'y', 'z', 'heading', 'lean', 'pitch', 'squash', 'vf', 'vs', 'thrown'] as const
  /** Milliseconds of JavaScript in one frame, smoothed: `__game.cost`. */
  function frame(now: number) { const t0 = performance.now(); draw(now); game.cost = lerp(game.cost, performance.now() - t0, 0.05) }
  function draw(now: number) {
    requestAnimationFrame(frame); const dt = Math.min(0.25, Math.max(0, now - last) / 1000); last = now; time += dt; game.fps = lerp(game.fps || 60, 1 / Math.max(dt, 1e-3), 0.05)
    const parked = mode === 'landing'; if (parked) { input.forget(); if (time - cut > STAY) park((place + 1) % PLACES.length) }
    if (!parked && governor.update(dt)) { village.setQuality(LEVELS[governor.level]); fit() }
    if (note.open && [input.pressed('KeyE'), input.pressed('Escape')].some(Boolean)) { note.close(); input.forget() }
    const still = map.open || note.open || pick.open || gameOver.open || pause.open || finis.open, halt = still || parked || !!ending || drama.busy, c = halt ? { throttle: 0, steer: 0, slide: false } : input.controls()
    if (input.pressed('KeyN') && !note.open && !pause.open && !drama.busy) toggleNight(1.5)
    if (!parked && !pause.open && !note.open) { drama.step(dt, time, keysOf); map.locked = drama.busy || note.open; if (!halt && drama.tinsDone(time)) { story.finish('tins'); drama.play('open', [], () => { after2('tins'); input.forget(); canvas.focus({ preventScroll: true }) }) } }
    if (!halt && drama.tail.on && drama.tail.gap > 55 && time > lag) { lag = time + 2.5; hud.goal(`Jedź za żółtym busem: ${Math.round(drama.tail.gap)} m`, 3) }
    if (!halt && drama.robber.heist.on && drama.robber.heist.far > 45 && time > lag) { lag = time + 2.5; hud.goal(`Ciężarówka czeka: ${Math.round(drama.robber.heist.far)} m`, 3) }
    if (input.pressed('KeyC') && !halt) change()
    if (input.pressed('KeyQ') && !halt) { const t = drama.meant(bike.heading); if (t ? bottles.throwAt(bike, t, clamp(Math.hypot(t.x - bike.x, t.y - bike.y) / 15, 0.35, 1.1)) : bottles.throwFrom(bike)) swing() }
    if (input.pressed('KeyF') && !halt && !speech.talking(time)) shoot()
    halted = halt; if (!halt) { gun.step(dt); if (gun.loading && !loading) sound.reload(); loading = gun.loading }
    const near = places.update(bike.x, bike.y, input.pressed('KeyE'), halt || !!world.deck || speech.talking(time), time); hud.prompt(near.prompt); if (near.fire) near.fire in actions ? actions[near.fire](context) : ask(near.fire)
    if (!halt && drama.waits) drama.begin()
    if (!halt && story.step?.id === 'launch' && drama.countdown() === 'zero') { speech.clear(); story.finish('launch'); tell(); drama.play('liftoff', [], () => { after2('launch'); speech.add(drama.brows()); input.forget(); canvas.focus({ preventScroll: true }) }) }
    if (!halt && world.deck) { const n = speech.next(time); if (n) hud.say(n.text, Speech.time(n.text), n.who === 'domel', nameOf(n.who)) }
    else if (!halt && !bike.thrown) {
      const v = Math.hypot(bike.vf, bike.vs), l = speech.busy(time) ? null : story.update(time, bike.x, bike.y, v); if (l) speech.add(l)
      const p = story.pass(bike.x, bike.y); if (p === 'crossed') tell(); if (p === 'seen' && !story.crossed.length && !speech.busy(time)) speech.add([TAG_LINE])
      if (!speech.talking(time)) { const k = ufos.remark(bike); if (k) { speech.add([{ who: 'domel', text: WRECKS[k] }]); fort.knows = true } }
      const n = speech.next(time); if (n) line(n); if (!speech.busy(time)) { const w = tip ? null : fort.say(bike, time); if (w) speech.add([{ who: 'man', text: w }]); if (tip) { tip = false; say('Naciśnij C, aby zmienić auto na motor i z powrotem.', 6) } }
      if (!speech.talking(time)) { const k = couriers.say(bike, time); if (k) { talk(k.text, courier(k.who)); chatter.hush(time) } }
      const van = couriers.vans[0]; if (story.step?.id === 'shootout' && !couriers.fighting && !drama.busy && !speech.talking(time) && Math.hypot(van.x - bike.x, van.y - bike.y) < 45) { couriers.fight(); if (!told) { told = true; speech.add([{ who: 'domel', text: 'Dobrze, że w schowku był pistolet.' }]); window.setTimeout(() => say('Naciśnij F, aby strzelać.', 6), 3000) } }
      const z = story.step; if (z?.choice && !speech.busy(time) && !pick.open && !drama.busy && !note.open) pick.show(z.choice.map(o => o.text), k => { const l = story.choose(k); speech.clear(); if (l) speech.add(l, true); hud.goal(aimNow()); tell(); input.forget(); canvas.focus({ preventScroll: true }) })
      const H = manifest.story.spots.hangar; if (z?.id === 'hangar' && Math.hypot(H.x - bike.x, H.y - bike.y) < H.radius) badEnd()
      if (z?.id === 'finale' && Math.hypot(H.x - bike.x, H.y - bike.y) < H.radius) goodEnd()
      if (story.step?.id === 'shootout' && couriers.won) { const l = story.finish('shootout')!; couriers.lieDown(); life.heal(); speech.clear(); speech.add(l, true); hud.goal(aimNow()); tell() } if (speech.busy(time)) chatter.hush(time)
    }
    const pace = juice.update(bike, world, still ? 0 : dt), t = still ? 0 : dt * pace; sidearm.step(t)
    for (let n = parked ? 0 : clock.advance(t); n > 0; n--) {
      Object.assign(before, bike); const speed = velocity(bike), on = flow.drink(!!c.boost && !halt, bike, DT), hits = drama.hold(bike) ? [] : step(bike, { ...c, boost: on }, world, loose); for (const h of hits) impact(h, speed)
      if (on !== drank) { drank = on; if (on) { sound.gulp(); chase.trauma = Math.min(1, chase.trauma + 0.25); post.swell(0.8) } sound.roar(on); sound.rush = on; chase.rush = on ? 1 : 0 }
      if (!halt) for (const e of flow.step(bike, world, hits, DT)) cheer(e)
      loose.step(world); for (const s of bottles.step(world, loose, everyone)) smash(s)
      if (world.deck) { const r = drama.climb(DT); if (r === 'landed') land(); else if (r === 'turned') arrive(); continue }   // on a roof there is nobody else
      const e = dark.step(bike, DT); if (e === 'vanish') vanish()
      if (ufos.step(bike, DT) === 'gone') slip()
      const walker = drama.stage.domel.here ? { x: drama.stage.domel.x, y: drama.stage.domel.y, z: bike.z } : null; camp.guest = walker   // in a scene they look at Domel and not at his bike
      for (const q of couriers.step(walker ?? bike, DT, Math.hypot(bike.vf, bike.vs))) incoming(q)
      for (const e of couriers.events.splice(0)) if (e.kind === 'ram') { const q = couriers.people[e.who], [vx, vy] = velocity(bike); hurt('down', q.x, q.y, q.z + 1, [vx, vy], 1); chase.trauma = Math.min(1, chase.trauma + 0.3) } else sound.reload(clamp(1 - Math.hypot(couriers.people[e.who].x - bike.x, couriers.people[e.who].y - bike.y) / 40, 0, 1))
      estate.step(walker ?? bike, DT)
      for (const h of people.step(bike, DT)) impact(h, speed)
      if (!halt && n === 1) people.list.forEach((q, k) => { if (q.state !== 'down' && Math.abs(q.x - bike.x) < 7 && Math.abs(q.y - bike.y) < 7) flow.person(k, Math.hypot(q.x - bike.x, q.y - bike.y), bike) })
      const p = playground.step(bike, DT); for (const s of p.smashed) smash(s); if (p.creak) sound.creak(p.creak)
      if (fort.step(bike, DT).clank) { sound.clank(); chase.trauma = Math.min(1, chase.trauma + 0.15) }
      if (camp.step(bike, DT)) { const s = camp.seats[0]; sound.voice(camp.near); talk(CAMPFIRE[Math.floor(Math.random() * CAMPFIRE.length)], { ...s, look: { height: 0.72 }, name: SEATS[0] }); chatter.hush(time) }
    }
    if (!parked && !halt && t && drama.rob(t)) { story.finish('beers'); speech.clear(); drama.play('beers', STEPS.find(q => q.id === 'beers')!.lines, () => { after2('beers'); input.forget(); canvas.focus({ preventScroll: true }) }) } else if (halt) sound.lorry(0, 0)
    if (ending) { if (input.pressed('Escape')) ending.skip(); if (input.pressed('KeyE') || input.pressed('Enter')) ending.next(); film(dt) }
    if (parked) { for (let n = clock.advance(dt); n > 0; n--) { people.step(bike, DT); playground.step(bike, DT); fort.step(bike, DT); couriers.step(bike, DT); estate.step(bike, DT) } }
    loose.items.forEach((i, k) => { if (!i.resting || moving.has(k)) { drawn.place(i, k); if (i.resting) moving.delete(k); else moving.add(k) } })
    for (const q of people.shouts.splice(0)) { const d = Math.hypot(q.x - bike.x, q.y - bike.y); sound.voice(clamp(1 - d / 45, 0, 1)); if (d < 25 && time > quiet) { quiet = time + 5; talk(chatter.about('person', time) ?? COMPLAINTS[Math.floor(Math.random() * COMPLAINTS.length)], q) } }
    if (!halt && !world.deck && !bike.thrown) { const l = chatter.idle(time, bike); if (l) talk(l) }
    for (const k of loose.knocks.splice(0)) if (Math.hypot(k.x - bike.x, k.y - bike.y) < 60) sound.knock(k)
    Object.assign(seen, bike); for (const k of blend) seen[k] = lerp(before[k], bike[k], clock.alpha)
    const fx = -Math.sin(seen.heading), fy = Math.cos(seen.heading), slope = Math.atan2(world.floor(seen.x + fx * 0.7, seen.y + fy * 0.7) - world.floor(seen.x - fx * 0.7, seen.y - fy * 0.7), 1.4)
    const bank = Math.atan2(world.floor(seen.x - fy * 0.7, seen.y + fx * 0.7) - world.floor(seen.x + fy * 0.7, seen.y - fx * 0.7), 1.4), eye = game.look ? { x: game.look[0], y: game.look[1] } : drama.stage.on ? camera.position : seen
    if (drank) juice.burn(seen, t, bike.car ? [0.48] : [-0.21, 0.21], bike.car ? 2.15 : 0.93, bike.car ? 0.28 : 0.62)
    if (bike.car) car.pose(seen, t, slope, bank, c.steer); else model.pose(seen, t, slope, c.steer, bike.free); yard.draw(eye, time); garage.draw(eye, t, story.passed('letter')); model.tumble(t, world); glass.draw(bottles.list); birds.step(t); pigeons.draw(); toys.draw(eye); crowd.draw(seen, camera, time, t); wrecks.draw(eye, time); yellow.draw(eye, time, t); if (drama.past) { model.group.visible = model.shadow.visible = false; if (bike.car) car.group.visible = car.shadow.visible = false; crowd.group.visible = crowd.shadow.visible = false; for (const p of yellow.people) p.show(false) } else { crowd.group.visible = crowd.shadow.visible = !world.deck; model.group.visible = model.shadow.visible = !bike.car; if (bike.car) car.group.visible = car.shadow.visible = true } t2.draw(eye, time, dt, !!drama.glass); { const armed = story.passed('couriers') && riding && !bike.thrown && !drama.past && !drama.busy; sidearm.draw(armed ? bike.car ? car.kid : model.kid : null, bike.car ? 'L' : 'R', armed) } model.kid.show(riding && !bike.car); car.kid.show(riding && bike.car); drama.draw(time, dt, camera.position); den.draw(ending ? warehouse.stop : eye, time, dt, story.branch === 'money' || !!ending, !!ending?.aim, 0, ending?.at === 0 ? ending.since : -1); bullets.update(dt); shade(t); haunt(t); effects()
    { const dx = camp.at.x - seen.x, dy = camp.at.y - seen.y, d = Math.hypot(dx, dy) || 1; campfire.update(halt ? 0 : camp.near, (dx * Math.cos(seen.heading) + dy * Math.sin(seen.heading)) / d, dt); fireside.draw(eye, time, t, campfire.stroke)
      if (d < 70) for (spark += t * 7; spark > 1; spark--) juice.particles.add(EMBER, camp.at.x + (Math.random() - 0.5) * 0.4, camp.at.y + (Math.random() - 0.5) * 0.4, world.ground(camp.at.x, camp.at.y) + 0.5, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, 1 + Math.random(), 1 + Math.random() * 1.2, 0.018) }
    if (!parked) sound.update(bike, c.throttle, world.paved(bike.x, bike.y), dt, still ? 0 : 1)
    let view: View = chase.update(seen, world, dt), style = 0
    if (parked) { view = showroom(seen, reduced ? 0 : time - cut, PLACES[place], camera.aspect); style = 1; air = 0 }
    else if (air > 0) { air = Math.max(0, air - dt); const k = 1 - air / FLIGHT, e = 1 - (1 - k) ** 3; const from = showroom(seen, left, PLACES[place], camera.aspect); way ||= open(seen, from, view, solid); view = flight(seen, from, view, e, way, solid); style = 1 - k }
    game.flying = air > 0
    if (ending && !game.look) { const v = shot(ending); camera.position.copy(v.pos); camera.up.set(0, 0, 1); camera.lookAt(v.look); camera.fov = v.fov }
    else if (!game.look && drama.view(camera)) { /* a scene has the camera */ }
    else if (game.look) { const [x, y, a, p = 0, h = 1.7] = game.look, az = a * Math.PI / 180, q = p * Math.PI / 180; camera.position.set(x, y, world.ground(x, y) + h); camera.up.set(0, 0, 1); camera.lookAt(x + Math.sin(az) * Math.cos(q), y + Math.cos(az) * Math.cos(q), camera.position.z + Math.sin(q)); camera.fov = 44.5 }
    else { camera.position.set(...view.pos); camera.up.set(0, 0, 1); camera.lookAt(...view.look); camera.rotateZ(view.roll); camera.fov = view.fov }
    camera.updateProjectionMatrix(); camera.updateMatrixWorld(); hud.place(speaker && !halt ? over(speaker) : null)
    { const b = drama.beam; village.shared.headPos.value.set(b?.x ?? seen.x, b?.y ?? seen.y, seen.z + 0.8); village.shared.headDir.value.set(b ? -Math.sin(b.h) : fx, b ? Math.cos(b.h) : fy, 0) }
    village.update(camera, time, game.look || ending || drama.busy ? { x: camera.position.x, y: camera.position.y, z: camera.position.z - 1.7 } : seen)
    const [vx, vy] = velocity(seen), v = Math.hypot(vx, vy), blur = reduced || !LEVELS[governor.level].blur || game.look || drama.busy ? 0 : smooth(0.46 * TUNE.drive.top, TUNE.drive.top, v) * (drank ? 1.7 : 1)
    row?.draw(time, dt, query.get('cast') ?? ''); looks.step(dt); if (drama.trod) village.rub.set(drama.trod.x, drama.trod.y, drama.trod.r * 1.9, 3); else village.rub.set(seen.x, seen.y, bike.airborne ? 0 : bike.car ? 2.1 : 1.15, bike.airborne ? 0 : 1)
    post.render(scene, camera, { blur, flash: reduced ? 0 : juice.flash, dir: v > 1 ? [vx / v, vy / v] : [fx, fy], dark: dark.aura, time, dt, style, sun: village.shared.sunDir.value, light: village.shared.sunCol.value, night: village.shared.night.value, look: looks.now, quality: LEVELS[governor.level] }); drama.develop(canvas); if (!parked) map.update(ufos.hum > 0.15 ? { ...seen, heading: seen.heading + ufos.hum * (1.3 * Math.sin(time * 2.1) + 0.9 * Math.sin(time * 5.3)) } : seen, time)
    hud.chain(flow.chain, HOLD); hud.fuel(flow.fuel, flow.drinking, flow.fuel >= 0.1); hud.flow(mode === 'ride')
    hud.gun(story.passed('couriers') && mode === 'ride' ? { hearts: life.hearts, ammo: gun.ammo, mag: GUN.mag, loading: gun.loading } : null)
    if (!game.ready) { void loadPeople(CAST, 'cast').then(c => { for (const m of [crowd, fireside, yellow, t2, den]) m.dress(c); drama.dress(folk, c); him.dress(c.dark, { skin: [206, 206, 214], top: [30, 30, 36], bottom: [40, 40, 46], extra: [30, 30, 36], hair: [40, 32, 30] }); game.cast = true }, () => { /* the village is empty, the ride goes on */ }); game.ready = true; performance.mark('ready'); canvas.classList.add('on'); if (parked) landing.ready() }
    input.forget()   // a key counts in the frame it was pressed in: the Escape that closed the map must not skip a talk a minute later
  }
  // Every shader now, side by side where the browser can (KHR_parallel_shader_compile), instead of one after another in the first frame
  performance.mark('built'); await Promise.all([renderer.compileAsync(scene, camera), renderer.compileAsync(casters, camera), post.compile()]); performance.mark('compiled')
  requestAnimationFrame(frame)
}
const trouble = (e: unknown) => { console.error(e); new Landing().fail('Coś się zepsuło przy starcie. Odśwież stronę.') }
declare global { interface Window { __game: any } }
start().catch(trouble)
