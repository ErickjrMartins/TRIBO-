// A área é visual. O hospedeiro decide os alvos vivos e o dano antes da reprodução.
type P = Record<string, string | boolean | number>
type XY = { x: number; y: number }
type Box = XY & { width: number; height: number }
type Row = { start: number; end: number }
type Ink = CanvasRenderingContext2D
type Layers = Record<'ground' | 'behind' | 'impact' | 'projectile' | 'particles', Ink>
const tau = Math.PI * 2
const clamp = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v))
const phase = (ms: number, r: Row) => clamp((ms - r.start) / (r.end - r.start))
const perspective = 0.54
const { cos, sin } = Math
export function spinSchedule(p: P) {
  let end = 0
  function part<T extends string>(phase: T, ms: number) {
    const start = end
    end += ms
    return { phase, start, end }
  }
  return [
    part('Avanço', (+p.advanceMs * 100) / +p.approachSpeed),
    part('Preparação', +p.readyMs),
    part('Execução', (+p.swingMs * 100) / +p.swingSpeed),
    part('Dissipação', +p.fadeMs),
    part('Retorno', (+p.returnMs * 100) / +p.returnSpeed),
  ]
}
function midpoint(values: number[]) {
  return (Math.min(...values) + Math.max(...values)) * 0.5
}
function pivot(hero: Box, points: XY[], p: P) {
  const h = hero.height
  const x = midpoint(points.map((v) => v.x)),
    y = midpoint(points.map((v) => v.y))
  let best = Infinity,
    center = { x, y }
  // Procura um vão central. Penaliza sobreposição e deslocamento no plano do chão.
  for (let i = -8; i <= 8; i++)
    for (let j = -6; j <= 6; j++) {
      const dx = i * h * 0.1,
        dy = j * h * 0.06
      let far = 0,
        cost = Math.hypot(dx, dy / perspective) + 0.06 * dx
      for (const v of points) {
        const distance = Math.hypot(v.x - x - dx, (v.y - y - dy) / perspective)
        far = Math.max(distance, far)
        cost += 5 * Math.max(0, h * 0.78 - distance)
        // Deixe espaço para a silhueta do lutador entre as duas fileiras.
        cost +=
          Math.max(0, 1 - Math.abs(v.x - x - dx) / (0.54 * h)) *
          Math.max(0, h * 0.77 - Math.abs(v.y - y - dy)) *
          2.4
      }
      cost += far * 0.62
      if (cost < best) {
        best = cost
        center = { x: x + dx, y: y + dy }
      }
    }
  return { x: center.x + (h * +p.centerX) / 100, y: center.y + (h * +p.centerY) / 100 }
}
export function spinPlan(p: P, rows: Row[], t: number, hero: Box, enemies: Box[]) {
  const points = enemies.map((e) => ({ x: e.x + e.width * 0.5, y: e.y + e.height * 0.55 }))
  const h = hero.height,
    origin = { x: hero.x + hero.width * 0.5, y: hero.y + h * 0.55 }
  const center = points.length ? pivot(hero, points, p) : origin
  const [advance, prep, turns, fade, back] = rows
  const move = smooth(phase(t, advance)) - smooth(phase(t, back))
  const box = {
    ...hero,
    x: hero.x + (center.x - origin.x) * move,
    y: hero.y + (center.y - origin.y) * move,
  }
  const body = { x: box.x + box.width * 0.5, y: box.y + h * 0.55 }
  const u = phase(t, turns),
    rotations = Math.max(1, Math.min(6, Math.round(+p.turns)))
  const ready = smooth(phase(t, prep)),
    cool = smooth(phase(t, fade))
  const start = -0.75
  const angle = start * ready + u * rotations * tau - start * cool
  const period = (turns.end - turns.start) / rotations
  const blade = h * 0.84
  const radius = Math.max(
    blade * 1.13,
    p.auto ? 0 : (h * +p.radius) / 100,
    ...points.map((e) => Math.hypot(e.x - center.x, (e.y - center.y) / perspective) + h * 0.125),
  )
  const orbit = (theta: number, r: number) => ({
    x: body.x + cos(theta) * r,
    y: body.y + sin(theta) * r * perspective,
  })
  const contacts = points
    .flatMap((v, index) => {
      const a = Math.atan2((v.y - center.y) / perspective, v.x - center.x)
      const offset = ((a - start + tau) % tau) / tau
      return Array.from({ length: rotations }, (_, k) => ({
        ...v,
        index,
        at: turns.start + period * (k + offset),
        angle: a,
      }))
    })
    .sort((a, b) => a.at - b.at)
  const speed = (1 - cool) * ready
  const grip = orbit(angle, h * (0.24 + 0.105 * speed)),
    tip = orbit(angle, blade - h * 0.13 * (1 - speed))
  tip.y -= h * 0.27 * (1 - speed)
  const leftHand = orbit(angle - 0.12, h * (0.19 + 0.088 * speed))
  const pose = { body, swordGrip: grip, sword: tip, leftHand }
  return {
    center,
    box,
    pose,
    angle,
    contacts,
    orbit,
    h,
    radius,
    blade,
    speed,
    turns,
    moving: t > 0 && t < back.end && !!points.length,
    progress: u * rotations,
    fade: 1 - cool,
    rig: t >= prep.start && t < back.start && !!points.length,
    active: t >= turns.start && t < back.start && !!points.length,
  }
}
type Plan = ReturnType<typeof spinPlan>
function line(c: Ink, a: XY, b: XY, color: string, width: number) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.moveTo(a.x, a.y)
  c.lineTo(b.x, b.y)
  c.stroke()
}
function poly(c: Ink, points: XY[], color: string | CanvasGradient, edge?: string) {
  c.beginPath()
  points.forEach((v) => c.lineTo(v.x, v.y))
  c.closePath()
  c.fillStyle = color
  c.fill()
  if (edge) {
    c.strokeStyle = edge
    c.lineWidth = 0.8
    c.stroke()
  }
}
function glow(c: Ink, v: XY, r: number, color: string, alpha: number, squash = 1) {
  if (r <= 0 || alpha <= 0) return
  c.save()
  c.translate(v.x, v.y)
  c.scale(1, squash)
  c.globalAlpha *= clamp(alpha)
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r)
  g.addColorStop(0, color)
  g.addColorStop(0.45, color + '62')
  g.addColorStop(1, color + '00')
  c.fillStyle = g
  c.fillRect(-r, -r, 2 * r, 2 * r)
  c.restore()
}
// Articulações no eixo vertical. A profundidade ordena pernas, capa, cabelo, braços e arma.
function champion(c: Ink, plan: Plan, female: boolean, guard?: HTMLImageElement) {
  const { angle: a, speed, pose, h, progress } = plan
  const size = h / 126,
    dark = '#2a1720',
    gold = '#e4a139',
    ivory = '#ffecad'
  const steel = female ? '#c8c6c0' : '#a58467',
    metal = female ? '#535363' : '#6a422b',
    hair = female ? '#ad3b14' : '#552719'
  const skin = female ? '#ffc18e' : '#dc8b56',
    cape = female ? '#633623' : '#cc6914'
  const step = sin(progress * tau * 2) * speed
  const torso = a - 0.27 * speed,
    hip = torso - 0.38 * speed + 0.12 * step
  type Joint = XY & { z: number }
  const joint = (theta: number, f: number, w: number, y: number): Joint => {
    const z = sin(theta) * f + cos(theta) * w
    return { x: cos(theta) * f - sin(theta) * w, y: y + z * perspective, z }
  }
  const local = (v: XY, z: number) => ({
    x: (v.x - pose.body.x) / size,
    y: (v.y - pose.body.y) / size,
    z,
  })
  const queue: { z: number; paint: () => void }[] = []
  const add = (z: number, paint: () => void) => queue.push({ z, paint })
  c.save()
  c.translate(pose.body.x, pose.body.y)
  c.scale(size, size)
  c.lineJoin = 'round'
  c.lineCap = 'round'
  function plate(v: XY, w: number, r: number, base: string, shine: string) {
    const g = c.createLinearGradient(v.x - w * 0.6, v.y - r, v.x + w * 0.3, v.y + r)
    g.addColorStop(0, shine)
    g.addColorStop(0.26, base)
    g.addColorStop(0.8, dark)
    g.addColorStop(1, base)
    c.fillStyle = g
    c.beginPath()
    c.ellipse(v.x, v.y, w, r, 0, 0, tau)
    c.fill()
    c.strokeStyle = dark
    c.lineWidth = 1
    c.stroke()
    c.strokeStyle = shine
    c.lineWidth = 0.9
    c.beginPath()
    c.ellipse(v.x, v.y, w * 0.85, r * 0.83, 0, 3.45, 5.2)
    c.stroke()
  }
  function link(a: XY, b: XY, r: number, d: number, color: string, light: string) {
    const theta = Math.atan2(b.y - a.y, b.x - a.x),
      x = -sin(theta),
      y = cos(theta)
    const off = (v: XY, n: number) => ({ x: v.x + n * x, y: v.y + n * y })
    const g = c.createLinearGradient(a.x - r * x, a.y - r * y, a.x + r * x, a.y + r * y)
    for (const [i, tone] of [dark, color, light, color, dark].entries()) g.addColorStop(i / 4, tone)
    poly(c, [off(a, r), off(b, d), off(b, -d), off(a, -r)], g, dark)
    line(c, off(b, d), off(b, -d), light, 1.1)
  }
  const chest = joint(torso, 3, 0, -23 + step * 1.2),
    waist = joint(hip, 0, 0, 0),
    head = joint(a, 6, 0, -41 + step * 1.2)
  const cloak = joint(torso, -15, -2, -23)
  add(cloak.z - 2, () => {
    const hem = (i: number) =>
      joint(
        torso - 0.56 * speed,
        -27 - 18 * speed,
        i * 21 + 7 * speed,
        31 - 14 * speed + sin(i * 6 + a * 3) * 4,
      )
    const top = (i: number) => joint(torso, -9, i * 14, -25)
    const mid = (i: number) =>
      joint(torso - 0.24 * speed, -15 - 8 * speed, i * 19, 4 + cos(i * 4 + a) * 3)
    for (let i = -5; i < 5; i++) {
      const k = i / 5,
        q = k + 0.205,
        l = top(k),
        r = top(q),
        m = mid(k),
        n = mid(q),
        u = hem(k),
        v = hem(q)
      const g = c.createLinearGradient(l.x, l.y, u.x, u.y)
      g.addColorStop(0, dark)
      g.addColorStop(0.5, i % 2 ? cape : female ? '#482419' : '#ae4c13')
      g.addColorStop(1, Math.abs(i + 0.5) > 4 ? ivory : female ? '#925331' : gold)
      c.fillStyle = g
      c.beginPath()
      c.moveTo(l.x, l.y)
      c.quadraticCurveTo(m.x, m.y, u.x, u.y)
      c.lineTo(v.x, v.y)
      c.quadraticCurveTo(n.x, n.y, r.x, r.y)
      c.fill()
      c.strokeStyle = Math.abs(i) === 5 ? ivory : metal
      c.lineWidth = 0.62
      c.stroke()
    }
  })
  for (const s of [-1, 1]) {
    const thigh = joint(hip, 0, s * 7, 4),
      knee = joint(hip, 9 + s * step * 6, s * 14, 22 - 4 * Math.max(0, s * step))
    const foot = joint(hip, -2 + s * step * 12, s * 20, 45 - 7 * Math.max(0, s * step))
    const toe = joint(hip, 10 + s * step * 12, s * 23, foot.y - foot.z * perspective + 3)
    add((foot.z + knee.z) / 2 - 0.1, () => {
      link(thigh, knee, 8, 6, female ? skin : '#6a3524', female ? '#ffe3b9' : '#a46135')
      link(knee, foot, 7, 4.5, metal, steel)
      link(foot, toe, 5, 4, metal, steel)
      plate(knee, 7, 6, steel, ivory)
      plate(foot, 5, 4, metal, steel)
    })
    const shoulder = joint(torso, 3, s * (female ? 12 : 15), -24 + step)
    const elbow = joint(torso, 16, s * 13, -9 + step)
    const fist = local(s === 1 ? pose.swordGrip : pose.leftHand, (s === 1 ? 38 : 30) * sin(a))
    add(shoulder.z, () => {
      link(shoulder, elbow, 6.5, 5, female ? skin : metal, female ? '#ffe8bd' : gold)
      plate(shoulder, female ? 8 : 11, female ? 7 : 9, female ? steel : gold, ivory)
      for (let k = -2; k <= 2; k++) {
        const x = shoulder.x + k * 3.5,
          y = shoulder.y + Math.abs(k) * 1.4
        poly(
          c,
          [
            { x: x - 3, y },
            { x: x + 2, y: y - 2 },
            { x: x + s * 3, y: y + (female ? 5 : 10) },
          ],
          female ? steel : ivory,
          metal,
        )
      }
    })
    add((elbow.z + fist.z) * 0.5, () => {
      link(elbow, fist, 6, 4.5, metal, steel)
      for (const k of [0.22, 0.5, 0.78]) {
        const v = { x: elbow.x + (fist.x - elbow.x) * k, y: elbow.y + (fist.y - elbow.y) * k }
        plate(v, 5, 4, metal, steel)
      }
      plate(fist, 5, 4.6, metal, gold)
    })
  }
  add(0, () => {
    link(chest, waist, female ? 12 : 16, female ? 8 : 12, metal, steel)
    plate(chest, female ? 13 : 16, 10, metal, steel)
    for (let i = -2; i <= 2; i++) {
      const v = joint(hip, 7, i * 5, 2),
        w = joint(hip, 9, i * 7, 14 + 3 * (2 - Math.abs(i)))
      link(v, w, 3, 4, metal, female ? steel : gold)
    }
    link({ x: -12, y: 0 }, { x: 12, y: 0 }, 3, 3, '#422521', '#a56b39')
    plate(joint(hip, 10, 0, -3), 4, 4, gold, ivory)
    line(c, joint(torso, 8, -9, -27), joint(hip, 7, 8, -4), dark, 4)
    line(c, joint(torso, 8, -9, -27), joint(hip, 7, 8, -4), gold, 1)
  })
  add(head.z + 4, () => {
    const { x, y } = head
    const locks = () => {
      for (let i = -3; i <= 3; i++) {
        const end = joint(
          a - 0.4 * speed,
          female ? -22 - 14 * speed : -8 - speed * 5,
          i * 2,
          -27 + sin(i + a * 2) * 4,
        )
        c.fillStyle = hair
        c.strokeStyle = dark
        c.lineWidth = 0.7
        c.beginPath()
        c.moveTo(x + i * 2 - 4, y - 5)
        c.quadraticCurveTo(x + i * 2 - 10, y + 6, end.x, end.y)
        c.quadraticCurveTo(x + i * 2 + 6, y + 9, x + i * 2 + 3, y - 7)
        c.fill()
        c.stroke()
        line(c, { x: x + i * 2, y: y - 4 }, end, female ? '#ef7b2d' : '#9f4f23', 1)
      }
    }
    const profile = guard?.naturalWidth === 264 && sin(a) > -0.63 && Math.abs(cos(a)) > 0.39
    if (sin(a) >= 0 || profile) locks()
    if (profile) {
      // Retrato recortado da guarda original, preso apenas ao pescoço.
      c.save()
      c.translate(x, y)
      c.scale(Math.sign(cos(a)), 1)
      c.beginPath()
      c.ellipse(-1, 0, 14.4, 13.6, -0.28, 0, tau)
      c.clip()
      c.drawImage(guard, female ? 115 : 105, female ? 36 : 45, 56, 52, -15, -14, 30, 28)
      c.restore()
      return
    }
    plate(head, 10, 12, hair, female ? '#ffb44e' : '#c1733a')
    if (sin(a) > -0.38) {
      const face = joint(a, 11, 0, -40 + step)
      plate(face, 6.8, 8.5, skin, '#ffe1af')
      if (!female) plate({ x: face.x, y: face.y + 5 }, 7, 5.8, hair, '#a25832')
      for (const side of [-1, 1]) {
        if (side * cos(a) < -0.5) continue
        const x = face.x + side * 3.6
        line(
          c,
          { x: x - 1.7 * side, y: face.y - 1 },
          { x: x + 1.5 * side, y: face.y - 2 },
          dark,
          1.7,
        )
        line(c, { x, y: face.y }, { x: x + side, y: face.y }, '#ffeec1', 1)
      }
      for (let i = -2; i <= 2; i++)
        poly(
          c,
          [
            { x: x - 4, y: y - 9 },
            { x: x + i * 3 + 3, y: y - 10 },
            { x: face.x + i * 3, y: face.y - 5 + Math.abs(i) },
          ],
          hair,
          metal,
        )
    }
    if (sin(a) < 0) locks()
  })
  const grip = local(pose.swordGrip, 38 * sin(a)),
    tip = local(pose.sword, 94 * sin(a))
  add(grip.z + 1, () => {
    const theta = Math.atan2(tip.y - grip.y, tip.x - grip.x),
      len = Math.hypot(tip.x - grip.x, tip.y - grip.y)
    c.save()
    c.translate(grip.x, grip.y)
    c.rotate(theta)
    const v = (x: number, y: number) => ({ x, y })
    link(v(-12, 0), v(7, 0), 2, 2, '#533327', gold)
    poly(c, [v(6, -4), v(len - 9, -3), v(len, 0), v(len - 10, 3.5), v(6, 4)], '#fffcdf', dark)
    poly(c, [v(6, 0), v(len, 0), v(len - 10, 3), v(6, 3)], '#928679')
    line(c, v(6, -3), v(len - 10, -2), '#fff', 1.6)
    link(v(6, -9), v(6, 9), 2, 2, metal, gold)
    plate(v(6, 0), 3, 3, gold, ivory)
    c.restore()
  })
  queue.sort((a, b) => a.z - b.z).forEach((v) => v.paint())
  c.restore()
}
// A frente da faixa vai da espada até o limite externo. Os dois planos
// permitem que o corte passe por trás do campeão na metade distante.
export function renderSpin(
  l: Layers,
  p: P,
  t: number,
  plan: Plan,
  female: boolean,
  limit: number,
  drawBody = true,
  guard?: HTMLImageElement,
) {
  const { h, pose, angle, orbit, radius, fade, progress, blade } = plan
  const front = l.projectile,
    rear = l.behind,
    air = l.particles
  if (plan.moving && drawBody)
    glow(l.ground, { x: pose.body.x, y: pose.body.y + 0.43 * h }, h * 0.48, '#170f12', 0.82, 0.28)
  if (!plan.rig) return 0
  if (drawBody) champion(front, plan, female, guard)
  if (!plan.active) return 0
  const primary = String(p.primary),
    light = String(p.secondary),
    brightness = +p.glow * 0.01
  const amount = fade * smooth(progress * 10),
    arc = Math.min(progress * tau, (+p.arcSize * Math.PI) / 180)
  const length = Math.min(progress * tau, (+p.trail * tau) / 100)
  const edge = orbit(angle, radius)
  const rand = (i: number) => {
    const v = sin(i * 782.19 + Number(p.seed)) * 43157
    return v - Math.floor(v)
  }
  let count = 0
  for (const ctx of [front, rear, air, l.ground, l.impact]) {
    ctx.save()
    ctx.lineCap = 'round'
    ctx.globalCompositeOperation = 'lighter'
  }
  const band = (
    r: number,
    w: number,
    span: number,
    alpha: number,
    color: string,
    ripple: number,
  ) => {
    if (!span || !alpha) return
    const n = Math.ceil((84 * span) / tau) + 1
    const point = (u: number, side: number) => {
      const a = angle - u * span
      const wave = ripple * u * (sin(4 * a + t * 0.014) + 0.4 * sin(13 * a - t * 0.018))
      const thickness = w * (0.1 + 0.9 * sin(Math.PI * Math.pow(u, 0.56))) * (1 - u * 0.66)
      return orbit(a, r + wave + side * thickness)
    }
    for (let j = 0; j < n; ) {
      const side = sin(angle - ((j + 0.5) * span) / n) > 0,
        c = side ? front : rear
      const outer: XY[] = [],
        inner: XY[] = []
      const start = j
      do {
        outer.push(point(j / n, 1))
        inner.push(point(j / n, -1))
        j++
      } while (j < n && j - start < 6 && sin(angle - ((j + 0.5) * span) / n) > 0 === side)
      outer.push(point(j / n, 1))
      inner.push(point(j / n, -1))
      c.globalAlpha = clamp(amount * alpha * (1 - ((start + j) * 0.38) / n))
      poly(c, outer.concat(inner.reverse()), color)
    }
  }
  const w = (h * +p.arcWidth) / 100
  // Halo de baixa intensidade com gradiente radial no plano de corte.
  rear.save()
  rear.translate(pose.body.x, pose.body.y)
  rear.scale(1, perspective)
  const halo = rear.createRadialGradient(0, 0, 0, 0, 0, radius * 1.21)
  for (const [k, suffix] of [
    [0, '00'],
    [0.39, '08'],
    [0.64, '30'],
    [0.81, '5c'],
    [0.91, '24'],
    [1, '00'],
  ] as const)
    halo.addColorStop(k, primary + suffix)
  rear.globalAlpha = clamp(amount * brightness * 0.84 * clamp(progress * 1.7))
  rear.fillStyle = halo
  rear.fillRect(-radius * 1.21, -radius * 1.21, radius * 2.42, radius * 2.42)
  rear.restore()
  for (const k of [2.6, 1.7, 0.95, 0.46, 0.16])
    band(
      radius,
      w * k,
      arc,
      k > 1 ? 0.106 * brightness : k > 0.5 ? 0.37 : 0.82,
      k < 0.5 ? light : primary,
      1.6,
    )
  band(radius * 1.044, w * 0.084, arc * 0.94, 0.96, light, 2.8)
  band(radius * 0.92, w * 0.17, arc * 0.82, 0.68, primary, 5)
  band(blade, w * 0.81, length, 0.19, primary, 4)
  band(blade, w * 0.17, length, 0.73, light, 3)
  for (let i = 0; i < 6; i++)
    band(
      radius * (0.53 + rand(i) * 0.54),
      w * (0.04 + rand(i + 1) * 0.07),
      length * (0.34 + rand(i + 2) * 0.66),
      0.56,
      primary,
      h * 0.064,
    )
  const lead = sin(angle) > 0 ? front : rear
  lead.globalAlpha = amount
  for (const [r, width] of [
    [radius, 0.52],
    [blade, 0.29],
  ]) {
    const v = orbit(angle, r)
    glow(lead, v, h * width, primary, 0.78 * brightness, 0.72)
    glow(lead, v, h * 0.2, light, 0.83 * brightness)
  }
  const root = pose.swordGrip
  // Uma faixa mais estreita segue o fio do aço até a ponta iluminada.
  const inner = orbit(angle - 0.18, blade)
  poly(lead, [root, inner, pose.sword], primary + '42')
  poly(
    lead,
    [root, orbit(angle - 0.38, radius), edge, orbit(angle + 0.035, radius)],
    primary + '68',
  )
  poly(lead, [pose.sword, orbit(angle - 0.12, radius), edge], light + 'c8')
  line(lead, pose.sword, edge, light, w * 0.23)
  // O chão levanta poeira com atraso, seguindo o mesmo sentido de rotação.
  l.ground.globalCompositeOperation = 'source-over'
  for (let i = 0; i < +p.dust && count < limit; i++, count++) {
    const age = (rand(i) + t * 0.0014) % 1,
      theta = angle - age * Math.min(tau, progress * tau)
    const v = orbit(theta, (0.34 + 0.51 * age) * radius)
    v.y += h * (0.39 - 0.13 * age)
    glow(l.ground, v, h * (0.09 + age * 0.24), '#ebc18c', amount * 0.48 * sin(age * Math.PI), 0.47)
  }
  for (const hit of plan.contacts) {
    const u = (t - hit.at) / 290
    if (u < 0 || u >= 1) continue
    const power = +p.force / 100,
      fall = (1 - u) ** 2 * fade
    const c = l.impact
    c.globalAlpha = clamp(fall * power)
    glow(c, hit, h * 0.53, primary, +p.flashPower * 0.011 * brightness)
    glow(c, hit, h * 0.19, light, +p.flashPower * 0.01)
    if (p.waves) {
      c.strokeStyle = primary
      c.lineWidth = h * 0.019
      c.beginPath()
      c.ellipse(hit.x, hit.y, (0.08 + 0.46 * u) * h, (0.05 + 0.25 * u) * h, 0, 0, tau)
      c.stroke()
    }
    for (let i = 0; i < +p.sparks && count < limit; i++, count++) {
      const a = rand(i + hit.index * 41) * tau,
        r = h * (0.09 + u * (0.24 + rand(i + 99) * 0.57)) * power
      const v = (k: number) => ({
        x: hit.x + cos(a) * r * k,
        y: hit.y + sin(a) * r * k * 0.79 - h * u * (0.44 - u * 0.52),
      })
      line(c, v(0.46 + 0.4 * u), v(1), i % 3 ? primary : light, h * (0.006 + rand(i + 17) * 0.016))
    }
  }
  air.globalAlpha = amount
  for (let i = 0; i < +p.particles && count < limit; i++, count++) {
    const age = (t * 0.002 + rand(i + 72)) % 1,
      a = angle - age * length
    const v = orbit(a, radius * (0.75 + rand(i + 52) * 0.33))
    v.y += h * (rand(i + 72) - 0.55) * age * 0.66
    air.globalAlpha = amount * (1 - age)
    line(
      air,
      v,
      { x: v.x + sin(a) * h * 0.057, y: v.y - cos(a) * h * 0.025 },
      i % 3 ? primary : light,
      h * (0.006 + rand(i) * 0.011),
    )
  }
  for (const ctx of [front, rear, air, l.ground, l.impact]) ctx.restore()
  return count
}


