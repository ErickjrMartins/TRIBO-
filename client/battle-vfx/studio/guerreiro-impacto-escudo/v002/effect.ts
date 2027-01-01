// Relógio nativo em ms. O hospedeiro fornece as caixas em repouso e os estados de combate.
export const attacks = [
  'attack',
  'golpe_poderoso',
  'corte_duplo',
  'impacto_escudo',
  'golpe_giratorio',
  'ataque_sangrento',
] as const
export type Attack = (typeof attacks)[number]
type P = Record<string, string | boolean | number>
type XY = { x: number; y: number }
type Bounds = XY & { width: number; height: number }
type Ink = CanvasRenderingContext2D
type Surfaces = Record<'ground' | 'behind' | 'impact' | 'projectile' | 'particles', Ink>
type Row = { phase: string; start: number; end: number }
export type CombatState = {
  weapon?: string
  female?: boolean
  hasShield?: boolean
  bleeding?: boolean
}
export type WeaponPose = { sword: XY; swordGrip: XY; leftHand: XY; body: XY }
export const permitted = (p: P, state: CombatState) =>
  p.physical !== 'impacto_escudo' || state.hasShield === true
export const contactTimes = (rows: Row[]) =>
  rows.filter((r) => r.phase === 'Impacto').map((r) => r.start)
