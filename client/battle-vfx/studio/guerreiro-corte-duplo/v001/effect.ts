// A numeração pertence à lista de contatos diretos da ação, não à lista
// global de feedback. A cura usa o índice separado autorizado pelo servidor.
type CueRow = { phase: string; start: number }
export function feedbackCues(rows: readonly CueRow[], drain = false) {
  let ordinal = 0
  return rows.flatMap((row) => {
    const healing = drain && row.phase === 'Recuperação'
    if (row.phase !== 'Impacto' && !healing) return []
    return [
      {
        at: row.start,
        channel: healing ? ('heal' as const) : ('direct' as const),
        ordinal: healing ? 0 : ordinal++,
      },
    ]
  })
}
export function contactPlayback(rows: readonly CueRow[], drain = false) {
  const cues = feedbackCues(rows, drain)
  const sent = new Set<number>()
  return {
    cues,
    reset() {
      sent.clear()
    },
    // Um controlador por ação. O jogo ainda deve usar impactLedger.present.
    present(
      from: number,
      to: number,
      authorized: { direct: readonly number[]; heal?: number },
      show: (index: number) => void,
    ) {
      for (const cue of cues) {
        if (!(from < cue.at && cue.at <= to)) continue
        const index = cue.channel === 'heal' ? authorized.heal : authorized.direct[cue.ordinal]
        if (index === undefined || !Number.isSafeInteger(index) || index < 0 || sent.has(index))
          continue
        sent.add(index)
        show(index)
      }
    },
  }
}

// Relógio nativo em ms. O hospedeiro fornece as caixas em repouso e os estados de combate.
export const attacks = [
  'attack',
  'golpe_poderoso',
  'corte_duplo',
  'impacto_escudo',
  'golpe_giratorio',
  'ataque_sangrento',
] as const
export type Attack = (typeof attacks)[number] | 'golpe_devastador'
export const specialIds = {
  golpe_devastador: 'guerreiro:golpe_devastador',
  postura_defensiva: 'guerreiro:postura_defensiva',
  furia_do_guerreiro: 'guerreiro:furia_guerreiro',
  espada_da_justica: 'guerreiro:special',
  ativacao_da_furia: 'guerreiro:special@activation',
} as const
export type SpecialKey = keyof typeof specialIds
export type WarriorKey = Attack | SpecialKey
export function warriorId(key: WarriorKey) {
  return Object.hasOwn(specialIds, key) ? specialIds[key as SpecialKey] : 'guerreiro:' + key
}
export function isWarriorKey(value: unknown): value is WarriorKey {
  return (
    typeof value === 'string' &&
    (Object.hasOwn(specialIds, value) || attacks.some((k) => value === k))
  )
}
export function persistent(
  key: unknown,
): key is 'postura_defensiva' | 'ativacao_da_furia' | 'furia_do_guerreiro' {
  return key === 'postura_defensiva' || key === 'ativacao_da_furia' || key === 'furia_do_guerreiro'
}

