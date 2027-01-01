// Tempo absoluto em ms e coordenadas em pixels CSS. Cada disparo tem seu próprio voo.
export const shots = [
  'attack',
  'tiro_preciso',
  'tiro_duplo',
  'flecha_venenosa',
  'flecha_flamejante',
  'flecha_congelante',
  'chuva_flechas',
  'tiro_perfurante',
  'disparo_fatal',
  'chuva_mortal',
  'ativacao_da_furia',
] as const
export function shotId(shot: Shot) {
  if (shot === 'ativacao_da_furia') return 'arqueiro:special@activation'
  return shot === 'chuva_mortal' ? 'arqueiro:special' : 'arqueiro:' + shot
}
export const shotStage = (shot: Shot) => (shots.indexOf(shot) < 5 ? '08.1' : '08.2')

export type Shot = (typeof shots)[number]
export const isShot = (v: unknown): v is Shot => shots.some((k) => v === k)
export const elemental = (v: unknown) =>
  v === 'flecha_venenosa' || v === 'flecha_flamejante' || v === 'flecha_congelante'
type P = Record<string, string | number | boolean>
type Point = { x: number; y: number }
type Box = Point & { width: number; height: number }
type BowPose = { arrow: Point; bow: Point; rightHand: Point }
type Ink = CanvasRenderingContext2D
type Layers = { ground?: Ink; silhouette?: HTMLCanvasElement | null } & Record<
  'projectile' | 'impact' | 'particles' | 'behind',
  Ink
