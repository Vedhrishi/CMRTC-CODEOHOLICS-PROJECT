import * as THREE from 'three'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { female } from './plan'

export type Anim = 'idle' | 'walk' | 'run' | 'jump' | 'wave' | 'sit' | 'lift' | 'sweep' | 'throw' | 'cheer' | 'talk' | 'drink' | 'phone' | 'work' | 'bat' | 'swing' | 'kick' | 'clap' | 'laugh' | 'dance' | 'present' | 'stretch' | 'pick' | 'shake' | 'five' | 'bump'
const CLIP: Partial<Record<Anim, string>> = { jump: 'idle', lift: 'idle', sweep: 'work', throw: 'idle', bat: 'idle', swing: 'idle', kick: 'idle', shake: 'idle', five: 'idle', bump: 'idle' }
/** Poses that keep the feet planted whatever the ground speed. */
const PLANTED = new Set<Anim>(['sit', 'lift', 'bat', 'swing'])
// Walking to sprinting, slowest first. PACE is the metres a second each recording covers, so feet do not slide.
const GAITS = ['walk', 'brisk', 'jog', 'run', 'sprint']
const PACE: Record<string, number> = { walk: 1.02, brisk: 1.49, jog: 2.41, run: 2.87, sprint: 5.86, f_walk: 1.21, f_brisk: 1.52, f_jog: 2.27, f_run: 2.76, f_sprint: 5.38 }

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