export function weaponType(id = '') {
  return ['machado', 'martelo', 'morning-star', 'flail'].find((k) => id.includes(k)) ?? 'espada'
}
export function meleeTimeline(p: P) {
  const n = (k: string) => Number(p[k])
  let end = 0
  function segment<T extends string>(phase: T, ms: number) {
    const start = end
    end += ms
    return { phase, start, end }
  }
  const double = p.physical === 'corte_duplo'
  const swing = () => segment('Execução', (n('swingMs') * 100) / n('swingSpeed'))
  return [
    segment('Preparação', n('readyMs')),
    segment('Avanço', (n('advanceMs') * 100) / n('approachSpeed')),
    segment('Arma', n('windMs')),
    swing(),
    ...(double ? [segment('Impacto', (85 * 100) / n('swingSpeed')), swing()] : []),
    segment('Impacto', n('contactMs')),
    segment('Recuperação', n('recoverMs')),
    segment('Retorno', (n('returnMs') * 100) / n('returnSpeed')),
  ]
}
const unit = (x: number) => Math.max(0, Math.min(1, x))
const smooth = (t: number) => unit(t) ** 2 * (3 - 2 * unit(t))
const during = (t: number, row: Row) => unit((t - row.start) / (row.end - row.start))
const mix = (a: XY, b: XY, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })
// Interseção do segmento percorrido pelo centro com retângulos expandidos pelo corpo.
export function approach(
  hero: Bounds,
  target: Bounds,
  foes: Bounds[],
  p: P,
  rows: Row[],
  t: number,
  state: CombatState,
) {
  const back = rows[rows.length - 1]
  if (!p.advance || !target || !permitted(p, state) || t <= rows[1].start || t >= back.end)
    return hero
  const h = hero.height,
    x = hero.x + hero.width / 2,
    y = hero.y + h / 2
  const dx = target.x - x - h * 0.32,
    dy = target.y + target.height - h / 2 - y
  if (dx <= 0) return hero
  let max = Math.min(1, Number(state.female ? p.reachF : p.reachM) / 100)
  for (const b of foes) {
    const left = (b.x - h * 0.31 - x) / dx,
      right = (b.x + b.width + h * 0.31 - x) / dx
    const top = b.y - h * 0.38 - y,
      bottom = b.y + b.height + h * 0.38 - y
    if (dy === 0 && (top > 0 || bottom < 0)) continue
    const enter = Math.max(0, left, dy === 0 ? 0 : Math.min(top / dy, bottom / dy))
    if (enter <= Math.min(right, dy === 0 ? 1 : Math.max(top / dy, bottom / dy)))
      max = Math.min(max, enter)
  }
  const type = weaponType(state.weapon)
  const push =
    p.physical === 'impacto_escudo' ? 0.34 : type === 'martelo' || type === 'machado' ? 0.21 : 0.13
  const dash = during(t, rows[1]),
    strike = during(t, rows[3]),
    retreat = during(t, back)
  const amount =
    max * ((1 - push) * (1 - (1 - dash) ** 3) + push * strike ** 2) * (1 - smooth(retreat))
  return {
    ...hero,
    x: hero.x + dx * amount,
    y: hero.y + dy * amount - h * 0.035 * (Math.sin(Math.PI * dash) + Math.sin(Math.PI * retreat)),
  }
}
function glow(c: Ink, v: XY, r: number, color: string, power: number) {
  if (power <= 0 || r <= 0) return
  const g = c.createRadialGradient(v.x, v.y, 0, v.x, v.y, r)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.16, color)
  g.addColorStop(1, color + '00')
  c.globalAlpha = unit(power)
  c.fillStyle = g
  c.fillRect(v.x - r, v.y - r, 2 * r, 2 * r)
}
function streak(c: Ink, a: XY, b: XY, width: number, color: string, alpha: number) {
  c.globalAlpha = unit(alpha)
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(a.x, a.y)
  c.lineTo(b.x, b.y)
  c.stroke()
}
// Faixa afilada. As camadas estreitas dão a aresta metálica sem filtros de desfoque.
function ribbon(
  c: Ink,
  path: (t: number) => XY,
  start: number,
  end: number,
  w: number,
  alpha: number,
  a: string,
  b: string,
) {
  if (end <= start || alpha <= 0 || w <= 0) return
  const points = Array.from({ length: 33 }, (_, i) => path(start + ((end - start) * i) / 32))
  const first = points[0],
    last = points[32]
  const g = c.createLinearGradient(first.x, first.y, last.x, last.y)
  g.addColorStop(0, a + '00')
  g.addColorStop(0.38, a)
  g.addColorStop(0.82, b)
  g.addColorStop(1, '#ffffff')
  for (const [size, opacity] of [
    [2.4, 0.13],
    [1, 0.73],
    [0.23, 1],
  ]) {
    c.beginPath()
    for (const sign of [1, -1])
      for (let i = 0; i <= 32; i++) {
        const j = sign === 1 ? i : 32 - i,
          v = points[j],
          u = points[Math.max(j - 1, 0)],
          z = points[Math.min(j + 1, 32)]
        const dx = z.x - u.x,
          dy = z.y - u.y
        const d =
          (sign * w * size * 0.5 * Math.sin((Math.PI * j) / 32)) /
          Math.max(0.01, Math.hypot(dx, dy))
        c.lineTo(v.x - dy * d, v.y + dx * d)
      }
    c.fillStyle = size < 0.5 ? '#ffffff' : g
    c.globalAlpha = unit(alpha * opacity)
    c.fill()
  }
}
export function renderMelee(
  l: Surfaces,
  p: P,
  rows: Row[],
  time: number,
  hero: Bounds,
  foes: Bounds[],
  target: Bounds,
  state: CombatState,
  pose: WeaponPose,
  limit: number,
  sample: (ms: number) => WeaponPose = () => pose,
) {
  const back = rows[rows.length - 1]
  if (!target || time <= 0 || time >= back.end || !permitted(p, state)) return 0
  const n = (key: string) => Number(p[key])
  const basic = p.physical === 'attack',
    power = p.physical === 'golpe_poderoso',
    shield = p.physical === 'impacto_escudo',
    spin = p.physical === 'golpe_giratorio',
    blood = p.physical === 'ataque_sangrento'
  const weapon = weaponType(state.weapon),
    hammer = weapon === 'martelo',
    chain = weapon === 'flail',
    star = weapon === 'morning-star',
    axe = weapon === 'machado'
  const blunt = shield || hammer || star
  const a = String(p.primary),
    b = String(p.secondary),
    h = hero.height
  const hit = { x: target.x + target.width * 0.36, y: target.y + target.height * 0.52 }
  const c = l.projectile,
    f = l.particles,
    g = l.ground
  const contexts = [...new Set([c, f, g, l.impact, l.behind])]
  for (const ctx of contexts) {
    ctx.save()
    for (const other of foes) {
      if (other === target) continue
      ctx.beginPath()
      ctx.rect(
        -10,
        -10,
        ctx.canvas.width / ctx.getTransform().a + 20,
        ctx.canvas.height / ctx.getTransform().d + 20,
      )
      ctx.rect(other.x, other.y, other.width, other.height)
      ctx.clip('evenodd')
    }
    ctx.globalCompositeOperation = 'lighter'
  }
  let count = 0
  const emit = (amount: number, draw: (i: number) => void) => {
    for (let i = 0; i < Math.ceil(amount) && count < limit; i++, count++) draw(i)
  }
  const light = n('glow') / 100,
    fade = 1 - smooth(during(time, back))
  const charge = during(time, rows[2]) * (1 - during(time, rows[3]))
  const tip = shield ? pose.leftHand : pose.sword
  if (!shield && charge > 0) {
    const alpha = charge * light * (power || blood ? 0.95 : 0.36)
    streak(c, pose.swordGrip, tip, h * 0.049, a, alpha * 0.32)
    streak(c, pose.swordGrip, tip, h * 0.013, b, alpha)
    glow(c, tip, h * 0.23, a, alpha)
    if (power || blood)
      emit(n('particles') * 0.5, (i) => {
        const t = (time / 390 + i * 0.618) % 1,
          v = mix(pose.swordGrip, tip, t)
        glow(
          f,
          { x: v.x + h * 0.09 * Math.sin(i * 7 + time * 0.01) * (1 - t), y: v.y },
          h * 0.024,
          b,
          alpha * Math.sin(Math.PI * t),
        )
      })
  }
  const contacts = contactTimes(rows)
  contacts.forEach((at, j) => {
    const swing = rows[3 + 2 * j],
      age = time - at,
      life = n('fadeMs')
    if (time < swing.start || (age >= life && !(blood && state.bleeding))) return
    const progress = during(time, swing),
      after = unit(age / life)
    const intensity = light * fade * (1 - after)
    const size = h * (shield ? 1 : n('arcSize') / 100)
    const angle = ((j ? -1 : 1) * (n('cutAngle') + (axe ? 14 : hammer ? 25 : 0)) * Math.PI) / 180
    const width = ((h * n('arcWidth')) / 100) * (axe ? 1.35 : chain ? 0.62 : 1)
    const trail = n('trail') / 100
    if (!shield && intensity > 0) {
      // Amostras no tempo do golpe mantêm o rastro no lugar durante a recuperação.
      const startPose = sample(swing.start),
        endPose = sample(at)
      const double = p.physical === 'corte_duplo'
      const direction = j ? -1 : 1
      const origin = startPose.sword
      const arc = (t: number) => {
        const u = t / 0.62
        const length = size * (double ? 0.61 : chain ? 0.89 : 0.63)
        const lead = { x: hit.x - length * Math.cos(angle), y: hit.y - length * Math.sin(angle) }
        const base = mix(origin, lead, double ? 0.96 : 0.41)
        const offset = (u - 1) * length
        const path = { x: hit.x + offset * Math.cos(angle), y: hit.y + offset * Math.sin(angle) }
        const pt = u >= 1 ? path : mix(mix(base, hit, u), path, u)
        const bend =
          (double ? 0.085 : chain ? 0.34 : blunt ? 0.08 : 0.23) * size * direction * u * (u - 1)
        pt.x -= Math.sin(angle) * bend
        pt.y += Math.cos(angle) * bend
        return pt
      }
      const reach = 0.62 * (chain ? progress ** 1.65 : progress) + 0.38 * unit(age / 64)
      const start = Math.max(0, reach - trail + after * 0.33)
      if (spin) {
        const center = endPose.body,
          rx = Math.max(h * 0.5, hit.x - center.x),
          ry = size * 0.25
        const ring = (t: number) => {
          const phi = (t - 1) * Math.PI * 2
          return {
            x: center.x + rx * Math.cos(phi),
            y: center.y + ry * Math.sin(phi) + (hit.y - center.y) * Math.cos(phi),
          }
        }
        const head = progress + unit(age / 170) * 0.33
        for (const offset of [-1, 0, 1]) {
          const lo = Math.max(0, head - trail, offset),
            mid = offset + 0.5,
            hi = Math.min(head, offset + 1)
          ribbon(l.behind, ring, Math.max(lo, mid), hi, width, intensity * 0.8, a, b)
          ribbon(c, ring, lo, Math.min(mid, hi), width, intensity, a, b)
        }
        emit(n('particles') * 0.6, (i) => {
          const t = head - ((i * 0.618) % 1) * trail
          if (t > 0) streak(f, ring(t), ring(t + 0.014), h * 0.012, b, intensity)
        })
      } else {
        const edge = age < 0 ? tip : endPose.sword
        if (!blunt)
          ribbon(
            c,
            (t) => mix(edge, arc(reach), t),
            0,
            1,
            width * 0.48,
            intensity * (1 - after) * progress,
            a,
            b,
          )
        ribbon(c, arc, start, reach, width * (blunt ? 0.42 : 1), intensity, a, b)
        if (chain || power || blood || axe)
          ribbon(
            c,
            (t) => {
              const v = arc(t)
              return { x: v.x, y: v.y + h * 0.07 * Math.sin(t * 4) }
            },
            start,
            reach * 0.94,
            width * 0.21,
            intensity * 0.85,
            a,
            b,
          )
      }
    }
    if (age < 0) return
    const force = (n('force') / 100) * (blunt ? 1.24 : axe ? 1.12 : 1),
      radius = h * force
    const burst = 1 - unit(age / Math.min(life, 165))
    glow(l.impact, hit, radius * 0.52, a, (intensity * burst * n('flashPower')) / 100)
    if (!basic && burst > 0) {
      for (let k = 0; k < 8; k++) {
        const phi = (k * Math.PI) / 4 + (blood ? 0.55 : shield ? 0.19 : 0.33)
        const length = radius * (k % 2 ? 0.23 : 0.49) * burst
        const end = { x: hit.x + Math.cos(phi) * length, y: hit.y + Math.sin(phi) * length }
        streak(
          l.impact,
          hit,
          end,
          h * 0.017 * burst,
          k % 2 ? a : b,
          (intensity * burst * n('flashPower')) / 100,
        )
      }
    }
    const wave = n('wave') / 100
    if (wave && after < 1) {
      for (let k = 0; k < (blunt || chain ? 2 : 1); k++) {
        const u = unit(after * 1.42 - k * 0.13)
        if (u <= 0 || u >= 1) continue
        const r = radius * wave * (0.08 + 0.63 * Math.sqrt(u))
        c.lineWidth = h * 0.025 * (1 - u) + 0.5
        c.strokeStyle = k ? a : b
        c.globalAlpha = unit(intensity * (1 - u))
        c.beginPath()
        c.ellipse(hit.x, hit.y, r, r * (shield ? 0.97 : 0.65), -0.19, 0, Math.PI * 2)
        c.stroke()
      }
    }
    let seed = (n('seed') + j * 1531) | 0
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    if (after < 1 && force > 0) {
      emit(n('sparks'), (i) => {
        const theta = (star ? i / 8 : rand()) * Math.PI * 2
        const r = (0.13 + 0.63 * rand()) * radius
        const point = (u: number) => ({
          x: hit.x + r * u * Math.cos(theta),
          y: hit.y + r * u * Math.sin(theta) + h * 0.12 * u * u,
        })
        const u = Math.sqrt(after)
        streak(
          f,
          point(Math.max(0, u - 0.24 * rand())),
          point(u + 0.06),
          h * (0.004 + rand() * 0.014),
          i % 3 ? b : a,
          intensity,
        )
      })
      emit(n('particles'), (i) => {
        const t = after * (1 + rand() * 0.5),
          x = hit.x + radius * (rand() - 0.39) * t,
          y = hit.y + radius * t * (t * 0.65 - rand())
        glow(f, { x, y }, h * (0.009 + rand() * 0.029), i % 2 ? a : b, intensity * (1 - t))
      })
      g.globalCompositeOperation = 'source-over'
      emit(n('dust'), () => {
        const v = {
          x: hit.x + radius * (rand() - 0.5) * Math.sqrt(after),
          y: target.y + target.height - h * 0.19 * after * rand(),
        }
        glow(
          g,
          v,
          h * (0.052 + 0.14 * rand()) * (0.5 + after),
          '#b79062',
          fade * 0.26 * (1 - after),
        )
      })
    }
    if (blood && state.bleeding) {
      const strength = fade * smooth(age / 110) * light
      for (let i = 0; i < 4; i++) {
        const t = (age / 580 + i * 0.27) % 1
        const x = hit.x + target.width * 0.31 * Math.sin(i * 4.2),
          y = hit.y + target.height * (t * 0.48 - 0.08)
        glow(f, { x, y }, h * 0.05, a, strength * Math.sin(Math.PI * t))
        streak(f, { x, y: y - h * 0.045 }, { x, y }, h * 0.013, a, strength * (1 - t))
      }
    }
  })
  for (const ctx of contexts) ctx.restore()
  return count
}