>
const unit = (v: number) => Math.max(0, Math.min(1, v))
const tau = 2 * Math.PI
const { sin, cos } = Math
const random = (i: number) => {
  const v = sin(i * 715.2 + 29) * 31975
  return v - Math.floor(v)
}
export function shotsAt(p: P) {
  const travel = (+p.travelMs * 100) / +(p.flightSpeed ?? 100)
  const offsets =
    p.shot === 'chuva_flechas'
      ? [0, +p.interval, 2 * +p.interval]
      : p.shot === 'tiro_duplo'
        ? [0, +p.interval]
        : [0]
  return offsets.map((offset, index) => {
    const launch = +p.readyMs + +(p.drawMs ?? 0) + offset
    return {
      index,
      launch,
      prepare: index ? Math.max(+p.readyMs + 32, launch - Math.min(240, +p.interval * 0.76)) : 0,
      hit: launch + travel + (p.shot === 'chuva_mortal' ? +p.riseMs : 0),
    }
  })
}
export function shotSchedule(p: P) {
  const list = shotsAt(p),
    last = list[list.length - 1]
  const starts = [
    { phase: 'Preparação', start: 0 } as const,
    ...list
      .flatMap((s) => [
        { phase: 'Execução' as const, start: s.launch },
        { phase: 'Impacto' as const, start: s.hit },
      ])
      .sort((a, b) => a.start - b.start),
    { phase: 'Dissipação' as const, start: last.hit + +p.impactMs - +p.fadeMs },
    { phase: 'Recuperação' as const, start: last.hit + +p.impactMs },
  ]
  if (p.flameSpeed) {
    const fade = last.hit + +p.impactMs
    return [
      ...starts.slice(0, 3),
      { phase: 'Dissipação' as const, start: fade },
      { phase: 'Recuperação' as const, start: fade + +p.fadeMs },
    ].map((r, i, a) => ({ ...r, end: a[i + 1]?.start ?? r.start + +p.recoverMs }))
  }
  if (p.shot === 'chuva_mortal') {
    const rest = starts.splice(3)
    return [
      starts[0],
      { phase: 'Conjuração' as const, start: p.shotAngle ? +p.readyMs : last.launch * 0.34 },
      starts[1],
      { phase: 'Queda' as const, start: last.launch + +p.riseMs },
      starts[2],
      { phase: 'Residual' as const, start: last.hit + +p.rainMs },
      ...rest.map((r) => ({ ...r, start: r.start + +p.rainMs })),
    ].map((r, i, rows) => ({ ...r, end: rows[i + 1]?.start ?? r.start + +p.recoverMs }))
  }
  return starts.map((r, i) => ({ ...r, end: starts[i + 1]?.start ?? r.start + +p.recoverMs }))
}
export function shotLabel(phase: string, index: number) {
  return phase === 'Execução'
    ? 'Disparo ' + index
    : phase === 'Impacto'
      ? 'Impacto ' + index
      : phase
}
// A ponta não pode recuar para dentro da empunhadura durante a tração.
function raisedLength(p: P, bolt: boolean) {
  return Math.max((bolt ? 56 : 76) * +p.shaft * 0.01 * +p.arrowSize * 0.01, bolt ? 44 : 67)
}
export function launchPoint(p: P, hero: Box, pose?: BowPose, female = false, crossbow = false) {
  const h = hero.height
  if (p.shotAngle && pose) {
    const a = Math.atan2(pose.arrow.y - pose.rightHand.y, pose.arrow.x - pose.rightHand.x)
    const len = (raisedLength(p, crossbow) * h) / 158
    return { x: pose.rightHand.x + len * cos(a), y: pose.rightHand.y + len * sin(a) }
  }
  const anchor = pose?.arrow ?? {
    x: hero.x + hero.width / 2 + h * (crossbow ? 0.46 : female ? 0.418 : 0.44),
    y: hero.y + h * (crossbow ? 0.32 : 0.31),
  }
  return {
    x: anchor.x + (h * +(p.launchX ?? 0)) / 100,
    y: anchor.y + (h * +(p.launchY ?? 0)) / 100,
  }
}
export function shotPath(p: P, start: Point, foe: Box, index: number, _formation?: Box[]) {
  const height = foe.height
  const end = {
    x: foe.x + 0.5 * foe.width,
    y:
      foe.y +
      height *
        (p.shot === 'tiro_duplo'
          ? index
            ? 0.56
            : 0.39
          : p.shot === 'chuva_flechas'
            ? [0.4, 0.57, 0.47][index]
            : 0.47),
  }
  const dx = end.x - start.x,
    dy = end.y - start.y
  // Os arquivos antigos usam "auto". A formação só limita a área do impacto.
  if (p.trajectory !== 'arc') {
    const angle = Math.atan2(dy, dx)
    return (u: number) => {
      const q = unit(u)
      return { x: start.x + q * dx, y: start.y + q * dy, angle }
    }
  }
  const curve = -0.122 + (p.shot === 'tiro_duplo' ? (index ? 0.044 : -0.044) : 0)
  const bend = Math.tan((+p.incline * Math.PI) / 180) * dx
  return (u: number) => {
    const q = unit(u)
    const y = start.y + dy * q + q * (1 - q) * (4 * curve * dx + bend * (1 - q))
    const slope = dy + 4 * curve * dx * (1 - 2 * q) + bend * (1 - q) * (1 - 3 * q)
    return { x: start.x + q * dx, y, angle: Math.atan2(slope, dx) }
  }
}
function glow(c: Ink, v: Point, r: number, color: string, strength: number) {
  if (!(strength > 0 && r > 0)) return
  c.save()
  c.globalAlpha *= unit(strength)
  const g = c.createRadialGradient(v.x, v.y, 0, v.x, v.y, r)
  g.addColorStop(0, color)
  g.addColorStop(0.36, color + '71')
  g.addColorStop(1, color + '00')
  c.fillStyle = g
  c.fillRect(v.x - r, v.y - r, 2 * r, 2 * r)
  c.restore()
}
function line(c: Ink, x: number, y: number, b: number, d: number, color: string, width: number) {
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(b, d)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}
function polygon(c: Ink, fill: string | CanvasGradient, points: number[][], outline = '') {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.closePath()
  c.fillStyle = fill
  c.fill()
  if (outline) {
    c.lineWidth = 1.35
    c.strokeStyle = outline
    c.stroke()
  }
}
function palette(p: P, index: number) {
  const swap = index === 1
  return {
    main: String(swap ? p.secondary : p.primary),
    light: String(swap ? p.primary : p.secondary),
  }
}
// A silhueta de madeira, o encaixe e as penas são pintados por último, sobre a luz.
export function paintArrow(
  c: Ink,
  p: P,
  v: Point & { angle: number },
  h: number,
  index: number,
  bolt: boolean,
  energy: number,
  t: number,
) {
  const { main, light } = palette(p, index)
  const plain = p.shot === 'attack',
    edge = '#201824'
  const scale = ((h / 158) * +p.arrowSize) / 100
  const L = ((bolt ? 56 : 76) * +p.shaft) / 100
  const broad = p.tip === 'broad',
    barbed = p.tip === 'barbed'
  const w = broad ? 8.6 : barbed ? 8.5 : 6.4,
    d = broad ? 20 : barbed ? 22 : 17
  c.save()
  c.translate(v.x, v.y)
  c.rotate(v.angle)
  c.scale(scale, p.shotAngle && t < +p.readyMs + +p.drawMs + +p.riseMs ? scale * 0.66 : scale)
  c.lineJoin = 'round'
  const a = unit((energy * +p.glow) / 100)
  if (plain) glow(c, { x: -d * 0.5, y: 0 }, 14, light, a * 0.8)
  if (!plain) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    glow(c, { x: -d * 0.7, y: 0 }, 28 + 4 * sin(t * 0.029), main, a * 0.86)
    c.globalAlpha *= a * 0.46
    polygon(c, main, [
      [2, 0],
      [-d - 5, -w - 3],
      [-d + 1, -4],
      [-L, 0],
      [-d + 1, 4],
      [-d - 5, w + 3],
    ])
    c.restore()
  }
  const wood = c.createLinearGradient(0, -2.2, 0, 2.2)
  wood.addColorStop(0, '#ffe1a2')
  wood.addColorStop(0.37, plain ? '#d7994f' : light)
  wood.addColorStop(1, plain ? '#704325' : main)
  polygon(
    c,
    wood,
    [
      [-L, -1.8],
      [-10, -2.1],
      [-10, 2.1],
      [-L, 1.8],
    ],
    edge,
  )
  line(c, -L, -0.65, -10, -0.65, plain ? '#ffdfa0' : '#fffbe3', 0.85)
  for (const s of [-1, 1]) {
    polygon(
      c,
      s > 0 ? main : light,
      [
        [-L + 2, s * 1],
        [-L - 4, s * 7],
        [-L + 10, s * 6.5],
        [-L + 20, s],
      ],
      edge,
    )
    for (let i = 0; i < 3; i++)
      line(c, -L + 4 + i * 4, s * 1.5, -L + i * 4, s * 5.6, '#473446a1', 0.72)
  }
  for (const off of [0, 3, 6])
    line(c, -d - 1 - off, -2.3, -d - 1 - off, 2.3, off === 3 ? light : '#634335', 1.65)
  const cut = barbed ? 0.54 : broad ? 0.74 : 0.82
  const metal = c.createLinearGradient(0, -w, 0, w)
  metal.addColorStop(0, plain ? '#829cb1' : main)
  metal.addColorStop(0.44, '#ffffff')
  metal.addColorStop(0.55, plain ? '#a6bdd0' : light)
  metal.addColorStop(1, plain ? '#445870' : main)
  polygon(
    c,
    metal,
    [
      [0, 0],
      [-d, -w],
      [-d * cut, 0],
      [-d, w],
    ],
    edge,
  )
  polygon(c, plain ? '#647182' : main, [
    [-1, 0],
    [-d + 2, w - 1],
    [-d * cut, 0],
  ])
  line(c, -d * cut, 0, -1, 0, '#ffffff', 1.3)
  if (!plain) {
    c.globalAlpha *= a
    line(c, -d + 1, -w + 1, 0, 0, light, 1.5)
    line(c, -d + 1, w - 1, 0, 0, main, 1.45)
  }
  c.restore()
}
type Budget = { left: number }
function flame(
  c: Ink,
  x: number,
  y: number,
  size: number,
  phase: number,
  main: string,
  light: string,
) {
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  const k = sin(phase) * 0.55
  c.fillStyle = main
  c.beginPath()
  c.moveTo(-0.36, 0)
  c.bezierCurveTo(-0.85, -0.43, 0.1, -0.77, k, -1.75)
  c.bezierCurveTo(0.18, -1.21, 0.77, -0.54, 0.32, 0)
  c.quadraticCurveTo(0, 0.32, -0.36, 0)
  c.fill()
  polygon(c, light, [
    [-0.23, 0.04],
    [k * 0.39, -1.02],
    [0.17, -0.1],
    [0, 0.15],
  ])
  c.restore()
}
function plume(
  c: Ink,
  p: P,
  v: Point,
  scale: number,
  t: number,
  power: number,
  b: Budget,
  travel = false,
) {
  const fire = p.shot === 'flecha_flamejante'
  const { main, light } = palette(p, 0)
  const intensity = +(fire ? p.flames : p.poison) / 100
  const density = +(fire ? p.smoke : p.mist) / 100
  c.save()
  c.translate(v.x, v.y)
  if (travel) {
    c.rotate(-Math.PI / 2)
    c.translate(0, -scale * 0.32)
  }
  for (let i = 0; i < 7 && b.left > 0; i++) {
    const age = (random(i + +p.seed) + t * 0.0015) % 1,
      x = (random(i + 56) - 0.5) * scale
    if (density > 0) {
      glow(
        c,
        { x, y: -age * scale * 0.95 },
        scale * (0.35 + 0.49 * age),
        fire ? '#846b69' : main,
        density * power * 0.38 * sin(Math.PI * age),
      )
      b.left--
    }
    if (fire && b.left > 0 && intensity > 0) {
      c.save()
      c.globalAlpha *= unit(power * 0.84)
      flame(
        c,
        x * 0.8,
        -age * scale * 0.35,
        scale * (0.16 + 0.31 * sin(age * Math.PI)) * intensity,
        t * 0.021 + i,
        main,
        light,
      )
      c.restore()
      b.left--
    }
  }
  c.restore()
}
function motes(c: Ink, p: P, v: Point, r: number, t: number, power: number, b: Budget) {
  const fire = p.shot === 'flecha_flamejante'
  const n = fire ? +p.embers : +p.particles
  const { main, light } = palette(p, 0)
  for (let j = 0; j < n && b.left > 0; j++, b.left--) {
    const i = j + +p.seed,
      u = (random(i) + t * 0.0012) % 1
    const x = v.x + (random(50 + i) - 0.5) * r + sin(7 * u + i) * r * 0.1,
      y = v.y - u * r
    c.save()
    c.globalAlpha *= unit(power * sin(Math.PI * u))
    glow(c, { x, y }, r * 0.095, main, 0.68)
    line(c, x, y, x + r * 0.015, y - r * 0.04, j % 3 ? light : main, r * 0.024)
    c.restore()
  }
}
// A duração do estado é determinada exclusivamente pelo hospedeiro.
export function renderCondition(l: Layers, p: P, foe: Box, t: number, limit: number) {
  if (!elemental(p.shot) || !foe || t < 0) return 0
  if (p.shot === 'flecha_congelante') return frost(l, p, foe, t, limit)
  const fire = p.shot === 'flecha_flamejante',
    h = foe.height
  const power = +(fire ? p.flames : p.poison) / 100
  const v = { x: foe.x + foe.width / 2, y: foe.y + h * 0.86 }
  const budget = { left: limit }
  glow(l.behind, { x: v.x, y: v.y - 0.29 * h }, h * 0.6, String(p.primary), power * 0.4)
  plume(l.projectile, p, v, h * 0.54, t, power * 0.74, budget)
  motes(l.particles, p, v, h * 0.84, t, power * 0.84, budget)
  return limit - budget.left
}
function enchant(
  c: Ink,
  p: P,
  v: Point & { angle: number },
  r: number,
  t: number,
  level: number,
  b: Budget,
) {
  const { main, light } = palette(p, 0)
  const poison = p.shot === 'flecha_venenosa',
    fire = p.shot === 'flecha_flamejante'
  const power = ((level * +p.glow) / 100) * (poison ? +p.poison / 100 : fire ? +p.flames / 100 : 1)
  c.save()
  c.translate(v.x, v.y)
  c.rotate(v.angle)
  c.globalCompositeOperation = 'lighter'
  glow(c, { x: -r * 0.2, y: 0 }, r, main, power * (0.77 + 0.17 * sin(t * 0.031)))
  if (fire || poison) plume(c, p, { x: -r * 0.33, y: 0 }, r, t, level, b, true)
  for (const sign of [-1, 1]) {
    c.globalAlpha = unit(power * 0.87)
    c.strokeStyle = light
    c.lineWidth = r * 0.039
    c.beginPath()
    for (let i = 0; i <= 22; i++) {
      const u = i / 22
      c.lineTo(
        -r * (u * 2.4 + 0.08),
        sign * r * (0.16 + 0.13 * sin(t * 0.024 + u * 11)) * sin(u * Math.PI),
      )
    }
    c.stroke()
  }
  c.restore()
  if (fire || poison || p.shot === 'tiro_preciso')
    motes(c, p, { x: v.x - r * 0.45, y: v.y + r * 0.39 }, r * 1.12, t, power, b)
}
function trail(
  c: Ink,
  p: P,
  path: ReturnType<typeof shotPath>,
  u: number,
  h: number,
  index: number,
  t: number,
  b: Budget,
) {
  const { main, light } = palette(p, index)
  const basic = p.shot === 'attack',
    fire = p.shot === 'flecha_flamejante',
    toxic = p.shot === 'flecha_venenosa'
  const length = Math.min(u, +p.trail / 100)
  const alpha = +p.glow / 100
  if (length <= 0) return
  const w = (+p.trailWidth * h) / 158
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.lineCap = 'round'
  for (let j = 36; j > 0; j--) {
    const q = j / 36,
      k = 1 - q * 0.97
    const v = path(u - q * length),
      a = path(u - ((j - 1) * length) / 36)
    c.globalAlpha = unit(k * (basic ? 0.26 + alpha * 0.31 : 0.83 * alpha))
    line(c, v.x, v.y, a.x, a.y, main, Math.max(0.1, (0.18 + k) * w * 1.8))
    line(c, v.x, v.y, a.x, a.y, light, Math.max(0.1, k * w * 0.38))
    if (!basic) {
      glow(c, v, w * 2.8, main, 0.33 * alpha)
      for (const sign of [-1, 1]) {
        const offset = (k: number) =>
          sign * w * (0.35 + sin(t * 0.014 + 7 * k) * 0.27 + sin(t * 0.007 + 18 * k) * 0.14)
        line(c, v.x, v.y + offset(q), a.x, a.y + offset((j - 1) / 36), light, w * 0.16)
      }
      if ((fire || toxic) && j % 3 === 0 && b.left > 0) {
        const x = v.x,
          y = v.y + sin(j * 7 + t * 0.018) * w * 0.84
        glow(c, { x, y }, w * 2.1, fire ? '#aa7450' : main, +(fire ? p.smoke : p.mist) * 0.007)
        if (fire && +p.flames > 0) {
          c.save()
          c.translate(x, y)
          c.rotate(a.angle - Math.PI / 2)
          flame(
            c,
            0,
            0,
            (w * (0.6 + random(j) * 1.3) * +p.flames) / 100,
            t * 0.008 + j,
            main,
            light,
          )
          c.restore()
        }
        b.left--
      }
    }
  }
  for (let j = 0; j < (fire ? +p.embers : +p.particles) && b.left > 0; j++, b.left--) {
    const i = j + +p.seed,
      q = (random(i) + t * 0.002) % 1
    const v = path(u - length * q),
      x = v.x,
      y = v.y + (random(i + 57) - 0.5) * w * (basic ? 1 : 6) * sin(q * 3.14)
    c.globalAlpha = (1 - q) * (basic ? 0.35 : 0.88)
    line(c, x, y, x - h * 0.042, y + sin(i) * h * 0.01, j % 2 ? light : main, h * 0.009)
  }
  c.restore()
}
function impact(l: Layers, p: P, hit: Point, h: number, index: number, elapsed: number, b: Budget) {
  const fire = p.shot === 'flecha_flamejante',
    poison = p.shot === 'flecha_venenosa'
  const c = l.impact,
    { main, light } = palette(p, index)
  const u = unit(elapsed / +p.impactMs),
    basic = p.shot === 'attack'
  const k = unit((+p.impactMs - elapsed) / +p.fadeMs)
  const force = +p.force / 100,
    r = (h * +p.burst) / 100
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.globalAlpha = k
  glow(c, hit, r * 0.98, main, force * (1 - u) ** 2 * +p.flashPower * 0.01)
  glow(c, hit, r * 0.41, light, force * (1 - u) ** 3 * +p.flashPower * 0.017)
  if (!basic && p.waves) {
    c.save()
    c.globalAlpha *= unit(force * (1 - u) ** 2)
    c.strokeStyle = light
    c.lineWidth = h * 0.019
    c.beginPath()
    c.arc(hit.x, hit.y, r * (0.12 + 0.68 * Math.sqrt(u)), 0, tau)
    c.stroke()
    c.restore()
  }
  if (poison || fire) {
    plume(c, p, { x: hit.x, y: hit.y + r * 0.32 }, r, elapsed, force * k, b)
    if (fire) motes(c, p, hit, r, elapsed, k * force, b)
  }
  for (let j = 0; j < +p.particles && b.left > 0; j++, b.left--) {
    const i = +p.seed + j + index * 43,
      a = tau * random(i),
      speed = 0.28 + random(i + 42) * 0.62
    const d = (0.1 + Math.sqrt(u) * 0.92) * r * speed
    const x = hit.x + cos(a) * d,
      y = hit.y + sin(a) * d + u * u * r * 0.23
    c.globalAlpha = unit(force * k * (1 - u * 0.64))
    line(
      c,
      x,
      y,
      x - cos(a) * r * 0.14 * (1 - u),
      y - sin(a) * r * 0.14 * (1 - u),
      j % 3 ? main : light,
      h * 0.017,
    )
    if (!basic) glow(c, { x, y }, h * 0.056, main, 0.68)
  }
  c.restore()
}
export function renderShots(
  l: Layers,
  p: P,
  t: number,
  hero: Box,
  target: Box,
  limit: number,
  weapon: string,
  female: boolean,
  sample?: (ms: number) => BowPose | undefined,
  formation: Box[] = [],
) {
  if (t <= 0) return 0
  if (p.shot === 'ativacao_da_furia') return archerAura(l, p, hero, t, limit, false, sample?.(t))
  if (p.shot === 'chuva_mortal')
    return mortal(l, p, t, hero, formation, limit, weapon, female, sample)
  if (!target) return 0
  const h = hero.height,
    bolt = weapon.includes('besta-')
  const budget = { left: limit }
  for (const shot of shotsAt(p)) {
    const { prepare, launch, hit, index } = shot
    if (t < prepare || t >= hit + +p.impactMs) continue
    const anchor = sample?.(launch - 0.001)
    const start = launchPoint(p, hero, anchor, female, bolt)
    const path = shotPath(p, start, target, index)
    if (t >= hit) {
      const point = path(1)
      // A explosão fica restrita à vizinhança do alvo.
      let reach = target.height
      for (const other of formation) {
        if (other === target) continue
        const gap = Math.hypot(
          Math.max(0, Math.abs(point.x - other.x - other.width / 2) - other.width * 0.42),
          Math.max(0, Math.abs(point.y - other.y - other.height / 2) - other.height * 0.44),
        )
        reach = Math.min(reach, Math.max(target.height * 0.48, (gap * 100) / +p.burst))
      }
      impact(l, p, point, reach, index, t - hit, budget)
      accent(l, p, point, reach, index, t - hit, budget)
      continue
    }
    const body = unit((t - prepare) / (launch - prepare))
    if (t < launch && body < 0.38) continue
    const u = unit((t - launch) / (hit - launch))
    const level = unit((body - 0.38) / 0.62)
    const v = path(u)
    if (t < launch) {
      const hand = sample?.(t)
      if (hand && anchor) {
        v.x += hand.rightHand.x - anchor.rightHand.x
        v.y += hand.rightHand.y - anchor.rightHand.y
      }
      v.angle *= level
    } else {
      // O rastro parte do terço traseiro da haste e só cresce depois de deixar a arma.
      const tail =
        (((((((bolt ? 56 : 76) * +p.shaft) / 100) * h) / 158) * +p.arrowSize) / 100) * 0.82
      const end = path(1)
      const delay = tail / Math.max(1, Math.hypot(end.x - start.x, end.y - start.y))
      trail(l.projectile, p, path, u - delay, h, index, t, budget)
      if (u > delay && p.shot !== 'attack' && +p.trail > 0) {
        const stem = path(u - delay)
        const { main } = palette(p, index)
        glow(l.projectile, stem, h * 0.13, main, (0.32 * +p.glow) / 100)
      }
    }
    if (p.shot === 'disparo_fatal') mark(l, p, path(1), target.height, body, t)
    if (
      p.shot === 'tiro_perfurante' ||
      p.shot === 'flecha_congelante' ||
      p.shot === 'chuva_flechas'
    )
      shaftLight(l.projectile, p, v, h, level, index, t)
    if (p.shot !== 'attack') enchant(l.projectile, p, v, h * 0.205, t, level, budget)
    paintArrow(l.projectile, p, v, h, index, bolt, level, t)
  }
  return limit - budget.left
}

