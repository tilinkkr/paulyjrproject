import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

/**
 * "Clappy", the Tiny Call Sheet mascot: a clapperboard with a face, gloves and sneakers,
 * built from three.js primitives so it can be recoloured, sketched (sketch-to-3d) and animated.
 * Front faces +Z. About 1.6 units tall, feet at y = 0.
 *
 * Look: glossy lacquered body with a soft top-to-bottom colour gradient (vertex colours), satin
 * gloves, rubber-soled sneakers, wet glossy eyes with a coloured iris.
 */

export interface CharacterVariant {
  id: string
  name: string
  /** body lacquer: the top of the gradient and the bottom */
  body: string
  bodyLow: string
  iris: string
  shoe: string
  sole: string
  lace: string
  mouth: string
  tongue: string
  cheeks: boolean
}

export const VARIANTS: Record<'mono' | 'sun' | 'red' | 'blue' | 'green', CharacterVariant> = {
  mono: { id: 'mono', name: 'Noir', body: '#3A3A3A', bodyLow: '#0A0A0A', iris: '#2B2B2B', shoe: '#F4F4F4', sole: '#141414', lace: '#141414', mouth: '#161616', tongue: '#8E8E8E', cheeks: false },
  sun: { id: 'sun', name: 'Classic', body: '#3A3A3A', bodyLow: '#0B0B0B', iris: '#7A4A12', shoe: '#FFC21A', sole: '#FFFFFF', lace: '#141414', mouth: '#6E1424', tongue: '#F08A9A', cheeks: true },
  red: { id: 'red', name: 'Crimson', body: '#F0353F', bodyLow: '#8E0A16', iris: '#5A1A10', shoe: '#1A1A1A', sole: '#FFFFFF', lace: '#FFFFFF', mouth: '#5C0F1B', tongue: '#F08A9A', cheeks: true },
  blue: { id: 'blue', name: 'Cobalt', body: '#4C7DFF', bodyLow: '#14318F', iris: '#16407A', shoe: '#F4F4F4', sole: '#1A1A1A', lace: '#1A1A1A', mouth: '#5C0F1B', tongue: '#F08A9A', cheeks: true },
  green: { id: 'green', name: 'Emerald', body: '#27B35F', bodyLow: '#0B5A2A', iris: '#1F5A2E', shoe: '#1A1A1A', sole: '#FFFFFF', lace: '#FFFFFF', mouth: '#5C0F1B', tongue: '#F08A9A', cheeks: true },
}

export interface Arm {
  shoulder: THREE.Group
  elbow: THREE.Group
  wrist: THREE.Group
  side: 1 | -1
}

export interface Rig {
  root: THREE.Group
  /** everything the pose moves (rock, hop, turn); root stays free for the scene to place */
  pivot: THREE.Group
  /** slate group, squashes from its bottom edge */
  torso: THREE.Group
  clapper: THREE.Group
  eyes: THREE.Group[]
  pupils: THREE.Group[]
  armL: Arm
  armR: Arm
  feet: THREE.Group[]
}

type MatOpts = Partial<THREE.MeshPhysicalMaterialParameters>
const phys = (name: string, o: MatOpts) => new THREE.MeshPhysicalMaterial({ roughness: 0.45, metalness: 0, name, ...o })

/** Bake a vertical gradient (low → high) into vertex colours; the material colour stays white. */
function gradient(geo: THREE.BufferGeometry, low: string, high: string, bias = 1) {
  geo.computeBoundingBox()
  const { min, max } = geo.boundingBox!
  const pos = geo.attributes.position
  const a = new THREE.Color(low)
  const b = new THREE.Color(high)
  const c = new THREE.Color()
  const out = new Float32Array(pos.count * 3)
  for (let i = 0; i < pos.count; i++) {
    const t = Math.pow((pos.getY(i) - min.y) / Math.max(1e-6, max.y - min.y), bias)
    c.copy(a).lerp(b, t)
    out.set([c.r, c.g, c.b], i * 3)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(out, 3))
  return geo
}

