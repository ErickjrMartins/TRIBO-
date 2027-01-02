// TRIBO · configuração local. Forneça camadas exclusivas em pixels CSS.
export type Box={x:number;y:number;width:number;height:number}
export type Params=Record<string,number|string|boolean>
export type Timing={phase:string;start:number;end:number}
export type Layer='ground'|'circle'|'behind'|'aura'|'impact'|'projectile'|'particles'|'debug'
export const config={
  "id": "mago:explosao_arcana",
  "name": "Ira dos Deuses",
  "technique": {
    "id": "mago:explosao_arcana",
    "name": "Ira dos Deuses",
    "mode": "fury",
    "index": 2,
    "level": 10,
    "cost": 0,
    "hits": 1,
    "description": "Usa o orbe de Fúria cheia e atinge todos os inimigos vivos.",
    "effect": "",
    "icon": "/reference/skill-art/mago/explosao_arcana.png",
    "role": "mago",
    "category": "Fúria",
    "filters": [
      "Fúria",
      "Ataques especiais",
      "Ataques em área"
    ],
    "action": "special",
    "element": "Arcano",
    "target": "all",
    "visual": "gods"
  },
  "parameters": {
    "sealModel": "holy",
    "sealPlace": "all",
    "sealX": 0,
    "sealY": 0,
    "sealWidth": 130,
    "sealPrimary": "#9946ff",
    "sealAccent": "#ffdb76",
    "sealSpark": "#f9e9ff",
    "sealShape": "rays",
    "sealRings": 3,
    "sealRunes": 36,
    "sealCount": 52,
    "sealLine": 1.7,
    "sealScale": 100,
    "sealTilt": 51,
    "sealMargin": 19,
    "sealRPM": 10,
    "sealDirection": "opposed",
    "sealGlow": 82,
    "sealAlpha": 95,
    "sealPulse": 52,
    "sealEnvironment": 78,
    "sealSeed": 451,
    "sealForm": 1200,
    "sealCharge": 800,
    "sealHold": 1650,
    "sealFade": 1500,
    "sealOuter": true,
    "sealInner": true,
    "sealStar": false,
    "sealGlyphs": true,
    "sealEmit": true,
    "sealMist": false,
    "sealLight": true,
    "sealTurn": true,
    "sealWaves": true,
    "sealEnabled": true,
    "seed": 731,
    "resolution": "auto",
    "castMs": 1200,
    "buildMs": 800,
    "fallMs": 2500,
    "finalMs": 1000,
    "fadeMs": 1500,
    "intensity": 95,
    "columns": 12,
    "columnWidth": 32,
    "finalWidth": 145,
    "threads": 6,
    "shade": 32,
    "particles": 180,
    "limit": 640,
    "coverage": 120,
    "shake": 6,
    "shakeTime": 230,
    "recoil": true,
    "lit": true,
    "outline": true,
    "primary": "#9944ff",
    "secondary": "#ffbf43",
    "core": "#ffffff",
    "glow": 88,
    "flashPower": 68,
    "target": "all",
    "shape": "circle",
    "sky": true,
    "duration": 7,
    "wrath": "gods",
    "auto": true,
    "padding": 19
  },
  "quality": "Alta",
  "version": 2,
  "status": "Aprovado",
  "created": "2027-01-02T10:04:15.761Z",
  "updated": "2027-01-02T10:04:30.043Z",
  "source": "94cd9f5e247f5ffa0ab56578c831f6dc9b599047",
  "championId": "mago",
  "skillId": "mago:explosao_arcana",
  "category": "Fúria",
  "skillType": "Fúria",
  "targetType": "all",
  "gameSkillId": "mago:explosao_arcana",
  "mode": "sky",
  "module": "tribo:mago:ira-dos-deuses:1",
  "events": [
    {
      "phase": "Conjuração",
      "start": 0,
      "end": 1200
    },
    {
      "phase": "Formação",
      "start": 1200,
      "end": 2000
    },
    {
      "phase": "Queda",
      "start": 2000,
      "end": 4500
    },
    {
      "phase": "Impacto",
      "start": 4500,
      "end": 5500
    },
    {
      "phase": "Dissipação",
      "start": 5500,
      "end": 7000
    }
  ],
  "casting": [
    {
      "phase": "Contorno",
      "start": 0,
      "end": 336.00000000000006
    },
    {
      "phase": "Anéis",
      "start": 336.00000000000006,
      "end": 612
    },
    {
      "phase": "Runas",
      "start": 612,
      "end": 924
    },
    {
      "phase": "Luz",
      "start": 924,
      "end": 1092
    },
    {
      "phase": "Rotação",
      "start": 1092,
      "end": 1200
    },
    {
      "phase": "Acúmulo",
      "start": 1200,
      "end": 2000
    },
    {
      "phase": "Pulso",
      "start": 2000,
      "end": 2180
    },
    {
      "phase": "Permanência",
      "start": 2180,
      "end": 5500
    },
    {
      "phase": "Dissipação",
      "start": 5500,
      "end": 7000
    }
  ],
  "scope": "local",
  "schema": 3
} as const


export type Point = { x: number; y: number }
export const point = (b: Box, x = 0.5, y = 0.5): Point => ({
  x: b.x + b.width * x,
  y: b.y + b.height * y,
})
export function footprint(boxes: Box[], p: Params) {
  const left = Math.min(...boxes.map((b) => b.x)),
    right = Math.max(...boxes.map((b) => b.x + b.width))
  const feet = boxes.map((b) => b.y + b.height)
  const back = Math.min(...feet),
    front = Math.max(...feet)
  // An ellipse enclosing the corners of the footprint, including offset centers.
  const x = (left + right) / 2 + Number(p.dx),
    y = (front + back) / 2 + Number(p.dy)
  const fit = p.auto || p.target === 'all'
  const k = front > back || Number(p.dy) !== 0 ? Math.SQRT2 : 1
  const rx = fit
    ? Math.max(Number(p.radius), k * Math.max(x - left, right - x) + Number(p.padding))
    : Number(p.radius)
  const ry = fit
    ? Math.max(Number(p.ry), k * Math.max(y - back, front - y) + Number(p.padding) * 0.32, rx * 0.25)
    : Number(p.ry)
  return { x, y, rx, ry }
}
export function origin(hero: Box, p: Params) {
  return point(hero, 0.83, 1 - Number(p.height ?? 78) / 100)
}



// Formas em pixels lógicos. Não há relógio, imagens ou estado global de simulação.
export type Ink = CanvasRenderingContext2D
export type XY = { x: number; y: number }
export type Oval = XY & { rx: number; ry: number }
export const turn = 2 * Math.PI
export const unit = (n: number) => Math.min(1, Math.max(0, n))
export const smooth = (t: number) => unit(t) ** 2 * (3 - 2 * unit(t))
export function sample(seed: number, i: number) {
  let v = Math.imul(i + 1, 0x9e3779b1) ^ seed
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d)
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296
}
export function light(
  c: Ink,
  x: number,
  y: number,
  r: number,
  color: string,
  opacity: number,
  aspect = 1,
) {
  if (r <= 0 || opacity <= 0) return
  c.save()
  c.globalAlpha *= unit(opacity)
  c.translate(x, y)
  c.scale(1, aspect)
  const gradient = c.createRadialGradient(0, 0, 0, 0, 0, r)
  gradient.addColorStop(0, color)
  gradient.addColorStop(0.39, color + '85')
  gradient.addColorStop(1, color + '00')
  c.fillStyle = gradient
  c.fillRect(-r, -r, 2 * r, 2 * r)
  c.restore()
}
export function stroke(c: Ink, color: string, width: number, alpha = 1) {
  const old = c.globalAlpha
  c.strokeStyle = color
  c.lineWidth = width
  c.globalAlpha *= unit(alpha)
  c.stroke()
  c.globalAlpha = old
}
export function wave(
  c: Ink,
  x: number,
  y: number,
  r: number,
  ratio: number,
  tint: string,
  width = 1,
  alpha = 1,
) {
  c.beginPath()
  c.ellipse(x, y, r, r * ratio, 0, 0, turn)
  stroke(c, tint, width, alpha)
}
export function rune(c: Ink, i: number, color: string, width: number) {
  c.beginPath()
  c.moveTo(0, -0.93)
  c.lineTo(0, 0.93)
  c.moveTo(-0.48, 0.18)
  c.lineTo(0, -0.66)
  c.lineTo(0.48, 0.18)
  if (i & 1) {
    c.lineTo(0, 0.57)
    c.lineTo(-0.48, 0.18)
  }
  if (i & 2) {
    c.moveTo(-0.45, 0.77)
    c.lineTo(0.48, 0.33)
  }
  if (i & 4) {
    c.moveTo(-0.5, -0.68)
    c.lineTo(0.53, -0.68)
  }
  stroke(c, color, width)
}
export function sigil(c: Ink, a: Oval, t: number, progress: number, p: Params) {
  const primary = String(p.primary),
    accent = String(p.secondary),
    s = Number(p.line)
  const r = a.rx,
    rotation = (Number(p.spin) * t * Math.PI) / 180
  c.save()
  c.translate(a.x, a.y)
  c.scale(1, a.ry / r)
  c.rotate(rotation)
  const arc = (radius: number, color: string, width: number, alpha: number, angle = 0) => {
    c.beginPath()
    c.arc(0, 0, r * radius, angle, angle + turn * progress)
    stroke(c, color, width, alpha)
  }
  arc(1, primary, s * 7, 0.11)
  arc(1, primary, s * 2.5, 0.48)
  arc(1, '#efffff', s, 1)
  if (p.rings) {
    arc(0.956, primary, s, 0.93)
    arc(0.794, primary, s * 1.6, 0.85)
    arc(0.76, accent, s * 0.72, 0.8)
    c.setLineDash([r * 0.02, r * 0.036])
    arc(1.04, primary, s * 1.8, 0.9)
    c.setLineDash([])
  }
  const count = Math.max(16, Math.min(44, Math.round(r / 6)))
  for (let i = 0; i < count * progress; i++) {
    c.save()
    c.rotate((turn * i) / count)
    c.translate(0, -r * 0.877)
    const k = r * 0.067
    c.scale(k, k)
    if (p.runes) rune(c, i % 8, i % 4 === 0 ? accent : primary, s / k)
    c.restore()
  }
  c.rotate(-rotation * 1.54)
  c.globalAlpha *= smooth(progress)
  if (p.star) {
    c.beginPath()
    for (let i = 0; i <= 5; i++) {
      const angle = (turn * i * 2) / 5
      c.lineTo(Math.sin(angle) * r * 0.764, -Math.cos(angle) * r * 0.764)
    }
    stroke(c, primary, s * 3, 0.16)
    stroke(c, '#eaffff', s, 0.82)
  }
  if (p.symbols) {
    arc(0.29, accent, s, 0.82)
    arc(0.22, primary, s, 0.9)
    for (let i = 0; i < 8; i++) {
      c.rotate(turn / 8)
      c.beginPath()
      c.moveTo(0, -r * 0.73)
      c.lineTo(r * 0.048, -r * 0.53)
      c.lineTo(0, -r * 0.36)
      c.lineTo(-r * 0.048, -r * 0.53)
      c.closePath()
      stroke(c, accent, s, 0.8)
    }
  }
  c.restore()
}
// A trilha é desenhada no eixo local de queda, com dois filamentos laterais.
export function luminousTrail(c: Ink, r: number, length: number, color: string, phase: number) {
  if (length <= 0) return
  const tail = c.createLinearGradient(0, 0, 0, -length)
  tail.addColorStop(0, '#f7ffff')
  tail.addColorStop(0.15, color + 'f2')
  tail.addColorStop(1, color + '00')
  c.fillStyle = tail
  for (const k of [1.2, 0.46, 0.14]) {
    c.save()
    c.globalAlpha *= k > 1 ? 0.21 : 0.82
    c.beginPath()
    c.moveTo(-r * k, 0)
    c.lineTo(0, -length)
    c.lineTo(r * k, 0)
    c.fill()
    c.restore()
  }
  c.strokeStyle = tail
  c.lineWidth = 1.3
  for (const sign of [-1, 1]) {
    c.beginPath()
    for (let i = 0; i <= 12; i++) {
      const u = i / 12
      c.lineTo(sign * r * (0.8 + 0.38 * Math.sin(phase + u * 10)) * (1 - u * 0.8), -length * u)
    }
    c.stroke()
  }
}
export function projectile(c: Ink, r: number, main: string, accent: string, power: number) {
  light(c, 0, 0, r * 4.7, main, power * 0.72)
  light(c, 0, 0, r * 1.8, accent, power)
  for (const k of [1, 0.58]) {
    c.beginPath()
    c.moveTo(0, r * 0.74 * k)
    c.lineTo(-r * 0.65 * k, -r * 0.4 * k)
    c.lineTo(0, -r * 2.7 * k)
    c.lineTo(r * 0.65 * k, -r * 0.4 * k)
    c.closePath()
    c.fillStyle = k === 1 ? main : '#f6ffff'
    c.fill()
  }
}
export function fire(c: Ink, r: number, t: number, color: string) {
  for (let i = 0; i < 5; i++)
    light(c, Math.sin(t * 15 + i) * r * 0.38, -r * i * 0.65, r * (1.6 - i * 0.2), color, 0.65)
}
export function meteor(c: Ink, r: number, t: number, main: string, accent: string) {
  fire(c, r, t, main)
  c.save()
  c.rotate(t * 2)
  c.beginPath()
  for (let i = 0; i < 9; i++) {
    const d = r * (0.72 + sample(45, i) * 0.36)
    c.lineTo(d * Math.cos((turn * i) / 9), d * Math.sin((turn * i) / 9))
  }
  c.closePath()
  c.fillStyle = '#3c2330'
  c.fill()
  stroke(c, accent, 2)
  c.restore()
}
export function bolt(c: Ink, from: XY, to: XY, seed: number, color: string, branch = true) {
  c.beginPath()
  c.moveTo(from.x, from.y)
  const length = Math.hypot(to.x - from.x, to.y - from.y)
  for (let i = 1; i <= 12; i++) {
    const u = i / 12,
      x = from.x + (to.x - from.x) * u + (i === 12 ? 0 : (sample(seed, i) - 0.5) * length * 0.14),
      y = from.y + (to.y - from.y) * u
    c.lineTo(x, y)
    if (branch && i % 3 === 0 && i < 12) {
      const d = (sample(seed, i + 28) - 0.5) * length * 0.29
      c.lineTo(x + d * 0.7, y + length * 0.04)
      c.lineTo(x + d * 0.55, y + length * 0.075)
      c.lineTo(x + d, y + length * 0.14)
      c.moveTo(x, y)
    }
  }
  stroke(c, color, 7, 0.18)
  stroke(c, color, 3, 0.86)
  stroke(c, '#fbffff', 1)
}
export function iceShard(c: Ink, r: number, color: string) {
  c.beginPath()
  c.moveTo(0, r * 1.55)
  c.lineTo(-r * 0.5, -r * 0.5)
  c.lineTo(0, -r * 1.55)
  c.lineTo(r * 0.55, -r * 0.6)
  c.closePath()
  c.fillStyle = color
  c.fill()
  stroke(c, '#ffffff', 1)
  c.beginPath()
  c.moveTo(0, r * 1.55)
  c.lineTo(0, -r * 1.55)
  c.lineTo(r * 0.45, -r * 0.6)
  c.fillStyle = '#ecffff'
  c.fill()
}
export function snowflake(c: Ink, x: number, y: number, r: number, color: string) {
  c.beginPath()
  for (let i = 0; i < 3; i++) {
    const dx = Math.cos((i * Math.PI) / 3) * r,
      dy = Math.sin((i * Math.PI) / 3) * r
    c.moveTo(x - dx, y - dy)
    c.lineTo(x + dx, y + dy)
  }
  stroke(c, color, 1.1)
}
export function cloud(c: Ink, a: Oval, t: number, seed: number, color: string, amount: number) {
  c.save()
  c.globalCompositeOperation = 'source-over'
  for (let i = 0; i < amount; i++) {
    const u = (i + 0.5) / amount
    const x = a.x + (u * 2 - 1) * a.rx + Math.sin(t * 0.72 + 7 * i) * a.rx * 0.04
    const y = a.y + (sample(seed + 27, i) - 0.5) * a.ry + Math.sin(t * 1.6 + i) * a.ry * 0.17
    const r = a.ry * (0.94 + sample(seed, i))
    light(c, x, y + r * 0.21, r * 1.14, color, 0.44, 0.62)
    light(c, x, y - r * 0.17, r * 1.14, '#161b3e', 0.9, 0.85)
    light(c, x + r * 0.21, y - r * 0.2, r * 0.64, '#555984', 0.72, 0.66)
  }
  c.restore()
}
export function mist(c: Ink, a: Oval, t: number, color: string) {
  for (let i = 0; i < 5; i++)
    light(
      c,
      a.x + Math.sin(i * 14 + t) * a.rx * 0.61,
      a.y + Math.cos(i * 7 + t) * a.ry * 0.45,
      a.rx * 0.59,
      color,
      0.14,
      0.17,
    )
}
export function smoke(c: Ink, x: number, y: number, r: number, u: number, seed: number, amount: number) {
  for (let i = 0; i < amount; i++) {
    light(
      c,
      x + r * u * (sample(seed, i) - 0.5) * 1.6,
      y - r * u * (0.3 + sample(seed + 14, i)),
      r * (0.18 + u * 0.48),
      '#adb7d0',
      0.24 * (1 - u),
    )
  }
}
export function groundMark(c: Ink, x: number, y: number, r: number, seed: number, color: string) {
  c.beginPath()
  for (let i = 0; i < 7; i++) {
    const angle = (turn * i) / 7 + sample(seed, i) * 0.4
    c.moveTo(x, y)
    for (let j = 1; j <= 4; j++) {
      const d = r * j * 0.22,
        k = angle + (sample(seed + i, j) - 0.5) * 0.62
      c.lineTo(x + d * Math.cos(k), y + d * Math.sin(k) * 0.36)
    }
  }
  stroke(c, color, 1.3, 0.9)
}
export function explosion(
  c: Ink,
  x: number,
  y: number,
  r: number,
  u: number,
  color: string,
  flash: boolean,
) {
  light(c, x, y, r * (0.5 + u), color, (1 - u) ** 2 * 0.94)
  if (flash && u < 0.34) light(c, x, y, r * 0.7, '#fff8db', 0.56 * (1 - u / 0.34))
  light(c, x, y, r * 0.38, color, (1 - u) ** 2, 2.5)
}
export function aura(c: Ink, box: Box, t: number, color: string, pulse: number) {
  const x = box.x + box.width * 0.5,
    y = box.y + box.height
  light(
    c,
    x,
    y - box.height * 0.46,
    box.width * 0.98,
    color,
    0.22 + 0.13 * Math.sin(t * 5) * pulse,
    (box.height / box.width) * 0.83,
  )
  wave(c, x, y, box.width * 0.74, 0.28, color, 1.6, 0.82)
}
// Registros reaproveitados por instância. Os índices são estáveis mesmo ao buscar quadros.
export class Emitter {
  private slots: { u: number; v: number; w: number }[] = []
  private seed = NaN
  emit(seed: number, count: number, paint: (i: number, u: number, v: number, w: number) => void) {
    if (seed !== this.seed) {
      this.seed = seed
      this.slots.length = 0
    }
    for (let i = 0; i < count; i++) {
      const item = (this.slots[i] ??= {
        u: sample(seed, 3 * i),
        v: sample(seed, 3 * i + 1),
        w: sample(seed, 3 * i + 2),
      })
      paint(i, item.u, item.v, item.w)
    }
  }
}






export const skyId = 'studio:energia-celestial'
export type SkyFrame = {
  hero: Box
  enemies: Box[]
  layers: Record<Layer, Ink>
  params: Params
  time: number
  timeline: Timing[]
  limit: number
}
// O fim da janela de queda é o último contato. O intervalo manual é em ms.
export function rainWindow(p: Params) {
  const reference = Number(p.fallMs) / Number(p.fallSpeed)
  return p.automaticInterval
    ? reference
    : reference * 0.24 + Math.max(0, Number(p.projectiles) - 1) * Number(p.interval)
}