// Facetas translúcidas com duas faces e uma aresta especular.
function shard(
  c: Ink,
  x: number,
  y: number,
  r: number,
  angle: number,
  main: string,
  light: string,
) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  polygon(
    c,
    main,
    [
      [0, -r],
      [r * 0.24, -r * 0.25],
      [0, r * 0.18],
      [-r * 0.21, -r * 0.19],
    ],
    light,
  )
  polygon(c, light, [
    [0, -r],
    [-r * 0.21, -r * 0.19],
    [0, 0],
  ])
  line(c, 0, -r, 0, 0, '#ffffff', 0.8)
  c.restore()
}

function frost(l: Layers, p: P, foe: Box, t: number, limit: number) {
  const h = foe.height,
    x = foe.x + foe.width / 2,
    y = foe.y + 0.91 * h
  const k = unit(+p.frost / 100),
    { main, light } = palette(p, 0)
  const c = l.projectile
  glow(l.behind, { x, y: y - 0.34 * h }, h * 0.63, main, k * 0.46)
  c.save()
  c.globalAlpha = k * 0.75
  for (let i = -3; i <= 3; i++)
    shard(
      c,
      x + i * 0.089 * h,
      y - Math.abs(i) * 0.018 * h,
      h * (0.14 + random(i + 7) * 0.22) * (0.85 + 0.15 * sin(t * 0.005 + i)),
      i * 0.19,
      main,
      light,
    )
  const n = Math.min(limit, +p.particles)
  for (let i = 0; i < n; i++) {
    const q = (random(i + +p.seed) + t * 0.0007) % 1
    c.globalAlpha = k * sin(q * Math.PI)
    const px = x + h * 0.38 * sin(i * 2.4 + q),
      py = y - q * h * 0.94
    line(c, px - h * 0.023, py, px + h * 0.023, py, light, 1.3)
    line(c, px, py - h * 0.03, px, py + h * 0.03, light, 1.3)
  }
  c.restore()
  return n
}