function stripes(width: number, height: number, count: number, slant: number, material: THREE.Material) {
  // white parallelograms with a soft bevel, laid on the front face of a clapper bar
  const g = new THREE.Group()
  const step = width / count
  const w = step * 0.48
  for (let i = 0; i < count; i++) {
    const x0 = -width / 2 + i * step + step * 0.2
    const s = new THREE.Shape()
    s.moveTo(x0, -height / 2 + 0.012)
    s.lineTo(x0 + w, -height / 2 + 0.012)
    s.lineTo(x0 + w + slant, height / 2 - 0.012)
    s.lineTo(x0 + slant, height / 2 - 0.012)
    s.closePath()
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 3 })
    g.add(new THREE.Mesh(geo, material))
  }
  return g
}

function glove(white: THREE.Material) {
  const g = new THREE.Group()
  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.078, 32, 24), white)
  palm.scale.set(1, 1.05, 0.66)
  palm.position.y = -0.065
  g.add(palm)
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.06, 8, 16), white)
    f.position.set(-0.042 + i * 0.042, -0.155, 0)
    f.rotation.z = (i - 1) * 0.14
    g.add(f)
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.05, 8, 16), white)
  thumb.position.set(0.078, -0.072, 0.012)
  thumb.rotation.z = -0.9
  g.add(thumb)
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.024, 16, 36), white)
  cuff.rotation.x = Math.PI / 2
  g.add(cuff)
  return g
}

function makeArm(side: 1 | -1, limb: THREE.Material, white: THREE.Material): Arm {
  const shoulder = new THREE.Group()
  shoulder.position.set(side * 0.5, -0.04, 0)
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.042, 20, 14), limb)
  shoulder.add(cap)
  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.17, 8, 18), limb)
  upper.position.y = -0.1
  shoulder.add(upper)
  const elbow = new THREE.Group()
  elbow.position.y = -0.2
  shoulder.add(elbow)
  const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.14, 8, 18), limb)
  fore.position.y = -0.085
  elbow.add(fore)
  const wrist = new THREE.Group()
  wrist.position.y = -0.18
  wrist.add(glove(white))
  elbow.add(wrist)
  return { shoulder, elbow, wrist, side }
}

function sneaker(v: CharacterVariant) {
  // origin at the heel, so a foot tap lifts the toe
  const foot = new THREE.Group()
  const shoeMat = phys('shoe', { color: v.shoe, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 })
  const soleMat = phys('sole', { color: v.sole, roughness: 0.75 })
  const laceMat = phys('lace', { color: v.lace, roughness: 0.6 })
  const body = new THREE.Group()
  body.position.z = 0.11
  foot.add(body)
  const upper = new THREE.Mesh(new THREE.SphereGeometry(0.1, 40, 28), shoeMat)
  upper.scale.set(1.05, 0.74, 1.42)
  upper.position.y = 0.078
  body.add(upper)
  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.072, 32, 20), soleMat)
  toe.scale.set(1.18, 0.62, 0.9)
  toe.position.set(0, 0.05, 0.088)
  body.add(toe)
  const sole = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.042, 0.31, 4, 0.02), soleMat)
  sole.position.y = 0.021
  body.add(sole)
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 12, 28), soleMat)
  collar.rotation.x = Math.PI / 2 - 0.25
  collar.position.set(0, 0.14, -0.035)
  body.add(collar)
  for (let i = 0; i < 3; i++) {
    const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.008, 0.06, 4, 10), laceMat)
    l.rotation.z = Math.PI / 2
    l.position.set(0, 0.142 - i * 0.012, 0.015 + i * 0.03)
    l.rotation.x = -0.5
    body.add(l)
  }
  return foot
}