export function skySchedule(p: Params): Timing[] {
  let start = 0
  return (['Conjuração', 'Formação', 'Queda', 'Impacto', 'Dissipação'] as const).map((phase, i) => {
    let end =
      start +
      (i === 2 && p.meteorRain
        ? rainWindow(p)
        : Number(p[['castMs', 'buildMs', 'fallMs', 'hitMs', 'fadeMs'][i]]) /
          (i === 2 ? Number(p.fallSpeed) : 1))
    if (p.storm && i === 2)
      end = start + Math.min(Number(p.boltMs) * 0.7, Number(p.fallMs) / Number(p.fallSpeed))
    if (p.hail && i === 2)
      end =
        start + Math.min(Number(p.stormMs) * 0.7, (Number(p.fallMs) * 100) / Number(p.fallSpeed))
    if ((p.storm || p.hail) && i === 3)
      end = Number(p.castMs) + Number(p.buildMs) + Number(p.stormMs)
    if (p.wrath && i === 2) end = start + Number(p.fallMs)
    if (p.wrath && i === 3)
      end =
        start + (p.wrath === 'thor' ? Number(p.waveMs) + Number(p.residualMs) : Number(p.finalMs))
    const row = { phase, start, end }
    start = end
    return row
  })
}
// Limita o deslocamento manual e alarga a elipse até conter a base de cada sprite.
// A divisória separa o espaço dos aliados da formação inimiga na batalha do TRIBO.
export function cover(hero: Box, foes: Box[], width: number, p: Params) {
  const left = Math.min(...foes.map((b) => b.x)),
    right = Math.max(...foes.map((b) => b.x + b.width))
  const feet = foes.map((b) => b.y + b.height),
    back = Math.min(...feet),
    front = Math.max(...feet)
  const safe = Math.min(left, hero.x + hero.width + Math.max(0, left - hero.x - hero.width) * 0.28)
  const pad = Number(p.padding),
    room = Math.max(0, Math.min(left - safe, width - right))
  const margin = Math.min(pad, room)
  const mid = (left + right) * 0.5
  const offset = p.auto
    ? 0
    : Math.sign(Number(p.dx)) * Math.min(Math.abs(Number(p.dx)), (room - margin) * 0.4)
  const x = mid + offset,
    half = Math.max(x - left, right - x)
  const rx = Math.min(
    x - safe,
    width - x,
    Math.max(
      half + margin + (front > back ? half * 0.25 : 0),
      p.auto ? Math.max(48, half * 1.08) : Number(p.radius),
    ),
  )
  // Interseção dos intervalos viáveis para o centro vertical. Permite, por
  // exemplo, englobar três pés em triângulo sem estender o anel sobre os botões.
  const bounds = foes.map((b) => {
    const u = Math.max(Math.abs(x - b.x), Math.abs(b.x + b.width - x)) / Math.max(0.001, rx)
    return { foot: b.y + b.height, k: Math.sqrt(Math.max(0.00001, 1 - u * u)) }
  })
  let ry = Math.max(18, rx * 0.29, p.auto ? 0 : Number(p.ry))
  const vertical = margin * 0.19
  for (const a of bounds)
    for (const b of bounds) ry = Math.max(ry, (a.foot - b.foot + 2 * vertical) / (a.k + b.k))
  const y = p.auto
    ? Math.max(back, ...bounds.map((b) => b.foot + vertical - b.k * ry))
    : (front + back) * 0.5 + Number(p.dy)
  if (!p.auto) for (const b of bounds) ry = Math.max(ry, (Math.abs(y - b.foot) + vertical) / b.k)
  return { x, y, rx, ry, safe }
}
export function strikes(boxes: Box[], a: Oval, p: Params, timeline: Timing[]) {
  const seed = Number(p.seed),
    n = Math.max(boxes.length, Number(p.projectiles))
  const window = timeline[3],
    fall = timeline[2]
  const interval = Math.min(
    Number(p.interval),
    window.end === window.start ? 0 : ((window.end - window.start) * 0.78) / Math.max(n - 1, 1),
  )
  return Array.from({ length: n }, (_, i) => {
    const reserved = i < boxes.length,
      box = boxes[i % boxes.length]
    const angle = turn * sample(seed, i + 552),
      d = 0.82 * Math.sqrt(sample(seed, i + 287))
    const x = reserved ? box.x + box.width * 0.5 : a.x + d * Math.cos(angle) * a.rx
    const y = reserved
      ? box.y + box.height
      : Math.min(Math.max(...boxes.map((b) => b.y + b.height)), a.y + d * Math.sin(angle) * a.ry)
    const hit = window.start + interval * i
    const height = (Math.max(0, y) * Number(p.altitude)) / 100
    const dx = height * Math.tan((Number(p.angle) * Math.PI) / 180)
    const travel = fall.end - fall.start
    return { x, y, dx, height, hit, start: hit - travel, target: reserved ? i : null }
  })
}
export function cameraOffset(p: Params, elapsed: number) {
  const k = Number(p.shakeTime)
  const strength = elapsed >= 0 && elapsed < k ? Number(p.shake) * (1 - elapsed / k) : 0
  return { x: strength * Math.sin(elapsed * 0.135), y: strength * Math.cos(elapsed * 0.18) }
}
export function paintSky(f: SkyFrame, emitter: Emitter) {
  const { layers: l, params: p, time: ms, enemies, hero, timeline: rows } = f
  if (!enemies.length || ms <= 0 || ms >= rows[4].end) return 0
  const num = (k: string) => Number(p[k])
  const primary = String(p.primary),
    secondary = String(p.secondary),
    seed = num('seed')
  const width = l.ground.canvas.width / l.ground.getTransform().a,
    height = l.ground.canvas.height / l.ground.getTransform().d
  const a = cover(hero, enemies, width, p),
    plan = strikes(enemies, a, p, rows)
  const t = ms / 1000
  const formed = smooth(ms / rows[0].end),
    power = smooth((ms - rows[1].start) / num('buildMs'))
  const fade = 1 - smooth((ms - rows[4].start) / num('fadeMs'))
  const opacity = (fade * num('intensity') * num('opacity')) / 10000,
    energy = num('light') / 100
  const size = num('size') * 0.5 * Math.min(1, width / 920)
  const air = l.projectile,
    back = l.behind,
    ground = l.ground
  const detail = f.limit > 320 ? 3 : f.limit > 120 ? 2 : 1
  const active = [ground, l.circle, back, air, l.impact, l.particles]
  for (const c of active) {
    c.save()
    c.globalAlpha = opacity
    c.globalCompositeOperation = 'lighter'
    // Inclui fumaça, partículas e fios de luz na exclusão do lado aliado.
    c.beginPath()
    c.rect(a.safe, 0, width - a.safe, height)
    c.clip()
  }
  light(ground, a.x, a.y, a.rx, primary, 0.42 * energy * formed, a.ry / a.rx)
  if (!p.sealEnabled && !p.noCircle) sigil(l.circle, a, t, formed, p)
  const ceil = Math.max(8, Math.min(...enemies.map((b) => b.y)) * 0.18)
  if (p.clouds && power) {
    back.save()
    back.globalAlpha *= power
    cloud(
      back,
      { x: a.x, y: ceil, rx: a.rx * 0.9, ry: Math.min(43, ceil + 12) },
      t,
      seed,
      primary,
      detail * 6,
    )
    mist(back, a, t, primary)
    back.restore()
  }
  for (const b of enemies) {
    const x = b.x + b.width * 0.5
    light(back, x, b.y + b.height * 0.7, b.width * 0.92, primary, energy * power * 0.46, 1.5)
  }
  const duration = num('hitMs') * 0.72 + num('fadeMs') * 0.32
  const gravity = num('gravity') / 100
  for (const [i, h] of plan.entries()) {
    const dx = Math.max(a.safe + size - h.x, Math.min(width - size - h.x, h.dx))
    const elapsed = ms - h.hit
    const u = unit((ms - h.start) / (h.hit - h.start)),
      v = u * (1 - gravity) + gravity * u * u
    const x = h.x + dx * (1 - u),
      y = h.y - h.height * (1 - v)
    if (ms >= h.start && elapsed < 0) {
      const r = size * (h.target === null ? 0.68 : 1)
      const start = { x: h.x + dx, y: h.y - h.height }
      air.save()
      air.globalAlpha *= smooth(u * 8)
      if (p.body === 'bolt')
        bolt(air, start, { x, y }, seed + i * 55 + Math.floor(ms / 85), primary)
      air.translate(x, y)
      air.rotate(Math.atan2(dx, h.height * (1 - gravity + 2 * gravity * u)))
      luminousTrail(
        air,
        r,
        Math.min(num('length'), Math.hypot(x - start.x, y - start.y)),
        primary,
        t * 8 + i,
      )
      if (p.body === 'meteor') meteor(air, r, t, primary, secondary)
      else if (p.body === 'ice') iceShard(air, r * 1.38, primary)
      else projectile(air, r, primary, secondary, energy)
      air.restore()
    }
    if (elapsed < 0 || elapsed > duration) continue
    const progress = elapsed / duration,
      radius = num('blastSize') * (h.target === null ? 0.7 : 1)
    const c = l.impact
    const force = num('blastPower') / 100
    c.save()
    c.globalAlpha *= force
    if (p.explosion) explosion(c, h.x, h.y, radius, progress, secondary, !!p.flash)
    if (p.wave)
      wave(
        c,
        h.x,
        h.y,
        radius * (1 - (1 - progress) ** 3),
        0.34,
        primary,
        2.6 * (1 - progress),
        1 - progress,
      )
    c.restore()
    if (p.residue) {
      ground.save()
      ground.globalAlpha *= 1 - progress
      groundMark(ground, h.x, h.y, radius * 0.86, seed + i, secondary)
      ground.restore()
    }
    if (num('smokeAmount'))
      smoke(
        back,
        h.x,
        h.y,
        radius,
        progress,
        i + seed,
        Math.ceil((num('smokeAmount') * detail) / 3),
      )
  }
  const count = Math.min(num('particles'), f.limit)
  const c = l.particles
  emitter.emit(seed, count, (i, b, d, e) => {
    const h = plan[i % plan.length],
      u = (ms - h.hit) / duration
    const angle = turn * b
    let x: number, y: number, alpha: number
    if (u >= 0 && u < 1) {
      const spread = (0.3 + d) * num('spread')
      x = h.x + Math.cos(angle) * u * spread
      y = h.y - u * (0.65 + b) * spread + gravity * spread * u * u * 1.4
      alpha = 1 - u
    } else {
      const age = (t * (0.34 + d * 0.37) + e) % 1
      x = a.x + Math.cos(angle) * a.rx * (0.3 + 0.69 * d) + Math.sin(6 * age + i) * 9
      y = a.y + Math.sin(angle) * a.ry * d - age * (a.y - ceil) * (0.32 + 0.65 * power)
      alpha = Math.sin(Math.PI * age) * formed
    }
    const r = (0.42 + e * 1.85) * num('particleSize')
    c.globalAlpha = opacity * alpha
    const tint = i % 4 === 0 ? secondary : primary
    if (i % 8 === 0 && detail > 1) light(c, x, y, r * 4, tint, energy * 0.7)
    if (p.body === 'ice' && i % 3 === 0) snowflake(c, x, y, r * 2, tint)
    else if (p.shards && u >= 0 && u < 1 && i % 3 === 0) {
      c.save()
      c.translate(x, y)
      c.rotate(angle + u * 5)
      iceShard(c, r * 1.3, tint)
      c.restore()
    } else {
      c.fillStyle = tint
      c.fillRect(x - r * 0.5, y - r, r, r * (u >= 0 ? 2.6 : 1.55))
    }
  })
  for (const c of active) c.restore()
  return count
}
export function paintAura(f: SkyFrame, emitter: Emitter) {
  const { params: p, time: ms, hero, layers: l } = f
  const n = (key: string) => Number(p[key])
  const end = n('duration') * 1000
  if (ms <= 0 || ms >= end) return 0
  const t = ms / 1000,
    color = String(p.auraColor),
    c = l.behind
  const alpha =
    (((((n('opacity') / 100) * n('intensity')) / 100) * n('auraPower')) / 100) *
    (p.start ? smooth(ms / 400) : 1) *
    (p.end ? smooth((end - ms) / 450) : 1)
  c.save()
  c.globalAlpha = alpha
  if (p.aura) aura(c, hero, t, color, n('auraPulse') / 100)
  if (p.weapon)
    light(c, hero.x + hero.width * 0.8, hero.y + hero.height * 0.26, hero.width * 0.48, color, 0.88)
  const count = p.persist ? Math.min(f.limit, n('particles')) : 0
  emitter.emit(n('seed'), count, (i, u, v, w) => {
    const age = (v + t * (0.4 + 0.4 * w)) % 1
    c.globalAlpha = alpha * Math.sin(Math.PI * age)
    c.fillStyle = color
    c.fillRect(
      hero.x + hero.width * (u + Math.sin(t + i) * 0.14),
      hero.y + (1 - age) * hero.height,
      1.6,
      2 + w * 3,
    )
  })
  c.restore()
  return count
}

// Único desenho da etapa 02. O quadro depende do tempo absoluto e das caixas da arena.







export const demoId = 'studio:demo-02'
export type Guides = { area: boolean; coordinates: boolean; origin: boolean; bounds: boolean }
type Context = CanvasRenderingContext2D
type SceneFrame = {
  layers: Record<Layer, Context>
  hero: Box
  enemies: Box[]
  targets: Box[]
  params: Params
  timeline: Timing[]
  time: number
  guides: Guides
  limit: number
}
const tau = Math.PI * 2
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const noiseAt = (i: number) => {
  const t = Math.sin((i + 7) * 173.51) * 17349.7
  return t - Math.floor(t)
}
function dot(c: Context, { x, y }: Point, r: number, color: string) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fillStyle = color
  c.fill()
}
function glow(c: Context, pos: Point, r: number, color: string, alpha = 1) {
  if (r <= 0) return
  const g = c.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, r)
  g.addColorStop(0, '#fffbe1')
  g.addColorStop(0.2, color)
  g.addColorStop(1, color + '00')
  c.save()
  c.globalAlpha *= clamp(alpha)
  c.fillStyle = g
  c.fillRect(pos.x - r, pos.y - r, 2 * r, 2 * r)
  c.restore()
}
function ellipse(
  c: Context,
  pos: Point,
  rx: number,
  ry: number,
  color: string,
  width: number,
  fraction = 1,
) {
  c.strokeStyle = color
  c.lineWidth = width
  c.beginPath()
  c.ellipse(pos.x, pos.y, rx, ry, 0, -Math.PI / 2, tau * fraction - Math.PI / 2)
  c.stroke()
}
function segment(c: Context, a: Point, b: Point, color: string, width: number) {
  c.beginPath()
  c.moveTo(a.x, a.y)
  c.lineTo(b.x, b.y)
  c.lineWidth = width
  c.strokeStyle = color
  c.stroke()
}
export function guides(
  c: Context,
  o: Point,
  targets: Box[],
  p: Params,
  g: Guides,
  enemies: Box[],
  skyHero?: Box,
) {
  if (!targets.length || !(g.area || g.origin || g.bounds || g.coordinates)) return
  const w = c.canvas.width / c.getTransform().a,
    h = c.canvas.height / c.getTransform().d
  const areas =
    skyHero && (p.meteorRain || p.wrath || p.storm || p.hail)
      ? sealAreas(skyHero, targets, [], 0, w, h, p, true)
      : []
  const skyArea = areas[areas.length - 1] ?? (skyHero ? cover(skyHero, targets, w, p) : undefined)
  if (skyArea) o = { x: skyArea.x, y: 14 }
  c.save()
  const color = '#68f5fa'
  if (g.bounds) {
    c.setLineDash([7, 4])
    c.strokeStyle = '#f3b949'
    c.lineWidth = 3
    c.strokeRect(3, 3, w - 6, h - 6)
    c.setLineDash([])
  }
  if (g.origin) {
    ellipse(c, o, 9, 9, color, 2)
    segment(c, { x: o.x - 14, y: o.y }, { x: o.x + 14, y: o.y }, color, 1.5)
    segment(c, { x: o.x, y: o.y - 14 }, { x: o.x, y: o.y + 14 }, color, 1.5)
  }
  if (g.coordinates)
    for (const box of targets) {
      const dest = point(box)
      dot(c, dest, 4, color)
      const stacked = enemies.some((other) => other !== box && other.y + other.height < box.y)
      const x = stacked ? dest.x - Math.min(77, w * 0.057) : dest.x
      const y = stacked ? box.y + 12 : box.y - 12
      c.fillStyle = '#101923e6'
      c.fillRect(x - 36, y - 10, 72, 20)
      c.fillStyle = color
      c.font = 'bold 13px monospace'
      c.textAlign = 'center'
      c.fillText(Math.round(dest.x) + ', ' + Math.round(dest.y), x, y + 4)
    }
  if (g.area) {
    c.setLineDash([5, 3])
    for (const set of p.shape === 'individual' && p.target !== 'all'
      ? targets.map((t) => [t])
      : [targets]) {
      const a = skyArea ?? footprint(set, p)
      if (p.shape === 'line' || p.shape === 'cone') {
        if (p.target === 'all') ellipse(c, a, a.rx, a.ry, color, 2)
        const width = p.shape === 'cone' ? 0 : a.ry / 2
        c.beginPath()
        c.moveTo(o.x, o.y - width)
        c.lineTo(a.x + a.rx, a.y - a.ry)
        c.lineTo(a.x + a.rx, a.y + a.ry)
        c.lineTo(o.x, o.y + width)
        c.closePath()
        c.lineWidth = 2
        c.strokeStyle = color
        c.stroke()
      } else ellipse(c, a, a.rx, a.ry, color, 2)
      c.fillStyle = color + '22'
      c.fill()
    }
  }
  c.restore()
}
export function hitTime(timeline: Timing[]) {
  return (timeline.find((r) => r.phase === 'Execução' || r.phase === 'Queda') ?? timeline[0]).end
}
export function renderDemo(f: SceneFrame) {
  const { hero, targets, params: p, layers: l, time: t, timeline } = f
  const n = (k: string, d = 0) => Number(p[k] ?? d)
  const color = (k: string) => String(p[k])
  const noise = (i: number) => noiseAt(i + Number(p.seed ?? 0))
  const src = origin(hero, p),
    area = footprint(targets, p)
  guides(l.debug, src, targets, p, f.guides, f.enemies)
  if (t <= 0 || t >= n('duration') * 1000) return 0
  const launch = timeline.find((r) => r.phase === 'Execução')!
  const hit = hitTime(timeline),
    elapsed = t - hit,
    sec = t / 1000
  const fade = timeline.find((r) => r.phase === 'Dissipação')
  const alpha =
    ((n('opacity') / 100) *
      (fade ? clamp((fade.end - t) / (fade.end - fade.start)) : 1) *
      n('intensity')) /
    100
  const energy = n('light') / 100,
    scale = n('scale'),
    speed = n('speed')
  const main = color('primary'),
    secondary = color('secondary')
  for (const c of Object.values(l)) {
    c.save()
    c.globalAlpha = alpha
    c.globalCompositeOperation = color('blend') as GlobalCompositeOperation
  }
  if (p.ring && !p.sealEnabled && !p.noCircle) {
    const sets =
      p.anchor === 'enemies'
        ? f.enemies.map((b) => [b])
        : p.anchor === 'hero'
          ? [[hero]]
          : p.anchor === 'area'
            ? [targets]
            : targets.map((b) => [b])
    for (const set of sets) {
      const a = footprint(set, p)
      const grow = clamp(sec / n('formation')),
        fadeOut = 1 - clamp((sec - n('formation') - n('hold')) / n('ringFade'))
      const size = n('ringSize') * scale * (1 + Math.sin(sec * 6) * n('pulse') * 0.001)
      const c = l.circle
      c.save()
      c.globalAlpha *= (fadeOut * n('ringLight')) / 100
      c.shadowColor = color('ringColor')
      c.shadowBlur = 10 * energy
      c.translate(a.x, a.y)
      c.scale(size, (size * a.ry) / a.rx)
      c.rotate(((n('rotation') + sec * n('spin')) * Math.PI) / 180)
      if (p.ringType === 'dashed') c.setLineDash([12, 6])
      if (p.star || p.symbols || p.runes) {
        sigil(c, { x: 0, y: 0, rx: a.rx, ry: a.rx }, 0, grow, {
          ...p,
          primary: p.ringColor,
          secondary: p.ringAccent,
        })
        c.restore()
        continue
      }
      const zero = { x: 0, y: 0 }
      ellipse(c, zero, a.rx, a.rx, color('ringColor'), n('line') * 2, grow)
      if (p.rings || p.ringType === 'double')
        ellipse(c, zero, a.rx * 0.83, a.rx * 0.83, color('ringAccent'), n('line'), grow)
      c.restore()
    }
  }
  const power = clamp(t / Math.max(1, launch.start))
  if (t < hit && p.target !== 'self')
    glow(l.aura, src, 34 * power * scale, main, energy * (t > launch.start ? 0.32 : 1))
  const dests = targets.map((b, i) => {
    const pos = point(b, 0.44, 0.48)
    if (p.distribution === 'center') return { ...area, y: area.y - b.height * 0.5 }
    if (p.distribution === 'spread')
      return {
        x: area.x + area.rx * Math.cos((i * tau) / targets.length),
        y: area.y + area.ry * Math.sin((i * tau) / targets.length),
      }
    return { x: pos.x + n('dx'), y: pos.y + n('dy') }
  })
  const count = n('projectiles', n('meteors', 1))
  const flight = hit - launch.start
  const path = (dest: Point, u: number, i: number) => {
    const lift =
      Math.sin(u * Math.PI) *
      (Math.sin((n('angle') * Math.PI) / 180) * Math.abs(dest.x - src.x) * 0.55 +
        (noise(i) - 0.5) * n('randomness'))
    return {
      x: src.x + (dest.x - src.x) * u,
      y:
        src.y + (dest.y - src.y) * u - lift + u * (noise(i + 5) - 0.5) * (100 - n('accuracy', 100)),
    }
  }
  const progress = clamp((t - launch.start) / flight)
  const travel = (u: number) => Math.pow(u, 1 / (n('flight', 1) * speed))
  if (t >= launch.start && t < hit && p.target !== 'self') {
    for (const dest of dests)
      for (let i = 0; i < count; i++) {
        const delay = i * Math.min(n('interval'), (flight * 0.8) / Math.max(1, count - 1))
        if (t < launch.start + delay) continue
        const u = travel((t - launch.start - delay) / (flight - delay))
        const head = path(dest, u, i),
          r = n('size', 25) * scale * 0.5
        const trail = n('length', 110) / Math.max(100, Math.hypot(dest.x - src.x, dest.y - src.y))
        const c = l.projectile
        if (p.trail !== false) {
          c.save()
          c.lineCap = 'round'
          for (let j = 24; j > 0; j--) {
            const k = 1 - j / 25
            const a = path(dest, Math.max(0, u - (trail * j) / 24), i),
              b = path(dest, Math.max(0, u - (trail * (j - 1)) / 24), i)
            c.globalAlpha = alpha * k * 0.3
            segment(c, a, b, color('trailColor'), r * k * 1.6)
            c.globalAlpha = alpha * k * 0.8
            segment(c, a, b, secondary, r * k * 0.46)
          }
          c.restore()
        }
        glow(c, head, r * 3.6, main, n('glow') / 100)
        glow(c, head, r * 1.45, secondary, energy)
        dot(c, head, r * 0.55, '#fffce1')
      }
  }
  const impact = clamp(elapsed / Math.max(1, n('duration') * 1000 - hit))
  if (elapsed >= 0)
    for (const dest of dests) {
      const radius = n('blastSize', 45) * scale,
        c = l.impact
      c.save()
      c.globalAlpha *= ((1 - impact) * n('blastPower', 80)) / 100
      if (p.explosion) glow(c, dest, radius * (0.45 + impact), color('impactColor'), energy)
      if (p.flash) glow(c, dest, radius * 1.4, secondary, 1 - elapsed / 135)
      if (p.wave)
        ellipse(c, dest, radius * impact * 1.6, radius * impact * 1.6, secondary, 3 * (1 - impact))
      if (p.smoke) glow(c, { x: dest.x, y: dest.y - impact * 60 }, radius * 0.8, '#afa498', 0.35)
      if (p.residue && dest === dests[0]) ellipse(l.ground, area, area.rx, area.ry, main, 2)
      c.restore()
    }
  const cap = Math.min(f.limit, n('particles'), n('limit'))
  const c = l.particles
  let active = 0
  // Recalcula sementes fixas em vez de acumular emissores ao buscar um quadro.
  for (let i = 0; i < cap; i++) {
    const j = i % targets.length,
      target = targets[j]
    const angle = noise(i * 7 + 1) * tau
    const age = ((sec * speed) / n('lifetime') + noise(i)) % 1
    const spread = n('spread'),
      v = n('particleSpeed') * scale,
      rise = p.ring && p.rising && i % 4 === 0
    let pos: Point
    if (elapsed >= 0) {
      if (p.sparks === false && !p.shards) continue
      const d = impact * (v + spread) * noise(i + 1)
      pos = {
        x: dests[j].x + Math.cos(angle) * d,
        y: dests[j].y + Math.sin(angle) * d + n('gravity') * impact ** 2,
      }
    } else if (rise || p.target === 'self') {
      const feet = point(target, 0.5, 1)
      pos = { x: feet.x + Math.cos(angle) * spread, y: feet.y - age * v * n('lifetime') }
    } else {
      const u = travel(progress)
      const a = path(dests[j], Math.max(0, u - age * 0.38), 0)
      const d = (progress ? age : 0.5) * spread * noise(i + 2)
      pos = {
        x: a.x + Math.cos(angle) * d,
        y: a.y + Math.sin(angle) * d - age * v * 0.25 + n('gravity') * age ** 2 * 0.2,
      }
    }
    const r = (n('minSize') + (n('maxSize') - n('minSize')) * noise(i + 5)) * scale
    const shade = color('particleColor')
    c.globalAlpha =
      ((alpha * n('particleOpacity')) / 100) * (elapsed >= 0 ? 1 - impact : power * (1 - age))
    if (n('particleGlow') && i < 120) glow(c, pos, r * 3, shade, n('particleGlow') / 150)
    if (p.shards && elapsed >= 0) {
      c.fillStyle = shade
      c.fillRect(pos.x, pos.y, r * 2, r * 2)
    } else if (p.streak)
      segment(
        c,
        pos,
        {
          x: pos.x + (elapsed >= 0 ? Math.cos(angle) * 6 : rise ? 0 : -6),
          y: pos.y + (elapsed >= 0 ? Math.sin(angle) * 6 : 3),
        },
        shade,
        r,
      )
    else dot(c, pos, r, shade)
    active++
  }
  for (const ctx of Object.values(l)) ctx.restore()
  return active
}