export type P = Record<string, string | boolean | number>
export type XY = { x: number; y: number }
export type Bounds = XY & { width: number; height: number }
export type Ink = CanvasRenderingContext2D
export type Surfaces = Record<'ground' | 'behind' | 'impact' | 'projectile' | 'particles', Ink>
export type Row = { phase: string; start: number; end: number }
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
    ...(double
      ? [
          segment('Impacto', p.pauseMs === undefined ? (85 * 100) / n('swingSpeed') : +p.pauseMs),
          swing(),
        ]
      : []),
    segment('Impacto', n('contactMs')),
    segment('Recuperação', n('recoverMs')),
    segment('Retorno', (n('returnMs') * 100) / n('returnSpeed')),
  ]
}
export const unit = (x: number) => Math.max(0, Math.min(1, x))
export const smooth = (t: number) => unit(t) ** 2 * (3 - 2 * unit(t))
export const during = (t: number, row: Row) => unit((t - row.start) / (row.end - row.start))
export const mix = (a: XY, b: XY, t: number) => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
})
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
export function glow(c: Ink, v: XY, r: number, color: string, power: number) {
  if (power <= 0 || r <= 0) return
  const g = c.createRadialGradient(v.x, v.y, 0, v.x, v.y, r)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.16, color)
  g.addColorStop(1, color + '00')
  c.globalAlpha = unit(power)
  c.fillStyle = g
  c.fillRect(v.x - r, v.y - r, 2 * r, 2 * r)
}
export function streak(c: Ink, a: XY, b: XY, width: number, color: string, alpha: number) {
  c.globalAlpha = unit(alpha)
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(a.x, a.y)
  c.lineTo(b.x, b.y)
  c.stroke()
}
// Faixa afilada. As camadas estreitas dão a aresta metálica sem filtros de desfoque.
export function ribbon(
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
    power = p.physical === 'golpe_poderoso' || p.physical === 'golpe_devastador',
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
    fade =
      (1 - smooth(during(time, back))) *
      (p.physical === 'corte_duplo' ? Number(p.opacity ?? 100) * 0.01 : 1)
  const charge = during(time, rows[2]) * (1 - during(time, rows[3]))
  const tip = shield ? pose.leftHand : pose.sword
  if (!shield && charge > 0) {
    const alpha =
      charge * light * (power || blood ? 0.95 : 0.36) * (p.physical === 'corte_duplo' ? fade : 1)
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
    const tilt = j ? Number(p.secondAngle ?? -n('cutAngle')) : n('cutAngle')
    const angle = ((tilt + (j ? -1 : 1) * (axe ? 14 : hammer ? 25 : 0)) * Math.PI) / 180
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
          (double ? 0.47 : chain ? 0.34 : blunt ? 0.08 : 0.23) * size * direction * u * (u - 1)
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



export function warriorTimeline(p: P) {
  const sword = p.physical === 'espada_da_justica'
  if (!sword && !persistent(p.physical)) return meleeTimeline(p)
  let end = 0
  function row<T extends string>(phase: T, ms: number) {
    const start = end
    end += ms
    return { phase, start, end }
  }
  const first = [
    row('Preparação', +p.readyMs),
    row(sword ? 'Conjuração' : 'Acumulação', +p.windMs),
    row('Execução', +p.releaseMs),
  ]
  if (!sword) return [...first, row('Impacto', +p.transitionMs)]
  const wave = (+p.waveMs * 100) / +p.waveSpeed
  // Preserva tempo de dissolução quando o usuário aumenta muito a permanência.
  const fade = Math.max(+p.fadeMs, +p.stayMs + Math.min(420, +p.fadeMs) - wave)
  return [
    ...first,
    row('Queda', (+p.fallMs * 100) / +p.fallSpeed),
    row('Impacto', wave),
    row('Dissipação', fade),
  ]
}

const tau = 2 * Math.PI
function rng(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
function polygon(c: Ink, fill: string | CanvasGradient, vertices: number[], alpha = 1) {
  c.globalAlpha = unit(alpha)
  c.fillStyle = fill
  c.beginPath()
  for (let i = 0; i < vertices.length; i += 2) c.lineTo(vertices[i], vertices[i + 1])
  c.closePath()
  c.fill()
}
function ring(
  c: Ink,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  width: number,
  alpha: number,
  fraction = 1,
  start = 0,
) {
  if (w <= 0 || h <= 0 || alpha <= 0) return
  c.beginPath()
  c.ellipse(x, y, w, h, 0, start, start + tau * fraction)
  c.lineWidth = width
  c.strokeStyle = color
  c.globalAlpha = unit(alpha)
  c.stroke()
}
function star(c: Ink, v: XY, r: number, color: string, a: number) {
  c.save()
  c.translate(v.x, v.y)
  polygon(
    c,
    color,
    [
      0,
      -r,
      r * 0.11,
      -r * 0.13,
      r * 0.67,
      0,
      r * 0.1,
      r * 0.1,
      0,
      r,
      -r * 0.1,
      r * 0.1,
      -r * 0.67,
      0,
      -r * 0.11,
      -r * 0.13,
    ],
    a,
  )
  c.restore()
}
export function justicePlan(hero: Bounds, foes: Bounds[], rows: Row[], p: P) {
  const feet = foes.map((b) => ({ x: b.x + b.width / 2, y: b.y + b.height }))
  const mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2
  const x = mid(feet.map((v) => v.x)),
    y = mid(feet.map((v) => v.y))
  const aspect = 0.365
  const d = feet.map((v) => Math.hypot(v.x - x, (v.y - y) / aspect))
  const radius =
    (Math.max(hero.height * 0.54, ...d.map((v, i) => v + foes[i].width * 0.32)) * +p.coverage) / 100
  const hit = rows[4].start
  const times = d.map((v) => hit + ((rows[4].end - hit) * v) / radius)
  return { x, y, radius, aspect, times, hit }
}
type Area = ReturnType<typeof justicePlan>
function seal(c: Ink, plan: Area, t: number, form: number, alpha: number, a: string, b: string) {
  const { x, y, radius: r, aspect } = plan
  if (form <= 0 || alpha <= 0) return
  c.save()
  c.translate(x, y)
  c.scale(1, aspect)
  c.globalCompositeOperation = 'lighter'
  glow(c, { x: 0, y: 0 }, r, a, alpha * 0.22 * form)
  for (const [k, width] of [
    [1, 7],
    [1, 2.1],
    [0.963, 1],
    [0.82, 3],
    [0.79, 1],
    [0.38, 2],
  ]) {
    ring(
      c,
      0,
      0,
      r * k,
      r * k,
      width > 2 ? a : b,
      width,
      alpha * (width > 3 ? 0.22 : 0.86),
      form,
      -Math.PI / 2,
    )
  }
  c.rotate(t * 0.00012)
  for (let i = 0; i < 48; i++) {
    if (i / 48 < form) {
      const d = 0.887 * r,
        s = r * 0.039
      if (i % 4 === 0) star(c, { x: 0, y: -d }, s * 1.75, b, alpha)
      else {
        const side = i % 2 ? 1 : -1
        streak(c, { x: -s * 0.38, y: -d - s }, { x: -s * 0.38, y: -d + s }, 1.35, b, alpha)
        streak(c, { x: -s * 0.38, y: -d - side * s }, { x: s * 0.55, y: -d }, 1.6, b, alpha)
        streak(c, { x: s * 0.55, y: -d }, { x: -s * 0.38, y: -d + side * s * 0.6 }, 1.1, b, alpha)
        if (i % 3 === 0)
          streak(c, { x: s * 0.55, y: -d - s }, { x: s * 0.55, y: -d + s }, 1.35, b, alpha)
      }
    }
    c.rotate(tau / 48)
  }
  for (let i = 0; i < 12; i++) {
    const q = unit(form * 2 - i / 12)
    streak(
      c,
      { x: 0, y: -r * 0.787 },
      mix({ x: 0, y: -r * 0.787 }, { x: r * 0.681, y: r * 0.394 }, q),
      1.6,
      a,
      alpha * 0.7,
    )
    c.rotate(tau / 12)
  }
  c.rotate(-t * 0.00012)
  // Balança inscrita no disco central
  c.scale(r / 100, r / 100)
  const ink = alpha * form
  streak(c, { x: -26, y: -12 }, { x: 26, y: -12 }, 1.6, b, ink)
  streak(c, { x: 0, y: -24 }, { x: 0, y: 20 }, 2, b, ink)
  star(c, { x: 0, y: -24 }, 6, b, ink)
  for (const x of [-19, 19]) {
    for (const k of [-1, 1]) streak(c, { x, y: -12 }, { x: x + k * 9, y: 8 }, 1, b, ink)
    ring(c, x, 8, 9, 6, b, 2, ink, 0.5)
    streak(c, { x: x - 9, y: 8 }, { x: x + 9, y: 8 }, 1, b, ink)
  }
  c.restore()
}
// Espada inteira em coordenadas locais. A ponta é a origem.
function celestial(c: Ink, p: P, tip: XY, h: number, t: number, opacity: number, dissolve: number) {
  if (opacity <= 0) return
  const a = String(p.primary),
    b = String(p.secondary),
    glowPower = +p.glow / 100
  const w =
    ((h * 0.062 * +p.bladeWidth) / 100) *
    (p.bladeForm === 'needle' ? 0.69 : p.bladeForm === 'broad' ? 1.28 : 1)
  const g = (h * 0.225 * +p.guardSize) / 100,
    L = h * 0.73
  c.save()
  c.translate(tip.x, tip.y)
  c.beginPath()
  c.rect(-h, -h * (1 - dissolve), 2 * h, h + 2)
  c.clip()
  c.globalCompositeOperation = 'lighter'
  glow(c, { x: 0, y: -L * 0.65 }, h * 0.43, a, opacity * 0.26 * glowPower)
  glow(c, { x: 0, y: -L }, g * 0.88, a, opacity * 0.7 * glowPower)
  c.globalCompositeOperation = 'source-over'
  const metal = c.createLinearGradient(-w, 0, w, 0)
  for (const [k, col] of [
    [0, '#fffef8'],
    [0.06, a],
    [0.22, '#70320a'],
    [0.32, a],
    [0.5, '#ffffff'],
    [0.65, b],
    [0.82, '#bb6110'],
    [0.94, a],
    [1, '#ffffff'],
  ] as const)
    metal.addColorStop(k, col)
  polygon(
    c,
    metal,
    [
      0,
      0,
      -w * 0.82,
      -L * 0.17,
      -w,
      -L * 0.9,
      -w * 0.74,
      -L,
      w * 0.74,
      -L,
      w,
      -L * 0.9,
      w * 0.82,
      -L * 0.17,
    ],
    opacity,
  )
  polygon(c, '#fffef5', [0, 0, -w * 0.25, -L * 0.3, 0, -L, w * 0.24, -L * 0.3], opacity)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    polygon(c, b, [0, 0, w * 0.86, -L * 0.18, w * 1.05, -L * 0.91, w * 0.86, -L * 0.79], opacity)
    if (p.bladeForm === 'royal')
      polygon(c, a, [w * 0.57, -L * 0.57, w * 1.41, -L * 0.89, 0, -L, w * 0.69, -L * 0.86], opacity)
    for (let j = 0; j < 6; j++) {
      const y = -L * (0.25 + j * 0.09)
      streak(c, { x: w * 0.36, y }, { x: w * 0.63, y: y - L * 0.025 }, 1.5, b, opacity * glowPower)
      streak(
        c,
        { x: w * 0.63, y: y - L * 0.025 },
        { x: w * 0.46, y: y - L * 0.05 },
        1.2,
        '#ffffff',
        opacity * glowPower,
      )
    }
    c.restore()
  }
  c.translate(0, -L)
  polygon(
    c,
    metal,
    [-h * 0.024, 0, -h * 0.018, -h * 0.205, h * 0.018, -h * 0.205, h * 0.024, 0],
    opacity,
  )
  for (let i = 1; i <= 7; i++)
    streak(
      c,
      { x: -h * 0.02, y: -h * i * 0.025 },
      { x: h * 0.02, y: -h * (i * 0.025 + 0.013) },
      h * 0.006,
      b,
      opacity,
    )
  for (const side of [-1, 1]) {
    c.save()
    c.scale(side, 1)
    polygon(
      c,
      a,
      [
        0,
        g * 0.27,
        g * 0.44,
        g * 0.08,
        g * 0.85,
        g * 0.05,
        g * 1.1,
        -g * 0.51,
        g * 0.46,
        -g * 0.21,
        0,
        -g * 0.26,
      ],
      opacity,
    )
    polygon(
      c,
      '#713215',
      [0, g * 0.12, g * 0.73, -g * 0.02, g * 0.97, -g * 0.31, g * 0.52, -g * 0.12, 0, -g * 0.17],
      opacity,
    )
    for (let i = 0; i < 3; i++) {
      const d = 1 - i * 0.19
      polygon(
        c,
        i === 0 ? '#fffde2' : b,
        [
          0,
          0,
          g * (d - 0.18),
          -g * (0.12 + i * 0.068),
          g * d,
          -g * (0.49 + i * 0.075),
          g * (d - 0.24),
          -g * 0.24,
        ],
        opacity,
      )
    }
    polygon(c, b, [0, g * 0.54, g * 0.36, g * 0.06, g * 0.21, -g * 0.04], opacity)
    c.restore()
  }
  for (const [y, r] of [
    [0, g * 0.36],
    [-h * 0.218, h * 0.052],
  ]) {
    polygon(c, b, [0, y - r, r * 0.75, y, 0, y + r, -r * 0.75, y], opacity)
    polygon(c, '#b8520d', [0, y - r * 0.78, r * 0.58, y, 0, y + r * 0.78, -r * 0.58, y], opacity)
    star(c, { x: 0, y }, r * 0.65, '#ffffff', opacity)
    glow(c, { x: 0, y }, r * 0.98, a, opacity * glowPower * (0.4 + 0.17 * Math.cos(t * 0.008)))
  }
  c.restore()
}

function shatter(
  l: Surfaces,
  p: P,
  center: XY,
  age: number,
  r: number,
  fade: number,
  limit: number,
) {
  if (age < 0 || fade <= 0 || !r) return 0
  const a = String(p.primary),
    b = String(p.secondary),
    rand = rng(+p.seed)
  const c = l.ground,
    f = l.particles
  c.save()
  f.save()
  c.translate(center.x, center.y)
  c.scale(1, 0.39)
  if (p.cracks)
    for (let i = 0; i < 14; i++) {
      let point = { x: 0, y: 0 }
      const base = (i * tau) / 14
      for (let k = 1; k <= 5; k++) {
        const angle = base + rand() * 0.29
        const reach = r * (k + rand()) * 0.17 * unit((age + 15) / 220)
        const next = { x: reach * Math.cos(angle), y: reach * Math.sin(angle) }
        streak(c, point, next, 7 - k, '#34190f', fade)
        streak(c, point, next, (7 - k) * 0.44, k < 4 ? b : a, fade)
        if (k === 3)
          streak(
            c,
            next,
            {
              x: next.x + Math.cos(angle + 0.65) * r * 0.22,
              y: next.y + Math.sin(angle + 0.65) * r * 0.22,
            },
            1.8,
            a,
            fade,
          )
        point = next
      }
    }
  let count = 0
  for (let i = 0; i < +p.rocks && count < limit; i++) {
    const t = age / (390 + rand() * 520)
    const angle = rand() * tau,
      dist = r * (0.4 + rand() * 0.74),
      size = r * (0.013 + rand() * 0.043),
      lift = r * (0.11 + rand() * 0.57)
    if (t >= 1) continue
    const x = center.x + Math.cos(angle) * dist * t,
      y = center.y + Math.sin(angle) * dist * t * 0.38 - 4 * t * (1 - t) * lift
    f.save()
    f.translate(x, y)
    f.rotate(angle + t * 6)
    f.scale(size, size)
    polygon(f, '#463533', [-1, 0, -0.35, -0.94, 0.91, -0.65, 1, 0.54, -0.32, 1], fade * (1 - t * t))
    polygon(f, '#b78d66', [-1, 0, -0.35, -0.94, 0.91, -0.65, 0.15, 0], fade * (1 - t * t))
    streak(f, { x: -1, y: 0 }, { x: -0.35, y: -0.94 }, 0.19, b, fade)
    f.restore()
    count++
  }
  c.restore()
  f.restore()
  return count
}
function sparks(c: Ink, p: P, v: XY, age: number, r: number, limit: number, alpha: number) {
  if (age < 0 || age >= 600 || r <= 0) return 0
  const rand = rng(+p.seed + 55)
  c.save()
  c.globalCompositeOperation = 'lighter'
  let count = 0
  for (let i = 0; i < +p.sparks && count < limit; i++) {
    const theta = rand() * tau,
      t = age / (210 + 390 * rand()),
      d = r * (0.23 + rand() * 0.92)
    if (t >= 1) continue
    const at = (u: number) => ({
      x: v.x + d * Math.cos(theta) * u,
      y: v.y + d * (Math.sin(theta) * u + 0.6 * u * u - 0.34 * u),
    })
    streak(
      c,
      at(Math.max(0, t - 0.14)),
      at(t + 0.025),
      0.8 + rand() * 2,
      i % 3 ? String(p.secondary) : String(p.primary),
      alpha * (1 - t),
    )
    count++
  }
  c.restore()
  return count
}
function justice(
  l: Surfaces,
  p: P,
  rows: Row[],
  time: number,
  hero: Bounds,
  foes: Bounds[],
  pose: WeaponPose,
  limit: number,
) {
  if (!foes.length || time <= 0 || time >= rows[5].end) return 0
  const plan = justicePlan(hero, foes, rows, p),
    { x, y, radius, aspect, hit } = plan
  const age = time - hit,
    alpha = 1 - smooth(during(time, rows[5])),
    n = (k: string) => Number(p[k])
  const h = hero.height,
    a = String(p.primary),
    b = String(p.secondary),
    light = (alpha * n('glow')) / 100
  const c = l.projectile,
    f = l.particles,
    g = l.ground
  const form = smooth((time - rows[0].end * 0.35) / (rows[1].end - rows[0].end * 0.35))
  const lift = during(time, rows[0]),
    swing = during(time, rows[2])
  const charge = light * lift * (1 - swing)
  glow(c, pose.sword, h * 0.36, a, charge * 0.84)
  streak(c, pose.swordGrip, pose.sword, h * 0.029, b, charge)
  if (time >= rows[2].start && time < rows[3].start + 240) {
    const foot = { x: hero.x + hero.width * 0.5 + h * 0.48, y: hero.y + h * 0.97 }
    const strike = time - rows[3].start
    const path = (u: number) => ({
      x: hero.x + hero.width * 0.5 + h * (0.48 * u + 0.34 * Math.sin(Math.PI * u)),
      y: foot.y - h * 0.92 * (1 - u * u),
    })
    ribbon(c, path, unit(swing - 0.87), swing, h * 0.093, light * (1 - unit(strike / 230)), a, b)
    if (strike >= 0) {
      glow(c, foot, h * 0.32, a, (light * (1 - strike / 240) * n('flashPower')) / 100)
      ring(
        g,
        foot.x,
        foot.y,
        (h * 0.39 * strike) / 240,
        (h * 0.1 * strike) / 240,
        b,
        2,
        light * (1 - strike / 240),
      )
    }
  }
  const contexts = [...new Set([c, g, l.behind, l.impact, f])]
  for (const ctx of contexts) {
    ctx.save()
    const left = hero.x + hero.width * 0.5 + h * 0.45
    const w = ctx.canvas.width / ctx.getTransform().a
    ctx.beginPath()
    ctx.rect(left, 0, Math.max(0, w - left), ctx.canvas.height / ctx.getTransform().d)
    ctx.clip()
  }
  seal(g, plan, time, form, light * (0.67 + 0.14 * Math.cos(time / 130)), a, b)
  const fall = during(time, rows[3]),
    tipY = y - (y + (h * n('altitude')) / 100) * (1 - fall ** (1 + n('gravity') / 85))
  const keep = n('stayMs')
  const dissolve = smooth((age - keep) / (rows[5].end - hit - keep))
  // A perspectiva encurta a projeção vertical. A guarda deve caber na arena.
  const length = (Math.min(h * 0.98, (y - 10) / 3.08) * n('bladeLength')) / 100
  const tip = { x, y: tipY }
  const force = n('force') / 100,
    blast = (n('blastSize') / 100) * h * 1.37
  let count = 0
  const rand = rng(n('seed'))
  if (time >= rows[3].start) {
    const tail = n('trail') * 0.01 * length * (1 - unit(age / 400))
    l.behind.globalCompositeOperation = 'lighter'
    if (tail > 0)
      for (let i = 0; i < 11; i++) {
        const xx = x + length * (rand() - 0.5) * 0.29
        const top = tipY - tail * (0.45 + rand()) - length * 0.32
        const grad = l.behind.createLinearGradient(xx, top, xx, tipY)
        grad.addColorStop(0, a + '00')
        grad.addColorStop(0.85, a)
        grad.addColorStop(1, b + '00')
        l.behind.globalAlpha = light * 0.24
        l.behind.fillStyle = grad
        l.behind.fillRect(xx, top, 1 + rand() * 5, tipY - top)
      }
    glow(l.behind, plan, blast * 1.3, a, light * 0.39 * fall * (1 - unit(age / 1250)))
    celestial(
      c,
      p,
      tip,
      length,
      time,
      alpha * (1 - dissolve * 0.65) * (1 - 0.18 * unit(age / 980)),
      dissolve,
    )
  }
  const before = time < rows[3].start
  for (let i = 0; i < n('particles') && count < limit * 0.42 && form > 0; i++) {
    const k = rand(),
      theta = rand() * tau,
      drift = (time / 1100 + k) % 1
    const halo = before || i % 3 === 0
    const px = halo
      ? x + Math.cos(theta) * radius * (0.75 + 0.22 * k)
      : x + Math.sin(theta) * length * (0.11 + 0.21 * drift)
    const py = halo
      ? y + Math.sin(theta) * radius * aspect * 0.92 - drift * h * 0.52
      : tipY - length * (age < 0 ? drift : 0.15 + 0.87 * drift) * (1 - 0.75 * dissolve)
    star(
      f,
      { x: px, y: py },
      1.5 + rand() * 5,
      i % 3 ? a : b,
      light * form * Math.sin(drift * Math.PI),
    )
    count++
  }
  if (age >= 0) {
    const pulse = 1 - unit(age / 390),
      scale = force * light
    const u = during(time, rows[4]),
      r = radius * u
    const flash = ((scale * n('flashPower')) / 100) * pulse
    const z = l.impact
    z.globalCompositeOperation = 'lighter'
    glow(z, plan, blast, a, flash)
    glow(z, plan, blast * 0.43, b, flash)
    if (pulse > 0)
      for (let i = 0; i < 21; i++) {
        const theta = (i * tau) / 21,
          dist = blast * (0.53 + rand() * 0.68) * (0.5 + 0.5 * pulse)
        const v = { x: x + dist * Math.cos(theta), y: y + dist * 0.72 * Math.sin(theta) }
        polygon(z, i % 2 ? a : b, [x - 7, y - 3, v.x, v.y, x + 7, y + 3], flash * 0.65)
      }
    count += shatter(l, p, plan, age, blast * 0.89, alpha, limit - count)
    count += sparks(f, p, plan, age, blast, limit - count, scale)
    if (age < 1220)
      for (let i = 0; i < n('dust') && count < limit; i++) {
        const angle = rand() * tau,
          t = unit(age / 1220),
          rad = blast * (0.18 + 0.91 * Math.sqrt(t)) * (0.6 + 0.5 * rand())
        glow(
          g,
          { x: x + Math.cos(angle) * rad, y: y + Math.sin(angle) * rad * aspect - t * h * 0.22 },
          blast * (0.07 + 0.19 * rand()),
          '#bb8645',
          alpha * force * (1 - t) * 0.35,
        )
        count++
      }
    for (let i = 0; i < 3; i++) {
      const q = r * (1 - i * 0.055)
      ring(g, x, y, q, q * aspect, a, 16, scale * 0.22 * (1 - u ** 6))
      ring(g, x, y, q, q * aspect, i ? b : '#ffffff', i ? 1.6 : 3, scale * (1 - u ** 6))
    }
    for (const [i, at] of plan.times.entries()) {
      const v = foes[i],
        power = 1 - unit((time - at) / 300)
      if (time < at || !power) continue
      const pt = { x: v.x + v.width * 0.5, y: v.y + v.height }
      glow(z, pt, h * 0.39, b, (power * scale * 0.58 * n('flashPower')) / 100)
      star(z, pt, h * 0.24 * power, b, power * scale)
    }
  }
  for (const ctx of contexts) ctx.restore()
  return count
}
export type Ongoing = { hit?: number; ending?: number }
export function renderPower(
  l: Surfaces,
  p: P,
  rows: Row[],
  t: number,
  hero: Bounds,
  pose: WeaponPose,
  limit: number,
  state: Ongoing = {},
) {
  if (t <= 0) return 0
  const guard = p.physical === 'postura_defensiva',
    max = p.physical === 'ativacao_da_furia'
  const age = t - rows[3].start,
    block = t - (state.hit ?? -Infinity),
    pulse = 0.8 + 0.2 * (+p.pulse / 100) * Math.sin(t / 149)
  const activation = unit(t / rows[3].start),
    fade = 1 - smooth((t - (state.ending ?? Infinity)) / +p.fadeMs)
  if (fade <= 0) return 0
  const h = hero.height,
    x = pose.body.x,
    y = hero.y + h * 0.965,
    c = l.projectile,
    g = l.ground,
    z = l.behind,
    f = l.particles
  const a = String(p.primary),
    b = String(p.secondary)
  const strength = (fade * activation * +p.glow) / 100,
    light = (strength * pulse * +p.strength) / 100
  const radius = h * (guard ? 0.36 : max ? 0.55 : 0.41)
  const contact = guard && block >= 0 && block < 450
  const pt = contact ? mix(pose.swordGrip, pose.sword, 0.66) : { x, y }
  const shock = contact ? block : age,
    force = +p.force / 100
  for (const ctx of [c, z, g, f]) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
  }
  ring(g, x, y, radius, radius * 0.26, a, 3, light)
  glow(z, pose.body, radius * 1.36, a, light * 0.52)
  streak(c, pose.swordGrip, pose.sword, h * 0.046, a, light * 0.62)
  streak(c, pose.swordGrip, pose.sword, h * 0.011, b, light)
  glow(c, pose.sword, h * 0.135, b, light)
  if (guard && p.emblem) {
    const w = h * 0.16
    c.save()
    c.translate(x + h * 0.28, y - h * 0.48)
    c.scale(w, w)
    for (const k of [-1, 1]) {
      const v = [
        { x: 0, y: -1 },
        { x: 0.8 * k, y: -0.69 },
        { x: 0.69 * k, y: 0.23 },
        { x: 0, y: 1 },
      ]
      for (let j = 1; j < v.length; j++) streak(c, v[j - 1], v[j], 0.083, b, light)
    }
    star(c, { x: 0, y: 0 }, 0.59, b, light)
    c.restore()
  }
  if (max) {
    for (let i = 0; i < 15; i++) {
      const phi = t * 0.002 + (i * tau) / 15,
        d = Math.sin(phi) * radius * 0.84
      const height = h * (0.77 + 0.42 * Math.sin(t / 175 + i * 7) ** 2)
      const path = (u: number) => ({
        x: x + d * (1 - 0.44 * u) + h * 0.065 * Math.sin(6 * u + phi * 3) * u,
        y: y - height * u,
      })
      ribbon(z, path, 0, 1, h * 0.093, light * 0.63, a, b)
      if (i % 3 === 0)
        ribbon(
          Math.cos(phi) > 0 ? z : c,
          (u) => ({ x: x + Math.sin(phi + u * 1.8) * radius, y: y - h * u * 0.81 }),
          0,
          1,
          h * 0.019,
          light * 0.74,
          a,
          b,
        )
      if (i < 3 && p.arcs) {
        let prev = path(0.3)
        for (let k = 1; k <= 6; k++) {
          const next = path(0.3 + k * 0.085)
          next.x += Math.sin(t * 0.021 + i + k * 46) * h * 0.048
          streak(z, prev, next, 1.3, b, light * 0.76)
          prev = next
        }
      }
    }
  }
  let count = 0
  if (shock >= 0 && shock < 540) {
    const u = shock / 540,
      r = h * (contact ? 0.39 : max ? 1.03 : 0.64) * Math.sqrt(u)
    glow(
      c,
      contact ? pt : pose.body,
      h * 0.54,
      a,
      (strength * force * (1 - u) ** 3 * +p.flashPower) / 100,
    )
    ring(contact ? c : g, pt.x, pt.y, r, contact ? r : r * 0.32, b, 2.8, strength * force * (1 - u))
    count = sparks(f, p, pt, shock, h * force, limit, strength)
  }
  const rand = rng(+p.seed)
  for (let i = 0; i < +p.particles && count < limit; i++) {
    const k = (rand() + t / (890 + 520 * rand())) % 1
    const at = {
      x: x + (rand() - 0.5) * radius * 1.84 + Math.sin(i + k * 7) * h * 0.056,
      y: y - k * h * (max ? 1.27 : 0.92),
    }
    star(f, at, h * (0.01 + 0.03 * rand()), i % 2 ? a : b, light * Math.sin(k * Math.PI))
    count++
  }
  for (const ctx of [f, g, z, c]) ctx.restore()
  return count
}
export function renderWarrior(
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
  sample: (ms: number) => WeaponPose,
  ongoing: Ongoing = {},
) {
  if (p.physical === 'espada_da_justica') return justice(l, p, rows, time, hero, foes, pose, limit)
  if (persistent(p.physical)) return renderPower(l, p, rows, time, hero, pose, limit, ongoing)
  let count = renderMelee(l, p, rows, time, hero, foes, target, state, pose, limit, sample)
  if (p.physical === 'golpe_devastador' && target && time < rows[6].end) {
    const age = time - rows[4].start
    const at = { x: target.x + target.width * 0.41, y: target.y + target.height }
    l.ground.save()
    l.particles.save()
    for (const ctx of [l.ground, l.particles])
      for (const b of foes)
        if (b !== target) {
          ctx.beginPath()
          ctx.rect(
            -20,
            -20,
            ctx.canvas.width / ctx.getTransform().a + 40,
            ctx.canvas.height / ctx.getTransform().d + 40,
          )
          ctx.rect(b.x, b.y, b.width, b.height)
          ctx.clip('evenodd')
        }
    count += shatter(
      l,
      p,
      at,
      age,
      hero.height * 0.84 * (+p.force / 130),
      1 - smooth(age / +p.fadeMs),
      limit - count,
    )
    l.ground.restore()
    l.particles.restore()
  }
  return count
}


export const config={
  "id": "guerreiro:corte_duplo",
  "name": "Corte Duplo",
  "technique": {
    "id": "guerreiro:corte_duplo",
    "name": "Corte Duplo",
    "mode": "basic",
    "index": 1,
    "level": 5,
    "cost": 14,
    "hits": 2,
    "description": "Dois cortes rápidos.",
    "effect": "",
    "icon": "/reference/skill-art/guerreiro/corte_duplo.png",
    "role": "guerreiro",
    "category": "Habilidades ofensivas",
    "filters": [
      "Habilidades ofensivas"
    ],
    "action": "skill",
    "element": "Físico",
    "target": "single",
    "physical": "corte_duplo"
  },
  "parameters": {
    "advance": true,
    "reachM": 100,
    "reachF": 100,
    "approachSpeed": 100,
    "readyMs": 160,
    "pauseMs": 85,
    "opacity": 100,
    "windMs": 195,
    "swingSpeed": 100,
    "recoverMs": 235,
    "returnSpeed": 100,
    "fadeMs": 500,
    "cutAngle": 48,
    "secondAngle": -48,
    "arcSize": 115,
    "arcWidth": 7,
    "trail": 95,
    "primary": "#82bfff",
    "secondary": "#e1faff",
    "glow": 92,
    "flashPower": 66,
    "force": 71,
    "wave": 68,
    "shake": 1,
    "recoil": true,
    "sparks": 28,
    "particles": 16,
    "dust": 8,
    "seed": 731,
    "limit": 640,
    "resolution": "1",
    "sound": false,
    "volume": 42,
    "releaseSound": "flecha_voo",
    "hitSound": "pedra_impacto",
    "advanceMs": 310,
    "swingMs": 170,
    "contactMs": 125,
    "returnMs": 350,
    "physical": "corte_duplo",
    "target": "single",
    "shakeTime": 155,
    "sealEnabled": false,
    "duration": 1.8
  },
  "quality": "Alta",
  "version": 1,
  "status": "Aprovado",
  "created": "2027-01-02T11:09:01.141Z",
  "updated": "2027-01-02T11:09:17.916Z",
  "source": "94cd9f5e247f5ffa0ab56578c831f6dc9b599047",
  "presentation": {
    "contract": "VFX-I.04",
    "authority": "combat-engine",
    "visualContactsDealDamage": false,
    "cues": [
      {
        "at": 835,
        "channel": "direct",
        "ordinal": 0
      },
      {
        "at": 1090,
        "channel": "direct",
        "ordinal": 1
      }
    ]
  },
  "championId": "guerreiro",
  "skillId": "guerreiro:corte_duplo",
  "category": "Habilidades ofensivas",
  "skillType": "Normal",
  "targetType": "single",
  "gameSkillId": "guerreiro:corte_duplo",
  "mode": "direct",
  "module": "tribo:guerreiro:corte_duplo:1",
  "events": [
    {
      "phase": "Preparação",
      "start": 0,
      "end": 160
    },
    {
      "phase": "Avanço",
      "start": 160,
      "end": 470
    },
    {
      "phase": "Arma",
      "start": 470,
      "end": 665
    },
    {
      "phase": "Execução",
      "start": 665,
      "end": 835
    },
    {
      "phase": "Impacto",
      "start": 835,
      "end": 920
    },
    {
      "phase": "Execução",
      "start": 920,
      "end": 1090
    },
    {
      "phase": "Impacto",
      "start": 1090,
      "end": 1215
    },
    {
      "phase": "Recuperação",
      "start": 1215,
      "end": 1450
    },
    {
      "phase": "Retorno",
      "start": 1450,
      "end": 1800
    }
  ],
  "casting": [
    {
      "phase": "Preparação",
      "start": 0,
      "end": 160
    },
    {
      "phase": "Avanço",
      "start": 160,
      "end": 470
    },
    {
      "phase": "Arma",
      "start": 470,
      "end": 665
    },
    {
      "phase": "Execução",
      "start": 665,
      "end": 835
    },
    {
      "phase": "Impacto",
      "start": 835,
      "end": 920
    },
    {
      "phase": "Execução",
      "start": 920,
      "end": 1090
    },
    {
      "phase": "Impacto",
      "start": 1090,
      "end": 1215
    },
    {
      "phase": "Recuperação",
      "start": 1215,
      "end": 1450
    },
    {
      "phase": "Retorno",
      "start": 1450,
      "end": 1800
    }
  ],
  "scope": "local",
  "schema": 3
} as const
export function createEffect(layers:Surfaces){
  const p:P={...config.parameters},rows=warriorTimeline(p)
  function clear(){for(const ctx of Object.values(layers)){
    ctx.save();ctx.resetTransform();ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore()
  }}
  let ongoing:Ongoing={}
  const playback=contactPlayback(rows)
  return {playback,clear(){playback.reset();ongoing={};clear()},command(action:'activate'|'hit'|'deactivate',time:number){
   if(action==='activate')ongoing={}
   if(action==='hit'&&p.physical==='postura_defensiva')ongoing.hit=time
   if(action==='deactivate')ongoing.ending=time
  },events:(from:number,to:number,state:CombatState={})=>permitted(p,state)?rows.filter(r=>r.start>from&&r.start<=to).map(r=>({phase:r.phase,at:r.start})):[],
  render(time:number,hero:Bounds,enemies:Bounds[],selected=enemies.slice(0,1),state:CombatState={},anchors?:(box:Bounds,time:number)=>WeaponPose){
    clear()
    const target=selected[0],box=approach(hero,target,enemies,p,rows,time,state)
    const grip={x:box.x+.7*box.width,y:box.y+.5*box.height}
    const pose=anchors?.(box,time)??{body:grip,swordGrip:grip,sword:{x:box.x+box.width,y:box.y+.2*box.height},leftHand:grip}
    const count=renderWarrior(layers,p,rows,time,box,enemies,target,state,pose,Number(p.limit),ms=>anchors?.(approach(hero,target,enemies,p,rows,ms,state),ms)??pose,ongoing)
    const at=contactTimes(rows).filter(v=>v<=time).pop()
    const live=persistent(p.physical)
    const block=ongoing.hit!==undefined?time-ongoing.hit:Infinity
    const elapsed=live&&block>=0&&block<340?block:(live||target)&&permitted(p,state)&&at!==undefined&&time<rows[rows.length-1].end?time-at:Infinity
    const k=Number(p.shake)*Math.max(0,1-elapsed/Number(p.shakeTime))
    const offset=k?{x:k*Math.sin(elapsed*.135),y:k*Math.cos(elapsed*.18)}:{x:0,y:0}
    const arrivals=p.physical==='espada_da_justica'&&enemies.length?justicePlan(hero,enemies,rows,p).times:[]
    const reactions=arrivals.map(at=>p.recoil&&time>=at&&time-at<360?time-at:null)
    const outline=live?unit(time/rows[3].start)*Number(p.strength)/100*(1-smooth((time-(ongoing.ending??Infinity))/Number(p.fadeMs))):0
    return {count,box,offset,reactions,arrivals,outline,blockMs:block>=0&&block<340?block:null,reactionMs:!arrivals.length&&p.recoil&&elapsed<360?elapsed:null}
  }}
}
