import * as THREE from 'three'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { female } from './plan'

export type Anim = 'idle' | 'walk' | 'run' | 'jump' | 'wave' | 'sit' | 'lift' | 'sweep' | 'throw' | 'cheer' | 'talk' | 'drink' | 'phone' | 'work' | 'bat' | 'swing'
const CLIP: Record<Anim, string> = { idle: 'idle', walk: 'walk', run: 'run', jump: 'run', wave: 'wave', sit: 'sit', lift: 'idle', sweep: 'work', throw: 'idle', cheer: 'cheer', talk: 'talk', drink: 'drink', phone: 'phone', work: 'work', bat: 'idle', swing: 'idle' }
// Metres a second covered by each recorded clip, so feet do not slide.
const PACE: Record<string, number> = { walk: 1.02, run: 2.87, sprint: 5.86, f_walk: 1.21, f_run: 2.76 }

export class People {
  private models = new Map<string, Promise<THREE.Object3D>>()
  private clips?: Promise<THREE.AnimationClip[]>
  constructor(private loader: GLTFLoader, private base: string) {}
  moves() {
    return (this.clips ??= this.loader.loadAsync(this.base + 'people/moves.glb').then((g) => g.animations))
  }
  model(id: string) {
    let m = this.models.get(id)
    if (!m)
      this.models.set(id, (m = this.loader.loadAsync(`${this.base}people/${id}.glb`).then((g) => {
        g.scene.traverse((o) => {
          const s = o as THREE.SkinnedMesh
          if (!s.isSkinnedMesh) return
          s.castShadow = s.receiveShadow = true
          s.frustumCulled = false
          const mat = s.material as THREE.MeshStandardMaterial
          if (mat.map) mat.map.anisotropy = 4
          mat.envMapIntensity = 0.8
          // Hair textures are white where they are clear, so shade thin strands back towards the hair
          if (mat.name === 'opacity') {
            mat.alphaTest = 0.5
            mat.onBeforeCompile = (h) => { h.fragmentShader = h.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= mix(.12, 1., smoothstep(.55, 1., diffuseColor.a)); diffuseColor.rgb = min(diffuseColor.rgb, vec3(.5, .4, .3));') }
          }
        })
        return g.scene
      })))
    return m
  }
  async make(id: string) {
    const [m, clips] = await Promise.all([this.model(id), this.moves()])
    return new Person(clone(m), clips, id)
  }
}

const a = new THREE.Vector3(), b = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion()

export class Person {
  root = new THREE.Group()
  anim: Anim = 'idle'
  phase = 0
  held?: THREE.Object3D
  private mixer: THREE.AnimationMixer
  private actions = new Map<string, THREE.AnimationAction>()
  private current = ''
  private bones: Record<string, THREE.Object3D> = {}
  private pose = 0
  private blob: THREE.Mesh
  constructor(body: THREE.Object3D, clips: THREE.AnimationClip[], public id: string) {
    this.root.add(body)
    body.traverse((o) => { if (o.name.startsWith('Bip01')) this.bones[o.name.replace('Bip01_', '').replace('Bip01', 'root')] = o })
    this.mixer = new THREE.AnimationMixer(body)
    for (const c of clips) this.actions.set(c.name, this.mixer.clipAction(c))
    // Soft contact shadow keeps feet on the floor indoors, where the sun does not reach
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(0.36, 20), blobMaterial())
    this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.025
    this.root.add(this.blob)
    this.play('idle', 1)
    this.mixer.update(Math.random() * 5)
  }
  bone(name: string) { return this.bones[name] }
  private play(name: string, rate: number) {
    const her = female.has(this.id) && this.actions.has('f_' + name) ? 'f_' + name : name
    const act = this.actions.get(her)
    if (!act) return
    act.timeScale = rate
    if (this.current === her) return
    const old = this.actions.get(this.current)
    act.reset().setEffectiveWeight(1).fadeIn(old ? 0.22 : 0).play()
    old?.fadeOut(0.22)
    this.current = her
  }
  /** speed is the real ground speed; phase drives lifts, throws and bat swings from 0 to 1. */
  update(dt: number, speed = 0, air = false) {
    let clip = CLIP[this.anim]
    let rate = 1
    if (speed > 0.15 && !['sit', 'lift', 'bat', 'swing'].includes(this.anim)) {
      clip = speed < 2.6 ? 'walk' : speed < 5.2 ? 'run' : 'sprint'
      const her = female.has(this.id) ? PACE['f_' + clip] : undefined
      rate = Math.min(2.1, speed / (her ?? PACE[clip]))
    }
    if (air) rate *= 0.25
    this.play(clip, rate)
    this.mixer.update(dt)
    const want = this.anim === 'lift' || this.anim === 'throw' || this.anim === 'bat' || this.anim === 'swing' || air ? 1 : 0
    this.pose += (want - this.pose) * Math.min(1, dt * 10)
    if (this.pose > 0.02) this.shape(air)
  }
  /** Turns a bone so its length points along a direction in the character's own frame. */
  private aim(name: string, x: number, y: number, z: number, w = this.pose) {
    const bone = this.bones[name]
    if (!bone?.parent) return
    bone.updateWorldMatrix(true, false)
    a.set(x, y, z).normalize().applyQuaternion(this.root.getWorldQuaternion(q0))
    bone.getWorldQuaternion(q1)
    b.set(1, 0, 0).applyQuaternion(q1)
    q2.setFromUnitVectors(b, a).multiply(q1)
    bone.parent.getWorldQuaternion(q0).invert()
    bone.quaternion.slerp(q0.multiply(q2), w)
  }
  private shape(air: boolean) {
    const p = this.phase
    if (air && this.anim !== 'throw') { this.aim('L_Thigh', 0.05, -1, 0.5, 0.6 * this.pose); this.aim('R_Thigh', -0.05, -1, -0.1, 0.5 * this.pose); return }
    if (this.anim === 'lift') {
      // Overhead press: elbows down by the ribs, then arms straight up
      const e = p * p * (3 - 2 * p)
      for (const [s, o] of [['L', 1], ['R', -1]] as const) {
        this.aim(s + '_UpperArm', o * 0.75, THREE.MathUtils.lerp(-0.55, 0.95, e), 0.35 * (1 - e))
        this.aim(s + '_Forearm', o * THREE.MathUtils.lerp(0.1, 0.12, e), 1, THREE.MathUtils.lerp(0.3, 0.02, e))
      }
    } else if (this.anim === 'throw') {
      const e = Math.min(1, p)
      this.aim('R_UpperArm', -0.3, THREE.MathUtils.lerp(-0.2, 0.9, e), 0.8); this.aim('R_Forearm', 0.05, THREE.MathUtils.lerp(0.75, 0.9, e), 0.5)
      this.aim('L_UpperArm', 0.35, THREE.MathUtils.lerp(-0.2, 0.6, e), 0.8); this.aim('L_Forearm', -0.25, THREE.MathUtils.lerp(0.7, 0.8, e), 0.5)
    } else if (this.anim === 'bat') {
      // Phase 0 is the stance, 1 is the follow-through across the body
      const e = p < 0.01 ? 0 : p, x = THREE.MathUtils.lerp(-0.5, 0.75, e), y = THREE.MathUtils.lerp(-0.85, 0.15, Math.max(0, e * 1.6 - 0.6)), z = 0.35 + Math.sin(e * Math.PI) * 0.8
      this.aim('R_UpperArm', x, y, z); this.aim('R_Forearm', x + 0.15, y - 0.1, z); this.aim('L_UpperArm', x * 0.8 - 0.1, y, z); this.aim('L_Forearm', x - 0.35, y - 0.1, z)
    } else if (this.anim === 'swing') {
      const e = p, y = THREE.MathUtils.lerp(0.9, -0.15, e)
      this.aim('R_UpperArm', -0.45, y * 0.8, 0.3 + e * 0.5); this.aim('R_Forearm', -0.05 + e * 0.25, y, THREE.MathUtils.lerp(-0.25, 0.9, e))
    }
  }
  dispose() { this.mixer.stopAllAction(); this.root.removeFromParent() }
}

let blob: THREE.MeshBasicMaterial | undefined
function blobMaterial() {
  if (blob) return blob
  const c = document.createElement('canvas'); c.width = c.height = 64
  const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 2, 32, 32, 32)
  r.addColorStop(0, 'rgba(0,0,0,.5)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64)
  return (blob = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }))
}