function mark(l: Layers, p: P, v: Point, h: number, level: number, t: number) {
  const c = l.projectile,
    { main, light } = palette(p, 0)
  c.save()
  c.translate(v.x, v.y)
  c.globalAlpha = unit((level * +p.sight) / 100)
  const r = h * (0.52 - level * 0.28)
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2)
    c.beginPath()
    c.arc(0, 0, r, t * 0.003 + 0.16, t * 0.003 + 1.14)
    c.strokeStyle = main
    c.lineWidth = 2.2
    c.stroke()
    polygon(
      c,
      light,
      [
        [r * 0.66, 0],
        [r * 1.33, -r * 0.12],
        [r * 1.12, 0],
        [r * 1.33, r * 0.12],
      ],
      main,
    )
  }
  c.restore()
}

function shaftLight(
  c: Ink,
  p: P,
  v: Point & { angle: number },
  h: number,
  k: number,
  index: number,
  t: number,
) {
  const { main, light } = palette(p, index)
  c.save()
  c.translate(v.x, v.y)
  c.rotate(v.angle)
  c.globalAlpha = unit((k * +p.glow) / 100) * 0.77
  if (p.shot === 'tiro_perfurante') {
    for (let i = 0; i < +p.rings; i++) {
      const u = ((i + t * 0.004) % +p.rings) / +p.rings
      const r = h * (0.03 + u * 0.13)
      c.beginPath()
      c.ellipse(-u * h * 0.69, 0, r * 0.32, r, 0, 0, tau)
      c.strokeStyle = i % 2 ? light : main
      c.lineWidth = 1.7
      c.stroke()
    }
  } else if (p.shot === 'flecha_congelante') {
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        shard(
          c,
          -h * (0.14 + i * 0.092),
          s * h * 0.027,
          h * (0.14 - i * 0.026),
          -Math.PI / 2 - s * 0.61,
          main,
          light,
        )
  } else {
    for (const s of [-1, 1])
      for (let j = 0; j <= index; j++) {
        const x = -h * (0.15 + j * 0.115)
        polygon(
          c,
          light,
          [
            [x, 0],
            [x - h * 0.14, s * h * 0.115],
            [x - h * 0.066, s * h * 0.014],
          ],
          main,
        )
      }
  }
  c.restore()
}