export function buildCharacter(variant: CharacterVariant = VARIANTS.mono): { object: THREE.Group; rig: Rig } {
  const lacquer = phys('body', { color: '#ffffff', vertexColors: true, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 })
  const panel = phys('panel', { color: '#F8F8F5', roughness: 0.55, sheen: 0.4, sheenColor: new THREE.Color('#ffffff') })
  const satin = phys('white', { color: '#FFFFFF', roughness: 0.6, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color('#ffffff') })
  const stripe = phys('stripe', { color: '#FFFFFF', roughness: 0.35, clearcoat: 0.6 })
  const ink = phys('ink', { color: '#0C0C0C', roughness: 0.25, clearcoat: 1 })
  const hingeMat = phys('metal', { color: '#5A5A5A', metalness: 0.7, roughness: 0.3 })
  const steel = phys('steel', { color: '#D8D8D8', metalness: 1, roughness: 0.2 })
  const limb = phys('limb', { color: '#161616', roughness: 0.4, clearcoat: 0.5 })
  const sclera = phys('eye', { color: '#FFFFFF', roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 })
  const iris = phys('iris', { color: variant.iris, roughness: 0.2, clearcoat: 1 })

  const root = new THREE.Group()
  root.name = 'clappy'
  const pivot = new THREE.Group()
  root.add(pivot)

  // legs + sneakers
  const feet: THREE.Group[] = []
  for (const side of [-1, 1] as const) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.27, 8, 18), limb)
    leg.position.set(side * 0.17, 0.28, 0)
    pivot.add(leg)
    const foot = sneaker(variant)
    foot.position.set(side * 0.18, 0, -0.06)
    pivot.add(foot)
    feet.push(foot)
  }

  // the torso squashes from the bottom of the slate
  const torso = new THREE.Group()
  torso.position.y = 0.42
  pivot.add(torso)
  const slate = new THREE.Group()
  slate.position.y = 0.4
  torso.add(slate)

  slate.add(new THREE.Mesh(gradient(new RoundedBoxGeometry(1.0, 0.8, 0.18, 6, 0.06), variant.bodyLow, variant.body, 0.8), lacquer))
  const face = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.6, 0.02, 4, 0.03), panel)
  face.position.set(0, -0.03, 0.085)
  slate.add(face)
  for (let i = 0; i < 11; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), ink)
    dot.scale.z = 0.4
    dot.position.set(-0.3 + i * 0.06, -0.26, 0.098)
    slate.add(dot)
  }

  // lower (fixed) clapper bar
  const bar = new THREE.Mesh(gradient(new RoundedBoxGeometry(1.0, 0.14, 0.18, 4, 0.025), variant.bodyLow, variant.body), lacquer)
  bar.position.y = 0.47
  slate.add(bar)
  const barStripes = stripes(0.84, 0.14, 5, -0.06, stripe)
  barStripes.position.set(0.08, 0.47, 0.09)
  slate.add(barStripes)

  // hinge
  const hinge = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.22, 0.2, 3, 0.03), hingeMat)
  hinge.position.set(-0.42, 0.5, 0)
  slate.add(hinge)
  for (const [x, y] of [[-0.46, 0.45], [-0.38, 0.55], [-0.46, 0.55]] as const) {
    const screw = new THREE.Mesh(new THREE.SphereGeometry(0.018, 16, 10), steel)
    screw.position.set(x, y, 0.1)
    slate.add(screw)
  }

  // upper (moving) clapper arm, pivoting at the hinge
  const clapper = new THREE.Group()
  clapper.position.set(-0.45, 0.56, 0)
  const arm = new THREE.Mesh(gradient(new RoundedBoxGeometry(1.06, 0.12, 0.16, 4, 0.022), variant.bodyLow, variant.body), lacquer)
  arm.position.set(0.53, 0.06, 0)
  clapper.add(arm)
  const armStripes = stripes(0.9, 0.12, 5, 0.06, stripe)
  armStripes.position.set(0.6, 0.06, 0.08)
  clapper.add(armStripes)
  slate.add(clapper)

  // eyes: glossy white, coloured iris, black pupil, two catchlights
  const eyes: THREE.Group[] = []
  const pupils: THREE.Group[] = []
  for (const side of [-1, 1] as const) {
    const eye = new THREE.Group()
    eye.position.set(side * 0.17, 0.06, 0.1)
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.1, 40, 28), sclera)
    ball.scale.z = 0.45
    eye.add(ball)
    const look = new THREE.Group()
    look.position.z = 0.02
    const irisMesh = new THREE.Mesh(new THREE.SphereGeometry(0.068, 32, 20), iris)
    irisMesh.scale.z = 0.4
    look.add(irisMesh)
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.044, 28, 18), ink)
    pupil.scale.z = 0.4
    pupil.position.z = 0.008
    look.add(pupil)
    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.017, 14, 10), sclera)
    shine.position.set(0.024, 0.026, 0.03)
    look.add(shine)
    const shine2 = new THREE.Mesh(new THREE.SphereGeometry(0.008, 10, 8), sclera)
    shine2.position.set(-0.02, -0.022, 0.028)
    look.add(shine2)
    eye.add(look)
    slate.add(eye)
    eyes.push(eye)
    pupils.push(look)

    const brow = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 12, 28, Math.PI * 0.55), ink)
    brow.position.set(side * 0.17, 0.158, 0.1)
    brow.rotation.z = Math.PI * 0.225
    slate.add(brow)
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.024, 20, 14), phys('nose', { color: '#E2E2E2', roughness: 0.4, clearcoat: 0.6 }))
  nose.position.set(0, -0.02, 0.105)
  slate.add(nose)

  // open smile + tongue
  const smile = new THREE.Shape()
  smile.moveTo(-0.115, 0)
  smile.lineTo(0.115, 0)
  smile.quadraticCurveTo(0.0, -0.19, -0.115, 0)
  const mouth = new THREE.Mesh(
    new THREE.ExtrudeGeometry(smile, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.004, bevelSegments: 3, curveSegments: 24 }),
    phys('mouth', { color: variant.mouth, roughness: 0.3 }),
  )
  mouth.position.set(0, -0.075, 0.094)
  slate.add(mouth)
  const tongue = new THREE.Mesh(new THREE.CircleGeometry(0.052, 28, 0, Math.PI), phys('tongue', { color: variant.tongue, roughness: 0.4 }))
  tongue.rotation.z = Math.PI
  tongue.scale.y = 0.6
  tongue.position.set(0, -0.16, 0.104)
  slate.add(tongue)

  if (variant.cheeks) {
    const blush = new THREE.MeshBasicMaterial({ color: '#F6A5B0', transparent: true, opacity: 0.6, name: 'cheek', depthWrite: false })
    for (const side of [-1, 1]) {
      const c = new THREE.Mesh(new THREE.CircleGeometry(0.05, 28), blush)
      c.scale.x = 1.25
      c.position.set(side * 0.29, -0.07, 0.097)
      slate.add(c)
    }
  }

  const armL = makeArm(-1, limb, satin)
  const armR = makeArm(1, limb, satin)
  slate.add(armL.shoulder, armR.shoulder)

  const rig: Rig = { root, pivot, torso, clapper, eyes, pupils, armL, armR, feet }
  rest(rig)
  return { object: root, rig }
}

