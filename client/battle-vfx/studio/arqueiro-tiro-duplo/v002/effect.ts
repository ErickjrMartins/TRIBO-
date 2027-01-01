// Tempo absoluto em ms e coordenadas em pixels CSS. Cada disparo tem seu próprio voo.
export const shots = [
  'attack',
  'tiro_preciso',
  'tiro_duplo',
  'flecha_venenosa',
  'flecha_flamejante',
] as const
export type Shot = (typeof shots)[number]
export const isShot = (v: unknown): v is Shot => shots.some((k) => v === k)
export const elemental = (v: unknown) => v === 'flecha_venenosa' || v === 'flecha_flamejante'
type P = Record<string, string | number | boolean>
type Point = { x: number; y: number }
type Box = Point & { width: number; height: number }
type BowPose = { arrow: Point; bow: Point; rightHand: Point }
type Ink = CanvasRenderingContext2D
type Layers = Record<'projectile' | 'impact' | 'particles' | 'behind', Ink>
const unit = (v: number) => Math.max(0, Math.min(1, v))
const tau = 2 * Math.PI
const { sin, cos } = Math
const random = (i: number) => {
  const v = sin(i * 715.2 + 29) * 31975
  return v - Math.floor(v)
}
export function shotsAt(p: P) {
  const travel = (+p.travelMs * 100) / +p.flightSpeed
  return (p.shot === 'tiro_duplo' ? [0, +p.interval] : [0]).map((offset, index) => {
    const launch = +p.readyMs + offset
    return {
      index,
      launch,
      prepare: index ? Math.max(+p.readyMs + 32, launch - Math.min(240, +p.interval * 0.76)) : 0,
      hit: launch + travel,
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
  return starts.map((r, i) => ({ ...r, end: starts[i + 1]?.start ?? r.start + +p.recoverMs }))
}
export function shotLabel(phase: string, index: number) {
  return phase === 'Execução'
    ? 'Disparo ' + index
    : phase === 'Impacto'
      ? 'Impacto ' + index
      : phase
}
export function launchPoint(p: P, hero: Box, pose?: BowPose, female = false, crossbow = false) {
  const h = hero.height
  const anchor = pose?.arrow ?? {
    x: hero.x + hero.width / 2 + h * (crossbow ? 0.46 : female ? 0.418 : 0.44),
    y: hero.y + h * (crossbow ? 0.32 : 0.31),
  }
  return { x: anchor.x + (h * +p.launchX) / 100, y: anchor.y + (h * +p.launchY) / 100 }
}
export function shotPath(p: P, start: Point, foe: Box, index: number, formation: Box[] = []) {
  const height = foe.height
  const end = {
    x: foe.x + 0.5 * foe.width,
    y: foe.y + height * (p.shot === 'tiro_duplo' ? (index ? 0.56 : 0.39) : 0.47),
  }
  const dx = end.x - start.x,
    dy = end.y - start.y
  const curve =
    (p.trajectory === 'arc' ? -0.122 : 0) + (p.shot === 'tiro_duplo' ? (index ? 0.044 : -0.044) : 0)
  const bend = Math.tan((+p.incline * Math.PI) / 180) * dx
  // Desvio suave apenas quando outro corpo bloqueia o caminho.
  // A curva vale zero na origem e na ponta. Sua derivada orienta o projétil.
  const auto = p.trajectory === 'auto'
  const base = (q: number) =>
    start.y +
    dy * (auto ? q * q * (2 - q) : q) +
    4 * curve * dx * q * (1 - q) +
    bend * q * (1 - q) * (1 - q)
  const arch = (q: number) => 16 * q * q * (1 - q) * (1 - q)
  let lift = 0
  if (auto && dx > 0)
    for (const other of formation) {
      if (other === foe) continue
      const q = (other.x + other.width * 0.5 - start.x) / dx
      if (q <= 0.1 || q >= 0.9) continue
      const y = base(q),
        gap = other.height * 0.27
      if (y < other.y - gap || y > other.y + other.height + gap) continue
      lift = Math.max(lift, Math.min((y - other.y + gap) / arch(q), start.y * 0.66))
    }
  return (u: number) => {
    const q = unit(u)
    const y = base(q) - lift * arch(q)
    const slope =
      dy * (auto ? q * (4 - 3 * q) : 1) +
      4 * curve * dx * (1 - 2 * q) +
      bend * (1 - q) * (1 - 3 * q) -
      32 * lift * q * (1 - q) * (1 - 2 * q)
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
  c.scale(scale, scale)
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
  if (elemental(p.shot) || p.shot === 'tiro_preciso')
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
  if (!target || t <= 0) return 0
  const h = hero.height,
    bolt = weapon.includes('besta-')
  const budget = { left: limit }
  for (const shot of shotsAt(p)) {
    const { prepare, launch, hit, index } = shot
    if (t < prepare || t >= hit + +p.impactMs) continue
    const anchor = sample?.(launch - 0.001)
    const start = launchPoint(p, hero, anchor, female, bolt)
    const path = shotPath(p, start, target, index, formation)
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
    if (p.shot !== 'attack') enchant(l.projectile, p, v, h * 0.205, t, level, budget)
    paintArrow(l.projectile, p, v, h, index, bolt, level, t)
  }
  return limit - budget.left
}


export const config={
  "id": "arqueiro:tiro_duplo",
  "name": "Tiro Duplo",
  "technique": {
    "id": "arqueiro:tiro_duplo",
    "name": "Tiro Duplo",
    "mode": "basic",
    "index": 1,
    "level": 5,
    "cost": 14,
    "hits": 2,
    "description": "Dois disparos rápidos.",
    "effect": "",
    "icon": "/reference/skill-art/arqueiro/tiro_duplo.png",
    "role": "arqueiro",
    "category": "Habilidades ofensivas",
    "filters": [
      "Habilidades ofensivas"
    ],
    "action": "skill",
    "element": "Físico",
    "target": "single",
    "shot": "tiro_duplo"
  },
  "parameters": {
    "readyMs": 327,
    "flightSpeed": 217,
    "interval": 646,
    "trajectory": "auto",
    "incline": 0,
    "arrowSize": 65,
    "shaft": 140,
    "tip": "needle",
    "launchX": 2,
    "launchY": -3,
    "trail": 20,
    "trailWidth": 3,
    "primary": "#c5e8ff",
    "secondary": "#ffca52",
    "glow": 92,
    "flashPower": 85,
    "particles": 43,
    "seed": 34163,
    "limit": 640,
    "resolution": "1",
    "force": 109,
    "burst": 80,
    "waves": true,
    "recoil": true,
    "shake": 5,
    "travelMs": 526,
    "impactMs": 361,
    "fadeMs": 175,
    "recoverMs": 225,
    "shot": "tiro_duplo",
    "target": "single",
    "sealEnabled": false,
    "shakeTime": 142,
    "duration": 1.8013963133640551
  },
  "quality": "Alta",
  "version": 2,
  "status": "Aprovado",
  "created": "2026-12-31T10:17:19.810Z",
  "updated": "2026-12-31T10:17:26.181Z",
  "source": "94cd9f5e247f5ffa0ab56578c831f6dc9b599047",
  "championId": "arqueiro",
  "skillId": "arqueiro:tiro_duplo",
  "category": "Habilidades ofensivas",
  "skillType": "Normal",
  "targetType": "single",
  "gameSkillId": "arqueiro:tiro_duplo",
  "mode": "direct",
  "module": "tribo:arqueiro:tiro_duplo:1",
  "events": [
    {
      "phase": "Preparação",
      "start": 0,
      "end": 327
    },
    {
      "phase": "Execução",
      "start": 327,
      "end": 569.3963133640552
    },
    {
      "phase": "Impacto",
      "start": 569.3963133640552,
      "end": 973
    },
    {
      "phase": "Execução",
      "start": 973,
      "end": 1215.3963133640552
    },
    {
      "phase": "Impacto",
      "start": 1215.3963133640552,
      "end": 1401.3963133640552
    },
    {
      "phase": "Dissipação",
      "start": 1401.3963133640552,
      "end": 1576.3963133640552
    },
    {
      "phase": "Recuperação",
      "start": 1576.3963133640552,
      "end": 1801.3963133640552
    }
  ],
  "casting": [
    {
      "phase": "Preparação",
      "start": 0,
      "end": 327
    },
    {
      "phase": "Execução",
      "start": 327,
      "end": 569.3963133640552
    },
    {
      "phase": "Impacto",
      "start": 569.3963133640552,
      "end": 973
    },
    {
      "phase": "Execução",
      "start": 973,
      "end": 1215.3963133640552
    },
    {
      "phase": "Impacto",
      "start": 1215.3963133640552,
      "end": 1401.3963133640552
    },
    {
      "phase": "Dissipação",
      "start": 1401.3963133640552,
      "end": 1576.3963133640552
    },
    {
      "phase": "Recuperação",
      "start": 1576.3963133640552,
      "end": 1801.3963133640552
    }
  ],
  "scope": "local",
  "schema": 3
} as const
export function createEffect(layers:Layers){
 const p:P={...config.parameters},rows=shotSchedule(p),shots=shotsAt(p)
 const states=new Map<number,number>()
 function erase(){for(const c of [layers.behind,layers.impact,layers.projectile,layers.particles]){
 c.save();c.resetTransform();c.clearRect(0,0,c.canvas.width,c.canvas.height);c.restore()
 }}
 return {
 clear(){states.clear();erase()},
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
 const at=shots.filter(s=>ms>=s.hit).pop()?.hit
 const age=at!==undefined&&target&&ms<rows[rows.length-1].end?ms-at:Infinity
 const k=+p.shake*Math.max(0,1-age/+p.shakeTime)
 const offset=k?{x:k*Math.sin(age*.135),y:k*Math.cos(age*.18)}:{x:0,y:0}
 return {count,offset,shots,reactions:enemies.map(e=>p.recoil&&e===target&&age<360?age:null)}
 }
 }
}