function accent(l: Layers, p: P, v: Point, h: number, index: number, t: number, b: Budget) {
  const c = l.impact,
    u = unit(t / +p.impactMs),
    { main, light } = palette(p, index)
  const r = (h * +p.burst) / 100
  c.save()
  c.translate(v.x, v.y)
  c.globalAlpha = unit(((1 - u) * +p.force) / 100)
  if (p.shot === 'flecha_congelante') {
    for (let i = 0; i < 12 && b.left > 0; i++, b.left--) {
      const a = (tau * (i + random(i) * 0.5)) / 12,
        d = r * Math.sqrt(u) * 0.83
      shard(
        c,
        cos(a) * d,
        sin(a) * d,
        (r * (0.2 + random(i) * 0.25) * +p.frost) / 100,
        a + Math.PI / 2,
        main,
        light,
      )
    }
  } else if (p.shot === 'disparo_fatal' || p.shot === 'tiro_perfurante') {
    const fatal = p.shot === 'disparo_fatal'
    for (const a of fatal ? [0.88, -0.88] : [0]) {
      c.save()
      c.rotate(a)
      const length = r * (0.36 + Math.sqrt(u) * 0.93)
      polygon(c, main, [
        [-length, 0],
        [0, -r * 0.085],
        [length, 0],
        [0, r * 0.085],
      ])
      line(c, -length * 0.78, 0, length * 0.78, 0, light, 2.7)
      c.restore()
    }
    if (!fatal)
      for (let i = 0; i < +p.rings; i++) {
        const size = (r * (0.11 + 0.45 * u)) / (1 + i * 0.19)
        c.beginPath()
        c.ellipse((r * (u - 0.23) * i) / +p.rings, 0, size * 0.33, size, 0, 0, tau)
        c.strokeStyle = i % 2 ? main : light
        c.stroke()
      }
  } else if (p.shot === 'chuva_flechas') {
    c.rotate((tau * index) / 3 + u)
    for (let i = 0; i < 3; i++) {
      c.rotate(tau / 3)
      const d = r * (0.22 + u * 0.53)
      polygon(
        c,
        light,
        [
          [d, 0],
          [d - r * 0.24, -r * 0.09],
          [d - r * 0.19, 0],
          [d - r * 0.24, r * 0.09],
        ],
        main,
      )
    }
  }
  c.restore()
}

// Campo de energia em resolução reduzida. O ruído é contínuo no tempo,
// inclusive ao navegar pela linha do tempo ou trocar a habilidade ativa.
const noiseValues = Float32Array.from({ length: 4096 }, (_, i) => random(i) * 2 - 1)
function flow(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y),
    a = x - i,
    b = y - j
  const u = a * a * (3 - 2 * a),
    v = b * b * (3 - 2 * b)
  const off = (j & 63) << 6,
    next = (off + 64) & 4095,
    l = i & 63,
    r = (i + 1) & 63
  return (
    (1 - v) * (noiseValues[off + l] * (1 - u) + noiseValues[off + r] * u) +
    v * (noiseValues[next + l] * (1 - u) + noiseValues[next + r] * u)
  )
}
function createField(width: number) {
  const height = Math.floor(width * 1.32)
  const canvas =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(width, height)
      : document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')!
  return { canvas, ctx, buffer: ctx.createImageData(width, height) }
}
const energyFields = new WeakMap<Ink, ReturnType<typeof createField>>()
export function energyLevel(p: P, t: number, active: boolean, ending?: number) {
  const charge = unit(t / +p.readyMs),
    fall = +p.readyMs + +p.travelMs + +p.impactMs
  if (t <= 0 || (!active && t >= fall + +p.fadeMs + +p.recoverMs)) return 0
  const fade = ending !== undefined ? ending : active || p.sustain ? 0 : t - fall
  return (1 - (1 - charge) ** 3) * (1 - unit(fade / +p.fadeMs))
}
export function renderEnergyAura(
  l: Layers,
  p: P,
  hero: Box,
  t: number,
  limit: number,
  active: boolean,
  ending?: number,
) {
  const q = energyLevel(p, t, active, ending)
  const power = q * +p.auraPower * 0.01
  if (!power || !p.opacity) return 0
  const h = hero.height,
    x = hero.x + hero.width * 0.5,
    y = hero.y + h * 0.995
  const c = l.behind,
    small = limit < 200,
    w = small ? 78 : 130
  let field = energyFields.get(c)
  if (!field || field.canvas.width !== w) {
    field = createField(w)
    energyFields.set(c, field)
  }
  const { canvas, ctx, buffer } = field,
    H = canvas.height
  const time = t * 0.00001 * +p.flameSpeed,
    swirl = +p.turbulence * 0.01
  const pulse = sin(t * 0.001 * tau * +p.pulseHz)
  const blast = sin(Math.PI * unit((t - +p.readyMs) / +p.travelMs))
  const expand = (0.55 + 0.45 * q) * (1 + 0.09 * blast + 0.022 * pulse)
  const W = h * 1.24 * expand * +p.auraWidth * 0.01,
    A = h * 1.25 * expand * +p.auraHeight * 0.01
  const alpha = unit(power * (0.94 + 0.06 * pulse) * +p.opacity * 0.01),
    brightness = +p.glow * 0.01
  const colors = [p.rim, p.edge, p.secondary, p.primary].map((s) =>
    [1, 3, 5].map((i) => parseInt(String(s).slice(i, i + 2), 16)),
  )
  const seed = +p.seed % 509
  for (let j = 0; j < H; j++) {
    const v = 1 - j / H,
      z = v * 4.4 - time * 2.85
    // Cabeça, ombros, cintura e pernas formam o volume básico.
    const shape =
      0.206 +
      0.079 * Math.exp(-((v - 0.52) ** 2) * 92) -
      0.104 * unit((v - 0.58) / 0.17) -
      0.17 * unit((v - 0.7) / 0.3) -
      0.079 * unit((0.29 - v) / 0.29)
    const drift = flow(seed + v * 3, time * 1.45) * swirl * (0.018 + 0.07 * v)
    for (let i = 0; i < w; i++) {
      const u = i / w - 0.5 - drift
      const curl = flow(seed + u * 7, z)
      const detail = flow(seed + u * 15 + curl * 1.86, z * 2.1 + time * 0.42 + curl * 0.91)
      const flame = flow(seed + u * 28 + detail * 1.6, z * 3.35 + curl + detail * 0.67)
      const d =
        shape -
        Math.abs(u) +
        swirl * (0.135 + 0.13 * v) * (curl * 0.57 + detail * 0.54 + flame * 0.25)
      const off = (j * w + i) * 4
      const opacity =
        unit((d + 0.031) * 36) *
        unit(v * 14) *
        unit((1 - v) * 9) *
        unit((0.5 - Math.abs(i / w - 0.5)) * 17)
      if (!opacity) {
        buffer.data[off + 3] = 0
        continue
      }
      const level = Math.min(3, Math.max(0, (d + 0.012) * 36))
      const index = Math.min(2, Math.floor(level)),
        a = colors[index],
        b = colors[index + 1]
      for (let channel = 0; channel < 3; channel++)
        buffer.data[off + channel] =
          (a[channel] + (b[channel] - a[channel]) * (level - index)) *
          (0.71 + 0.31 * brightness + 0.1 * detail)
      buffer.data[off + 3] = 255 * opacity * (1 - 0.67 * unit((d - 0.046) * 7))
    }
  }
  ctx.putImageData(buffer, 0, 0)
  c.save()
  c.globalAlpha *= alpha
  glow(c, { x, y: y - A * 0.45 }, W * 0.59, String(p.primary), 0.6 * brightness)
  c.drawImage(canvas, x - W / 2, y - A, W, A)
  // Realce dos contornos da pose em uso, sem ler pixels do personagem.
  const sprite = l.silhouette
  if (sprite && sprite.width && sprite.style.opacity !== '0') {
    const size = (parseFloat(sprite.style.width) * w) / W,
      vertical = (parseFloat(sprite.style.height) * H) / A
    ctx.clearRect(0, 0, w, H)
    ctx.drawImage(sprite, (w - size) / 2, H - ((h / 2) * H) / A - vertical * 0.5, size, vertical)
    ctx.globalCompositeOperation = 'source-in'
    ctx.fillStyle = String(p.secondary)
    ctx.fillRect(0, 0, w, H)
    ctx.globalCompositeOperation = 'source-over'
    c.globalAlpha *= unit(0.77 * brightness)
    c.globalCompositeOperation = 'lighter'
    for (const s of [-1, 1]) c.drawImage(canvas, x - W / 2 + s * h * 0.013, y - A - h * 0.01, W, A)
  }
  c.restore()
  const front = l.particles
  front.save()
  front.globalAlpha *= alpha
  glow(front, { x, y: y - h * 0.46 }, h * 0.64, String(p.edge), blast * +p.flashPower * 0.005)
  glow(front, { x, y: y - h * 0.085 }, W * 0.27, String(p.secondary), 0.38 * brightness)
  const n = Math.max(0, Math.min(limit, +p.particles))
  for (let i = 0; i < n; i++) {
    const k = seed + 19 * i,
      life = (random(k) + time * (0.45 + 0.46 * random(k + 1))) % 1
    const side = i % 2 ? 1 : -1
    const px = x + W * (side * (0.13 + 0.29 * random(k + 2)) + 0.055 * swirl * sin(9 * life + k))
    const py = y - life * A,
      sz = h * (0.003 + 0.007 * random(k + 3)) * sin(life * Math.PI)
    const color = String(i % 3 ? p.rim : p.secondary)
    glow(front, { x: px, y: py }, sz * 4.5, color, 0.77 * brightness)
    line(front, px, py, px + sz * sin(i + time), py - sz * 2.1, i % 3 ? String(p.edge) : color, sz)
  }
  // Filamentos em pulsos defasados.
  front.lineJoin = 'round'
  for (let i = 0; i < 4 && +p.electric; i++) {
    const tick = time * 5.2 + i * 1.28,
      phase = tick % 1,
      k = seed + Math.floor(tick) * 27 + 43 * i
    if (random(k) < 0.42) continue
    front.save()
    front.globalAlpha *= unit(sin(phase * Math.PI) * +p.electric * 0.015)
    const px = x + (i % 2 ? 1 : -1) * W * (0.12 + 0.105 * random(k + 1)),
      py = y - A * (0.035 + random(k + 2) * 0.56)
    front.beginPath()
    for (let j = 0; j < 13; j++)
      front.lineTo(
        px + W * (0.049 * sin(j * 0.44 + k) + 0.05 * (random(k + 3 + j) - 0.5)),
        py - A * (j * 0.016 + phase * 0.045),
      )
    front.strokeStyle = String(p.secondary)
    front.lineWidth = h * 0.018
    front.stroke()
    front.strokeStyle = String(p.edge)
    front.lineWidth = h * 0.007
    front.stroke()
    front.restore()
  }
  front.restore()
  return n
}