export type Trial = 'circle' | 'cast' | 'attack' | 'full'
export type CastStep = { phase: string; start: number; end: number }
export const isolated = (trial: Trial) => trial === 'circle' || trial === 'cast'
export function releaseTime(rows: Timing[]) {
  return rows.find((r) => r.phase === 'Queda' || r.phase === 'Execução')!.start
}
export function castingSteps(p: Params, rows: Timing[], solo: boolean): CastStep[] {
  if (p.shot||p.physical) return rows
  if (p.mage) {
    const release = rows[0].end
    return Array.from({ length: 9 }, (_, i) => ({
      phase: i === 6 ? 'Liberação' : 'Formação',
      start: i < 6 ? 0 : release,
      end: i < 6 ? release : rows[rows.length - 1].end,
    }))
  }
  const form = Number(p.sealForm),
    charge = Number(p.sealCharge)
  const release = solo ? form + charge : releaseTime(rows)
  const first =
      (p.wrath || p.storm || p.hail) && !solo ? rows[0].end : (release * form) / (form + charge),
    hold = Number(p.sealHold),
    fade = Number(p.sealFade)
  const available = solo ? Infinity : rows[rows.length - 1].end - release
  const pulse = Math.min(180, available * 0.4)
  const end = release + Math.min(available, pulse + hold + fade)
  const startFade = Math.max(release + pulse, end - fade)
  const steps = [
    'Contorno',
    'Anéis',
    'Runas',
    'Luz',
    'Rotação',
    'Acúmulo',
    'Pulso',
    'Permanência',
    'Dissipação',
  ]
  const edges = [
    0,
    first * 0.28,
    first * 0.51,
    first * 0.77,
    first * 0.91,
    first,
    release,
    release + pulse,
    startFade,
    end,
  ]
  if ((p.meteorRain || p.blizzard || p.wrath || p.storm || p.hail) && !solo) {
    edges[8] =
      p.wrath || p.storm || p.hail
        ? rows[3].end
        : Math.max(startFade, p.blizzard ? rows[3].end : rows[2].end)
    edges[9] = p.wrath ? rows[4].end : Math.min(rows[4].end, edges[8] + fade)
  }
  return steps.map((phase, i) => ({ phase, start: edges[i], end: edges[i + 1] }))
}
export function castEvents(steps: CastStep[], from: number, to: number) {
  return steps
    .filter((s) => from < s.start && s.start <= to)
    .map((s) => ({ phase: s.phase, at: s.start, release: s.phase === 'Pulso' }))
}
export function previewTrack(p: Params, rows: Timing[], trial: Trial) {
  const steps = castingSteps(p, rows, isolated(trial))
  const offset = trial === 'attack' ? releaseTime(rows) : 0
  const track = isolated(trial)
    ? steps
    : rows
        .filter((r) => r.end > offset)
        .map((r) => ({ ...r, start: r.start - offset, end: r.end - offset }))
  return { steps, offset, track }
}




// Desenho em um disco de raio 100. A projeção é aplicada só no momento da pintura.
const ornaments = new Map<string, Path2D>()
function memoPath(key: string, draw: (path: Path2D) => void) {
  const cached = ornaments.get(key)
  if (cached) return cached
  const path = new Path2D()
  draw(path)
  if (ornaments.size >= 96) ornaments.delete(ornaments.keys().next().value!)
  ornaments.set(key, path)
  return path
}
function radialPath(p: Path2D, angle: number, ...points: number[]) {
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  for (let i = 0; i < points.length; i += 2) {
    const x = points[i] * cos - points[i + 1] * sin,
      y = points[i] * sin + points[i + 1] * cos
    if (i) p.lineTo(x, y)
    else p.moveTo(x, y)
  }
}
function polygon(p: Path2D, n: number, r: number, skip = 1, phase = -turn / 4) {
  for (let i = 0; i < n; i++) {
    const a = phase + (turn * i * skip) / n
    if (i) p.lineTo(r * Math.cos(a), r * Math.sin(a))
    else p.moveTo(r * Math.cos(a), r * Math.sin(a))
  }
  p.closePath()
}
function motif(shape: string) {
  return memoPath('shape/' + shape, (p) => {
    if (shape === 'star') polygon(p, 5, 70, 2)
    if (shape === 'crystal') {
      polygon(p, 6, 22)
      for (let i = 0; i < 6; i++) {
        const a = (i * turn) / 6
        radialPath(p, a, 0, -8, 0, -72)
        for (const sign of [-1, 1]) {
          radialPath(p, a, 0, -33, sign * 14, -48, sign * 12, -57)
          radialPath(p, a, 0, -50, sign * 10, -61)
          radialPath(p, a, 0, -24, sign * 8, -40, 0, -67)
          radialPath(p, a, sign * 14, -48, sign * 21, -50)
        }
        radialPath(p, a + turn / 12, 0, -19, 6, -34, 0, -53, -6, -34, 0, -19)
      }
    }
    if (shape === 'angle') {
      for (let i = 0; i < 5; i++) {
        const a = (i * turn) / 5
        radialPath(p, a, 0, -9, 28, -43, 10, -39, 16, -67, -15, -29, 2, -31, 0, -9)
        radialPath(p, a, 18, -60, 35, -48, 42, -50)
      }
    }
    if (shape === 'void') {
      for (let i = 0; i < 6; i++) {
        const a = (turn * i) / 6
        p.moveTo(Math.cos(a) * 64, Math.sin(a) * 64)
        p.arc(30 * Math.cos(a), 30 * Math.sin(a), 34, a, a + turn * 0.42)
        radialPath(p, a, 0, -18, 8, -33, 0, -58, -8, -33, 0, -18)
      }
    }
    if (shape === 'rays' || shape === 'fang') {
      const sun = shape === 'rays',
        n = sun ? 16 : 8
      for (let i = 0; i < n; i++) {
        const a = (turn * i) / n
        const r = i % 2 ? 51 : 70
        if (sun) radialPath(p, a, 0, -14, 5, -29, 0, -r, -5, -29, 0, -14)
        else radialPath(p, a, -7, -22, 18, -52, 7, -45, 12, -70, -19, -34, -8, -40, -7, -22)
      }
      polygon(p, n, 18)
    }
    if (shape === 'leaf') {
      for (let i = 0; i < 5; i++) {
        const a = (turn * i) / 5,
          c = Math.cos(a),
          s = Math.sin(a)
        const pos = (x: number, y: number): [number, number] => [x * c - y * s, x * s + y * c]
        p.moveTo(...pos(0, -8))
        p.bezierCurveTo(...pos(-28, -33), ...pos(-11, -50), ...pos(9, -68))
        p.bezierCurveTo(...pos(11, -44), ...pos(27, -38), ...pos(0, -8))
        p.quadraticCurveTo(...pos(-12, -26), ...pos(5, -54))
        p.moveTo(...pos(15, -14))
        p.bezierCurveTo(...pos(57, -39), ...pos(19, -56), ...pos(22, -34))
      }
    }
    if (shape === 'stone') {
      polygon(p, 4, 68)
      polygon(p, 4, 68, 1, turn / 8)
      polygon(p, 8, 33)
      for (let i = 0; i < 8; i++) radialPath(p, (i * turn) / 8, -6, -48, 0, -57, 6, -48, 0, -40, -6, -48)
    }
  })
}
function glyphBand(n: number, seed: number) {
  return memoPath('band/' + n + '/' + seed, (path) => {
    const half = Math.min(4, 144 / n)
    for (let i = 0; i < n; i++) {
      const a = (i * turn) / n,
        kind = Math.floor(sample(seed, i) * 32)
      radialPath(path, a, 0, -82, 0, -94)
      if (kind & 1) radialPath(path, a, -half, -91, 0, -94, half, -91, 0, -88, -half, -91)
      else radialPath(path, a, -half, -94, 0, -89, half, -94)
      if (kind & 2) radialPath(path, a, -half, -83, 0, -87, half, -83)
      if (kind & 4) radialPath(path, a, -half, -87, half, -90)
      if (kind & 8) radialPath(path, a, -half, -86, half, -86)
      if (kind & 16) radialPath(path, a, -half, -93, -half, -89)
    }
  })
}
export function drawSeal(
  c: Ink,
  p: Params,
  radius: number,
  seconds: number,
  form: number,
  energy: number,
  pulse: number,
  icon = false,
) {
  const n = (k: string) => Number(p[k])
  const color = String(p.sealPrimary),
    accent = String(p.sealAccent)
  const w = icon ? 2.7 : Math.min(3.2, n('sealLine') * Math.sqrt(92 / radius))
  const spin = p.sealTurn
    ? ((p.sealDirection === 'ccw' ? -1 : 1) * n('sealRPM') * seconds * turn) / 360
    : 0
  const internal = (p.sealDirection === 'opposed' ? -0.78 : 0.6) * spin
  const power = p.sealLight ? (n('sealGlow') / 100) * energy : 0
  const line = (path: Path2D, tint: string, thickness: number, alpha = 1) => {
    const old = c.globalAlpha
    c.globalAlpha = old * unit(alpha)
    c.strokeStyle = tint
    c.lineWidth = w * thickness
    c.stroke(path)
    c.globalAlpha = old
  }
  const arc = (r: number, f: number, tint: string, width: number, alpha: number) => {
    if (f <= 0) return
    const path =
      f === 1 ? memoPath('circle/' + r, (p) => p.arc(0, 0, r, -turn * 0.25, turn * 0.75)) : new Path2D()
    if (f < 1) path.arc(0, 0, r, -turn * 0.25, turn * (f - 0.25))
    line(path, tint, width, alpha)
  }
  c.save()
  c.lineJoin = 'round'
  c.lineCap = 'round'
  const outer = smooth(form / 0.28),
    inside = smooth((form - 0.28) / 0.23),
    symbols = smooth((form - 0.51) / 0.26)
  c.rotate(spin)
  if (p.sealOuter) {
    if (power) arc(100, outer, color, 6, 0.19 * power)
    arc(100, outer, color, 2.1, 1)
    arc(100, outer, '#ffffff', 0.54, 0.72)
    arc(96, outer, accent, 0.75, 0.91)
    c.setLineDash([1.7, 3.2])
    arc(104, outer, color, 1.6, 0.88)
    c.setLineDash([])
  }
  if (p.sealInner) {
    const rings = n('sealRings')
    for (let i = 0; i < rings; i++) {
      const radius = 79 - (i * 63) / rings
      arc(
        radius,
        smooth(inside * 1.5 - (i * 0.5) / rings),
        i % 2 ? accent : color,
        i ? 0.72 : 1.45,
        i ? 0.64 : 0.96,
      )
    }
  }
  if (symbols > 0) {
    c.save()
    if (symbols < 1) {
      c.beginPath()
      c.moveTo(0, 0)
      c.arc(0, 0, 112, -turn * 0.25, turn * (symbols - 0.25))
      c.closePath()
      c.clip()
    }
    if (p.sealGlyphs && !icon) {
      const glyphs = glyphBand(n('sealRunes'), n('sealSeed'))
      line(glyphs, accent, 0.9, 0.94)
      if (power) line(glyphs, color, 2.8, 0.15 * power)
    }
    c.rotate(internal - spin)
    const shape = String(p.sealShape)
    if (shape !== 'none' && shape !== 'star') {
      const core = motif(shape)
      if (power) line(core, color, 4, 0.15 * power)
      line(core, color, shape === 'stone' ? 2.1 : 1.34)
      line(core, '#ffffff', 0.47, 0.5 + power * 0.34)
    }
    if (p.sealStar) {
      const star = motif('star')
      if (power) line(star, color, 5, 0.22 * power)
      line(star, accent, 1.4)
    }
    c.restore()
  }
  if (p.sealWaves && !icon && energy) {
    const u = (seconds * (p.sealModel === 'fury' ? 1.88 : 0.62)) % 1
    arc(17 + 80 * u, 1, accent, 1.4, (1 - u) * energy)
    if (pulse > 0) arc(72 + 39 * pulse, 1, '#ffffff', 2.2, 1 - pulse)
  }
  c.restore()
}








export type SealArea = Oval & { left: number; right: number; anchors: Box[] }
export type CastFrame = SkyFrame & {
  primary?: number
  allies?: Box[]
  anchors?: boolean
  trial?: Trial
  steps?: CastStep[]
}
export function sealAreas(
  hero: Box,
  enemies: Box[],
  allies: Box[],
  primary: number,
  width: number,
  height: number,
  p: Params,
  fullArea: boolean,
): SealArea[] {
  const out: SealArea[] = []
  const place = (p.wrath || p.storm || p.hail) && fullArea ? 'all' : String(p.sealPlace)
  const scale =
      (Number(p.sealScale) / 100) *
      (p.wrath || p.storm || p.hail
        ? Number(p.coverage) / 100
        : p.meteorRain
          ? Number(p.coverage) / 115
          : 1),
    tilt = Number(p.sealTilt) / 100,
    padding = Number(p.sealMargin)
  const nearest = Math.min(...enemies.map((b) => b.x), width)
  const rightEdge = Math.max(...[hero, ...allies].map((b) => b.x + b.width))
  const split = Math.min(nearest, rightEdge + Math.max(0, nearest - rightEdge) * 0.28)
  function group(actors: Box[], friend: boolean, custom = false) {
    if (!actors.length) return
    const left = friend ? 0 : split,
      right = friend ? split : width
    const single = actors.length === 1
    let x: number, y: number, rx: number, ry: number
    if (custom && !fullArea) {
      const base = cover(hero, actors, width, { ...p, padding, auto: true })
      x = Math.min(right - 6, Math.max(left + 6, base.x + Number(p.sealX)))
      y = Math.min(height, Math.max(0, base.y + Number(p.sealY)))
      rx = Math.min(x - left, right - x, Number(p.sealWidth) * scale)
      ry = rx * tilt
    } else {
      const options = {
        ...p,
        padding,
        auto: custom ? false : !fullArea || p.auto,
        radius: custom ? Number(p.sealWidth) : Number(p.radius ?? 0),
        ry: custom ? Number(p.sealWidth) * tilt : Number(p.ry ?? 0),
        dx: custom ? p.sealX : p.dx,
        dy: custom ? p.sealY : p.dy,
      }
      // Mantém o centro perto dos pés mesmo quando o deslocamento solicitado
      // exigiria uma elipse quase vertical para preservar a cobertura.
      if (fullArea && !options.auto) {
        const baseline = cover(hero, actors, width, { ...options, auto: true })
        const clamp = (v: number, r: number) => Math.max(-r, Math.min(r, v))
        options.dx = clamp(Number(options.dx), baseline.rx * 0.3)
        options.dy = clamp(Number(options.dy), baseline.ry * 0.35)
      }
      const a = cover(friend ? { x: 0, y: 0, width: 0, height: 0 } : hero, actors, right, options)
      x = a.x
      y = p.wrath
        ? (Math.min(...actors.map((b) => b.y + b.height)) +
            Math.max(...actors.map((b) => b.y + b.height))) /
          2
        : a.y
      const minRx = Math.max(...actors.map((b) => Math.max(x - b.x, b.x + b.width - x)))
      const requested = single ? Math.max(a.rx, actors[0].width * 0.63 + padding) : a.rx
      rx = Math.min(
        x - left,
        right - x,
        Math.max(single && options.auto ? minRx : a.rx, requested * scale),
      )
      const baseRy =
        rx *
        tilt *
        (p.meteorRain || p.wrath || p.storm || p.hail ? Math.max(1, (requested * scale) / rx) : 1)
      ry = Math.max(baseRy, options.auto ? 0 : Number(options.ry))
      // A perspectiva é limitada pela cobertura mínima de cada base.
      for (const b of actors) {
        const u = Math.max(x - b.x, b.x + b.width - x) / Math.max(1, rx)
        ry = Math.max(ry, Math.abs(y - b.y - b.height) / Math.sqrt(Math.max(0.0001, 1 - u * u)))
      }
      if (!single) ry = Math.max(ry, a.ry * (1 + (tilt - 0.32) * 0.46))
    }
    if (rx > 0 && ry > 0) out.push({ x, y, rx, ry, left, right, anchors: actors })
  }
  if (place === 'dual' || place === 'hero' || place === 'allies')
    group(place === 'allies' ? [hero, ...allies] : [hero], true)
  if (fullArea || ['dual', 'all', 'custom', 'single'].includes(place)) {
    const targets = place === 'single' && !fullArea ? enemies.slice(primary, primary + 1) : enemies
    group(targets, false, place === 'custom')
  }
  return out
}
function sealWeather(c: Ink, a: Oval, p: Params, t: number, seed: number, detail: number) {
  const color = String(p.sealPrimary),
    accent = String(p.sealAccent),
    model = p.sealModel
  const { x, y, rx, ry } = a
  if (p.sealMist) mist(c, a, t, model === 'dark' ? '#401064' : color)
  if (model === 'earth') groundMark(c, x, y, rx, seed, accent)
  if (model === 'volt') {
    for (let i = 0; i < detail; i++) {
      const at = (i * turn) / detail + t * 1.4
      const pos = (b: number) => ({
        x: x + Math.cos(b) * rx * 0.86,
        y: y + Math.sin(b) * ry * 0.86,
      })
      bolt(c, pos(at), pos(at + 0.65), seed + i + Math.floor(t * 10), color, false)
    }
  }
  if (model === 'fire') {
    for (let i = 0; i < detail * 3; i++) {
      const u = (i * turn) / (3 * detail),
        cx = x + rx * 0.75 * Math.cos(u),
        cy = y + ry * 0.76 * Math.sin(u)
      const f = Math.sin(t * 5 + u) * 6
      c.beginPath()
      c.moveTo(cx, cy)
      c.bezierCurveTo(cx + f, cy - 9, cx - f, cy - 15, cx + f, cy - 19 - Math.abs(f))
      stroke(c, accent, 1.7, 0.45)
    }
  }
  if (model === 'holy' || model === 'fury') {
    for (let i = 0; i < detail * 4; i++) {
      const k = (i * turn) / (detail * 4),
        d = 0.6 + 0.25 * Math.sin(k * 3 + t * 3)
      light(
        c,
        x + rx * Math.cos(k) * d,
        y + ry * Math.sin(k) * d - ry * 0.36,
        Math.max(2, rx * 0.023),
        accent,
        0.5,
        7 + 7 * sample(seed, i),
      )
    }
  }
  if (model === 'nature' || model === 'dark' || model === 'ice') {
    for (let i = 0; i < detail * 3; i++) {
      const u = (i * turn) / (detail * 3) + t * 0.28
      const px = x + Math.sin(u) * rx * 0.69,
        py = y + Math.cos(u) * ry * 0.69
      if (model === 'ice') snowflake(c, px, py, 3 + sample(seed, i) * 3, accent)
      else light(c, px, py, rx * 0.18, model === 'dark' ? '#240030' : accent, 0.55, 0.52)
    }
  }
}
function markAnchors(c: Ink, a: SealArea) {
  c.save()
  c.setLineDash([5, 4])
  wave(c, a.x, a.y, a.rx, a.ry / a.rx, '#ffdf77', 2)
  c.setLineDash([])
  for (const b of a.anchors) {
    const x = b.x + b.width / 2,
      y = b.y + b.height
    wave(c, x, y, 7, 1, '#60fcff', 2)
    c.beginPath()
    c.moveTo(x - 11, y)
    c.lineTo(x + 11, y)
    c.moveTo(x, y - 11)
    c.lineTo(x, y + 11)
    stroke(c, '#ffffff', 1)
  }
  c.restore()
}
export class Conjuration {
  private emitter = new Emitter()
  render(f: CastFrame) {
    const { hero, enemies, params: p, layers: l, time: ms } = f
    const trial = f.trial ?? 'full',
      solo = isolated(trial)
    if (trial === 'attack' || (!p.sealEnabled && !solo)) return 0
    const steps = f.steps ?? castingSteps(p, f.timeline, solo),
      end = steps[8].end
    const active = ms > 0 && ms < end
    if (!active && !f.anchors) return 0
    const c = l.circle,
      w = c.canvas.width / c.getTransform().a,
      h = c.canvas.height / c.getTransform().d
    const areas = sealAreas(
      hero,
      enemies,
      f.allies ?? [],
      f.primary ?? 0,
      w,
      h,
      p,
      !!p.sky && !solo,
    )
    if (f.anchors) for (const a of areas) markAnchors(l.debug, a)
    if (!active || !areas.length) return 0
    const n = (key: string) => Number(p[key])
    const color = String(p.sealPrimary),
      accent = String(p.sealAccent),
      seed = n('sealSeed')
    const form = unit(ms / Math.max(1, steps[4].end)),
      t = Math.max(0, ms - steps[4].start) / 1000
    const energy = smooth((form - 0.77) / 0.23),
      charged = smooth((ms - steps[5].start) / Math.max(1, steps[5].end - steps[5].start))
    const fade = 1 - smooth((ms - steps[8].start) / Math.max(1, end - steps[8].start))
    const u = unit((ms - steps[6].start) / Math.max(1, steps[6].end - steps[6].start))
    const soloRing = trial === 'circle'
    const burst = soloRing ? 0 : Math.sin(Math.PI * u)
    const pace = p.sealModel === 'fury' ? 11 : 4
    const intensity = n('sealPulse') * 0.01
    const beat = 0.5 + 0.5 * Math.sin(t * pace)
    const strength = p.meteorRain
      ? (n('opacity') * n('intensity')) / 10000
      : p.blizzard || p.wrath || p.storm || p.hail
        ? n('intensity') / 100
        : 1
    const alpha = strength * ((fade * n('sealAlpha')) / 100) * (1 - intensity * 0.23 * (1 - beat))
    const detail = f.limit > 320 ? 3 : f.limit > 120 ? 2 : 1
    const env = n('sealEnvironment') / 100
    const count =
      soloRing || !p.sealEmit || !energy || !env
        ? 0
        : Math.min(n('sealCount'), Math.floor(f.limit * (solo ? 1 : 0.44)))
    const per = Math.floor(count / areas.length)
    const tint = String(p.sealSpark)
    const planes = [l.ground, c, l.behind, l.particles]
    for (const [index, a] of areas.entries()) {
      for (const ctx of planes) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(a.left, 0, a.right - a.left, h)
        ctx.clip()
        ctx.globalAlpha = alpha
        ctx.globalCompositeOperation = 'lighter'
      }
      const glow = (energy * n('sealGlow')) / 100
      if (p.sealLight && glow) {
        const power = glow * (0.19 + 0.24 * charged + 0.14 * beat * intensity + 0.3 * burst)
        light(l.ground, a.x, a.y, a.rx * 1.12, color, power, a.ry / a.rx)
        light(l.ground, a.x, a.y, a.rx * 0.55, accent, power * 0.62, a.ry / a.rx)
      }
      if (p.sealModel === 'dark') {
        l.ground.save()
        l.ground.globalCompositeOperation = 'source-over'
        light(l.ground, a.x, a.y, a.rx, '#140624', 0.87 * energy, a.ry / a.rx)
        l.ground.restore()
      }
      c.translate(a.x, a.y)
      const swell = 1 + 0.025 * intensity * beat + 0.035 * burst
      c.scale((a.rx * swell) / 100, (a.ry * swell) / 100)
      drawSeal(c, p, a.rx, t, form, energy, soloRing ? 0 : u)
      const back = l.behind
      back.globalAlpha *= energy * env
      if (p.hail && !soloRing && back.globalAlpha > 0) {
        back.save()
        back.globalAlpha *= n('mist') / 100
        mist(back, a, t, color)
        back.restore()
      }
      if (!soloRing && back.globalAlpha > 0) sealWeather(back, a, p, t, seed, detail)
      const fx = l.particles
      this.emitter.emit(seed, per + (index < count % areas.length ? 1 : 0), (i, b, d, e) => {
        const age = (e + t * (0.32 + 0.52 * d) * (p.sealModel === 'fury' ? 1.7 : 1)) % 1
        const angle = turn * b + age * (p.sealModel === 'nature' ? 2.1 : 0.4)
        const r = 0.22 + 0.78 * d
        const x = a.x + Math.cos(angle) * a.rx * r
        const y = a.y + Math.sin(angle) * a.ry * r - age * Math.min(a.rx, 108) * (0.2 + 0.75 * e)
        const size = 1 + d * 2.4
        fx.globalAlpha = alpha * energy * env * Math.sin(Math.PI * age)
        if (i % 4 === 0 && p.sealLight && detail > 1) light(fx, x, y, size * 3.3, color, glow)
        if (p.sealModel === 'ice' || p.sealModel === 'holy') snowflake(fx, x, y, size, tint)
        else if (p.sealModel === 'dark') light(fx, x, y, size * 1.8, tint, 1)
        else {
          fx.fillStyle = tint
          fx.fillRect(
            x,
            y,
            size * 0.69,
            size * (p.sealModel === 'volt' ? 3 : p.sealModel === 'earth' ? 1 : 1.55),
          )
        }
      })
      for (const ctx of planes) ctx.restore()
    }
    return count
  }
}