export const config={
  "id": "guerreiro:golpe_giratorio",
  "name": "Golpe Giratório",
  "technique": {
    "id": "guerreiro:golpe_giratorio",
    "name": "Golpe Giratório",
    "mode": "book",
    "index": 3,
    "level": 15,
    "cost": 20,
    "hits": 1,
    "description": "Ataque físico em área. O campeão gira no centro da formação e atinge todos os inimigos.",
    "effect": "",
    "icon": "/reference/skill-art/guerreiro/golpe_giratorio.png",
    "role": "guerreiro",
    "category": "Ataques em área",
    "filters": [
      "Habilidades ofensivas",
      "Ataques em área"
    ],
    "action": "skill",
    "element": "Físico",
    "target": "all",
    "physical": "golpe_giratorio",
    "spinArea": true
  },
  "parameters": {
    "turns": 4,
    "swingSpeed": 220,
    "approachSpeed": 178,
    "returnSpeed": 188,
    "centerX": 0,
    "centerY": 0,
    "auto": true,
    "radius": 160,
    "arcSize": 342,
    "arcWidth": 17,
    "trail": 97,
    "primary": "#ffb121",
    "secondary": "#fffce1",
    "glow": 94,
    "flashPower": 55,
    "force": 128,
    "waves": true,
    "recoil": true,
    "shake": 5,
    "sparks": 39,
    "particles": 71,
    "dust": 46,
    "seed": 35587,
    "limit": 640,
    "resolution": "1",
    "advanceMs": 450,
    "readyMs": 60,
    "swingMs": 2414,
    "fadeMs": 136,
    "returnMs": 347,
    "physical": "golpe_giratorio",
    "target": "all",
    "shakeTime": 155,
    "sealEnabled": false,
    "spinArea": true,
    "duration": 1.7306561841218786
  },
  "quality": "Alta",
  "version": 2,
  "status": "Aprovado",
  "created": "2026-12-31T08:52:30.059Z",
  "updated": "2026-12-31T08:52:36.677Z",
  "source": "94cd9f5e247f5ffa0ab56578c831f6dc9b599047",
  "combatIntegration": {
    "damageType": "physical",
    "areaDamage": true,
    "target": "all-living-enemies",
    "authority": "combat-engine",
    "visualContactsDealDamage": false,
    "requiresCombatChange": true
  },
  "championId": "guerreiro",
  "skillId": "guerreiro:golpe_giratorio",
  "category": "Ataques em área",
  "skillType": "Normal",
  "targetType": "all",
  "gameSkillId": "guerreiro:golpe_giratorio",
  "mode": "direct",
  "module": "tribo:guerreiro:golpe_giratorio:2",
  "events": [
    {
      "phase": "Avanço",
      "start": 0,
      "end": 252.80898876404495
    },
    {
      "phase": "Preparação",
      "start": 252.80898876404495,
      "end": 312.80898876404495
    },
    {
      "phase": "Execução",
      "start": 312.80898876404495,
      "end": 1410.0817160367721
    },
    {
      "phase": "Dissipação",
      "start": 1410.0817160367721,
      "end": 1546.0817160367721
    },
    {
      "phase": "Retorno",
      "start": 1546.0817160367721,
      "end": 1730.6561841218786
    }
  ],
  "casting": [
    {
      "phase": "Avanço",
      "start": 0,
      "end": 252.80898876404495
    },
    {
      "phase": "Preparação",
      "start": 252.80898876404495,
      "end": 312.80898876404495
    },
    {
      "phase": "Execução",
      "start": 312.80898876404495,
      "end": 1410.0817160367721
    },
    {
      "phase": "Dissipação",
      "start": 1410.0817160367721,
      "end": 1546.0817160367721
    },
    {
      "phase": "Retorno",
      "start": 1546.0817160367721,
      "end": 1730.6561841218786
    }
  ],
  "scope": "local",
  "schema": 3
} as const
export function createEffect(layers:Layers){
 const p:P={...config.parameters},rows=spinSchedule(p)
 function clear(){for(const ctx of Object.values(layers)){
  ctx.save();ctx.resetTransform();ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore()
 }}
 return {clear,events:(from:number,to:number)=>rows.filter(r=>r.start>from&&r.start<=to).map(r=>({phase:r.phase,at:r.start})),
 render(time:number,hero:Box,enemies:Box[],selected=enemies,state:{female?:boolean;guard?:HTMLImageElement}={}){
  clear()
  const plan=spinPlan(p,rows,time,hero,enemies)
  const count=renderSpin(layers,p,time,plan,!!state.female,+p.limit,true,state.guard)
  const reactions:(number|null)[]=enemies.map(()=>null)
  let age=Infinity
  if(plan.active)for(const hit of plan.contacts)if(hit.at<=time){
    age=time-hit.at
    if(p.recoil&&age<360)reactions[hit.index]=age
  }
  const k=+p.shake*Math.max(0,1-age/+p.shakeTime)
  const offset=k?{x:k*Math.sin(age*.135),y:k*Math.cos(age*.18)}:{x:0,y:0}
  return {count,box:plan.box,hideOriginal:plan.rig,pose:plan.pose,offset,reactions,contacts:plan.contacts}
 }}
}