// O tempo da aura contínua é controlado pelo hospedeiro, sem consumo de orbe.
export function archerAura(
  l: Layers,
  p: P,
  hero: Box,
  t: number,
  limit: number,
  active: boolean,
  pose?: BowPose,
  ending?: number,
) {
  if (p.flameSpeed) return renderEnergyAura(l, p, hero, t, limit, active, ending)
  const charge = +p.readyMs,
    release = charge + +p.travelMs,
    end = release + +p.impactMs
  if (t < 0 || (!active && t >= end + (p.sustain ? +p.recoverMs : 0))) return 0
  const h = hero.height,
    x = hero.x + hero.width / 2,
    y = hero.y + h * 0.94
  const { main, light } = palette(p, 0),
    k = +p.auraPower / 100
  const q = active ? 1 : unit(t / charge) * (p.sustain ? 1 : unit((end - t) / +p.fadeMs))
  const a = (t * 0.002 * +p.orbit) / 100
  const c = l.behind
  const radius = h * (0.17 + q * 0.33)
  glow(c, { x, y: y - h * 0.43 }, h * 0.72, main, (q * k * 0.38 * +p.glow) / 100)
  glow(
    l.projectile,
    pose?.bow ?? { x: x + h * 0.27, y: y - h * 0.55 },
    h * 0.22,
    light,
    (q * k * 0.63 * +p.glow) / 100,
  )
  c.save()
  c.translate(x, y)
  c.globalAlpha = unit(q * k * 0.83)
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    for (let j = 0; j < 6; j++) {
      const z = (j + 1) / 6,
        top = -h * (0.32 + 0.86 * z + 0.055 * sin(a * 2 + j)) * q
      const span = radius * (1.35 - 0.48 * z + 0.08 * sin(a + j * 0.3))
      const plume = c.createLinearGradient(0, 0, span, top)
      plume.addColorStop(0, main + '00')
      plume.addColorStop(0.47, main + '42')
      plume.addColorStop(0.77, main + 'b0')
      plume.addColorStop(1, light)
      c.fillStyle = plume
      c.beginPath()
      c.moveTo(0, -h * 0.1)
      c.quadraticCurveTo(span * 0.42, top * 0.88, span, top)
      c.quadraticCurveTo(span * 0.81, top * 0.84, span * 0.82, top * 0.75)
      c.quadraticCurveTo(span * 0.38, top * 0.63, 0, -h * 0.1)
      c.fill()
      c.strokeStyle = j % 2 ? main : light
      c.lineWidth = 1.2
      c.beginPath()
      c.moveTo(span * 0.31, top * 0.5)
      c.quadraticCurveTo(span * 0.72, top * 0.89, span, top)
      c.stroke()
      glow(c, { x: span, y: top }, h * 0.12, main, +p.glow / 145)
    }
    c.restore()
  }
  c.scale(1, 0.31)
  for (let j = 0; j < 3; j++) {
    c.beginPath()
    c.arc(0, 0, radius * (1 + j * 0.14), a + j * 2, a + j * 2 + 4.8)
    c.strokeStyle = j % 2 ? main : light
    c.lineWidth = 2.7
    c.stroke()
  }
  c.restore()
  if (!active && t >= charge) {
    const u = unit((t - charge) / +p.travelMs),
      r = (h * +p.burst) / 100
    glow(
      l.projectile,
      { x, y: y - h * 0.46 },
      r,
      light,
      (1 - u) * +p.force * 0.01 * +p.flashPower * 0.01,
    )
    const ctx = l.projectile
    ctx.save()
    ctx.globalAlpha = unit(((1 - u) * +p.force) / 100)
    ctx.beginPath()
    ctx.ellipse(x, y, r * (0.2 + u), r * (0.2 + u) * 0.35, 0, 0, tau)
    ctx.strokeStyle = light
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.restore()
  }
  const count = Math.min(limit, +p.particles)
  for (let i = 0; i < count; i++) {
    const f = (random(i + +p.seed) + t * 0.00072) % 1
    const px = x + radius * cos(i * 2.4 + a + f),
      py = y - f * h * 1.15
    c.save()
    c.globalAlpha = unit(q * k * sin(f * 3.14))
    line(c, px, py, px + h * 0.02, py - h * 0.055, i % 3 ? main : light, 1.9)
    c.restore()
  }
  return count
}