export const rainModuleId = 'tribo:mago:chuva-de-meteoros:1'

export function meteorPlan(boxes: Box[], area: Oval, p: Params, rows: Timing[]) {
  const seed = Number(p.seed),
    n = Math.max(boxes.length, Number(p.projectiles))
  const row = rows[2],
    span = row.end - row.start
  const manual = !p.automaticInterval
  const cadence = manual
    ? Math.min(Number(p.interval), (span * 0.92) / Math.max(1, n - 1))
    : (span * 0.76) / Math.max(1, n - 1)
  const travel = span - cadence * (n - 1)
  const front = Math.max(...boxes.map((b) => b.y + b.height))
  return Array.from({ length: n }, (_, i) => {
    const rng = (k: number) => sample(seed, i * 97 + k)
    const target = i < boxes.length ? i : null
    const angle = turn * (i * 0.61803399 + seed * 0.0001 + 0.12 * rng(1))
    const d = 0.87 * Math.sqrt(0.09 + 0.91 * rng(2))
    const b = boxes[i]
    const x = b ? b.x + b.width * 0.5 : area.x + Math.cos(angle) * area.rx * d
    const y = b
      ? b.y + b.height
      : Math.min(front + area.ry * 0.12, area.y + Math.sin(angle) * area.ry * d)
    const size = (Number(p.minSize) + (Number(p.maxSize) - Number(p.minSize)) * rng(3)) * 0.01
    const height = Math.max(y + 52, (y * Number(p.altitude)) / 100 + 52 + rng(4) * 27)
    const tilt = Number(p.angle) * (1 + (rng(5) - 0.5) * 0.42)
    const dx = Math.tan((tilt * Math.PI) / 180) * height
    const jitter = manual || i === 0 || i === n - 1 ? 0 : (rng(6) - 0.5) * cadence * 0.32
    const start = row.start + cadence * i + jitter
    const flight = travel * (i === n - 1 ? 1 : 0.78 + 0.22 * rng(7))
    const hit = i === n - 1 ? row.end : start + flight
    return {
      x,
      y,
      height,
      dx,
      target,
      start,
      hit,
      size,
      energy: 0.8 + rng(8) * 0.2,
      seed: Math.floor(1e7 * rng(9)),
    }
  })
}
export type RainDrop = ReturnType<typeof meteorPlan>[number]
export function meteorOffset(p: Params, ms: number, plan: RainDrop[]) {
  const duration = Number(p.shakeTime),
    amplitude = Number(p.shake)
  let best = 0,
    phase = 0
  for (const h of plan) {
    const age = (ms - h.hit) / duration
    if (age < 0 || age >= 1) continue
    const strength = unit((h.size * h.energy - 0.49) * 3) * Math.pow(1 - age, 2)
    if (strength > best) {
      best = strength
      phase = age * 16 + h.seed
    }
  }
  return {
    x: amplitude * best * 0.52 * Math.sin(phase),
    y: amplitude * best * 0.82 * Math.cos(phase * 1.15),
  }
}
export function rainGeometry(
  hero: Box,
  enemies: Box[],
  allies: Box[],
  width: number,
  height: number,
  p: Params,
  rows: Timing[],
) {
  const areas = sealAreas(hero, enemies, allies, 0, width, height, p, true)
  const area = areas[areas.length - 1] ?? {
    ...cover(hero, enemies, width, p),
    left: hero.x + hero.width,
    right: width,
    anchors: enemies,
  }
  return { area, plan: meteorPlan(enemies, area, p, rows) }
}

// Fragmentos facetados. As juntas de lava giram com a rocha, não com o rastro.
export function basalt(
  c: Ink,
  r: number,
  seed: number,
  heat: string,
  fire: string,
  detail: number,
) {
  const count = detail === 1 ? 8 : 11
  const vertex = (i: number) => {
    const a = (turn * (i % count)) / count
    const d = r * (0.77 + 0.25 * sample(seed, i % count))
    return { x: Math.cos(a) * d, y: Math.sin(a) * d }
  }
  c.lineJoin = 'round'
  for (let j = 0; j < count; j++) {
    const a = vertex(j),
      b = vertex(j + 1)
    c.beginPath()
    c.moveTo(-0.17 * r, -0.22 * r)
    c.lineTo(a.x, a.y)
    c.lineTo(b.x, b.y)
    c.closePath()
    c.fillStyle = ['#25151b', '#50232a', '#813023', '#391822', '#ab3c16'][
      Math.floor(sample(seed, 32 + j) * 5)
    ]
    c.fill()
    c.strokeStyle = '#532026'
    c.lineWidth = 0.65
    c.stroke()
    c.beginPath()
    c.moveTo(a.x, a.y)
    c.lineTo(b.x, b.y)
    c.strokeStyle = a.y > 0 ? heat : fire
    c.lineWidth = Math.max(0.75, r * 0.11)
    c.stroke()
    if (j % 3 === 1) {
      c.beginPath()
      c.moveTo(a.x, a.y)
      c.lineTo(a.x * 0.48 + b.x * 0.18, a.y * 0.58)
      c.lineTo(a.x * 0.27, a.y * 0.29 + r * 0.11)
      c.lineTo(-r * 0.08, -r * 0.16)
      c.strokeStyle = j % 2 ? fire : heat
      c.lineWidth = r * 0.075
      c.stroke()
    }
  }
}

// Duas frequências recortam as bordas das chamas ao redor do núcleo.
export function fireWake(
  c: Ink,
  r: number,
  len: number,
  width: number,
  fire: string,
  core: string,
  t: number,
  flame: number,
  detail: number,
) {
  if (flame <= 0) return
  c.save()
  c.globalAlpha *= unit(flame)
  const base = r * width
  const path = (side: number, scale: number) => {
    for (let j = 0; j <= 12; j++) {
      const u = side > 0 ? j / 12 : 1 - j / 12
      const noise = 0.13 * Math.sin(23 * u + side * 1.5 - t) + 0.1 * Math.sin(43 * u - 1.8 * t)
      const drift = 0.35 * Math.sin(7 * u - t * 0.51) * u + 0.12 * Math.cos(21 * u - t)
      const x = base * (side * scale * (1 - u) ** 0.72 * (1 + noise) + drift)
      const y = -u * len
      if (!j && side === 1) c.moveTo(x, y)
      else c.lineTo(x, y)
    }
  }
  if (len > 1) {
    for (const scale of detail === 1 ? [1.35, 0.63] : [1.8, 1.15, 0.61]) {
      const g = c.createLinearGradient(0, 0, 0, -len)
      g.addColorStop(0, scale < 1 ? '#fffadd' : core)
      g.addColorStop(0.19, scale < 1 ? core : fire + 'eb')
      g.addColorStop(0.54, fire + '8a')
      g.addColorStop(1, fire + '00')
      c.beginPath()
      path(1, scale)
      path(-1, scale)
      c.closePath()
      c.fillStyle = g
      c.fill()
    }
  }
  for (let i = 0; i < 4 + detail * 2; i++) {
    const side = i % 2 ? 1 : -1
    const a = t * 0.76 + i * 3.9,
      cy = Math.sin(a)
    const reach = (1.55 + 1.45 * (0.5 + 0.5 * cy)) * r * flame + Math.min(len * 0.18, 36)
    const edge = side * base * (0.49 + i * 0.07)
    c.beginPath()
    c.moveTo(0, r * 0.72)
    c.quadraticCurveTo(side * r * 1.73, 0, edge, -r * 0.91)
    c.bezierCurveTo(
      edge * 1.27,
      -reach * 0.56,
      edge * 0.48,
      -reach * 0.62,
      edge + base * 0.64 * Math.cos(a),
      -reach,
    )
    c.quadraticCurveTo(edge * 0.52, -reach * 0.46, 0, 0)
    c.fillStyle = i < 4 ? fire + 'a0' : core + 'aa'
    c.fill()
  }
  c.restore()
}

function fissure(
  c: Ink,
  x: number,
  y: number,
  r: number,
  seed: number,
  core: string,
  fire: string,
  fade: number,
) {
  c.save()
  c.translate(x, y)
  c.scale(1, 0.39)
  c.globalAlpha *= fade
  c.globalCompositeOperation = 'source-over'
  light(c, 0, 0, r, '#180f1b', 0.89)
  c.beginPath()
  for (let k = 0; k < 6; k++) {
    const angle = ((k + sample(seed, k) * 0.7) * turn) / 6
    c.moveTo(0, 0)
    for (let j = 1; j <= 4; j++) {
      const t = angle + (sample(seed, 50 + k * 5 + j) - 0.5) * 0.62
      const d = r * j * 0.24 * (0.56 + 0.45 * sample(seed, 90 + k))
      const px = Math.cos(t) * d,
        py = Math.sin(t) * d
      c.lineTo(px, py)
      if (j === 2) {
        c.lineTo(px + r * 0.25 * Math.cos(t + 0.86), py + r * 0.25 * Math.sin(t + 0.86))
        c.moveTo(px, py)
      }
    }
  }
  c.strokeStyle = '#32121b'
  c.lineWidth = 5.5
  c.stroke()
  c.strokeStyle = fire
  c.lineWidth = 2.7
  c.stroke()
  c.strokeStyle = core
  c.lineWidth = 1.05
  c.stroke()
  c.restore()
}

function detonation(
  c: Ink,
  r: number,
  h: RainDrop,
  u: number,
  core: string,
  fire: string,
  p: Params,
  detail: number,
) {
  const burst = 1 - u * u,
    expand = 1 - (1 - u) ** 5
  c.save()
  c.translate(h.x, h.y)
  if (p.wave) wave(c, 0, 0, r * (0.15 + expand), 0.34, core, 2.3 * burst, burst * 0.88)
  if (p.explosion) {
    light(c, 0, -r * 0.11, r * (0.56 + expand * 0.55), fire, burst * 0.86, 0.84)
    if (p.flash && u < 0.22) light(c, 0, 0, r * 0.72, core, 0.53 * (1 - u / 0.22), 0.57)
    const n = 4 + detail * 2
    const g = c.createLinearGradient(0, 0, 0, -r)
    g.addColorStop(0, '#fffbe4')
    g.addColorStop(0.24, core)
    g.addColorStop(0.59, fire + 'e0')
    g.addColorStop(1, fire + '00')
    c.fillStyle = g
    c.globalAlpha *= burst
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.43) / n - 0.5) * 2.5
      const d = r * (0.14 + 0.98 * expand) * (0.52 + 0.49 * sample(h.seed, i + 431))
      const x = Math.sin(a) * d,
        y = -Math.cos(a) * d
      const w = r * (0.07 + 0.09 * sample(h.seed, i + 23)) * burst
      c.beginPath()
      c.moveTo(-w, 0.04 * r)
      c.quadraticCurveTo(0.36 * x - w, 0.26 * y, x, y)
      c.bezierCurveTo(x * 0.51 + w, y * 0.43, x * 0.56 + w, y * 0.17, w, 0)
      c.fill()
    }
    // Bolhas de fogo em expansão na base do jato.
    for (let i = 0; i < detail + 3; i++) {
      const a = (turn * i) / (detail + 3) + h.energy
      const size = r * (0.21 + 0.19 * sample(h.seed, i + 321)) * burst
      const x = r * Math.cos(a) * 0.42 * expand,
        y = -r * (0.14 + 0.2 * Math.sin(a) + u * 0.39) * expand
      light(c, x, y, size, fire, 0.88)
      light(c, x, y, size * 0.68, core, 0.95)
    }
    light(c, 0, 0, r * 0.55, core, 0.94, 0.44)
  }
  c.restore()
}

export function renderMeteors(f: CastFrame, geometry?: ReturnType<typeof rainGeometry>) {
  const { params: p, time: ms, timeline: rows, layers: l, hero, enemies } = f
  if (!enemies.length || !p.opacity || !p.intensity || ms <= 0 || ms >= rows[4].end) return 0
  const num = (key: string) => Number(p[key])
  const air = l.projectile,
    ground = l.ground,
    back = l.behind,
    front = l.impact,
    sparks = l.particles
  const width = air.canvas.width / air.getTransform().a,
    height = air.canvas.height / air.getTransform().d
  const { area, plan } =
    geometry ?? rainGeometry(hero, enemies, f.allies ?? [], width, height, p, rows)
  const fade = 1 - smooth((ms - rows[4].start) / num('fadeMs'))
  const form = smooth(ms / rows[0].end),
    power = smooth((ms - rows[1].start) / num('buildMs'))
  const alpha = (fade * num('opacity') * num('intensity')) / 10000
  const core = String(p.secondary),
    fire = String(p.primary),
    brightness = num('light') / 100
  const scale = Math.min(1, width / 915, height / 380),
    detail = f.limit > 320 ? 3 : f.limit > 110 ? 2 : 1
  const planes = [air, ground, l.circle, back, front, sparks]
  for (const c of planes) {
    c.save()
    c.beginPath()
    c.rect(area.left, 0, width - area.left, height)
    // Qualquer aliado extra também é protegido no módulo exportado.
    for (const a of [hero, ...(f.allies ?? [])])
      if (a.x + a.width > area.left) {
        c.clip()
        c.beginPath()
        c.rect(0, 0, width, height)
        c.rect(a.x, a.y, a.width, a.height)
        c.clip('evenodd')
        c.beginPath()
        c.rect(0, 0, width, height)
      }
    c.clip('evenodd')
    c.globalAlpha = alpha
    c.globalCompositeOperation = 'lighter'
  }
  light(
    ground,
    area.x,
    area.y,
    area.rx * 1.22,
    fire,
    (0.12 * form + 0.31 * power) * brightness,
    area.ry / area.rx,
  )
  light(back, area.x, area.y, area.rx * 1.24, '#e7240b', 0.28 * power * brightness, 0.5)
  // Brilho de ar quente em arcos curtos, sem deslocar os sprites.
  if (detail > 1 && power > 0) {
    for (let i = 0; i < 7; i++) {
      const phase = i * 2.4 + ms * 0.004
      const x = area.x + area.rx * 0.8 * Math.sin(3.75 * i),
        y = area.y + area.ry * 0.65 * Math.cos(i * 4.6)
      back.beginPath()
      back.moveTo(x, y)
      back.bezierCurveTo(
        x + 6 * Math.sin(phase),
        y - 19,
        x - 5 * Math.cos(phase),
        y - 22,
        x + 7 * Math.sin(phase),
        y - 49,
      )
      back.strokeStyle = fire + '23'
      back.lineWidth = 1.8
      back.stroke()
    }
  }
  const gravity = num('gravity') * 0.01
  const alive = plan.filter((h) => ms >= h.start && ms < h.hit + num('hitMs') + num('fadeMs'))
  const share = Math.floor(f.limit / Math.max(1, alive.length))
  let count = 0
  for (const h of alive) {
    const rng = (j: number) => sample(h.seed, j)
    const age = ms - h.hit,
      r = scale * 19 * h.size
    const dx = Math.max(area.left + r - h.x, Math.min(width - r - h.x, h.dx))
    const life = num('hitMs') + num('fadeMs')
    const spread = num('spread') * scale
    const smoke = Math.min(Math.floor(share * 0.28), Math.ceil((num('smokeAmount') * detail) / 3))
    const budget = Math.min(share - smoke, Math.round(num('particles') / Math.max(5, alive.length)))
    if (age < 0) {
      const u = unit((ms - h.start) / (h.hit - h.start)),
        v = u * (1 - gravity) + u * u * gravity
      const x = h.x + dx * (1 - u),
        y = h.y - r - h.height * (1 - v)
      const length = Math.min(num('length') * scale, h.height * v)
      const angle = Math.atan2(dx, h.height * (1 - gravity + 2 * u * gravity))
      const flame = num('flame') / 100,
        t = ms * 0.016 + rng(259) * turn
      air.save()
      air.translate(x, y)
      air.rotate(angle)
      light(air, 0, -r * 0.84, 3.85 * r, fire, 0.78 * brightness * h.energy, 1.58)
      light(air, 0, 0, 2.13 * r, core, 0.98 * brightness * h.energy)
      air.globalCompositeOperation = 'source-over'
      fireWake(air, r, length, num('tailWidth') / 100, fire, core, t, flame, detail)
      for (let j = 0; j < smoke; j++) {
        const q = (ms * 0.0019 + rng(60 + j)) % 1
        light(
          air,
          r * (rng(80 + j) - 0.5) * 3,
          -r - length * q,
          r * (1.43 + 1.96 * q),
          '#68545a',
          0.38 * Math.sin(Math.PI * q),
        )
        count++
      }
      for (let j = 0; j < budget; j++) {
        const q = (ms * 0.0028 + rng(j + 100)) % 1
        air.globalAlpha = alpha * (1 - q)
        air.fillStyle = j % 2 ? fire : core
        air.fillRect(
          (rng(j + 200) - 0.5) * r * (3.6 + q * 3.9),
          -length * q,
          rng(j + 301) * 2 + 0.8,
          1 + 6 * rng(j + 51),
        )
        count++
      }
      air.globalAlpha = alpha
      air.rotate(t * 0.23)
      basalt(air, r, h.seed, core, fire, detail)
      air.restore()
    } else {
      const u = unit(age / life),
        hot = unit(age / num('hitMs'))
      const radius = (scale * num('blastSize') * h.size) / 0.61
      const force = num('blastPower') * 0.01
      const tail = 1 - smooth(u)
      if (p.residue)
        fissure(
          l.circle,
          h.x,
          h.y,
          radius * (0.51 + 0.63 * smooth(hot * 2)),
          h.seed,
          core,
          fire,
          tail * 0.9,
        )
      light(ground, h.x, h.y, radius, fire, tail * 0.48 * brightness * force, 0.42)
      if (hot < 1) {
        front.globalAlpha = alpha * force * (0.55 + 0.36 * h.energy)
        detonation(front, radius, h, hot, core, fire, p, detail)
      }
      back.save()
      back.globalCompositeOperation = 'source-over'
      for (let j = 0; j < smoke; j++) {
        const side = rng(43 + j) - 0.5
        const dust = j % 3 === 0
        const x = h.x + radius * (side * (dust ? 2.1 : 0.84) * smooth(4 * u) + u * 0.48)
        const y = h.y - radius * (dust ? 0.06 : u * (0.86 + rng(21 + j)))
        light(
          back,
          x,
          y,
          radius * (0.18 + u * 0.62),
          dust ? '#bc7150' : '#47373c',
          tail * (dust ? 0.48 : 0.63) * smooth(u * 12),
          dust ? 0.46 : 1,
        )
        count++
      }
      back.restore()
      sparks.save()
      const shards = p.shards ? Math.min(Math.floor((share - smoke) * 0.3), detail + 2) : 0
      for (let j = 0; j < Math.min(share - smoke, budget + shards); j++) {
        const rock = j < shards,
          q = age / Math.min(life, 440 + 820 * rng(60 + j))
        if (q >= 1) continue
        const vx = (rng(37 + j) - 0.5) * 2 * spread,
          vy = (0.28 + 0.85 * rng(92 + j)) * spread
        const x = h.x + vx * q,
          y = h.y - vy * q * (1 - q) * 3.65
        sparks.globalAlpha = alpha * force * (1 - q)
        if (rock) {
          sparks.save()
          sparks.globalCompositeOperation = 'source-over'
          sparks.translate(x, y)
          sparks.rotate(10 * q + j)
          const d = (2 + rng(261 + j) * 4) * scale
          sparks.fillStyle = '#4e2520'
          sparks.fillRect(-d, -d * 0.74, d * 1.8, d * 1.3)
          sparks.fillStyle = fire
          sparks.fillRect(-d, -d * 0.74, d * 1.75, 1)
          sparks.restore()
        } else {
          sparks.beginPath()
          sparks.moveTo(x, y)
          sparks.lineTo(x - vx * 0.031, y + vy * (1 - 2 * q) * 0.073)
          if (j % 4 === 0 && detail > 1) light(sparks, x, y, 6, fire, 0.88)
          sparks.strokeStyle = j % 3 ? core : fire
          sparks.lineWidth = 0.94 + 2 * rng(j + 260)
          sparks.stroke()
        }
        count++
      }
      sparks.restore()
    }
  }
  for (const c of planes) c.restore()
  return count
}





function frostCrystal(c: Ink, r: number, tint: string) {
  c.strokeStyle = tint
  c.lineWidth = Math.max(0.8, r * 0.095)
  c.beginPath()
  for (let i = 0; i < 6; i++) {
    c.rotate(turn / 6)
    c.moveTo(0, 0)
    c.lineTo(0, r)
    for (const side of [-1, 1]) {
      c.moveTo(0, r * 0.54)
      c.lineTo(side * r * 0.27, r * 0.78)
    }
  }
  c.stroke()
}