/** Neutral standing pose. */
export function rest(rig: Rig) {
  rig.pivot.position.set(0, 0, 0)
  rig.pivot.rotation.set(0, 0, 0)
  rig.torso.scale.set(1, 1, 1)
  rig.torso.rotation.set(0, 0, 0)
  for (const a of [rig.armL, rig.armR]) {
    a.shoulder.rotation.set(0, 0, a.side * 0.42)
    a.elbow.rotation.set(0, 0, -a.side * 0.25)
    a.wrist.rotation.set(0, 0, 0)
  }
  rig.clapper.rotation.z = 0.32
  for (const f of rig.feet) f.rotation.set(0, 0, 0)
  for (const e of rig.eyes) e.scale.set(1, 1, 1)
  for (const p of rig.pupils) p.position.set(0, 0, 0.02)
}

export type Mood = 'idle' | 'wave' | 'point' | 'clap' | 'cheer'

const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 3)
const easeInOut = (x: number) => {
  const t = clamp01(x)
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}
/** overshoots a little, then settles: for snappy, springy moves */
const easeOutBack = (x: number) => {
  const t = clamp01(x)
  const c = 1.9
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2)
}
/** a smooth bump 0 → 1 → 0 across [a, b] */
const bump = (x: number, a: number, b: number) => (x <= a || x >= b ? 0 : Math.sin(((x - a) / (b - a)) * Math.PI))
/** deterministic pseudo-random in [0, 1) */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

