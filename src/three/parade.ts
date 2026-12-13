import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { buildCharacter, pose, type CharacterVariant, type Mood, type Rig } from './character'

interface Actor {
  object: THREE.Group
  rig: Rig
  shadow: THREE.Mesh
  seed: number
  baseX: number
  hoverUntil: number
  clapUntil: number
  mood: Mood
  moodStart: number
}

function shadowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(0,0,0,0.55)')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

/**
 * The home-section lineup: several coloured mascots on one canvas (one WebGL context).
 * Each one idles, drifts a little, claps or waves on its own slow schedule, and waves back on hover.
 */
export function createParade(canvas: HTMLCanvasElement, variants: CharacterVariant[], { reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' })
  renderer.setClearColor(0x000000, 0)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.NeutralToneMapping
  const scene = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  const key = new THREE.DirectionalLight(0xffffff, 1.5)
  key.position.set(-2, 4, 5)
  const rim = new THREE.DirectionalLight(0xffffff, 1.1) // a back light outlines the glossy edges
  rim.position.set(3, 3, -4)
  const fill = new THREE.HemisphereLight(0xffffff, 0xdedede, 0.55)
  scene.add(key, rim, fill)
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100)

  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.5 })
  const actors: Actor[] = variants.map((v, i) => {
    const { object, rig } = buildCharacter(v)
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.5), shadowMat)
    shadow.rotation.x = -Math.PI / 2
    shadow.position.y = 0.002
    scene.add(object, shadow)
    return { object, rig, shadow, seed: i * 1.37, baseX: 0, hoverUntil: 0, clapUntil: 0, mood: 'idle', moodStart: 0 }
  })

  let visible: Actor[] = actors
  let gap = 2
  const layout = () => {
    const w = canvas.clientWidth || 1
    const h = canvas.clientHeight || 1
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, w < 640 ? 1.5 : 2))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    // phones show the middle three, everything else all of them
    const n = w < 640 ? Math.min(3, actors.length) : actors.length
    const start = Math.floor((actors.length - n) / 2)
    visible = actors.slice(start, start + n)
    actors.forEach((a) => {
      const on = visible.includes(a)
      a.object.visible = on
      a.shadow.visible = on
    })
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    // a tight group: they stand shoulder to shoulder and the whole group fills the frame, feet included
    gap = 1.5
    const needW = n * gap + 0.4
    const dist = Math.max(needW / (2 * tan * camera.aspect), 2.1 / (2 * tan))
    camera.position.set(0, 1.0, dist)
    camera.lookAt(0, 0.8, 0)
    camera.updateProjectionMatrix()
    visible.forEach((a, i) => (a.baseX = (i - (n - 1) / 2) * gap))
  }
  layout()

  // hover waves back, click claps
  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const hit = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect()
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    raycaster.setFromCamera(ndc, camera)
    const hits = raycaster.intersectObjects(visible.map((a) => a.object), true)
    if (!hits.length) return null
    return visible.find((a) => {
      let o: THREE.Object3D | null = hits[0].object
      while (o && o !== a.object) o = o.parent
      return o === a.object
    }) ?? null
  }
  let now = 0
  const onMove = (e: PointerEvent) => {
    const a = hit(e)
    canvas.style.cursor = a ? 'pointer' : ''
    if (a && a.hoverUntil < now) a.hoverUntil = now + 1.8
  }
  const onClick = (e: PointerEvent) => {
    const a = hit(e)
    if (a) a.clapUntil = now + 1.8
  }
  canvas.addEventListener('pointermove', onMove)
  canvas.addEventListener('pointerdown', onClick)

  const setMood = (a: Actor, m: Mood) => {
    if (a.mood !== m) {
      a.mood = m
      a.moodStart = now
    }
  }

  const draw = (t: number) => {
    now = t
    visible.forEach((a, i) => {
      // the group sways together; each one adds only a tiny drift, so neighbours never bump
      const x = a.baseX + Math.sin(t * 0.25) * 0.12 + Math.sin(t * 0.4 + a.seed * 2.1) * 0.03
      const z = Math.sin(t * 0.17 + a.seed) * 0.08
      a.object.position.set(x, 0, z)
      a.shadow.position.set(x, 0.002, z + 0.05)
      const faceIn = -a.baseX * 0.06
      a.object.rotation.y = faceIn + Math.sin(t * 0.3 + a.seed) * 0.18
      // staggered schedules so only one or two characters act at a time
      const clap = (t + i * 1.9) % 9 < 0.9 || a.clapUntil > t
      const wave = (t + i * 3.3) % 15 < 1.8 || a.hoverUntil > t
      setMood(a, wave ? 'wave' : clap ? 'clap' : 'idle')
      pose(a.rig, t, a.mood, t - a.moodStart, a.seed)
    })
    renderer.render(scene, camera)
  }

  let raf = 0
  let running = false
  let last = 0
  const clock = new THREE.Clock()
  const tick = () => {
    if (!running) return
    raf = requestAnimationFrame(tick)
    const t = clock.getElapsedTime()
    if (t - last < 1 / 40) return // ~40 fps is plenty for idle motion
    last = t
    draw(t)
  }
  const start = () => {
    if (running || reduced) return
    running = true
    raf = requestAnimationFrame(tick)
  }
  const stop = () => {
    running = false
    cancelAnimationFrame(raf)
  }
  draw(1.2) // a first still frame (and the only one under reduced motion)
  start()

  const io = new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? start() : stop()))
  io.observe(canvas)
  const onVis = () => (document.hidden ? stop() : start())
  document.addEventListener('visibilitychange', onVis)
  const ro = new ResizeObserver(() => {
    layout()
    if (!running) draw(clock.getElapsedTime() || 1.2)
  })
  ro.observe(canvas)

  return {
    destroy() {
      stop()
      io.disconnect()
      ro.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerdown', onClick)
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        if (m.isMesh) {
          m.geometry.dispose()
          ;(Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose())
        }
      })
      pmrem.dispose()
      renderer.dispose()
    },
  }
}