const UP = new THREE.Vector3(0, 1, 0), RIGHT = new THREE.Vector3(1, 0, 0)
const a = new THREE.Vector3(), b = new THREE.Vector3(), hip = new THREE.Vector3(), knee = new THREE.Vector3(), end = new THREE.Vector3(), way = new THREE.Vector3(), bend = new THREE.Vector3(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion()

export class Person {
  root = new THREE.Group()
  anim: Anim = 'idle'
  phase = 0
  held?: THREE.Object3D
  /** Height of the floor under a point. Set it for people close to the camera, and their feet find steps and slopes. */
  ground?: (x: number, z: number) => number
  /** Which way to look, in radians from straight ahead. */
  gaze = 0
  /** Where the hands should be, such as on a ball. */
  hands: { L?: THREE.Vector3; R?: THREE.Vector3 } = {}
  /** Goes up by one each time a foot lands. */
  steps = 0
  private tilt = new THREE.Group()
  private mixer: THREE.AnimationMixer
  private actions = new Map<string, THREE.AnimationAction>()
  private weights = new Map<string, number>()
  private lead: Record<string, number> = {}
  private bones: Record<string, THREE.Object3D> = {}
  private undo = new Map<THREE.Object3D, THREE.Quaternion>()
  private pose = 0
  private blob: THREE.Mesh
  private stride = Math.random()
  private pace = 0
  private yaw = 0
  private spin = 0
  private push = 0
  private facing = 0
  private reach = { L: 0, R: 0 }
  private lift = { L: 0, R: 0 }
  private flying = false
  private landing = 1
  /** Seconds since the present movement began. */
  clock = 0
  private lastAnim: Anim = 'idle'
  private rest = 4 + Math.random() * 14
  private fidget = ''
  constructor(body: THREE.Object3D, clips: THREE.AnimationClip[], public id: string) {
    this.tilt.add(body); this.root.add(this.tilt)
    body.traverse((o) => { if (o.name.startsWith('Bip01')) this.bones[o.name.replace('Bip01_', '').replace('Bip01', 'root')] = o })
    body.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) this.skins.push(o as THREE.Mesh) })
    this.mixer = new THREE.AnimationMixer(body)
    for (const c of clips) this.actions.set(c.name, this.mixer.clipAction(c))
    this.line()
    // Soft contact shadow keeps feet on the floor indoors, where the sun does not reach
    this.blob = new THREE.Mesh(new THREE.CircleGeometry(0.36, 20), blobMaterial())
    this.blob.rotation.x = -Math.PI / 2; this.blob.position.y = 0.025
    this.root.add(this.blob)
    this.update(0)
    this.actions.get(this.own('idle'))!.time = Math.random() * 5
  }
  bone(name: string) { return this.bones[name] }
  private skins: THREE.Mesh[] = []
  /** Draws the body or leaves it out, with or without its shadow in the sun. */
  show(seen: boolean, shade: boolean) { for (const m of this.skins) { m.visible = seen; m.castShadow = shade } }
  /** Women have their own version of most movements. */
  private own(name: string) { return female.has(this.id) && this.actions.has('f_' + name) ? 'f_' + name : name }
  /** Finds the moment in each gait when the left foot is furthest forward, so they can blend in step. */
  private line() {
    const at = new THREE.Vector3()
    for (const g of GAITS) {
      const name = this.own(g), act = this.actions.get(name)
      if (!act) continue
      const saved = leads.get(name)
      if (saved !== undefined) { this.lead[name] = saved; continue }
      act.play()
      let best = -9, when = 0
      for (let k = 0; k < 24; k++) {
        act.time = (k / 24) * act.getClip().duration; this.mixer.update(0); this.root.updateMatrixWorld(true)
        const z = this.bones.L_Foot.getWorldPosition(at).z - this.bones.R_Foot.getWorldPosition(b).z
        if (z > best) { best = z; when = k / 24 }
      }
      act.stop(); leads.set(name, when); this.lead[name] = when
    }
  }
  /** speed is the real ground speed; phase drives lifts, throws, kicks and bat swings from 0 to 1. */
  update(dt: number, speed = 0, air = false) {
    for (const [o, q] of this.undo) o.quaternion.copy(q)
    this.undo.clear()
    this.clock = this.anim === this.lastAnim ? this.clock + dt : 0; this.lastAnim = this.anim
    const was = this.pace, ease = (rate: number) => 1 - Math.exp(-dt * rate)
    this.pace += (speed - this.pace) * ease(12)
    if (!speed && this.pace < 0.08) this.pace = 0
    const want: Record<string, number> = {}
    if (this.pace > 0.12 && !PLANTED.has(this.anim)) {
      const names = GAITS.map((g) => this.own(g)), v = this.pace
      let k = 0
      while (k < names.length - 2 && v > PACE[names[k + 1]]) k++
      const lo = PACE[names[k]], hi = PACE[names[k + 1]], t = THREE.MathUtils.clamp((v - lo) / (hi - lo), 0, 1), go = Math.min(1, v / lo)
      want[names[k]] = (1 - t) * go; want[names[k + 1]] = t * go
      if (go < 1) want[this.own('idle')] = 1 - go
      const long = (n: string) => PACE[n] * this.actions.get(n)!.getClip().duration, step = THREE.MathUtils.lerp(long(names[k]), long(names[k + 1]), t) * Math.max(0.55, Math.sqrt(go))
      const before = Math.floor(this.stride * 2)
      this.stride += dt * Math.min(2.2, v / step) * (air ? 0.15 : 1)
      if (Math.floor(this.stride * 2) !== before && !air) this.steps++
      this.rest = 6 + Math.random() * 12; this.fidget = ''
    } else {
      let clip = CLIP[this.anim] ?? this.anim
      // Someone waiting looks around or stretches now and then
      if (this.anim !== 'idle') { this.rest = 6 + Math.random() * 12; this.fidget = '' }
      else if ((this.rest -= dt) < 0) {
        if (this.fidget) { this.fidget = ''; this.rest = 8 + Math.random() * 14 }
        else { this.fidget = female.has(this.id) || Math.random() < 0.6 ? 'look' : 'stretch'; this.rest = (this.actions.get(this.own(this.fidget))?.getClip().duration ?? 1) - 0.35 }
      }
      if (this.fidget) clip = this.fidget
      want[this.actions.has(this.own(clip)) ? this.own(clip) : this.own('idle')] = 1
    }
    this.mix(want, dt ? ease(9) : 1)
    this.mixer.update(dt)
    // Lean into turns and into speeding up or slowing down
    const yaw = this.root.rotation.y
    if (dt > 0) {
      const turned = Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)) / dt
      this.spin += (THREE.MathUtils.clamp(turned, -5, 5) - this.spin) * ease(8)
      this.push += (THREE.MathUtils.clamp((this.pace - was) / dt, -9, 9) - this.push) * ease(7)
    }
    this.yaw = yaw
    this.tilt.rotation.set(THREE.MathUtils.clamp(this.push * 0.014 + this.pace * 0.008, -0.1, 0.16), 0, THREE.MathUtils.clamp(-this.spin * this.pace * 0.012, -0.2, 0.2))
    this.tilt.position.y = 0
    if (this.flying && !air) this.landing = 0
    this.flying = air
    if (this.landing < 1) this.landing = Math.min(1, this.landing + dt / 0.42)
    const posed = this.anim === 'lift' || this.anim === 'throw' || this.anim === 'bat' || this.anim === 'swing' || this.anim === 'kick' || air ? 1 : 0
    this.pose += (posed - this.pose) * Math.min(1, dt * 12)
    if (this.pose > 0.02) this.shape(air)
    this.facing += (this.gaze - this.facing) * ease(6)
    if (Math.abs(this.facing) > 0.02) { this.twist('Neck', this.facing * 0.4); this.twist('Head', this.facing * 0.5) }
    if (this.ground && this.anim !== 'sit' && !air) this.stand(dt)
    for (const s of ['L', 'R'] as const) {
      const to = this.hands[s]
      this.reach[s] += ((to ? 1 : 0) - this.reach[s]) * ease(10)
      if (to && this.reach[s] > 0.02) this.limb(s + '_UpperArm', s + '_Forearm', s + '_Hand', to, bend.set(s === 'L' ? 0.5 : -0.5, -0.6, -0.6).applyQuaternion(this.root.quaternion), this.reach[s])
    }
  }
  private mix(want: Record<string, number>, rate: number) {
    for (const name of Object.keys(want)) if (!this.weights.has(name)) { this.weights.set(name, 0); this.actions.get(name)!.reset().play() }
    let sum = 0
    for (const [name, w] of this.weights) { const v = w + ((want[name] ?? 0) - w) * rate; this.weights.set(name, v); sum += v }
    for (const [name, w] of this.weights) {
      const act = this.actions.get(name)!
      if (w < 0.004 && !want[name]) { act.stop(); this.weights.delete(name); continue }
      act.setEffectiveWeight(w / (sum || 1))
      const lead = this.lead[name]
      if (lead !== undefined) { act.timeScale = 0; act.time = ((this.stride + lead) % 1) * act.getClip().duration }
    }
  }
  /** Turns a bone in world space and remembers how the recording had it. */
  private set(bone: THREE.Object3D, world: THREE.Quaternion, w: number) {
    if (!this.undo.has(bone)) this.undo.set(bone, bone.quaternion.clone())
    bone.parent!.getWorldQuaternion(q0).invert()
    bone.quaternion.slerp(q0.multiply(world), w)
  }
  private along(name: string, dir: THREE.Vector3, w: number) {
    const bone = this.bones[name]
    if (!bone?.parent) return
    bone.updateWorldMatrix(true, false)
    bone.getWorldQuaternion(q1)
    b.copy(RIGHT).applyQuaternion(q1)
    this.set(bone, q2.setFromUnitVectors(b, dir).multiply(q1), w)
  }
  /** Turns a bone so its length points along a direction in the character's own frame. */
  private aim(name: string, x: number, y: number, z: number, w = this.pose) { this.along(name, a.set(x, y, z).normalize().applyQuaternion(this.root.quaternion), w) }
  private twist(name: string, by: number) {
    const bone = this.bones[name]
    if (!bone?.parent) return
    bone.updateWorldMatrix(true, false)
    this.set(bone, q2.setFromAxisAngle(UP, by).multiply(bone.getWorldQuaternion(q1)), 1)
  }
  /** Bends an arm or leg so its end reaches a point, with the joint pushed towards pole. */
  private limb(top: string, mid: string, tip: string, to: THREE.Vector3, pole: THREE.Vector3, w = 1) {
    const t = this.bones[top], m = this.bones[mid], e = this.bones[tip]
    if (!t || !m || !e) return
    e.updateWorldMatrix(true, false)
    hip.setFromMatrixPosition(t.matrixWorld); knee.setFromMatrixPosition(m.matrixWorld); end.setFromMatrixPosition(e.matrixWorld)
    const l1 = hip.distanceTo(knee), l2 = knee.distanceTo(end)
    way.subVectors(to, hip)
    const d = THREE.MathUtils.clamp(way.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.003)
    way.normalize()
    pole.addScaledVector(way, -pole.dot(way)).normalize()
    const c = THREE.MathUtils.clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)
    knee.copy(way).multiplyScalar(l1 * c).addScaledVector(pole, l1 * Math.sqrt(1 - c * c))
    end.copy(way).multiplyScalar(d).sub(knee).normalize()
    this.along(top, knee.normalize(), w)
    this.along(mid, end, w)
  }
  /** Puts each foot on the floor beneath it, and bends the knees on landing. */
  private stand(dt: number) {
    const dip = this.landing < 1 ? Math.sin(Math.PI * Math.sqrt(this.landing)) * 0.16 : 0, at = { L: new THREE.Vector3(), R: new THREE.Vector3() }
    this.root.updateMatrixWorld(true)
    for (const s of ['L', 'R'] as const) {
      this.bones[s + '_Foot'].getWorldPosition(at[s])
      const to = THREE.MathUtils.clamp(this.ground!(at[s].x, at[s].z) - this.root.position.y, -0.45, 0.45)
      this.lift[s] += (to - this.lift[s]) * (1 - Math.exp(-dt * 16))
    }
    const { L, R } = this.lift
    if (Math.abs(L) < 0.012 && Math.abs(R) < 0.012 && !dip) return
    this.tilt.position.y = Math.min(L, R, 0) - dip
    for (const s of ['L', 'R'] as const) {
      const foot = this.bones[s + '_Foot'], flat = foot.getWorldQuaternion(new THREE.Quaternion())
      at[s].y += this.lift[s]
      this.limb(s + '_Thigh', s + '_Calf', s + '_Foot', at[s], bend.set(0, 0.15, 1).applyQuaternion(this.root.quaternion))
      foot.updateWorldMatrix(true, false)
      this.set(foot, flat, 1)
    }
  }
  private shape(air: boolean) {
    const p = this.phase
    if (air && this.anim !== 'throw') { this.aim('L_Thigh', 0.05, -1, 0.5, 0.6 * this.pose); this.aim('R_Thigh', -0.05, -1, -0.1, 0.5 * this.pose); this.aim('L_UpperArm', 0.75, -0.45, -0.25, 0.55 * this.pose); this.aim('R_UpperArm', -0.75, -0.35, 0.4, 0.55 * this.pose); return }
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
    } else if (this.anim === 'kick') {
      // Phase 0 draws the leg back, 1 is the follow-through
      const e = p * p * (3 - 2 * p), w = this.pose * (p > 0.8 ? (1 - p) * 5 : 1)
      this.aim('R_Thigh', -0.08, -1, THREE.MathUtils.lerp(-0.55, 1.15, e), w); this.aim('R_Calf', -0.05, -1, THREE.MathUtils.lerp(-1.5, 0.9, Math.min(1, e * 1.15)), w)
      this.aim('L_UpperArm', 0.7, -0.5, THREE.MathUtils.lerp(0.6, -0.2, e), w * 0.8); this.aim('R_UpperArm', -0.7, -0.5, THREE.MathUtils.lerp(-0.4, 0.4, e), w * 0.8)
    }
  }
  /** Brings the right hands of two people together for a handshake, high five or fist bump. */
  greet(other?: Person) {
    const t = this.clock, me = this.root.position, kind = this.anim, f = this.touch, y0 = this.root.rotation.y
    if (other) f.set((other.root.position.x - me.x) / 2, 0, (other.root.position.z - me.z) / 2)
    else f.set(Math.sin(y0) * 0.45, 0, Math.cos(y0) * 0.45)
    const long = f.length() || 1
    // Hands meet, hold for a moment and part again
    const meet = kind === 'shake' ? THREE.MathUtils.smoothstep(t, 0.15, 0.6) : THREE.MathUtils.smoothstep(t, 0.45, 0.62) - THREE.MathUtils.smoothstep(t, 0.85, 1.25) * 0.8
    f.multiplyScalar((long - (kind === 'shake' ? 0.07 : 0.05) - (1 - meet) * 0.18) / long)
    f.y = kind === 'five' ? 1.5 + meet * 0.08 : kind === 'bump' ? 1.2 : 1.02 + (t > 0.6 && t < 2 ? Math.sin((t - 0.6) * 13) * 0.045 : 0)
    // Each palm sits just beside the other
    f.add(me); f.x -= Math.cos(y0) * 0.02; f.z += Math.sin(y0) * 0.02
    this.hands.R = t < (kind === 'shake' ? 2.1 : 1.35) ? f : undefined
  }
  private touch = new THREE.Vector3()
  dispose() { this.mixer.stopAllAction(); this.root.removeFromParent() }
}

const leads = new Map<string, number>()
let blob: THREE.MeshBasicMaterial | undefined
function blobMaterial() {
  if (blob) return blob
  const c = document.createElement('canvas'); c.width = c.height = 64
  const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 2, 32, 32, 32)
  r.addColorStop(0, 'rgba(0,0,0,.5)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64)
  return (blob = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }))
}