export function renderBlizzard(f: CastFrame) {
  const { params: p, time: ms, timeline: rows, hero, enemies, layers: l } = f
  if (!enemies.length || ms <= rows[1].start || ms >= rows[4].end) return 0
  const n = (key: string) => Number(p[key]),
    seed = n('seed'),
    random = (i: number) => sample(seed, i)
  const { ground, behind: sky, projectile: air, particles: snow, impact } = l
  const w = ground.canvas.width / ground.getTransform().a,
    h = ground.canvas.height / ground.getTransform().d
  const a = cover(hero, enemies, w, p),
    scale = Math.min(1, w / 920, h / 420)
  const top = h * 0.124,
    span = Math.min(a.rx + 45 * scale, a.x - a.safe, w - a.x + 25 * scale)
  const t = ms / 1000,
    wind = n('wind') / 100,
    gust = n('turbulence') / 100
  const power =
    (smooth((ms - rows[1].start) / n('buildMs')) *
      (1 - smooth((ms - rows[4].start) / n('fadeMs'))) *
      n('intensity')) /
    100
  const front = unit((ms - rows[2].start) / (rows[2].end - rows[2].start))
  const blue = String(p.primary),
    white = String(p.secondary)
  const layers = [sky, ground, air, snow, impact]
  for (const c of layers) {
    c.save()
    c.beginPath()
    c.rect(a.safe, 0, w - a.safe, h)
    c.clip()
    c.globalAlpha = power
    if (c !== sky) c.globalCompositeOperation = 'lighter'
  }
  // Feixes de luz sob a camada de nuvens.
  light(sky, a.x, top, span, blue, 0.48, 1.3)
  sky.save()
  sky.globalAlpha *= n('clouds') / 100
  for (let i = 0; i < 12; i++) {
    const x = a.x + span * 0.84 * Math.sin(i * 4.1 + t * 0.35 * wind),
      r = span * (0.035 + 0.12 * random(i))
    const ray = sky.createLinearGradient(x, top, x, a.y)
    ray.addColorStop(0, blue + '35')
    ray.addColorStop(1, blue + '00')
    sky.fillStyle = ray
    sky.beginPath()
    sky.moveTo(x - r, top)
    sky.lineTo(x + r, top)
    sky.lineTo(x + wind * span * 0.42, a.y)
    sky.fill()
  }
  // Bancos de nuvens em planos diferentes, iluminados pela base.
  for (let i = 0; i < 69; i++) {
    const depth = Math.floor(i / 23),
      u = ((i % 23) - 11) / 11
    const x =
      a.x + span * (u * 0.83 + 0.12 * (random(i + 71) - 0.5) + 0.065 * Math.sin(t * wind * 1.8 + i))
    const y =
      top *
      (1.32 -
        depth * 0.35 +
        0.34 * (random(i + 90) - 0.5) +
        0.16 * Math.cos(t + i * 3.2) -
        u * u * 0.3)
    const r = Math.min(94 * scale, span * 0.46) * (0.28 + random(i + 81) * 0.66)
    sky.save()
    sky.translate(x, y)
    sky.scale(1, 0.48 + 0.38 * random(i + 131))
    const g = sky.createRadialGradient(0, -r * 0.23, 0, 0, 0, r)
    g.addColorStop(0, '#101934')
    g.addColorStop(0.48, '#253e60')
    g.addColorStop(0.71, depth === 0 ? blue + '85' : '#4974999a')
    g.addColorStop(1, white + '00')
    sky.fillStyle = g
    sky.fillRect(-r, -r, 2 * r, 2 * r)
    sky.restore()
  }
  sky.restore()
  for (let i = 0; i < 18; i++) {
    const x = a.x + span * 0.87 * Math.sin(i * 3.78 + t * wind * 0.72)
    const y = a.y + Math.cos(i + t) * a.ry * 0.55 - 16 * scale
    light(
      i % 3 ? sky : impact,
      x,
      y,
      span * 0.56,
      i % 2 ? blue : white,
      (0.23 * front * n('fog')) / 100,
      0.18 + 0.17 * random(i),
    )
  }
  // Filetes curvos de neve suspensa nas rajadas.
  for (let j = 0; j < 9; j++) {
    const age = (t * 0.82 + random(j + 554)) % 1
    const y = top * 1.45 + (a.y - top * 1.45) * random(j + 651)
    if (y > top + front * (a.y - top)) continue
    const x = a.x + span * wind * (age * 2 - 1)
    snow.save()
    snow.translate(x, y)
    snow.scale(wind < 0 ? -1 : 1, 1)
    snow.globalAlpha *= Math.sin(age * Math.PI) * Math.abs(wind) * 0.6
    const ribbon = snow.createLinearGradient(-span * 0.55, 0, span * 0.55, 0)
    ribbon.addColorStop(0, blue + '00')
    ribbon.addColorStop(0.6, white)
    ribbon.addColorStop(1, blue + '00')
    snow.strokeStyle = ribbon
    for (let k = 0; k < 3; k++) {
      snow.beginPath()
      snow.moveTo(-span * 0.55, -12 - k * 7)
      snow.bezierCurveTo(
        -span * 0.1,
        70 * gust,
        span * 0.21,
        -45 * gust + k * 9,
        span * 0.55,
        9 + k * 7,
      )
      snow.lineWidth = scale * (k === 0 ? 2 : 1)
      snow.stroke()
    }
    snow.restore()
  }
  // Posição analítica por floco para permitir busca no tempo e repetição por seed.
  const count = Math.min(n('particles'), f.limit)
  for (let i = 0; i < count; i++) {
    const d = random(i + 900),
      phase = random(i + 2200) * turn
    const v = (random(i + 3200) + t * (0.37 + d * 0.56) * n('fallSpeed')) % 1
    if (v > front) continue
    const u =
      ((random(i + 4200) * 2 +
        v * wind * 0.94 +
        gust * 0.13 * Math.sin(t * 3 + phase + v * 6) +
        2) %
        2) -
      1
    const x = a.x + span * u,
      y = top * 1.25 + v * (a.y - top * 1.25 + a.ry * (d - 0.3))
    const r = ((0.66 + d * d * 1.55) * scale * n('flakeSize')) / 100
    snow.globalAlpha =
      power *
      smooth((1 - Math.abs(u)) * 6) *
      smooth(v * 10) *
      smooth((1 - v) * 7) *
      (0.77 + 0.22 * Math.sin(t * 6 + i))
    if (i % 13 === 0) {
      light(snow, x, y, r * 10, blue, 0.55)
      snow.save()
      snow.translate(x, y)
      snow.rotate(t + i)
      frostCrystal(snow, r * 5.6, white)
      snow.restore()
    } else {
      snow.strokeStyle = i % 4 ? white : blue
      snow.lineWidth = r * 1.66
      snow.lineCap = 'round'
      snow.beginPath()
      snow.moveTo(x, y)
      const len = i % 5 ? r * 0.5 : r * 6
      snow.lineTo(x + len * (wind + gust * 0.55 * Math.cos(t * 3 + phase + v * 6)), y + len)
      snow.stroke()
    }
  }
  for (const [i, b] of strikes(enemies, a, p, rows).entries()) {
    if (ms < b.start) continue
    const age = ms - b.hit
    if (age < 0) {
      const u = (ms - b.start) / (b.hit - b.start),
        dx = Math.max(a.safe - b.x, Math.min(w - b.x, b.dx))
      const x = b.x + dx * (1 - u),
        y = top + (b.y - top) * u
      air.save()
      air.globalAlpha *= smooth(u * 5)
      air.translate(x, y)
      air.rotate(Math.atan2(dx, b.y - top))
      air.scale(scale, scale)
      light(air, 0, 0, 18, blue, 0.86, 2)
      const trail = air.createLinearGradient(0, -98, 0, 0)
      trail.addColorStop(0, blue + '00')
      trail.addColorStop(1, white + 'bd')
      air.fillStyle = trail
      air.beginPath()
      air.moveTo(-5, 0)
      air.lineTo(0, -98)
      air.lineTo(5, 0)
      air.fill()
      iceShard(air, 8, blue)
      air.restore()
      continue
    }
    const v = unit(age / 820),
      r = scale * (b.target === null ? 48 : 72)
    if (p.residue) {
      ground.save()
      ground.translate(b.x, b.y)
      ground.scale(1, 0.38)
      ground.rotate(i)
      ground.globalAlpha *= 0.76 * (1 - smooth(age / 2100))
      frostCrystal(ground, r * (0.2 + 0.64 * smooth(v * 3)), blue)
      ground.restore()
    }
    if (v >= 1) continue
    if (p.flash) light(impact, b.x, b.y, r, white, 0.84 * (1 - v) ** 4)
    if (p.wave) wave(impact, b.x, b.y, r * (1 - (1 - v) ** 3), 0.35, blue, 2, 1 - v)
    impact.save()
    impact.translate(b.x, b.y)
    impact.globalAlpha *= 1 - v
    for (let j = -3; j <= 3; j++) {
      impact.save()
      impact.rotate(j * 0.36)
      impact.translate(0, -r * v * (0.45 + random(i * 9 + j)))
      iceShard(impact, scale * (3 + random(j + 33) * 4), blue)
      impact.restore()
    }
    impact.restore()
  }
  for (const c of layers) c.restore()
  return count
}







type Discharge = {
  launch?: number
  x: number
  y: number
  target: number | null
  hit: number
  seed: number
}
export type Storm = { area: SealArea; plan: Discharge[] }

// Reserva um contato por alvo. Somente as descargas restantes usam o chão livre.
export function stormGeometry(
  hero: Box,
  enemies: Box[],
  allies: Box[],
  w: number,
  h: number,
  p: Params,
  rows: Timing[],
): Storm | undefined {
  if (!enemies.length) return
  const area = sealAreas(hero, enemies, allies, 0, w, h, p, true)[0]
  if (!area) return
  const n = Math.max(enemies.length, Number(p.projectiles)),
    seed = Number(p.seed)
  const size = Number(p.volley),
    groups = Math.ceil(n / size)
  const window = (rows[3].end - rows[3].start) * 0.94
  const times = [0]
  for (let i = 1; i < groups; i++)
    times.push(times[i - 1] + 1 + ((sample(seed, i + 81) * 2 - 1) * Number(p.jitter)) / 100)
  const spacing = window / (times[groups - 1] || 1)
  const step = p.automaticInterval ? spacing : Math.min(spacing, Number(p.interval))
  const plan = Array.from({ length: n }, (_, i) => {
    const key = seed + i * 5531,
      box = enemies[i],
      a = turn * sample(key, 3),
      d = 0.82 * Math.sqrt(sample(key, 4))
    const at = times[Math.floor(i / size)] * step
    // No gelo o intervalo regula a saída. O contato segue o tempo de voo de cada cristal.
    const flight = rows[3].start - rows[2].start
    const duration = flight * (i === 0 ? 1 : 0.89 + 0.22 * sample(key, 9))
    const launch = rows[2].start + at
    return {
      ...(p.hail ? { launch } : {}),
      seed: key,
      target: box ? i : null,
      x: box ? box.x + box.width / 2 : area.x + Math.cos(a) * area.rx * d,
      y: box ? box.y + box.height : area.y + Math.sin(a) * area.ry * d,
      hit: p.hail
        ? Math.min(rows[3].end - 1, Math.max(rows[3].start, launch + duration))
        : rows[3].start + at,
    }
  })
  return { area, plan }
}
export function stormOffset(p: Params, t: number, s: Storm) {
  let last = -Infinity
  for (const b of s.plan) if (t >= b.hit) last = Math.max(last, b.hit)
  return cameraOffset(p, t - last)
}

// Subdivisão recursiva com deslocamento perpendicular. As extremidades ficam fixas.
function arcPath(
  path: Path2D,
  x: number,
  y: number,
  u: number,
  v: number,
  seed: number,
  depth: number,
  rough: number,
) {
  if (depth <= 0) {
    path.lineTo(u, v)
    return
  }
  const k = (sample(seed, depth) - 0.5) * rough
  const mx = (x + u) / 2 + (v - y) * k,
    my = (y + v) / 2 - (u - x) * k
  arcPath(path, x, y, mx, my, seed + 17, depth - 1, rough)
  arcPath(path, mx, my, u, v, seed * 3 + 11, depth - 1, rough)
}
function filament(
  path: Path2D,
  x: number,
  y: number,
  u: number,
  v: number,
  key: number,
  rough = 0.55,
) {
  path.moveTo(x, y)
  arcPath(path, x, y, u, v, key, 3, rough)
}
function radiance(c: Ink, path: Path2D, tint: string, width: number, glow: number) {
  c.strokeStyle = tint
  const alpha = c.globalAlpha
  if (glow) {
    c.globalAlpha = alpha * glow * 0.13
    c.lineWidth = width * 7
    c.stroke(path)
    c.globalAlpha = alpha * glow * 0.35
    c.lineWidth = width * 3.4
    c.stroke(path)
  }
  c.globalAlpha = alpha * 0.87
  c.lineWidth = width * 1.85
  c.stroke(path)
  c.globalAlpha = alpha
  c.strokeStyle = '#f5fdff'
  c.lineWidth = width
  c.stroke(path)
}

// Uma entrada por instância do player. A busca na linha do tempo não muda o plano.
export class StormCache {
  private key = ''
  private value?: Storm
  resolve(...args: Parameters<typeof stormGeometry>) {
    const [hero, foes, allies, w, h, p, rows] = args
    const key = JSON.stringify([
      hero,
      foes,
      allies,
      w,
      h,
      p.sealMargin,
      p.sealScale,
      p.sealTilt,
      p.coverage,
      p.seed,
      p.projectiles,
      p.hail,
      p.volley,
      p.jitter,
      p.automaticInterval,
      p.interval,
      rows,
    ])
    if (this.key !== key) {
      this.key = key
      this.value = stormGeometry(...args)
    }
    return this.value
  }
}
export function renderStorm(f: CastFrame, s: Storm, emitter: Emitter) {
  const { layers: l, time: t, params: p, timeline: rows, enemies } = f
  if (t <= rows[1].start || t >= rows[4].end) return 0
  const n = (k: string) => Number(p[k]),
    a = s.area
  const air = l.projectile,
    back = l.behind,
    ground = l.ground,
    c = l.impact,
    sparks = l.particles
  const height = ground.canvas.height / ground.getTransform().d,
    scale = Math.min(1, height / 470)
  const power =
    (n('intensity') / 100) *
    smooth((t - rows[1].start) / n('buildMs')) *
    (1 - smooth((t - rows[4].start) / n('fadeMs')))
  const blue = String(p.primary),
    violet = String(p.secondary),
    glow = n('glow') / 100,
    seed = n('seed')
  const planes = [air, back, ground, c, sparks]
  for (const ctx of planes) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(a.left, 0, a.right - a.left, height)
    ctx.clip()
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = power
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
  }
  const cy = height * (1 - n('cloudHeight') / 100)
  light(back, a.x, a.y * 0.47, a.rx * 1.3, blue, 0.21 * glow, 1.15)
  if (p.clouds) {
    back.save()
    back.globalAlpha *= n('density') / 100
    cloud(
      back,
      { x: a.x, y: cy, rx: a.rx * 0.89, ry: height * 0.082 },
      t * 0.001,
      seed,
      '#6f8fd9',
      f.limit > 170 ? 23 : 12,
    )
    for (let i = 0; i < 3; i++) {
      const k = seed + i + Math.floor(t / 350),
        x = a.x + a.rx * (sample(k, 1) - 0.5) * 1.4
      const beat = Math.sin((Math.PI * (t % 350)) / 350) ** 2
      light(back, x, cy, a.rx * 0.5, blue, glow * beat * (p.flash ? 0.5 : 0.1), 0.44)
      const arc = new Path2D()
      filament(arc, x, cy, x + (sample(k, 2) - 0.5) * a.rx, cy + 14, k)
      back.save()
      back.globalAlpha *= beat * 0.52
      radiance(back, arc, violet, 0.85, glow)
      back.restore()
    }
    back.restore()
  }
  ground.beginPath()
  ground.ellipse(a.x, a.y, a.rx, a.ry, 0, 0, turn)
  ground.clip()
  const duration = n('boltMs'),
    travel = Math.min(duration * 0.7, rows[3].start - rows[2].start)
  let active = 0
  for (const b of s.plan) if (t >= b.hit && t < b.hit + 430) active++
  const cap = Math.min(f.limit, n('particles'))
  const per = Math.floor(cap / Math.max(1, active))
  let count = 0
  for (const b of s.plan) {
    const age = t - b.hit,
      key = b.seed,
      x = b.x,
      y = b.y
    if (age < -travel) continue
    const tint = sample(key, 13) > 0.36 ? blue : violet
    const flick = key + Math.floor(age / 58)
    if (age < duration - travel) {
      const reveal = unit(1 + age / travel)
      const alpha =
        (1 - smooth((age / (duration - travel) - 0.17) / 0.83)) *
        (0.84 + 0.14 * Math.cos(age * 0.041 + key))
      const width = (n('minWidth') + sample(key, 19) * (n('maxWidth') - n('minWidth'))) * scale
      const startY = y * (1 - n('altitude') / 100)
      const startX = x + scale * (sample(key, 71) - 0.5) * 69
      const trunk = new Path2D(),
        forks = new Path2D(),
        rough = n('rough') / 100
      const nodeX = (j: number) =>
        startX +
        ((x - startX) * j) / 12 +
        Math.sin((Math.PI * j) / 12) *
          scale *
          rough *
          ((sample(key, j) - 0.5) * 32 + (sample(flick, j) - 0.5) * 13)
      let px = startX,
        py = startY
      trunk.moveTo(px, py)
      for (let j = 1; j <= 12; j++) {
        const u = j / 12
        const nx = nodeX(j)
        const ny = startY + (y - startY) * u
        arcPath(trunk, px, py, nx, ny, flick + j, 2, 0.32 * rough)
        px = nx
        py = ny
      }
      if (p.forks)
        for (let j = 0; j < n('branches'); j++) {
          const m = 1 + ((j * 7) % 11),
            u = m / 12
          const bx = nodeX(m)
          const by = startY + (y - startY) * u
          const len = (((18 + sample(key, j + 90) * 68) * n('branchLength')) / 100) * scale
          const dx = (j % 2 ? 1 : -1) * len * 0.65,
            dy = Math.min(y - by, len * (sample(flick, j + 32) - 0.26))
          filament(forks, bx, by, bx + dx, by + dy, flick + j)
          if (j % 3 === 0)
            filament(forks, bx + dx, by + dy, bx + dx * 1.4, by + dy - len * 0.26, key + j)
        }
      air.save()
      air.globalAlpha *= alpha
      air.beginPath()
      air.rect(a.left, 0, a.right - a.left, Math.max(0, startY + (y - startY) * reveal + 2))
      air.clip()
      radiance(air, forks, tint, width * 0.42, glow)
      radiance(air, trunk, tint, width, glow)
      air.restore()
    }
    if (age < 0) continue
    const force = n('impactPower') / 100,
      v = unit(age / 430),
      r = scale * 58
    if (p.residue && age < n('residualMs')) {
      const u = age / n('residualMs')
      const arcs = new Path2D()
      for (let i = 0; i < 6; i++) {
        const angle = turn * sample(key, i + 15),
          dist = r * (0.34 + sample(key, i + 43)) * (0.6 + u)
        filament(
          arcs,
          x,
          y,
          x + dist * Math.cos(angle),
          y + dist * 0.42 * Math.sin(angle),
          i + flick,
        )
      }
      ground.save()
      ground.globalAlpha *= force * (1 - u)
      radiance(ground, arcs, tint, 1.2, glow)
      ground.restore()
    }
    if (v >= 1) continue
    c.save()
    c.globalAlpha *= force * (1 - v)
    light(c, x, y, r * 0.64, tint, 0.95 * glow)
    light(c, x, y, r * 0.23, '#ffffff', 0.94 * glow)
    if (p.flash) light(c, x, y, r * 1.38, '#d5efff', (n('flashPower') / 100) * (1 - v) ** 3, 0.76)
    if (p.wave) wave(c, x, y, r * (1 - (1 - v) ** 3), 0.32, tint, 1.7, 0.83)
    if (b.target !== null) {
      const box = enemies[b.target],
        mid = y - box.height * 0.48
      if (p.lit) light(back, x, mid, box.width, blue, (1 - v) * force * 0.41)
      if (p.pulses)
        wave(c, x, mid, box.width * (0.32 + 0.44 * v), box.height / box.width, tint, 1.1, 0.63)
      if (p.bodyArcs) {
        const path = new Path2D()
        for (const side of [-1, 1])
          filament(
            path,
            x + side * box.width * 0.21,
            mid - box.height * 0.36,
            x + side * box.width * 0.37,
            y - 5,
            flick + side,
            0.37,
          )
        radiance(c, path, tint, 1.1, glow)
      }
    }
    c.restore()
    sparks.globalAlpha = power * force * (1 - v) * 0.87
    sparks.beginPath()
    emitter.emit(seed, per, (j, randomX, randomY) => {
      if (j % 4 === 0 && age < duration - travel) {
        const px = x + scale * (sample(flick, j + 239) - 0.5) * 74,
          py = y * sample(key, j + 930)
        sparks.moveTo(px, py)
        sparks.lineTo(px + 2, py + 2)
        return
      }
      const dx = (((randomX + sample(key, 135)) % 1) - 0.5) * r * 2.8,
        dy = r * (0.15 + ((randomY + sample(key, 240)) % 1) * 1.55)
      sparks.moveTo(x + dx * v, y - dy * v + v * v * r)
      sparks.lineTo(x + dx * (v + 0.073), y - dy * (v + 0.073) + v * v * r)
    })
    stroke(sparks, '#cdeaff', 1.16 * scale)
    count += per
  }
  for (const ctx of planes) ctx.restore()
  return count
}





// A origem local é a ponta. As faces compartilham a mesma aresta em todas as escalas.
let iceFaces: Path2D[] | undefined
function prism(
  c: Ink,
  x: number,
  y: number,
  length: number,
  width: number,
  angle: number,
  blue: string,
  deep: string,
  alpha: number,
) {
  if (!iceFaces)
    iceFaces = [
      'M0 0 L-50 -75 -15 -100 45 -83 50 -62 Z',
      'M0 0 L-50 -75 -8 -66 Z',
      'M0 0 L-8 -66 24 -74 Z',
      'M-50 -75 L-15 -100 -8 -66 Z',
      'M-15 -100 L45 -83 24 -74 -8 -66 Z',
      'M0 0 L24 -74 45 -83 50 -62 Z',
      'M0 0 L-8 -66 1 -69 Z',
    ].map((d) => new Path2D(d))
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(width / 100, length / 100)
  c.globalAlpha *= unit(alpha)
  c.fillStyle = deep
  c.fill(iceFaces[0])
  c.fillStyle = blue
  c.fill(iceFaces[1])
  if (length > 26) {
    const core = c.createLinearGradient(0, -76, 0, 0)
    core.addColorStop(0, '#ffffff')
    core.addColorStop(0.4, blue)
    core.addColorStop(1, '#f4ffff')
    c.fillStyle = core
    c.fill(iceFaces[2])
    c.fill(iceFaces[3])
    c.fillStyle = blue
    c.fill(iceFaces[4])
    c.fillStyle = '#baf6ff99'
    c.fill(iceFaces[5])
    c.strokeStyle = blue
    c.lineWidth = 2
    c.stroke(iceFaces[0])
  }
  c.fillStyle = '#ffffff'
  c.fill(iceFaces[length > 26 ? 6 : 2])
  c.restore()
}