export const config={
  "id": "guerreiro:impacto_escudo",
  "name": "Impacto de Escudo",
  "technique": {
    "id": "guerreiro:impacto_escudo",
    "name": "Impacto de Escudo",
    "mode": "basic",
    "index": 2,
    "level": 10,
    "cost": 18,
    "hits": 1,
    "description": "Exige escudo. Tem 20% de chance de atordoar.",
    "effect": "",
    "icon": "/reference/skill-art/guerreiro/impacto_escudo.png",
    "role": "guerreiro",
    "category": "Habilidades ofensivas",
    "filters": [
      "Habilidades ofensivas"
    ],
    "action": "skill",
    "element": "Físico",
    "target": "single",
    "physical": "impacto_escudo"
  },
  "parameters": {
    "advance": true,
    "reachM": 100,
    "reachF": 87,
    "approachSpeed": 230,
    "readyMs": 180,
    "windMs": 185,
    "swingSpeed": 149,
    "recoverMs": 200,
    "returnSpeed": 172,
    "fadeMs": 415,
    "primary": "#a0beda",
    "secondary": "#fff2c9",
    "glow": 136,
    "flashPower": 93,
    "force": 123,
    "wave": 120,
    "shake": 6,
    "recoil": true,
    "sparks": 56,
    "particles": 38,
    "dust": 28,
    "seed": 35943,
    "limit": 640,
    "resolution": "1",
    "advanceMs": 239,
    "swingMs": 174,
    "contactMs": 417,
    "returnMs": 422,
    "physical": "impacto_escudo",
    "target": "single",
    "shakeTime": 155,
    "sealEnabled": false,
    "duration": 1.4480404041774961
  },
  "quality": "Alta",
  "version": 2,
  "status": "Aprovado",
  "created": "2026-12-30T11:55:16.076Z",
  "updated": "2026-12-30T11:55:24.604Z",
  "source": "94cd9f5e247f5ffa0ab56578c831f6dc9b599047",
  "championId": "guerreiro",
  "skillId": "guerreiro:impacto_escudo",
  "category": "Habilidades ofensivas",
  "skillType": "Normal",
  "targetType": "single",
  "gameSkillId": "guerreiro:impacto_escudo",
  "mode": "direct",
  "module": "tribo:guerreiro:impacto_escudo:1",
  "events": [
    {
      "phase": "Preparação",
      "start": 0,
      "end": 180
    },
    {
      "phase": "Avanço",
      "start": 180,
      "end": 283.9130434782609
    },
    {
      "phase": "Arma",
      "start": 283.9130434782609,
      "end": 468.9130434782609
    },
    {
      "phase": "Execução",
      "start": 468.9130434782609,
      "end": 585.6915669681938
    },
    {
      "phase": "Impacto",
      "start": 585.6915669681938,
      "end": 1002.6915669681938
    },
    {
      "phase": "Recuperação",
      "start": 1002.6915669681938,
      "end": 1202.691566968194
    },
    {
      "phase": "Retorno",
      "start": 1202.691566968194,
      "end": 1448.0404041774962
    }
  ],
  "casting": [
    {
      "phase": "Formação",
      "start": 0,
      "end": 468.9130434782609
    },
    {
      "phase": "Formação",
      "start": 0,
      "end": 468.9130434782609
    },
    {
      "phase": "Formação",
      "start": 0,
      "end": 468.9130434782609
    },
    {
      "phase": "Formação",
      "start": 0,
      "end": 468.9130434782609
    },
    {
      "phase": "Formação",
      "start": 0,
      "end": 468.9130434782609
    },
    {
      "phase": "Formação",
      "start": 0,
      "end": 468.9130434782609
    },
    {
      "phase": "Liberação",
      "start": 468.9130434782609,
      "end": 1448.0404041774962
    },
    {
      "phase": "Formação",
      "start": 468.9130434782609,
      "end": 1448.0404041774962
    },
    {
      "phase": "Formação",
      "start": 468.9130434782609,
      "end": 1448.0404041774962
    }
  ],
  "scope": "local",
  "schema": 3
} as const
export function createEffect(layers:Surfaces){
  const p:P={...config.parameters},rows=meleeTimeline(p)
  function clear(){for(const ctx of Object.values(layers)){
    ctx.save();ctx.resetTransform();ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore()
  }}
  return {clear,events:(from:number,to:number,state:CombatState={})=>permitted(p,state)?rows.filter(r=>r.start>from&&r.start<=to).map(r=>({phase:r.phase,at:r.start})):[],
  render(time:number,hero:Bounds,enemies:Bounds[],selected=enemies.slice(0,1),state:CombatState={},anchors?:(box:Bounds,time:number)=>WeaponPose){
    clear()
    const target=selected[0],box=approach(hero,target,enemies,p,rows,time,state)
    const grip={x:box.x+.7*box.width,y:box.y+.5*box.height}
    const pose=anchors?.(box,time)??{body:grip,swordGrip:grip,sword:{x:box.x+box.width,y:box.y+.2*box.height},leftHand:grip}
    const count=renderMelee(layers,p,rows,time,box,enemies,target,state,pose,Number(p.limit),ms=>anchors?.(approach(hero,target,enemies,p,rows,ms,state),ms)??pose)
    const at=contactTimes(rows).filter(v=>v<=time).pop()
    const elapsed=target&&permitted(p,state)&&at!==undefined&&time<rows[rows.length-1].end?time-at:Infinity
    const k=Number(p.shake)*Math.max(0,1-elapsed/Number(p.shakeTime))
    const offset=k?{x:k*Math.sin(elapsed*.135),y:k*Math.cos(elapsed*.18)}:{x:0,y:0}
    return {count,box,offset,reactionMs:p.recoil&&elapsed<360?elapsed:null}
  }}
}