// Os primeiros contatos são obrigatórios e usam as caixas reais de cada alvo.
// As flechas adicionais são cenográficas e nunca produzem outros acertos.
export function mortalPlan(p: P, hero: Box, enemies: Box[]) {
  const [s] = shotsAt(p)
  const n = enemies.length
  if (!n) return
  const left = Math.min(...enemies.map((e) => e.x)),
    right = Math.max(...enemies.map((e) => e.x + e.width))
  const feet = enemies.map((e) => e.y + e.height * 0.92)
  const x = (left + right) / 2,
    y = (Math.min(...feet) + Math.max(...feet)) / 2
  const h = hero.height
  const rx = (Math.max(h * 0.47, (right - left) * 0.53) * +p.coverage) / 100
  const ry = Math.max(h * 0.22, rx * 0.29, (Math.max(...feet) - Math.min(...feet)) * 0.61 + h * 0.1)
  const span = Math.max(
    1,
    ...feet.map(
      (fy, i) => Math.hypot((enemies[i].x + enemies[i].width * 0.5 - x) / rx, (fy - y) / ry) * 1.07,
    ),
  )
  const count = Math.max(2, n, +p.arrows)
  const contacts = Array.from({ length: count }, (_, i) => {
    const slot = i % n,
      foe = enemies[slot]
    const a = random(+p.seed) * tau + 2.399963 * i,
      d = i < n ? 0 : Math.sqrt(0.1 + 0.9 * random(+p.seed * 7 + i)) * 0.89
    const end =
      i < n
        ? { x: foe.x + foe.width * 0.5, y: foe.y + foe.height * 0.62 }
        : {
            x: Math.max(hero.x + hero.width + h * 0.16, x + cos(a) * rx * d),
            y: y + sin(a) * ry * d,
          }
    const hit = s.hit + (+p.rainMs * i) / (count - 1)
    const dx = Math.tan((+p.slant * Math.PI) / 180) * (end.y + h * 0.3)
    const start = { x: Math.max(hero.x + hero.width + h * 0.16, end.x - dx), y: -h * 0.3 }
    return {
      start,
      end,
      hit,
      launch: hit - (s.hit - s.launch - +p.riseMs),
      target: i < n ? slot : -1,
    }
  })
  return { x, y, rx: rx * span, ry: ry * span, contacts }
}
function mortal(
  l: Layers,
  p: P,
  t: number,
  hero: Box,
  enemies: Box[],
  limit: number,
  weapon: string,
  female: boolean,
  sample?: (ms: number) => BowPose | undefined,
) {
  const [s] = shotsAt(p)
  const end = s.hit + +p.rainMs + +p.impactMs
  if (t >= end) return 0
  const plan = mortalPlan(p, hero, enemies)
  if (!plan) return 0
  const { x, y, rx, ry } = plan,
    h = hero.height,
    c = l.ground ?? l.behind
  const { main, light } = palette(p, 0)
  const k = unit((t / s.launch - 0.34) / 0.66),
    out = unit((end - t) / +p.fadeMs)
  const bolt = weapon.includes('besta-'),
    b = { left: limit }
  if (k > 0) {
    c.save()
    c.translate(x, y)
    c.scale(rx, ry)
    c.globalAlpha = unit(out * +p.sealGlow * 0.01)
    c.globalCompositeOperation = 'lighter'
    for (const r of [1, 0.92, 0.69]) {
      c.beginPath()
      c.arc(0, 0, r, -Math.PI / 2, k * tau - Math.PI / 2)
      c.lineWidth = (r === 1 ? 3 : 1.75) / rx
      c.strokeStyle = r === 0.92 ? main : light
      c.stroke()
    }
    c.rotate(t * 0.00023)
    for (let i = 0; i < Math.floor(k * 24); i++) {
      c.rotate(tau / 24)
      polygon(c, i % 3 ? main : light, [
        [0.715, 0],
        [0.87, -0.062],
        [0.81, 0],
        [0.87, 0.062],
      ])
      if (i % 3 === 0) {
        line(c, 0.69, 0, 0, 0.69, main, 1.45 / rx)
        line(c, 0.69, 0, -0.48, 0.48, light, 1 / rx)
      }
    }
    c.restore()
  }
  if (p.shotAngle) {
    const u = unit((t - s.launch) / +p.riseMs),
      held = sample?.(Math.min(t, s.launch))
    const nock = held?.rightHand ?? { x: hero.x + hero.width * 0.5, y: hero.y + h * 0.29 }
    const angle = held
      ? Math.atan2(held.arrow.y - nock.y, held.arrow.x - nock.x)
      : (-+p.shotAngle * tau) / 360
    const length = raisedLength(p, bolt)
    const distance =
      (Math.max(0, nock.y) + h * +p.launchHeight * 0.01) / Math.max(0.55, -sin(angle))
    const path = (q: number) => {
      const d = (length * h) / 158 + q * distance
      return { x: nock.x + d * cos(angle), y: nock.y + d * sin(angle), angle }
    }
    const q = unit(u * (0.78 + 0.004 * +p.flightSpeed))
    if (t >= +p.readyMs * 0.16 && u < 1) {
      const v = path(q)
      if (q) trail(l.projectile, p, path, q, h, 0, t, b)
      enchant(l.projectile, p, v, h * 0.25, t, k, b)
      paintArrow(
        l.projectile,
        { ...p, shaft: (length * 10000) / (bolt ? 56 : 76) / +p.arrowSize },
        v,
        h,
        0,
        bolt,
        k,
        t,
      )
    }
  } else if (t >= s.launch * 0.38 && t < s.launch + +p.riseMs) {
    const anchor = sample?.(s.launch - 0.001)
    const start = launchPoint(p, hero, anchor, female, bolt)
    if (anchor && t < s.launch) {
      const hand = sample?.(t)
      if (hand) {
        start.x += hand.rightHand.x - anchor.rightHand.x
        start.y += hand.rightHand.y - anchor.rightHand.y
      }
    }
    const q = unit((t - s.launch) / +p.riseMs)
    const top = { x: start.x + (x - start.x) * 0.61, y: -h }
    const angle = Math.atan2(top.y - start.y, top.x - start.x)
    const path = (u: number) => ({
      x: start.x + (top.x - start.x) * u,
      y: start.y + (top.y - start.y) * u,
      angle,
    })
    const v = path(q)
    v.angle *= k
    trail(l.projectile, p, path, q - 0.11, h, 0, t, b)
    enchant(l.projectile, p, v, h * 0.25, t, k, b)
    paintArrow(l.projectile, p, v, h, 0, bolt, k, t)
  }
  for (const [i, d] of plan.contacts.entries()) {
    if (t < d.launch || t >= d.hit + +p.impactMs) continue
    if (t >= d.hit) {
      impact(l, p, d.end, h * (d.target >= 0 ? 0.88 : 0.46), i % 2, t - d.hit, b)
      continue
    }
    const q = (t - d.launch) / (d.hit - d.launch),
      u = q * (0.55 + 0.45 * q)
    const dx = d.end.x - d.start.x,
      dy = d.end.y - d.start.y
    const angle = Math.atan2(dy, dx)
    const path = (v: number) => ({ x: d.start.x + dx * v, y: d.start.y + dy * v, angle })
    const size = h * (d.target >= 0 ? 1.16 : 0.76 + random(i) * 0.27)
    trail(l.projectile, p, path, u - (size * 0.32) / Math.hypot(dx, dy), size, i % 2, t, b)
    paintArrow(l.projectile, p, path(u), size, i % 2, bolt, 1, t)
  }
  return limit - b.left
}