export function renderHail(f: CastFrame, s: Storm, emitter: Emitter) {
  const { layers: l, time: t, params: p, timeline: rows, enemies } = f
  if (t <= rows[1].start || t >= rows[4].end) return 0
  const n = (key: string) => Number(p[key]),
    a = s.area
  const { ground: g, behind: back, projectile: air, impact: c, particles: fx } = l
  const h = g.canvas.height / g.getTransform().d,
    scale = Math.min(1, h / 470)
  const blue = String(p.primary),
    deep = String(p.secondary),
    glow = n('glow') / 100
  const power =
    (n('intensity') / 100) *
    smooth((t - rows[1].start) / n('buildMs')) *
    (1 - smooth((t - rows[4].start) / n('fadeMs')))
  const planes = [g, back, air, c, fx]
  for (const ctx of planes) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(a.left, 0, a.right - a.left, h)
    ctx.clip()
    ctx.globalAlpha = power
    ctx.globalCompositeOperation = 'source-over'
  }
  const cy = h * (1 - n('cloudHeight') / 100)
  if (p.clouds) {
    back.save()
    back.globalAlpha *= n('density') / 100
    cloud(
      back,
      { x: a.x, y: cy, rx: a.rx * 0.85, ry: h * 0.087 },
      t / 1000,
      n('seed'),
      '#90cdec',
      f.limit > 170 ? 22 : 11,
    )
    // Lobos sombreados com luz refletida pela base da nuvem.
    const lobes = f.limit > 170 ? 19 : 10
    for (let i = 0; i < lobes; i++) {
      const key = n('seed') + i * 37,
        phase = t * 0.0016 + i
      const x = a.x + a.rx * ((i / (lobes - 1) - 0.5) * 1.68 + 0.048 * Math.cos(phase))
      const y = cy + h * ((sample(key, 6) - 0.5) * 0.088 + 0.014 * Math.sin(phase))
      const radius = Math.min(a.rx * 0.43, h * (0.072 + 0.061 * sample(key, 8)))
      light(back, x, y, radius, '#152848', 0.96, 0.86)
      light(back, x - radius * 0.1, y - radius * 0.26, radius * 0.89, '#91b5db', 0.85, 0.78)
      light(back, x - radius * 0.23, y - radius * 0.42, radius * 0.48, '#e2f2ff', 0.54, 0.77)
      light(back, x + radius * 0.14, y + radius * 0.33, radius * 0.68, blue, glow * 0.42, 0.4)
    }
    for (let i = 0; i < 7; i++) {
      const x = a.x + a.rx * ((i - 3) * 0.25 + 0.065 * Math.sin(i + t * 0.001))
      light(
        back,
        x,
        cy + Math.sin(t * 0.003 + i * 3) * h * 0.026,
        Math.min(h * 0.18, a.rx * 0.56),
        '#b5ddff',
        0.17 + 0.13 * Math.sin(i + t * 0.004),
        0.62,
      )
      light(back, x, cy + h * 0.055, a.rx * 0.28, blue, glow * 0.26, 0.32)
    }
    back.restore()
  }
  g.beginPath()
  g.ellipse(a.x, a.y, a.rx, a.ry, 0, 0, turn)
  g.clip()
  const budget = Math.min(f.limit, n('particles')),
    ice = (n('size') / 100) * scale,
    opacity = 1 - n('transparency') / 100
  const per = Math.ceil(budget / 10),
    impact = n('impactPower') / 100,
    r = scale * n('radius') * 0.65

  let count = 0
  for (const b of s.plan) {
    const { x, y, seed } = b,
      age = t - b.hit
    const travel = b.hit - (b.launch ?? rows[2].start)
    if (age < -travel || age > Math.max(n('retention'), 1350)) continue
    const length = ice * (n('minSize') + (n('maxSize') - n('minSize')) * sample(seed, 7))
    const width = ice * n('width') * (0.66 + 0.56 * sample(seed, 6))
    const distance = (y * n('altitude')) / 100
    const dx = Math.min(
      a.right - x,
      Math.max(a.left - x, -Math.tan((n('angle') * turn) / 360) * distance),
    )
    const angle = Math.atan2(dx, distance)
    if (age < 0) {
      const q = 1 + age / travel,
        u = q * (1 - (n('gravity') / 100) * (1 - q))
      const px = x + dx * (1 - u),
        py = y - distance * (1 - u)
      const spin = ((n('rotation') * turn) / 360) * Math.sin(q * turn + seed) * (1 - q)
      air.save()
      air.translate(px, py)
      air.rotate(angle + spin)
      light(air, 0, -length * 0.53, width * 1.7, blue, 0.54 * glow, 2)
      const tail = n('trail') * scale
      if (tail) {
        const gradient = air.createLinearGradient(0, -length * 0.6, 0, -length - tail)
        gradient.addColorStop(0, blue)
        gradient.addColorStop(1, blue + '00')
        air.fillStyle = gradient
        air.globalAlpha *= 0.55 * glow
        air.beginPath()
        air.moveTo(-width * 0.48, -length * 0.7)
        air.lineTo(0, -length - tail)
        air.lineTo(width * 0.48, -length * 0.7)
        air.fill()
      }
      air.restore()
      prism(air, px, py, length, width, angle + spin, blue, deep, opacity)
      const flecks = Math.min(budget - count, Math.ceil(per * 0.25))
      emitter.emit(n('seed'), flecks, (i, v, w, z) => {
        const d = (q * 3 + v + sample(seed, i)) % 1
        prism(
          fx,
          px + dx * d * 0.14 + (w - 0.5) * width * 2,
          py - length * (0.35 + d),
          scale * (4 + z * 10),
          scale * 3,
          angle + w - 0.5,
          blue,
          deep,
          (1 - d) * opacity,
        )
      })
      count += flecks
      continue
    }
    const frost = 1 - smooth(age / 1350),
      k = unit(age / 520),
      burst = (1 - k) ** 2 * impact
    light(g, x, y, r, blue, 0.48 * frost, 0.45)
    if (p.cracks && frost) {
      g.beginPath()
      for (let i = 0; i < 6; i++) {
        const dir = ((i + sample(seed, i)) * turn) / 6,
          d = r * (0.45 + 0.52 * sample(seed, i + 30)) * smooth(age / 110)
        g.moveTo(x, y)
        for (let j = 1; j <= 4; j++) {
          const phi = dir + 0.35 * (sample(seed + i, j) - 0.5)
          g.lineTo(x + (Math.cos(phi) * d * j) / 4, y + (Math.sin(phi) * d * j) / 10)
        }
      }
      stroke(g, deep, 2, frost)
      stroke(g, '#d8fcff', 0.85, frost)
    }
    if (p.spikes && age < n('retention')) {
      const hold = (1 - smooth(age / n('retention'))) * opacity
      if (sample(seed, 11) < 0.37) prism(back, x, y, length * 0.67, width, angle, blue, deep, hold)
      for (let j = -1; j <= 1; j++) {
        const size = scale * (12 + sample(seed, 25 + j) * 24) * smooth(age / 95)
        if (size > 0)
          prism(
            c,
            x + j * size * 0.8,
            y - size * 0.84,
            size,
            size * 0.35,
            Math.PI + j * 0.55,
            blue,
            deep,
            hold,
          )
      }
    }
    if (b.target !== null && frost && n('freeze')) {
      const box = enemies[b.target],
        freeze = (frost * n('freeze')) / 100
      if (p.feet) {
        light(c, x, y - 6, box.width * 0.48, blue, freeze * 0.7, 0.37)
        for (let j = -2; j <= 2; j++) {
          const len = box.height * (0.09 + 0.16 * sample(seed, j + 2))
          prism(
            c,
            x + box.width * j * 0.155,
            y - len * 0.89,
            len,
            len * 0.42,
            Math.PI + 0.24 * j,
            blue,
            deep,
            freeze,
          )
        }
      }
      if (p.lit)
        light(
          c,
          x,
          y - box.height * 0.74 * (1 - frost),
          box.width * 0.54,
          '#d3fbff',
          freeze * 0.48,
          0.32,
        )
    }
    light(
      c,
      x + Math.sin(seed + t * 0.003) * r * 0.23,
      y - r * (0.16 + 0.32 * k),
      r * (0.48 + 0.65 * k),
      '#c8efff',
      frost * n('mist') * 0.005,
      0.36,
    )
    if (k >= 1) continue
    if (p.wave)
      wave(g, x, y, r * (0.13 + 1.14 * (1 - (1 - k) ** 3)), 0.39, blue, scale * (3 - 2 * k), burst)
    light(c, x, y, r, blue, burst * glow)
    if (p.flash) light(c, x, y, r * 0.56, '#ffffff', glow * impact * (1 - smooth(age / 175)), 0.8)
    const shards = Math.min(budget - count, per)
    emitter.emit(n('seed'), shards, (i, v, w, z) => {
      const vx = (v - 0.5) * 2.6,
        vy = 0.46 + sample(seed, i) * 1.5
      const px = x + r * vx * k,
        py = y + r * k * (1.65 * k - vy)
      prism(
        fx,
        px,
        py,
        scale * (4 + 14 * z),
        scale * (2 + 4 * w),
        vx + k * 7,
        blue,
        deep,
        impact * (1 - k),
      )
      if (w > 0.66) light(fx, px, py, scale * 6, '#ffffff', burst * glow)
    })
    count += shards
  }
  for (const ctx of planes) ctx.restore()
  return count
}








// A distância normalizada no plano do chão é a mesma usada pelo anel e pelas reações.
export function wrathPlan(
  hero: Box,
  enemies: Box[],
  allies: Box[],
  w: number,
  h: number,
  p: Params,
  rows: Timing[],
): Storm | undefined {
  if (!enemies.length) return
  const a = sealAreas(hero, enemies, allies, 0, w, h, p, true)[0]
  if (!a) return
  const seed = Number(p.seed),
    thor = p.wrath === 'thor'
  const plan: Storm['plan'] = []
  const count = thor ? enemies.length : Math.max(enemies.length, Number(p.columns))
  for (let i = 0; i < count; i++) {
    const b = enemies[i],
      angle = turn * sample(seed, i),
      d = 0.82 * Math.sqrt(sample(seed + 99, i))
    const x = b ? b.x + b.width / 2 : a.x + Math.cos(angle) * d * a.rx
    const y = b ? b.y + b.height : a.y + Math.sin(angle) * d * a.ry
    const distance = Math.hypot((x - a.x) / a.rx, (y - a.y) / a.ry)
    const hit = thor
      ? rows[3].start + distance * Number(p.waveMs)
      : rows[2].start + (Number(p.fallMs) * (i + 0.7)) / count
    plan.push({ seed: seed + i * 53, target: b ? i : null, x, y, hit })
  }
  if (!thor)
    enemies.forEach((b, i) =>
      plan.push({
        seed: seed + i,
        target: i,
        x: b.x + b.width / 2,
        y: b.y + b.height,
        hit: rows[3].start + Number(p.finalMs) * 0.16,
      }),
    )
  return { area: a, plan }
}
export function wrathOffset(p: Params, t: number, s: Storm, rows: Timing[]) {
  if (p.wrath === 'thor') return cameraOffset(p, t - rows[3].start)
  let last = -Infinity
  for (const b of s.plan) if (t >= b.hit) last = Math.max(last, b.hit)
  const v = cameraOffset(p, t - last)
  return last >= rows[3].start ? v : { x: v.x * 0.22, y: v.y * 0.22 }
}

// Os pontos finais permanecem fixos mesmo quando a corrente oscila.
function zig(
  path: Path2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  seed: number,
  bend: number,
  steps = 10,
) {
  path.moveTo(x, y)
  for (let j = 1; j <= steps; j++) {
    const q = j / steps,
      offset = (sample(seed, j) - 0.5) * bend * Math.sin(q * Math.PI)
    path.lineTo(x + dx * q - dy * offset, y + dy * q + dx * offset)
  }
}
function currentStroke(
  c: Ink,
  path: Path2D,
  color: string,
  core: string,
  width: number,
  glow: number,
) {
  c.save()
  const alpha = c.globalAlpha
  c.strokeStyle = color
  c.lineWidth = width * 6
  c.globalAlpha = alpha * 0.16 * glow
  c.stroke(path)
  c.lineWidth = width * 2.4
  c.globalAlpha = alpha * (0.4 + 0.55 * glow)
  c.stroke(path)
  c.strokeStyle = core
  c.lineWidth = width
  c.globalAlpha = alpha
  c.stroke(path)
  c.restore()
}
function pillar(
  c: Ink,
  x: number,
  y: number,
  width: number,
  progress: number,
  seed: number,
  p: Params,
  phase: number,
) {
  const tint = String(p.primary),
    gold = String(p.secondary),
    core = String(p.core)
  const bottom = y * smooth(progress),
    w = width * (1 + 0.05 * Math.sin(phase + seed))
  const grad = c.createLinearGradient(x - w, 0, x + w, 0)
  grad.addColorStop(0, tint + '00')
  grad.addColorStop(0.2, tint + '49')
  grad.addColorStop(0.4, tint)
  grad.addColorStop(0.48, core)
  grad.addColorStop(0.53, core)
  grad.addColorStop(0.61, tint)
  grad.addColorStop(0.85, tint + '55')
  grad.addColorStop(1, tint + '00')
  c.fillStyle = grad
  c.fillRect(x - w, 0, 2 * w, bottom)
  const threads = Number(p.threads)
  for (let j = 0; j < threads; j++) {
    const path = new Path2D()
    for (let i = 0; i <= 24; i++) {
      const q = i / 24,
        offset =
          Math.sin(phase * 1.7 + (j * turn) / threads + q * 8 + seed) *
          (0.32 + 0.42 * sample(seed, j))
      path.lineTo(x + w * offset * (1 - 0.55 * q), bottom * q)
    }
    currentStroke(
      c,
      path,
      j % 2 ? tint : gold,
      j % 2 ? core : gold,
      Math.max(0.65, w * 0.016),
      Number(p.glow) / 100,
    )
  }
  light(c, x, bottom, w * 1.37, core, Number(p.glow) * 0.009, 0.46)
}
export function renderWrath(f: CastFrame, s: Storm, emitter: Emitter) {
  const { time: t, layers: l, params: p, timeline: rows, enemies } = f
  if (t <= 0 || t >= rows[4].end) return 0
  const a = s.area,
    n = (key: string) => Number(p[key]),
    thor = p.wrath === 'thor'
  const blue = String(p.primary),
    accent = String(p.secondary),
    white = String(p.core),
    glow = n('glow') / 100
  const { ground: g, behind: back, impact: fx, projectile: air, particles: dust } = l
  const height = g.canvas.height / g.getTransform().d,
    scale = Math.min(1, height / 480)
  const charge = smooth((t - rows[1].start) / n('buildMs')),
    fade = 1 - smooth((t - rows[4].start) / n('fadeMs'))
  const power = (fade * n('intensity')) / 100,
    age = t - rows[3].start,
    seed = n('seed'),
    phase = t * 0.004
  const planes = [g, back, fx, air, dust]
  if (!thor) {
    g.save()
    g.fillStyle = '#08031c'
    g.globalAlpha = (smooth(t / n('castMs')) * power * n('shade')) / 100
    g.fillRect(0, 0, g.canvas.width / g.getTransform().a, height)
    g.restore()
  }
  for (const c of planes) {
    c.save()
    c.beginPath()
    c.rect(a.left, 0, a.right - a.left, height)
    c.clip()
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = power
    c.lineJoin = 'round'
    c.lineCap = 'round'
  }
  const x = a.x,
    y = a.y,
    rx = a.rx,
    ry = a.ry
  const budget = Math.min(n('particles'), f.limit)
  let used = 0
  function burst(cx: number, cy: number, ms: number, key: number, r: number, amount: number) {
    if (ms < 0 || ms >= 640) return
    const q = ms / 640,
      k = (1 - q) ** 2
    light(fx, cx, cy, r * 0.8, blue, k * glow, 0.66)
    light(fx, cx, cy, r * 0.66, white, n('flashPower') * 0.01 * (1 - smooth(ms / 210)), 0.52)
    const count = Math.min(amount, budget - used)
    dust.save()
    dust.globalAlpha *= k
    emitter.emit(seed, count, (j, u, v, w) => {
      const dir = turn * (u + sample(key, 11)),
        d = r * (0.16 + v) * q
      const px = cx + Math.cos(dir) * d,
        py = cy + Math.sin(dir) * d * 0.38 - r * q * (1 - q) * w * 2
      dust.save()
      dust.translate(px, py)
      dust.rotate(dir + q * 5)
      dust.fillStyle = j % 3 ? accent : white
      dust.fillRect(-1, -2, scale * (1 + v * 2), scale * (2 + w * 7))
      dust.restore()
    })
    used += count
    dust.restore()
  }
  if (charge > 0) {
    light(back, x, y * 0.28, rx, blue, charge * glow * 0.28, 0.86)
    light(back, x, 0, rx * 0.87, accent, charge * glow * 0.42, 0.55)
  }
  if (thor) {
    const beat = seed + Math.floor(t / 65),
      boltAge = t - rows[2].start
    // Um único canal celeste que se apaga após o contato.
    if (boltAge >= 0 && age < 490) {
      const top = y * (1 - n('altitude') / 100),
        end = top + (y - top) * unit(boltAge / n('fallMs'))
      const main = new Path2D(),
        branches = new Path2D()
      const width = scale * n('boltWidth') * 0.046
      air.save()
      air.globalAlpha *= 1 - smooth((age - 155) / 335)
      main.moveTo(x, top)
      for (let i = 1; i <= 28; i++) {
        const q = i / 28,
          px = x + Math.sin(q * Math.PI) * (sample(beat, i) - 0.5) * Math.min(65, rx * 0.46),
          py = top + (end - top) * q
        main.lineTo(px, py)
        if (i >= 3 && i < 3 + n('forks')) {
          const dir = i % 2 ? 1 : -1
          zig(
            branches,
            px,
            py,
            (dir * rx * (0.1 + sample(seed, i) * 0.31) * n('reach')) / 100,
            (end - py) * 0.6,
            beat + i,
            0.48,
          )
        }
      }
      light(air, x, end * 0.53, width * 12, blue, glow * 0.65, 4)
      light(air, x, end * 0.52, width * 6, accent, glow * 0.58, 6)
      light(air, x, end * 0.51, width * 3, white, glow * 0.58, 10)
      currentStroke(air, branches, blue, white, width * 0.23, glow)
      currentStroke(air, main, blue, white, width, glow)
      light(air, x, end, width * 11, white, glow * 0.85, 0.72)
      air.restore()
    }
    if (age >= 0) {
      const q = unit(age / n('waveMs')),
        rem = 1 - smooth((age - n('waveMs')) / Math.max(1, n('residualMs') + n('fadeMs') * 0.5))
      const radial = n('radial') * 0.01
      burst(x, y, age, seed, rx * 0.68, Math.floor(budget * 0.32))
      light(fx, x, y, Math.min(rx * 0.64, 125), accent, glow * (1 - smooth(age / 680)), 0.48)
      light(
        back,
        x,
        y - 27 * scale,
        Math.min(rx * 0.58, 100),
        white,
        n('flashPower') * 0.01 * (1 - smooth(age / 520)),
        1.15,
      )
      g.save()
      g.globalAlpha *= radial
      g.beginPath()
      g.ellipse(x, y, rx * q, ry * q, 0, 0, turn)
      g.clip()
      const cracks = new Path2D(),
        flow = new Path2D()
      for (let i = 0; i < n('rays'); i++) {
        const angle = (turn * (i + sample(seed, i) * 0.42)) / n('rays'),
          d = n('reach') * 0.01
        const dx = rx * d * Math.cos(angle),
          dy = ry * d * Math.sin(angle)
        zig(cracks, x, y, dx, dy, seed + i, 0.21, 16)
        zig(
          flow,
          x + dx * 0.45,
          y + dy * 0.45,
          dx * 0.54 + dy * 0.24,
          dy * 0.54 - dx * 0.12,
          beat + i,
          0.38,
        )
      }
      for (const b of s.plan) zig(flow, x, y, b.x - x, b.y - y, b.seed, 0.23, 15)
      light(g, x, y, rx, blue, 0.47 * glow * rem, ry / rx)
      if (p.cracks) currentStroke(g, cracks, blue, accent, scale * (0.42 + rem * 0.82), glow)
      g.globalAlpha *= rem
      currentStroke(g, flow, blue, white, scale * 1.42, glow)
      g.restore()
      if (age < n('waveMs') + 350) {
        const edge = new Path2D(),
          forks = new Path2D()
        const steps = f.limit > 170 ? 144 : 72
        for (let i = 0; i <= steps; i++) {
          const angle = (turn * i) / steps,
            cos = Math.cos(angle),
            sin = Math.sin(angle)
          const d = q * (0.956 + 0.076 * sample(beat, i % steps))
          const px = x + rx * d * cos,
            py = y + ry * d * sin
          edge.lineTo(px, py)
          if (i % 2 === 0) {
            const length = 0.1 + 0.27 * sample(beat, i)
            zig(
              forks,
              px,
              py,
              -rx * q * cos * length,
              -ry * q * sin * length - 44 * scale * sample(beat, i + 46),
              beat + i,
              0.48,
              6,
            )
            if (i % 4 === 0)
              zig(forks, px, py, rx * q * cos * 0.14, ry * q * sin * 0.19, beat + i, 0.65, 5)
          }
        }
        fx.save()
        fx.globalAlpha *= radial * (1 - smooth((age - n('waveMs')) / 350))
        wave(fx, x, y, rx * q, ry / rx, blue, n('waveWidth') * 6 * scale, 0.14 * glow)
        wave(fx, x, y, rx * q, ry / rx, accent, n('waveWidth') * 0.5 * scale, 0.9)
        currentStroke(fx, edge, blue, white, n('waveWidth') * scale, glow)
        currentStroke(fx, forks, accent, white, scale * 1.12, glow)
        fx.restore()
      }
      for (const b of s.plan) {
        const ms = t - b.hit
        if (ms < 0) continue
        const box = enemies[b.target!]
        burst(b.x, b.y, ms, b.seed, box.width * 0.7, Math.floor(budget * 0.12))
        if (p.bodyArcs && ms < 720) {
          fx.save()
          fx.globalAlpha *= 1 - smooth(ms / 720)
          const arcs = new Path2D()
          for (let j = 0; j < 4; j++) {
            const theta = phase * 3 + (j * turn) / 4
            zig(
              arcs,
              b.x + Math.cos(theta) * box.width * 0.42,
              b.y - box.height * (0.45 + 0.38 * Math.sin(theta)),
              (Math.cos(theta + 1.6) - Math.cos(theta)) * box.width * 0.42,
              (Math.sin(theta) - Math.sin(theta + 1.6)) * box.height * 0.38,
              beat + j,
              0.42,
            )
          }
          currentStroke(fx, arcs, blue, white, 1.25 * scale, glow)
          fx.restore()
        }
      }
    }
  } else {
    const span = Math.min(175, (n('fallMs') * 0.65) / Math.max(n('columns'), enemies.length))
    const individual = s.plan.length - enemies.length
    for (let i = 0; i < individual; i++) {
      const b = s.plan[i],
        ms = t - b.hit
      if (ms < -span || ms > 640) continue
      const w = n('columnWidth') * scale * (0.7 + 0.53 * sample(b.seed, 9))
      if (ms < 390) {
        air.save()
        air.globalAlpha *= (1 - smooth(ms / 390)) * (0.72 + 0.28 * sample(seed, i))
        pillar(air, b.x, b.y, w, 1 + ms / span, b.seed, p, phase)
        air.restore()
      }
      if (ms >= 0) {
        wave(g, b.x, b.y, w * (0.45 + ms / 280), 0.38, accent, 2, 1 - smooth(ms / 440))
        burst(b.x, b.y, ms, b.seed, w * 2, Math.floor(budget * 0.1))
      }
    }
    if (age >= 0) {
      const duration = n('finalMs'),
        ms = age - 0.16 * duration
      const width = Math.min(rx * 0.85, n('finalWidth') * scale)
      if (age < duration) {
        air.save()
        air.globalAlpha *= (1 - smooth((age / duration - 0.58) / 0.42)) * 0.9
        pillar(
          air,
          x,
          y,
          width * (0.78 + 0.22 * smooth((age / duration) * 3)),
          age / (duration * 0.16),
          seed,
          p,
          phase,
        )
        air.restore()
      }
      if (ms >= 0) {
        const q = unit(ms / (duration * 0.8)),
          k = 1 - smooth(ms / (duration + n('fadeMs')))
        light(g, x, y, rx, blue, k * 0.85 * glow, ry / rx)
        light(back, x, y, width * 1.32, accent, k * 0.67 * glow)
        burst(x, y, ms, seed, rx, Math.floor(budget * 0.42))
        for (let j = 0; j < 3; j++) {
          const d = unit(q * 1.45 - j * 0.16)
          wave(fx, x, y, rx * d, ry / rx, j === 1 ? white : accent, (5 - j) * scale, (1 - d) * 0.87)
        }
        for (let i = individual; i < s.plan.length; i++)
          light(fx, s.plan[i].x, s.plan[i].y, 55 * scale, accent, 0.63 * k, 0.5)
      }
    }
  }
  const motes = Math.min(budget - used, Math.floor(budget * 0.19))
  if (charge > 0) {
    dust.save()
    dust.globalAlpha *= charge * glow
    emitter.emit(seed, motes, (i, u, v, w) => {
      const dir = turn * u + phase * 0.15,
        q = (v + t * 0.00052) % 1
      dust.fillStyle = i % 3 ? accent : white
      dust.globalAlpha = power * charge * glow * Math.sin(q * Math.PI)
      dust.fillRect(
        x + rx * Math.cos(dir) * w,
        y + ry * Math.sin(dir) * w - q * height * 0.51,
        scale * 2,
        scale * (2 + w * 5),
      )
    })
    used += motes
    dust.restore()
  }
  for (const c of planes) c.restore()
  return used
}

