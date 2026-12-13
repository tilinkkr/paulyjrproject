// Types for the parts of the vendored sketch-to-3d engine that Tiny Call Sheet uses.
import type { Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three'

export interface StageOptions {
  look?: 'marker' | 'classic'
  pal?: 'mono' | 'whitePaper' | 'pencil' | 'redSheet' | 'blueprint'
  az?: number
  el?: number
  fit?: number
  turn?: number
  colour?: boolean
  circles?: boolean
  alpha?: boolean
  studio?: string
  look3?: [number, number, number]
  maxSegs?: number
  hold?: number
}

export interface Stage {
  frame(t: number, o?: { turn?: boolean; spin?: number }): void
  resize(w: number, h: number): void
  duration: number
  renderer: WebGLRenderer
  scene: Scene
  camera: PerspectiveCamera
  holder: Object3D
}

export function createStage(args: {
  canvas: HTMLCanvasElement
  object: Object3D | ((three: typeof import('three')) => Object3D | Promise<Object3D>)
  width: number
  height: number
  pixelRatio?: number
  opts?: StageOptions
}): Promise<Stage>