/**
 * Drive the rig. `t` is seconds since start, `moodT` seconds since the mood began, `seed` de-syncs characters.
 * Motion follows animation basics (anticipation, squash and stretch, overlap, follow-through), but stays
 * small and slow in idle: alive, never distracting. Only `rig.pivot` and children move; `rig.root` is the scene's.
 */
export function pose(rig: Rig, t: number, mood: Mood, moodT: number, seed = 0) {
  rest(rig)
  const k = easeOut(moodT / 0.35) // blend a mood in over 350 ms

  // ---- idle life: breathing squash, a slow rock from foot to foot, arms that lag behind --------
  const breath = Math.sin(t * 1.8 + seed)
  rig.torso.scale.set(1 - breath * 0.008, 1 + breath * 0.014, 1 - breath * 0.008)
  const rock = Math.sin(t * 0.9 + seed * 1.7)
  rig.pivot.rotation.z = rock * 0.022
  rig.torso.rotation.z = -rock * 0.012 // the slate counter-leans a touch: overlap
  rig.armL.shoulder.rotation.z += Math.sin(t * 1.4 + seed - 0.5) * 0.06
  rig.armR.shoulder.rotation.z -= Math.sin(t * 1.4 + seed + 0.4) * 0.06
  rig.armL.elbow.rotation.z += Math.sin(t * 1.4 + seed - 1.1) * 0.05 // elbows trail the shoulders
  rig.armR.elbow.rotation.z -= Math.sin(t * 1.4 + seed - 0.2) * 0.05
  // the clapper arm rides the breath, loosely
  rig.clapper.rotation.z = 0.32 + Math.sin(t * 1.8 + seed - 0.7) * 0.015

  // a foot tap now and then (every ~7 s), alternating feet
  const tapCycle = (t + seed * 2.3) % 7
  const tapFoot = Math.floor((t + seed * 2.3) / 7) % 2
  if (mood === 'idle') rig.feet[tapFoot].rotation.x = -(bump(tapCycle, 0, 0.32) + bump(tapCycle, 0.36, 0.68)) * 0.28

  // eyes: a quick glance to a new spot every ~2.4 s, and a soft blink (sometimes a double blink)
  const glanceN = Math.floor((t + seed * 5) / 2.4)
  const glanceT = ((t + seed * 5) % 2.4) / 0.18
  const gx = (hash(glanceN + seed) - 0.5) * 0.04
  const gy = (hash(glanceN * 1.7 + seed) - 0.5) * 0.026
  const px = (hash(glanceN - 1 + seed) - 0.5) * 0.04
  const py = (hash((glanceN - 1) * 1.7 + seed) - 0.5) * 0.026
  const g = easeInOut(glanceT)
  let lookX = px + (gx - px) * g
  let lookY = py + (gy - py) * g
  const b = (t + seed * 3) % 4.6
  const dbl = hash(Math.floor((t + seed * 3) / 4.6)) > 0.7
  let lid = 1 - bump(b, 0, 0.16) * 0.9 - (dbl ? bump(b, 0.24, 0.4) * 0.9 : 0)

  // ---- moods --------------------------------------------------------------------------------
  if (mood === 'wave') {
    // anticipation: dip and lean away, then the arm swings up and the hand wags from the wrist
    const lift = easeOutBack(moodT / 0.45)
    rig.pivot.rotation.z -= 0.05 * k
    rig.torso.rotation.z += 0.04 * k
    rig.armR.shoulder.rotation.z = 0.42 + lift * 1.95
    rig.armR.elbow.rotation.z = -0.25 + k * (0.5 + Math.sin(moodT * 8.5) * 0.32)
    rig.armR.wrist.rotation.z = Math.sin(moodT * 8.5 - 0.8) * 0.35 * k // follow-through
    rig.armL.shoulder.rotation.z -= 0.1 * k
    lid = Math.min(lid, 1 - 0.22 * k) // happy squint
    lookX = 0.012 * k
    lookY = 0.006 * k
  } else if (mood === 'point') {
    // reaches up and points at the field above the guide card, eyes up, a small "this one!" bob
    const reach = easeOutBack(moodT / 0.55)
    const bob = Math.sin(moodT * 3.2) * k
    rig.armR.shoulder.rotation.z = 0.42 + reach * 2.3 + bob * 0.06
    rig.armR.elbow.rotation.z = -0.25 + k * 0.12
    rig.armR.wrist.rotation.z = bob * 0.12
    rig.armL.shoulder.rotation.z -= 0.08 * k // the free arm settles in, a touch of balance
    rig.pivot.rotation.z -= 0.035 * k // leans away from the raised arm
    rig.torso.rotation.z += 0.02 * k
    rig.pivot.position.y = Math.max(0, bob) * 0.012
    lookX = 0.01 * k
    lookY = 0.024 * k
  } else if (mood === 'clap' || mood === 'cheer') {
    // "Action!": the arm opens wide (anticipation), snaps shut (squash on impact), springs back
    const c = moodT % 0.95
    const open = 0.32 + 0.26 * easeOut(c / 0.18)
    let angle: number
    if (c < 0.18) angle = open
    else if (c < 0.26) angle = 0.58 * (1 - easeOut((c - 0.18) / 0.08) * 0.97)
    else angle = 0.017 + (0.32 - 0.017) * easeOutBack((c - 0.26) / 0.45)
    rig.clapper.rotation.z = angle
    const hit = bump(c, 0.24, 0.42)
    rig.torso.scale.y *= 1 - hit * 0.06
    rig.torso.scale.x *= 1 + hit * 0.04
    lid = Math.min(lid, 1 - hit * 0.7) // flinches at the snap
    rig.armL.shoulder.rotation.z -= 0.25 * k + hit * 0.15
    rig.armR.shoulder.rotation.z += 0.25 * k + hit * 0.15

    if (mood === 'cheer') {
      // little hops: crouch, stretch on take-off, squash on landing; arms up and waving
      const h = moodT % 0.8
      const air = bump(h, 0.12, 0.6)
      const crouch = bump(h, 0, 0.14) + bump(h, 0.58, 0.8)
      rig.pivot.position.y = air * 0.09 * k
      rig.torso.scale.y *= 1 + air * 0.05 - crouch * 0.07
      rig.torso.scale.x *= 1 - air * 0.03 + crouch * 0.05
      rig.armL.shoulder.rotation.z = -0.42 - k * 1.75 + Math.sin(moodT * 9) * 0.12
      rig.armR.shoulder.rotation.z = 0.42 + k * 1.75 + Math.sin(moodT * 9 + 1.2) * 0.12
      rig.armL.wrist.rotation.z = Math.sin(moodT * 9 - 0.6) * 0.3
      rig.armR.wrist.rotation.z = Math.sin(moodT * 9 + 0.6) * 0.3
      lid = Math.min(lid, 0.75)
    }
  }

  for (const e of rig.eyes) e.scale.y = Math.max(0.08, lid)
  for (const p of rig.pupils) p.position.set(lookX, lookY, 0.02)
}