// Catálogo dos ataques individuais. Não representa regras de combate.
export const focusSpells = {
  arcane: { id: 'mago:attack', name: 'Ataque básico do Mago', link: 'ataque-basico-mago' },
  iceLance: { id: 'mago:lanca_gelo', name: 'Lança de Gelo', link: 'lanca-de-gelo' },
  shock: { id: 'mago:raio_eletrico', name: 'Raio Elétrico', link: 'raio-eletrico' },
  meteor: { id: 'mago:meteoro', name: 'Meteoro', link: 'meteoro' },
  drain: { id: 'mago:drenagem_vida', name: 'Drenagem de Vida', link: 'drenagem-de-vida' },
} as const
export type FocusKey = keyof typeof focusSpells
export function isFocus(k: unknown): k is FocusKey {
  return typeof k === 'string' && Object.hasOwn(focusSpells, k)
}







export function focusPath(a: Point, b: Point, u: number, bend: number) {
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u - 4 * bend * u * (1 - u) }
}
function channel(
  c: Ink,
  path: (u: number) => Point,
  lo: number,
  hi: number,
  tint: string,
  w: number,
  opacity: number,
) {
  if (hi <= lo || opacity <= 0) return
  c.beginPath()
  for (let j = 0; j <= 24; j++) {
    const q = path(lo + ((hi - lo) * j) / 24)
    c.lineTo(q.x, q.y)
  }
  stroke(c, tint, w, opacity)
}
function lance(c: Ink, r: number, a: string, b: string) {
  // Faces em torno de uma aresta branca, com a ponta no contato.
  const facet = (x: number, y: number, col: string) => {
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(-r * x, r * y)
    c.lineTo(-r * 3.5, 0)
    c.closePath()
    c.fillStyle = col
    c.fill()
    stroke(c, b, 0.85)
  }
  facet(2.4, 0.52, a)
  facet(2.4, -0.52, b)
  facet(2.9, -0.23, '#ffffff')
  facet(2.8, 0.14, '#ddffff')
  for (const side of [-1, 1]) {
    c.save()
    c.translate(-r * 2.95, side * r * 0.38)
    c.rotate(-Math.PI / 2 - side * 0.36)
    iceShard(c, r * 0.39, b)
    c.restore()
  }
}
function thunder(
  c: Ink,
  a: Point,
  b: Point,
  t: number,
  seed: number,
  width: number,
  jitter: number,
  forks: number,
  tint: string,
  edge: string,
) {
  const tick = seed + Math.floor(t / 42) * 233,
    dx = b.x - a.x,
    dy = b.y - a.y
  const length = Math.hypot(dx, dy) || 1
  const pts = Array.from({ length: 37 }, (_, i) => {
    const u = i / 36,
      k =
        Math.sin(Math.PI * u) *
        jitter *
        (sample(tick, i) * 0.26 + sample(tick + 9, i >> 2) * 0.33 - 0.295)
    return { x: a.x + dx * u - dy * k, y: a.y + dy * u + dx * k }
  })
  for (let i = 0; i < forks; i++) {
    const p = pts[5 + Math.floor(sample(tick, i + 75) * 26)]
    const side = i % 2 ? 1 : -1
    bolt(
      c,
      p,
      {
        x: p.x + dx * 0.08,
        y: p.y + side * Math.min(56, length * 0.21) * (0.4 + sample(tick, i + 81)),
      },
      tick + i,
      tint,
      false,
    )
  }
  c.beginPath()
  for (const v of pts) c.lineTo(v.x, v.y)
  stroke(c, tint, width * 4, 0.16)
  stroke(c, tint, width * 2, 0.58)
  stroke(c, edge, width)
  stroke(c, '#ffffff', width * 0.45)
}
function focusSeal(c: Ink, feet: Point, r: number, t: number, q: number, a: string, b: string) {
  c.save()
  c.translate(feet.x, feet.y)
  c.scale(1, 0.32)
  c.rotate(t * 0.00057)
  light(c, 0, 0, r * 1.3, a, 0.52 * q)
  for (const k of [1, 0.8, 0.53]) {
    c.beginPath()
    c.arc(0, 0, r * k, 0, q * turn)
    stroke(c, a, 5, 0.36)
    stroke(c, b, 1.4)
  }
  for (let i = 0; i < Math.floor(12 * q); i++) {
    c.rotate(turn / 12)
    c.save()
    c.translate(0, -r * 0.66)
    c.scale(r * 0.11, r * 0.11)
    rune(c, i, b, 0.22)
    c.restore()
  }
  c.restore()
}
export function renderSingle(f: MageFrame, staff: Point) {
  const { hero, pose, params: p, layers: l, time: t, timeline: rows, targets } = f
  const target = targets[0],
    last = rows[rows.length - 1]
  if (!target || !last || t <= 0 || t >= last.end || !p.opacity || !p.intensity) return 0
  const ice = p.mage === 'iceLance',
    electric = p.mage === 'shock',
    rock = p.mage === 'meteor',
    drain = p.mage === 'drain'
  const a = String(p.primary),
    b = String(p.secondary),
    blood = String(p.blood)
  const seed = +p.seed,
    glow = +p.glow * 0.01 * (+p.intensity * 0.01),
    force = +p.force * 0.01,
    burst = +p.burst
  const charge = smooth(t / rows[0].end),
    age = t - rows[1].end,
    travel = unit((t - rows[1].start) / (rows[1].end - rows[1].start))
  const fade = 1 - smooth((t - last.start) / +p.fadeMs),
    strength = unit(+p.intensity * 0.01 * +p.opacity * 0.01 * fade)
  const c = l.projectile,
    g = l.impact,
    d = l.particles,
    floor = l.ground
  const layers = [c, g, d, floor, l.behind]
  // O rastro continua pelo plano de trás. Os flashes e fragmentos ficam fora dos outros corpos.
  for (const ctx of layers) {
    ctx.save()
    ctx.globalAlpha *= strength
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    if (ctx === l.behind) continue
    for (const other of f.enemies ?? []) {
      if (other === target || (other.x === target.x && other.y === target.y)) continue
      ctx.beginPath()
      ctx.rect(
        -2,
        -2,
        ctx.canvas.width / ctx.getTransform().a + 4,
        ctx.canvas.height / ctx.getTransform().d + 4,
      )
      ctx.ellipse(
        other.x + other.width * 0.5,
        other.y + other.height * 0.5,
        other.width * 0.47,
        other.height * 0.48,
        0,
        0,
        turn,
      )
      ctx.clip('evenodd')
    }
  }
  const end = point(target, 0.5, rock ? 0.85 : 0.46),
    feet = point(target, 0.5, 0.875)
  const r = +p.orbSize,
    rand = (i: number) => sample(seed, i)
  const total = Math.min(Math.max(f.limit, 0), +p.particles)
  let used = 0
  const emit = (count: number, paint: (i: number, u: number, v: number) => void) => {
    for (let i = 0; i < count && used < total; i++, used++) paint(i, rand(3 * i), rand(3 * i + 1))
  }
  const cast = charge * (1 - smooth(travel * 4))
  light(c, staff.x, staff.y, 32, a, cast * glow)
  light(c, staff.x, staff.y, 12, b, cast)
  if (rock) focusSeal(floor, feet, Math.min(target.width * 0.68, burst * 0.97), t, charge, a, b)
  if (age < 0) {
    if (rock) {
      const altitude = end.y * +p.dropHeight * 0.01
      const top = {
        x: Math.min(
          c.canvas.width / c.getTransform().a - r,
          Math.max(r, end.x - Math.sin((+p.slant * Math.PI) / 180) * altitude),
        ),
        y: end.y - altitude,
      }
      const q = travel * (0.22 + 0.78 * travel),
        v = focusPath(top, end, q, 0)
      const radius = r * smooth((charge - 0.22) / 0.78)
      if (radius > 0) {
        c.save()
        c.translate(v.x, v.y)
        c.rotate(-Math.atan2(end.x - top.x, altitude))
        light(c, 0, 0, 3 * radius, a, 0.95 * glow)
        fireWake(
          c,
          radius,
          radius * (1 + 5 * travel),
          0.88,
          a,
          b,
          t * 0.012,
          +p.trail / 100,
          f.limit < 200 ? 1 : 2,
        )
        c.rotate(t * 0.003)
        basalt(c, radius, seed, b, a, 2)
        c.restore()
        emit(total * 0.48, (i, u, v) => {
          const s = ((t * 0.002 + v) % 1) * 0.27
          const pt = focusPath(top, end, Math.max(0, q - s), 0)
          light(
            d,
            pt.x + (u - 0.5) * r * 2.4,
            pt.y - s * 170,
            1 + u * 3,
            b,
            charge * +p.trail * 0.01,
          )
        })
      }
    } else if (drain) {
      const radius = target.height * 0.4
      light(g, end.x, end.y, radius * 1.8, blood, 0.73 * charge)
      for (let i = 0; i < 3; i++) {
        const q = (t * 0.0014 + i / 3) % 1
        wave(g, end.x, end.y, radius * (1 - q), 1.22, i === 1 ? b : blood, 1.9, charge * (1 - q))
      }
      emit(total, (i, u, v) => {
        const theta = turn * u + t * 0.004,
          dist = radius * (1 - ((v + t * 0.0013) % 1))
        light(
          d,
          end.x + dist * Math.cos(theta),
          end.y + dist * Math.sin(theta),
          2 + v * 4,
          i % 2 ? b : a,
          charge,
        )
      })
    } else if (electric) {
      if (travel > 0)
        thunder(
          c,
          staff,
          focusPath(staff, end, travel, 0),
          t,
          seed,
          r,
          +p.jitter * 0.0022,
          +p.branches,
          a,
          b,
        )
      else
        for (let i = 0; i < 4; i++) {
          const theta = (turn * i) / 4 + t * 0.01
          bolt(
            c,
            staff,
            {
              x: staff.x + charge * 18 * Math.cos(theta),
              y: staff.y + charge * 19 * Math.sin(theta),
            },
            seed + i + Math.floor(t / 45),
            b,
            false,
          )
        }
    } else {
      const path = (u: number) => focusPath(staff, end, u, +p.bend)
      const q = travel * (0.75 + 0.25 * travel),
        v = path(q)
      const dir = Math.atan2(end.y - staff.y + 4 * +p.bend * (2 * q - 1), end.x - staff.x)
      const tail = Math.max(0, q - +p.trail * 0.0035)
      channel(l.behind, path, tail, q, a, r * 0.62, 0.38 * glow)
      for (let i = 0; i < 12; i++)
        channel(
          c,
          path,
          tail + ((q - tail) * i) / 12,
          q,
          i < 7 ? a : b,
          1 + r * 0.24 * (1 - i / 12),
          0.19,
        )
      c.save()
      c.translate(v.x, v.y)
      c.rotate(dir)
      const radius = r * charge
      if (ice) {
        const length = radius * 3.5 * (1 - q)
        c.translate(length, 0)
        light(c, -radius * 1.5, 0, radius * 2, a, 0.8 * glow, 0.44)
        lance(c, radius, a, b)
      } else {
        light(c, 0, 0, radius * 3.3, a, glow)
        light(c, 0, 0, radius * 1.55, b, 1)
        c.rotate(t * 0.012)
        wave(c, 0, 0, radius, 0.54, b, 1.2, charge)
        c.beginPath()
        c.arc(0, 0, radius * 0.48, 0, turn)
        c.fillStyle = '#ffffff'
        c.fill()
      }
      c.restore()
      emit(total * 0.55, (i, u, z) => {
        const v = path(q - (q - tail) * u),
          y = v.y + Math.sin(t * 0.008 + i * 4) * z * r * 0.62
        d.save()
        d.translate(v.x, y)
        d.rotate(t * 0.005 + i)
        d.globalAlpha *= charge * (1 - u)
        if (ice) iceShard(d, 1 + z * 2.6, b)
        else light(d, 0, 0, 2 + z * 2, b, glow)
        d.restore()
      })
    }
  } else {
    const impact = 1 - smooth(age / +p.impactMs),
      flash = 1 - smooth(age / 140)
    const size = burst * (0.3 + 0.7 * force)
    light(g, end.x, end.y, size * 1.5, a, force * glow * (0.35 + 0.65 * impact))
    light(g, end.x, end.y, size * 0.85, b, impact * force)
    light(g, end.x, end.y, size * 0.56, '#ffffff', flash * force * +p.flashPower * 0.01)
    if (drain) {
      const progress = unit((t - rows[3].start) / +p.flowMs)
      const finish = rows[4].start
      const recovery = f.state.recoveryAuthorized === true
      if (recovery && t < finish) {
        for (let j = 0; j < 3; j++) {
          const stream = (v: number) => {
            const pt = focusPath(end, pose.body, v, +p.bend)
            pt.y += r * 0.67 * Math.sin(turn * 2 * v - t * 0.008 + j * 2.09) * Math.sin(Math.PI * v)
            return pt
          }
          const lo = Math.max(0, progress - +p.trail * 0.009, 1 - (1 - progress) * 4)
          channel(c, stream, lo, progress, blood, 10, 0.54 * (1 - progress))
          if (progress > 0) {
            const head = stream(progress)
            light(c, head.x, head.y, r * 1.35, j === 1 ? blood : a, glow)
            light(c, head.x, head.y, r * 0.58, b, glow)
            light(c, head.x, head.y, r * 0.25, '#ffffff', glow)
          }
          channel(c, stream, lo, progress, j ? b : a, 3.6, glow * (1 - progress * 0.76))
          emit(Math.ceil(total / 3), (i, u, z) => {
            const v = progress - (progress - lo) * u,
              pt = stream(v)
            light(
              d,
              pt.x,
              pt.y + (z - 0.5) * r * 0.67,
              2 + z * 6,
              j === 0 ? a : b,
              glow * (1 - u * 0.5),
            )
          })
        }
      } else if (recovery) {
        const u = unit((t - finish) / (last.end - finish))
        light(g, pose.body.x, pose.body.y, hero.height * 0.53, b, glow * (1 - u))
        wave(
          g,
          pose.body.x,
          pose.body.y,
          hero.height * (0.08 + 0.36 * Math.sqrt(u)),
          1.1,
          b,
          2,
          1 - u,
        )
        emit(total, (i, s, z) =>
          light(
            d,
            pose.body.x + hero.width * (s - 0.5) * 0.64,
            pose.body.y + (z - 0.6 * u) * hero.height * 0.48,
            2 + 4 * s,
            i % 2 ? a : b,
            1 - u,
          ),
        )
      }
    } else {
      const life = unit(age / (last.end - rows[1].end))
      if (electric) {
        if (impact > 0)
          thunder(c, staff, end, t, seed, r * impact, +p.jitter * 0.0022, +p.branches, a, b)
        for (let i = 0; i < 4; i++) {
          const theta = t * 0.008 + i * turn * 0.25
          bolt(
            g,
            end,
            { x: end.x + size * 0.81 * Math.cos(theta), y: end.y + size * 0.8 * Math.sin(theta) },
            seed + Math.floor(t / 55) + i,
            b,
            false,
          )
        }
      }
      if (rock) {
        wave(floor, feet.x, feet.y, size * Math.sqrt(life) * 1.27, 0.32, b, 3, 1 - life)
        for (let i = 0; i < 7; i++)
          light(
            l.behind,
            end.x + size * (rand(i) - 0.5),
            end.y - size * life * (0.6 + rand(i + 1)),
            size * (0.31 + 0.45 * life),
            '#473436',
            +p.smoke * 0.009 * life,
          )
      }
      wave(g, end.x, end.y, size * Math.sqrt(life), rock ? 0.72 : 1, b, 1.8, force * (1 - life))
      emit(total, (i, u, v) => {
        const theta = turn * u,
          dist = size * (0.34 + v) * Math.sqrt(life)
        const dx = Math.cos(theta) * dist,
          dy = Math.sin(theta) * dist * (rock ? 1.28 : 0.83) + life * life * size * 0.44
        d.save()
        d.translate(end.x + dx, end.y + dy)
        d.rotate(theta + life * 7)
        d.globalAlpha *= 1 - life
        if (ice) iceShard(d, (2 + v * 5) * (1 - life * 0.6), i % 2 ? a : b)
        else {
          light(d, 0, 0, 2 + v * 6, i % 2 ? a : b, glow)
          d.fillStyle = i % 3 ? b : '#ffffff'
          d.fillRect(-1, -1, 1 + v, 1 + v * (rock ? 5 : 2))
        }
        d.restore()
      })
    }
  }
  for (const ctx of layers) ctx.restore()
  return used
}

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









export type MagePose = {
  staff: Point
  rightHand: Point
  leftHand: Point
  head: Point
  body: Point
  feet: Point
}
export function magePose(b: Box, female = false, staff = 'staff-ice'): MagePose {
  const vertical = staff.startsWith('staff-')
  return {
    staff: vertical
      ? point(b, female ? 0.755 : 0.78, female ? 0.215 : 0.127)
      : point(b, female ? 0.82 : 0.88, female ? 0.25 : 0.19),
    rightHand: point(b, vertical ? 0.76 : 0.71, vertical ? 0.4 : 0.31),
    leftHand: point(b, 0.38, 0.51),
    head: point(b, 0.46, 0.19),
    body: point(b, 0.5, 0.49),
    feet: point(b, 0.5, 0.98),
  }
}
export function staffOrigin(p: Params, b: Box, pose: MagePose) {
  return {
    x: pose.staff.x + (b.width * Number(p.staffX)) / 100,
    y: pose.staff.y + (b.height * Number(p.staffY)) / 100,
  }
}
export type MageAction = 'activate' | 'hit' | 'weaken' | 'restore' | 'destroy' | 'deactivate'
export type MageStatus = {
  recoveryAuthorized?: boolean
  hit?: number
  contact?: Point
  weak?: boolean
  ending?: number
  broken?: boolean
}
export function mageCommand(
  status: MageStatus,
  action: MageAction,
  time: number,
  contact?: Point,
): MageStatus {
  if (action === 'activate' || action === 'restore') return {}
  if (status.ending !== undefined) return status
  if (action === 'hit') return { ...status, hit: time, contact }
  if (action === 'weaken') return { ...status, weak: true }
  return { ...status, ending: time, broken: action === 'destroy' }
}
export function mageEvents(
  p: Params,
  rows: Timing[],
  from: number,
  to: number,
  recoveryAuthorized = false,
) {
  const events = [
    { phase: 'conjuração', at: 0 },
    { phase: 'liberação', at: rows[0].end },
  ]
  if (isFocus(p.mage)) {
    events.push({ phase: 'impacto', at: rows[1].end })
    if (p.mage === 'drain' && recoveryAuthorized)
      events.push({ phase: 'recuperação', at: rows[4].start })
  } else if (p.mage === 'fireball') events.push({ phase: 'impacto', at: rows[1].end })
  else events.push({ phase: 'ativação', at: rows[rows.length - 1].end })
  return events.filter((e) => from < e.at && to >= e.at)
}
export function mageEnd(p: Params, status: MageStatus) {
  return status.ending === undefined
    ? Infinity
    : status.ending + Number(p.fadeMs) + (status.broken ? Number(p.breakMs) : 0)
}
export function firePosition(start: Point, end: Point, q: number, bend: number) {
  const u = q * (0.45 + 0.55 * q)
  return {
    x: start.x + (end.x - start.x) * u,
    y: start.y + (end.y - start.y) * u - Math.abs(end.x - start.x) * bend * 0.04 * u * (1 - u),
  }
}
export type MageFrame = Pick<
  SkyFrame,
  'hero' | 'layers' | 'params' | 'time' | 'limit' | 'timeline'