export const config={
  "id": "arqueiro:special",
  "name": "Chuva Mortal",
  "technique": {
    "id": "arqueiro:special",
    "role": "arqueiro",
    "action": "special",
    "name": "Chuva Mortal",
    "category": "Fúria",
    "filters": [
      "Fúria",
      "Ataques especiais",
      "Ataques em área"
    ],
    "element": "Físico",
    "target": "all",
    "icon": "/reference/forge-art/furia.png",
    "hits": 1,
    "cost": 0,
    "description": "Consome o orbe cheio e atinge todos os inimigos vivos.",
    "shot": "chuva_mortal",
    "archeryV2": true
  },
  "parameters": {
    "shotAngle": 65,
    "bodyLean": 19,
    "armLift": 100,
    "readyMs": 550,
    "drawMs": 400,
    "launchHeight": 100,
    "flightSpeed": 100,
    "arrows": 30,
    "riseMs": 475,
    "rainMs": 1850,
    "coverage": 115,
    "slant": 9,
    "sealGlow": 82,
    "arrowSize": 112,
    "shaft": 100,
    "tip": "needle",
    "trail": 59,
    "trailWidth": 5,
    "primary": "#ed9425",
    "secondary": "#fff7b3",
    "glow": 92,
    "flashPower": 85,
    "particles": 19,
    "seed": 819,
    "limit": 640,
    "resolution": "1",
    "force": 135,
    "burst": 110,
    "waves": true,
    "recoil": true,
    "shake": 4,
    "travelMs": 796,
    "impactMs": 874,
    "fadeMs": 396,
    "recoverMs": 450,
    "shot": "chuva_mortal",
    "target": "all",
    "sealEnabled": false,
    "shakeTime": 142,
    "duration": 5.395
  },
  "quality": "Alta",
  "version": 2,
  "status": "Aprovado",
  "created": "2026-12-31T14:54:42.124Z",
  "updated": "2026-12-31T14:54:54.733Z",
  "source": "94cd9f5e247f5ffa0ab56578c831f6dc9b599047",
  "championId": "arqueiro",
  "skillId": "arqueiro:special",
  "category": "Fúria",
  "skillType": "Fúria",
  "targetType": "all",
  "gameSkillId": "arqueiro:special",
  "mode": "sky",
  "module": "tribo:arqueiro:chuva_mortal:2",
  "events": [
    {
      "phase": "Preparação",
      "start": 0,
      "end": 550
    },
    {
      "phase": "Conjuração",
      "start": 550,
      "end": 950
    },
    {
      "phase": "Execução",
      "start": 950,
      "end": 1425
    },
    {
      "phase": "Queda",
      "start": 1425,
      "end": 2221
    },
    {
      "phase": "Impacto",
      "start": 2221,
      "end": 4071
    },
    {
      "phase": "Residual",
      "start": 4071,
      "end": 4549
    },
    {
      "phase": "Dissipação",
      "start": 4549,
      "end": 4945
    },
    {
      "phase": "Recuperação",
      "start": 4945,
      "end": 5395
    }
  ],
  "casting": [
    {
      "phase": "Preparação",
      "start": 0,
      "end": 550
    },
    {
      "phase": "Conjuração",
      "start": 550,
      "end": 950
    },
    {
      "phase": "Execução",
      "start": 950,
      "end": 1425
    },
    {
      "phase": "Queda",
      "start": 1425,
      "end": 2221
    },
    {
      "phase": "Impacto",
      "start": 2221,
      "end": 4071
    },
    {
      "phase": "Residual",
      "start": 4071,
      "end": 4549
    },
    {
      "phase": "Dissipação",
      "start": 4549,
      "end": 4945
    },
    {
      "phase": "Recuperação",
      "start": 4945,
      "end": 5395
    }
  ],
  "scope": "local",
  "schema": 3
} as const
export function createEffect(layers:Layers){
 const p:P={...config.parameters},rows=shotSchedule(p),shots=shotsAt(p)
 const states=new Map<number,number>()
 let auraStart:number|undefined,auraEnd:number|undefined
 function erase(){for(const c of [layers.ground,layers.behind,layers.impact,layers.projectile,layers.particles]){if(!c)continue
 c.save();c.resetTransform();c.clearRect(0,0,c.canvas.width,c.canvas.height);c.restore()
 }}
 return {
 clear(){states.clear();auraStart=auraEnd=undefined;erase()},
 aura(active:boolean,now:number){if(p.shot!=="ativacao_da_furia")return
 if(active){auraStart=now;auraEnd=undefined}
 else if(p.flameSpeed)auraEnd??=now
 else auraStart=undefined},
 condition(index:number,active:boolean,now:number){
 if(!active)states.delete(index)
 else if(elemental(p.shot))states.set(index,now)
 },
 events(from:number,to:number){return rows.filter(r=>r.start>from&&r.start<=to).map(r=>({at:r.start,phase:r.phase}))},
 render(ms:number,hero:Box,enemies:Box[],selected=enemies.slice(0,1),state:{weapon?:string;female?:boolean;now?:number}={},sample?:(ms:number)=>BowPose){
 erase()
 const target=selected[0],limit=+p.limit
 let count=renderShots(layers,p,ms,hero,target,limit,state.weapon??'',!!state.female,sample,enemies)
 for(const [index,start] of states)count+=renderCondition(layers,p,enemies[index],(state.now??ms)-start,limit-count)
 const arrivals=p.shot==='chuva_mortal'?mortalPlan(p,hero,enemies)?.contacts:undefined
 const last=rows[rows.length-1].end
 const ending=auraEnd===undefined?undefined:(state.now??ms)-auraEnd
 if(ending!==undefined&&ending>=+p.fadeMs)auraStart=auraEnd=undefined
 if(auraStart!==undefined && (ms<=0||ms>=last))count+=archerAura(layers,p,hero,(state.now??ms)-auraStart,limit-count,true,sample?.(ms),ending)
 const at=arrivals?arrivals.filter(d=>d.target>=0&&ms>=d.hit).pop()?.hit:shots.filter(s=>ms>=s.hit).pop()?.hit
 const age=at!==undefined&&target&&ms<rows[rows.length-1].end?ms-at:Infinity
 const k=+p.shake*Math.max(0,1-age/+p.shakeTime)
 const offset=k?{x:k*Math.sin(age*.135),y:k*Math.cos(age*.18)}:{x:0,y:0}
 const reactions=enemies.map((e,i)=>{
 if(!p.recoil||ms>=last)return null
 if(!arrivals)return e===target&&age<360?age:null
 const hit=arrivals.find(d=>d.target===i)?.hit
 return hit!==undefined&&ms>=hit&&ms-hit<360?ms-hit:null
 })
 return {count,offset,shots,arrivals,reactions}
 }
 }
}