> & {
  targets: Box[]
  enemies?: Box[]
  pose: MagePose
  state: MageStatus
}
function fireball(f: MageFrame) {
  const { layers: l, hero, pose, params: p, time: t, timeline: rows } = f,
    b = f.targets[0]
  if (!b || t <= 0 || t >= rows[3].end) return 0
  const n = (k: string) => Number(p[k]),
    start = staffOrigin(p, hero, pose),
    end = point(b, 0.47, 0.46)
  const q = unit((t - rows[0].end) / (rows[1].end - rows[0].end)),
    age = t - rows[1].end
  const at = (u: number) => firePosition(start, end, u, n('bend')),
    loc = at(q)
  const r = n('orbSize') * (0.12 + 0.88 * smooth(t / n('formMs'))),
    hot = String(p.secondary),
    red = String(p.primary)
  const c = l.projectile,
    g = l.impact,
    d = l.particles,
    seed = n('seed'),
    glow = n('glow') / 100
  const fade = 1 - smooth((t - rows[3].start) / n('fadeMs')),
    power = n('intensity') * 0.01 * fade
  const count = Math.min(f.limit, n('particles'))
  const distance = Math.hypot(end.x - start.x, end.y - start.y) || 1
  const trail = Math.min(q, n('trail') / distance / (0.45 + q * 0.55)) * unit(1 - age / 140)
  // Os impactos se limitam ao sprite selecionado. O rastro passa atrás dos demais.
  for (const ctx of [c, g, d, l.behind]) {
    ctx.save()
    ctx.globalAlpha = power
    ctx.globalCompositeOperation = 'lighter'
  }
  // Um voo para a fileira de trás passa por trás das silhuetas intermediárias.
  for (const other of f.enemies ?? []) {
    if (other === b || (other.x === b.x && other.y === b.y)) continue
    for (const ctx of [c, g, d]) {
      ctx.beginPath()
      ctx.rect(
        0,
        0,
        ctx.canvas.width / ctx.getTransform().a,
        ctx.canvas.height / ctx.getTransform().d,
      )
      ctx.ellipse(
        other.x + other.width * 0.5,
        other.y + other.height * 0.5,
        other.width * 0.42,
        other.height * 0.46,
        0,
        0,
        turn,
      )
      ctx.clip('evenodd')
    }
  }
  if (trail > 0) {
    const steps = f.limit < 150 ? 10 : 22
    for (let i = steps; i > 0; i--) {
      const v = i / steps,
        pos = at(q - v * trail)
      light(
        l.behind,
        pos.x,
        pos.y + Math.sin(i * 0.8 - t * 0.021) * r * 0.18,
        r * (1.8 - v),
        red,
        0.46 * (1 - v),
      )
      light(l.behind, pos.x, pos.y, r * (1 - v * 0.9), hot, 0.36 * (1 - v))
    }
  }
  if (age <= 0) {
    light(l.behind, loc.x, loc.y, r * 4, red, 0.76 * glow)
    c.save()
    c.translate(loc.x, loc.y)
    const prior = at(Math.max(0, q - 0.015))
    c.rotate(q ? Math.atan2(prior.y - loc.y, prior.x - loc.x) : -Math.PI * 0.5)
    for (let i = 0; i < 13; i++) {
      const v = sample(seed, i),
        w = 0.5 + 0.5 * Math.sin(i * 3 + t * 0.016),
        length = (r * (0.75 + (0.8 + v + w) * (q ? 1.46 : 0.57)) * n('flames')) / 100
      c.save()
      c.rotate(q ? (v - 0.5) * 1.75 : (i * turn) / 13 + t * 0.002)
      c.beginPath()
      c.moveTo(0, -r * 0.55)
      c.bezierCurveTo(r, -r, r * 0.9, r * (w - 0.7), length, r * (v - 0.5))
      c.quadraticCurveTo(length * 0.45, r * 0.24, 0, r * 0.65)
      c.fillStyle = i % 3 ? red : hot
      c.globalAlpha *= n('flames') * 0.0035
      c.fill()
      c.restore()
    }
    const fire = c.createRadialGradient(-r * 0.16, 0, 0, 0, 0, r * 1.23)
    fire.addColorStop(0, '#ffffff')
    fire.addColorStop(0.35, '#fff4a5')
    fire.addColorStop(0.64, hot)
    fire.addColorStop(0.87, red)
    fire.addColorStop(1, red + '00')
    c.fillStyle = fire
    c.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6)
    c.rotate(t * 0.009)
    c.beginPath()
    c.ellipse(0, 0, r * 1.28, r * 0.77, 0, 0, 4.7)
    stroke(c, hot, 1.5, 0.85)
    c.restore()
  }
  const blast = n('blastSize') * Math.min(1, b.width / 85, b.height / 90)
  const hit = unit(age / n('impactMs')),
    k = (1 - hit) ** 2 * n('blast') * 0.01
  if (age >= 0) {
    for (const ctx of [g, d]) {
      ctx.beginPath()
      ctx.ellipse(end.x, end.y, b.width * 0.5, b.height * 0.51, 0, 0, turn)
      ctx.clip()
    }
    light(g, end.x, end.y, blast * (0.45 + 1.1 * Math.sqrt(hit)), red, k * glow)
    light(g, end.x, end.y, blast * 0.86, '#ffffff', k * n('flashPower') * 0.01)
    wave(
      g,
      end.x,
      end.y,
      blast * (0.12 + 0.86 * Math.sqrt(hit)),
      0.92,
      hot,
      2,
      k * n('wavePower') * 0.01,
    )
    for (let i = 0; i < 10; i++) {
      const a = (i * turn) / 10,
        s = blast * (0.16 + 0.65 * hit) * sample(seed, i)
      light(
        g,
        end.x + s * Math.cos(a),
        end.y + s * Math.sin(a),
        blast * (0.23 + 0.32 * hit),
        i % 3 ? red : hot,
        k * 0.84,
      )
    }
  }
  const smokeLayer = age < 0 ? l.behind : g
  smokeLayer.save()
  smokeLayer.globalCompositeOperation = 'source-over'
  for (let i = 0; i < 7; i++) {
    const u = (i / 7 + t * 0.00095) % 1,
      v = at(q - u * trail)
    light(
      smokeLayer,
      v.x + (sample(seed, i) - 0.5) * r * 1.6,
      v.y - u * (age >= 0 ? blast : 1.7 * r),
      r * (0.55 + u),
      '#998d94',
      n('smoke') * 0.0045 * (1 - u) * (age < 0 ? q : 1),
    )
  }
  smokeLayer.restore()
  for (let i = 0; i < count; i++) {
    const v = sample(seed, i),
      w = sample(seed + 7, i),
      a = turn * w
    const u = age < 0 ? (t * 0.0016 + v) % 1 : unit(age / (n('impactMs') + n('fadeMs') * v))
    const pos = at(q - u * trail),
      z = age < 0 ? r * (0.63 + u * (1 + v)) : blast * u * (0.7 + v)
    const x = pos.x + Math.cos(a) * z,
      y = pos.y + Math.sin(a) * z + (age >= 0 ? blast * u * u * 0.33 : -u * r * 0.67)
    d.globalAlpha = power * (1 - u) * (age < 0 ? 1 : n('blast') * 0.01)
    d.fillStyle = i % 2 ? hot : red
    d.fillRect(x, y, 1 + v * 2, 1 + w * 3)
  }
  for (const ctx of [c, g, d, l.behind]) ctx.restore()
  return count
}
export function domeSize(hero: Box, pose: MagePose, p: Params) {
  return {
    x: pose.feet.x,
    y: pose.feet.y + Number(p.baseY),
    rx: (Math.max(hero.width, hero.height * 0.79) * Number(p.mageWidth)) / 200,
    h: (hero.height * Number(p.mageHeight)) / 100,
  }
}
function dome(f: MageFrame) {
  const { layers: l, time: t, state, hero, pose, params: p } = f,
    n = (k: string) => Number(p[k])
  const c = l.aura,
    back = l.behind,
    seed = n('seed'),
    phase = t * 0.003 * n('pulseSpeed')
  const { x, y, rx, h } = domeSize(hero, pose, p),
    base = rx * n('perspective') * 0.01
  const blue = String(p.primary),
    cyan = String(p.secondary),
    glow = n('glow') * 0.01
  const formed = smooth(t / n('formMs')),
    age = t - (state.hit ?? -Infinity),
    hit = (1 - smooth(age / 570)) * n('reaction') * 0.01
  const elapsed = t - (state.ending ?? Infinity),
    breakQ = state.broken ? unit(elapsed / n('breakMs')) : 0
  const fade = 1 - smooth((elapsed - (state.broken ? n('breakMs') : 0)) / n('fadeMs'))
  const power =
    n('intensity') *
    0.01 *
    fade *
    (state.weak ? 0.55 + 0.09 * Math.sin(t * 0.023) : 1) *
    (0.94 + 0.06 * Math.sin(phase))
  const alpha = power * (1 - breakQ) * (0.4 + 0.6 * formed)
  const width = rx * (0.15 + 0.85 * smooth((t / n('formMs')) * 1.55)) * (1 - hit * 0.05)
  const height = h * (0.02 + 0.98 * formed),
    z = width * n('perspective') * 0.01
  const bend = 0.34 + n('curvature') * 0.0036
  const skin = new Path2D()
  skin.moveTo(-width, 0)
  skin.bezierCurveTo(-width, -height * bend, -width * bend, -height, 0, -height)
  skin.bezierCurveTo(width * bend, -height, width, -height * bend, width, 0)
  const front = new Path2D(skin)
  front.ellipse(0, 0, width, z, 0, 0, Math.PI)
  front.closePath()
  back.save()
  back.translate(x, y)
  back.globalAlpha = alpha
  light(back, 0, 0, width * 1.42, blue, 0.74 * glow, 0.32)
  light(back, 0, -height * 0.48, width * 1.32, blue, 0.39 * glow, (height / width) * 0.7)
  wave(back, 0, 0, width, z / width, cyan, 1.5, 0.78)
  back.restore()
  c.save()
  c.translate(x, y)
  c.globalAlpha = alpha
  const grad = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  grad.addColorStop(0, blue + '11')
  grad.addColorStop(0.55, blue + '46')
  grad.addColorStop(0.85, '#845affac')
  grad.addColorStop(1, cyan)
  c.save()
  c.clip(front)
  c.scale(width, height)
  c.globalAlpha *= 1 - n('transparency') * 0.01
  c.fillStyle = grad
  c.fillRect(-1, -1, 2, 1 + z / height)
  c.restore()
  c.globalCompositeOperation = 'lighter'
  for (const [size, tint, k] of [
    [7, blue, 0.11 * glow],
    [2.6, blue, 0.41 * glow],
    [1, cyan, 0.88],
    [0.42, '#ffffff', 0.92],
  ] as const) {
    c.globalAlpha = alpha * k
    c.strokeStyle = tint
    c.lineWidth = size * n('rim')
    c.stroke(front)
  }
  c.globalAlpha = alpha
  c.save()
  c.clip(front)
  const ref = n('reflections') * 0.01
  light(c, -width * 0.48, -height * 0.76, width * 0.39, cyan, ref * 0.68, 0.47)
  for (let i = 0; i < 3; i++) {
    c.beginPath()
    c.ellipse(
      0,
      0,
      width * (0.94 - i * 0.041),
      height * (0.94 - i * 0.036),
      0,
      3.62 + i * 0.16,
      4.55 - i * 0.12,
    )
    stroke(c, i ? '#a9ebff' : '#ffffff', i ? 1 : 3, ref * (1 - i * 0.3))
  }
  for (let i = 0; i < 3; i++) {
    const v = (i / 3 + phase * 0.085) % 1
    c.beginPath()
    c.ellipse(0, -height * v, width * Math.sqrt(1 - v * v), z, 0, 0, Math.PI)
    stroke(c, cyan, 1, Math.sin(v * Math.PI) * n('ripples') * 0.004)
  }
  if (p.threads)
    for (let i = 0; i < 4; i++) {
      c.beginPath()
      c.moveTo(0, -height)
      const side = Math.cos(phase * 0.38 + (i * turn) / 4)
      c.quadraticCurveTo(
        side * width * 1.05,
        -height * 0.72,
        side * width,
        z * Math.sin(phase * 0.38 + (i * turn) / 4),
      )
      stroke(c, '#accfff', 0.9, 0.28)
    }
  const hx = state.contact ? state.contact.x - x : width * 0.88,
    hy = state.contact ? state.contact.y - y : -height * 0.49
  if (hit > 0) {
    light(c, hx, hy, width * 0.86, '#ffffff', hit * n('flashPower') * 0.01)
    wave(c, hx, hy, width * (0.09 + age / 390), 1, cyan, 3, hit)
  }
  if (state.weak || hit > 0) {
    c.globalAlpha *= n('cracks') * 0.01 * (state.weak ? 0.78 : hit)
    for (let i = 0; i < (state.weak ? 12 : 6); i++) {
      const angle = i * 2.4
      const ox = state.weak && i >= 6 ? -width * 0.68 : hx,
        oy = state.weak && i >= 6 ? -height * 0.65 : hy
      bolt(
        c,
        { x: ox, y: oy },
        { x: ox + Math.cos(angle) * width * 0.61, y: oy + Math.sin(angle) * height * 0.31 },
        seed + i,
        cyan,
        i % 3 === 0,
      )
    }
  }
  c.restore()
  const broken = state.broken && elapsed >= 0
  const count = Math.min(f.limit, broken ? n('fragments') : n('particles'))
  for (let i = 0; i < count; i++) {
    const u = sample(seed, i),
      v = sample(seed + 21, i),
      w = sample(seed + 42, i)
    if (broken) {
      const angle = u * Math.PI
      c.save()
      c.globalAlpha = power * (1 - breakQ * 0.55)
      c.translate(
        Math.cos(angle) * rx * (1 + breakQ * 0.56),
        -h * Math.sin(angle) * (0.55 + v * 0.45) - h * breakQ * (w - 0.42) + breakQ ** 2 * base,
      )
      c.rotate(angle + v * breakQ * 8)
      c.fillStyle = i % 2 ? blue : cyan
      const size = 3 + w * 8
      c.beginPath()
      c.moveTo(-size * 0.46, 0)
      c.lineTo(size * 0.3, -size)
      c.lineTo(size * 0.56, size * 0.48)
      c.fill()
      c.restore()
    } else {
      const k = (t * 0.00046 + v) % 1,
        impact = p.sparks && hit > 0 && i % 2 === 0
      c.globalAlpha = alpha * (impact ? hit : Math.sin(k * Math.PI) * 0.74)
      c.fillStyle = cyan
      c.fillRect(
        impact
          ? hx + Math.cos(u * turn) * age * 0.13
          : width * Math.cos(u * turn) * Math.sqrt(1 - k * k),
        impact ? hy + Math.sin(u * turn) * age * 0.12 : -height * k,
        1 + w,
        1 + w * 2,
      )
    }
  }
  c.restore()
  return count
}
function rageAura(f: MageFrame) {
  const { layers: l, params: p, pose, hero, time: t, state } = f,
    n = (k: string) => Number(p[k])
  const purple = String(p.primary),
    gold = p.gold ? String(p.secondary) : purple,
    seed = n('seed')
  const x = pose.body.x,
    y = pose.feet.y,
    h = hero.height * n('mageHeight') * 0.01,
    w = hero.width * n('mageWidth') * 0.005
  const phase = t * 0.0035 * n('pulseSpeed'),
    age = t - n('formMs')
  const charge = smooth(t / n('formMs')),
    q = unit(age / n('burstMs')),
    settle = smooth((age - n('burstMs')) / n('transitionMs'))
  const fade = 1 - smooth((t - (state.ending ?? Infinity)) / n('fadeMs')),
    glow = n('glow') * 0.01
  const pulse = 1 + 0.07 * Math.sin(phase * 2) + 0.14 * (1 - settle) * charge
  const power = charge * pulse * fade * n('intensity') * 0.01 * (1 - n('transparency') * 0.01)
  const c = l.behind,
    a = l.aura
  for (const ctx of [c, a]) {
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    ctx.globalAlpha = unit(power)
  }
  light(c, x, y, w * 1.74, purple, 0.95 * glow, 0.32)
  light(c, x, y - h * 0.47, w * 1.66, purple, glow * 1.3, (h / w) * 0.65)
  wave(c, x, y, w * 1.05, 0.21, gold, 1.4, 0.82)
  for (let i = 0; i < 26; i++) {
    const u = sample(seed, i),
      v = sample(seed + 14, i),
      side = i % 2 ? 1 : -1
    const lift = (v + t * 0.00069) % 1,
      base = y - h * lift * 0.81
    const ox = x + side * w * (0.82 - 0.3 * lift + 0.12 * Math.sin(phase * 2 + i))
    const size = (0.19 + 0.27 * u) * h * Math.sin(Math.PI * lift) ** 0.56
    c.save()
    c.translate(ox, base)
    c.scale(side, 1)
    const shade = c.createLinearGradient(0, 0, 0, -size)
    shade.addColorStop(0, purple + '00')
    shade.addColorStop(0.51, i % 7 ? purple : gold)
    shade.addColorStop(1, purple + '08')
    c.fillStyle = shade
    c.beginPath()
    c.moveTo(-w * 0.48, 0)
    c.quadraticCurveTo(-w * 0.46, -size * 0.34, w * (0.51 + Math.sin(i + phase) * 0.26), -size)
    c.bezierCurveTo(-w * 0.1, -size * 0.33, w * 0.78, -size * 0.36, 0, 0)
    c.fill()
    c.restore()
  }
  if (n('branches')) {
    a.save()
    a.globalAlpha *= n('branches') * 0.006
    for (let i = 0; i < 4; i++) {
      const side = i % 2 ? 1 : -1,
        py = y - h * ((t * 0.00065 + i * 0.25) % 1)
      bolt(
        a,
        { x: x + side * w * 0.67, y: py },
        { x: x + side * w * 0.96, y: py - 0.16 * h },
        seed + i + Math.floor(t / 110),
        i % 3 ? purple : gold,
        false,
      )
    }
    a.restore()
  }
  if (p.gold)
    for (let j = 0; j < 2; j++) {
      a.beginPath()
      for (let i = 0; i <= 40; i++) {
        const v = i / 40
        a.lineTo(x + Math.cos(v * 5 + phase + j * Math.PI) * w * (1 - v * 0.55), y - h * v)
      }
      stroke(a, gold, 1, 0.44)
    }
  const explosion = age >= 0 && q < 1
  if (explosion) {
    const radius = n('blastSize'),
      k = (1 - q) ** 2 * n('blast') * 0.01
    a.globalAlpha = fade
    light(a, x, pose.body.y, radius, purple, k * glow)
    light(a, x, pose.body.y, radius * 0.73, '#ffffff', k * n('flashPower') * 0.01)
    wave(
      a,
      x,
      pose.body.y,
      radius * (0.12 + 0.88 * Math.sqrt(q)),
      1,
      gold,
      2,
      k * n('wavePower') * 0.01,
    )
    wave(c, x, y, radius * Math.sqrt(q), 0.25, purple, 4, k * n('wavePower') * 0.01)
  }
  const count = Math.floor(Math.min(f.limit, n('particles')) * charge * fade)
  for (let i = 0; i < count; i++) {
    const u = sample(seed, i),
      v = sample(seed + 3, i),
      k = (t * 0.00062 * (0.7 + u) + v) % 1
    const d = explosion && i % 2 === 0 ? Math.sqrt(q) * n('blastSize') : w * (0.44 + 0.72 * v)
    const theta = u * turn + phase * 0.28
    a.globalAlpha = unit(power * Math.sin(k * Math.PI))
    a.fillStyle = i % 3 ? gold : '#efcfff'
    a.fillRect(x + d * Math.cos(theta), y - h * k * 1.12, 1.2 + u, 1.5 + u * (explosion ? 12 : 4))
  }
  a.restore()
  c.restore()
  return count
}
export function renderMage(f: MageFrame) {
  if (f.time <= 0 || f.time >= mageEnd(f.params, f.state)) return 0
  if (isFocus(f.params.mage)) return renderSingle(f, staffOrigin(f.params, f.hero, f.pose))
  if (f.params.mage === 'fireball') return fireball(f)
  return f.params.mage === 'shield' ? dome(f) : rageAura(f)
}














export type VisualMode = 'sky' | 'aura' | 'empowered' | 'direct'
export type EffectFrame = CastFrame & {
  targets: Box[]
  guides: Guides
  storm?: ReturnType<typeof stormGeometry>
  rain?: ReturnType<typeof rainGeometry>
}
export class Player {
  readonly storms = new StormCache()
  private emitter = new Emitter()
  private circle = new Conjuration()
  render(mode: VisualMode, f: EffectFrame) {
    const n = this.circle.render(f)
    const solo = isolated(f.trial ?? 'full')
    if (mode === 'sky' || mode === 'aura' || solo) {
      guides(
        f.layers.debug,
        origin(f.hero, f.params),
        f.targets,
        f.params,
        f.guides,
        f.enemies,
        mode === 'sky' ? f.hero : undefined,
      )
      if (solo) return n
    }
    const rest = {
      ...f,
      limit: Math.max(0, f.limit - n),
      params: f.trial === 'attack' ? { ...f.params, noCircle: true } : f.params,
    }
    return n + this.attack(mode, rest)
  }
  private attack(mode: VisualMode, f: EffectFrame) {
    if (mode === 'sky' || mode === 'aura') {
      if (mode === 'sky' && f.params.wrath)
        return f.storm ? renderWrath(f, f.storm, this.emitter) : 0
      if (mode === 'sky' && f.params.hail) return f.storm ? renderHail(f, f.storm, this.emitter) : 0
      if (mode === 'sky' && f.params.storm)
        return f.storm ? renderStorm(f, f.storm, this.emitter) : 0
      if (mode === 'sky' && f.params.blizzard) return renderBlizzard(f)
      if (mode === 'sky' && f.params.meteorRain) return renderMeteors(f, f.rain)
      return mode === 'sky' ? paintSky(f, this.emitter) : paintAura(f, this.emitter)
    }
    if (!f.targets.length) return 0
    if (mode === 'empowered') {
      const n = paintAura({ ...f, limit: Math.floor(f.limit * 0.24) }, this.emitter)
      return n + renderDemo({ ...f, limit: f.limit - n })
    }
    return renderDemo(f)
  }
}

export function createEffect(layers:Record<Layer,Ink>){
 const player=new Player()
 const clear=()=>{for(const ctx of Object.values(layers)){
   ctx.save();ctx.resetTransform();ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.restore()
 }}
 const params:Params={...config.parameters},timeline:Timing[]=[...config.events]
 const mode:VisualMode=config.mode
 const steps:CastStep[]=[...config.casting]
 let state:MageStatus={}
 const playback=contactPlayback(timeline,params.mage==='drain')
 return {playback,clear(){playback.reset();state={};clear()},command(action:MageAction,time:number,contact?:Point){state=mageCommand(state,action,time,contact)},events:(from:number,to:number,authorized:{heal?:number}={})=>params.mage?mageEvents(params,timeline,from,to,Number.isSafeInteger(authorized.heal)&&(authorized.heal??-1)>=0):castEvents(steps,from,to),render(time:number,hero:Box,enemies:Box[],selected?:Box[],allies:Box[]=[],pose:MagePose=magePose(hero),authorized:{heal?:number}={}){
  clear()
  const targets=params.target==='self'?[hero]:params.target==='all'?enemies:selected??enemies.slice(0,1)
  if(params.mage){
   if(params.mage==='drain')state.recoveryAuthorized=Number.isSafeInteger(authorized.heal)&&(authorized.heal??-1)>=0
   const count=renderMage({layers,time,hero,enemies,pose,targets:targets.slice(0,1),params,timeline,limit:Number(params.limit),state})
   const offset=params.shake?cameraOffset(params,time-(params.mage==='rage'?Number(params.formMs):timeline[1].end)):{x:0,y:0}
   return {count,offset}
  }
  const g=layers.ground
  const rain=params.meteorRain&&enemies.length&&time>0&&time<timeline[timeline.length-1].end
    ?rainGeometry(hero,enemies,allies,g.canvas.width/g.getTransform().a,g.canvas.height/g.getTransform().d,params,timeline):undefined
  const storm=params.wrath && time>0&&time<timeline[timeline.length-1].end ? wrathPlan(hero,enemies,allies,g.canvas.width/g.getTransform().a,g.canvas.height/g.getTransform().d,params,timeline):(params.storm||params.hail)&&enemies.length&&time>0&&time<timeline[timeline.length-1].end
    ?player.storms.resolve(hero,enemies,allies,g.canvas.width/g.getTransform().a,g.canvas.height/g.getTransform().d,params,timeline):undefined
  const count=player.render(mode,{storm,rain,layers,time,steps,hero,enemies,targets,allies,primary:Math.max(0,enemies.indexOf(selected?.[0]??enemies[0])),timeline,params,limit:Number(params.limit),
   guides:{area:false,coordinates:false,bounds:false,origin:false}})
  const hit=timeline.find(r=>r.phase==='Impacto')?.start??timeline.find(r=>r.phase==='Execução')?.end??Infinity
  const offset=storm?params.wrath?wrathOffset(params,time,storm,timeline):stormOffset(params,time,storm):rain?meteorOffset(params,time,rain.plan)
    :cameraOffset(params,time>=timeline[timeline.length-1].end?-1:time-hit)
  return {count,offset}
 }}
}
