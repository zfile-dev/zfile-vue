type Point = [number, number]
type Keyframe = [
  seconds: number,
  x: number,
  y: number,
  scale: number,
  heading: number,
  bank: number,
]

export const FLIGHT_DURATION = 8.8

// 角度沿同一方向跨过 -180°，避免绕到机尾时插值反转。
const flight: Keyframe[] = [
  [0, 180, 100, 1, 0, 0],
  [0.44, 163, 105, 0.98, 5, -0.12],
  [0.75, 148, 111, 0.92, 17, -0.18],
  [1.16, 200, 124, 0.77, 38, 0.18],
  [1.55, 265, 103, 0.6, -15, 0.48],
  [1.88, 274, 71, 0.46, -88, 0.68],
  [2.3, 212, 43, 0.39, -137, 0.36],
  [2.65, 142, 48, 0.41, -157, 0.06],
  [3.05, 79, 83, 0.5, -201, -0.4],
  [3.35, 85, 120, 0.58, -276, -0.58],
  [3.72, 137, 129, 0.72, -326, -0.33],
  [4.17, 181, 107, 0.94, -366, 0.12],
  [4.49, 187, 94, 1.035, -365, 0.08],
  [4.83, 180, 100, 1, -360, 0],
  [5.28, 181, 97, 0.97, -360, 0],
  [5.93, 180, 104, 1, -360, 0],
  [6.34, 180, 100, 1, -360, 0],
  [6.97, 180, 103, 0.97, -360, 0],
  [7.58, 185, 96, 1.025, -364, 0.06],
  [8, 180, 100, 1, -360, 0],
]

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const point = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)]
const shift = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]]
const smooth = (t: number) => t * t * (3 - 2 * t)
const ramp = (t: number, start: number, end: number) =>
  smooth(Math.min(1, Math.max(0, (t - start) / (end - start))))
const band = (t: number, start: number, peak: number, hold: number, end: number) =>
  ramp(t, start, peak) * (1 - ramp(t, hold, end))

// 用相邻帧的速度做 Hermite 插值，首尾静止，转弯时保持速度连续。
function pose(t: number) {
  let i = 1
  while (i < flight.length - 1 && flight[i][0] < t) i++
  const from = flight[i - 1],
    to = flight[i]
  const prev = flight[i - 2] ?? from,
    next = flight[i + 1] ?? to
  const duration = to[0] - from[0]
  const u = (t - from[0]) / duration
  function sample(k: number) {
    const enter = i === 1 ? 0 : ((to[k] - prev[k]) * duration) / (to[0] - prev[0])
    const leave =
      i === flight.length - 1 ? 0 : ((next[k] - from[k]) * duration) / (next[0] - from[0])
    return mix(from[k], to[k], smooth(u)) + u * (1 - u) * mix(enter, -leave, u)
  }
  return { x: sample(1), y: sample(2), scale: sample(3), heading: sample(4), bank: sample(5) }
}

function tail(t: number): Point {
  const { x, y, scale, heading } = pose(t)
  const angle = ((heading - 36) * Math.PI) / 180
  return [x - 51 * scale * Math.cos(angle), y - 51 * scale * Math.sin(angle)]
}

function trail(t: number) {
  const opacity = band(t, 0.65, 1.14, 4.06, 4.53)
  if (!opacity) return []
  return Array.from({ length: 16 }, (_, i) => {
    const at = t - i * 0.032
    return {
      d: 'M' + tail(at) + 'L' + tail(at - 0.019),
      width: 2.6 - i * 0.09,
      opacity: opacity * (1 - i / 16) ** 1.1 * 0.88,
    }
  })
}

// 折痕是固定转轴，纸角离开纸面的高度投影到画面上。
function rotateAboutFold([x, y]: Point, [dx, dy]: Point, angle: number): Point {
  const length = Math.hypot(dx, dy),
    u = dx / length,
    v = dy / length
  const along = u * x + v * y,
    across = -v * x + u * y
  const height = across * Math.sin(angle),
    flat = across * Math.cos(angle)
  return [u * along - v * flat + 0.16 * height, v * along + u * flat - 0.28 * height]
}

function flap(t: number, side: number, tip: Point, end: Point, progress: number) {
  const offset = side * 0.075
  const corner = band(t - offset, 5.56, 6.04, 6.37, 6.86)
  const width = side * 54
  const join = shift(
    tip,
    rotateAboutFold([width, 54], [width, 130], side * (1 - progress) * Math.PI)
  )
  const edge = shift(tip, rotateAboutFold([width, 0], [width, 54], side * (1 - corner) * Math.PI))
  return {
    sidePoints: [tip, join, end].join(' '),
    cornerPath:
      corner > 0.9
        ? 'M' + tip + 'L' + edge + 'L' + join
        : 'M' + tip + 'L' + join + 'L' + edge + 'Z',
    folded: corner <= 0.55,
    seam: 'M' + tip + 'L' + join,
    seamOpacity: progress * (1 - corner) * 0.6,
  }
}

export function shareFlightFrame(seconds: number, sinceInput = Infinity) {
  const time = seconds % FLIGHT_DURATION
  const hold = band(time, 6.03, 6.36, 6.8, 7.16)
  // 纸张完全展开时放慢 0.8 秒，保留分享标志的展示时间。
  const t = time - Math.min(0.8, (Math.max(0, time - 6.12) * 5) / 6)
  const { x, y: baseY, scale, heading, bank } = pose(t)
  const y = baseY - hold * 4
  const fold = 1 - band(t, 4.89, 5.52, 6.85, 7.53)
  const angle = heading + (1 - fold) * (-9 + 3 * Math.sin((t - 5.8) * 3)) + hold * 3
  const tip = point([0, -65], [75, -51], fold)
  const left = point([-54, 65], [-64 - 6 * bank, -9 + bank * 44], fold)
  const right = point([54, 65], [30 + bank * 10, 59 - bank * 38], fold)
  const leftFold = point([-12, 65], [-27, 6 + bank * 10], fold)
  const rightFold = point([12, 65], [-3, 15 - bank * 10], fold)
  const keel = point([0, 65], [-21, 51], fold)
  const reveal = band(t, 6.04, 6.12, 6.29, 6.37)
  const progress = band(t, 5.17, 5.59, 6.85, 7.23)
  const [dotX, dotY] = point([31, 41], point(point(rightFold, right, 0.79), tip, 0.14), fold)
  const beat = Math.max(
    band(t, 4.09, 4.26, 4.3, 4.66),
    band(t, 7.29, 7.47, 7.53, 7.86),
    band(sinceInput, 0, 0.11, 0.13, 0.37)
  )
  const sparkle = 0.45 + 0.62 * band(t, 3.98, 4.5, 4.68, 5.16) + 0.54 * band(t, 7, 7.5, 7.6, 8)
  return {
    transform: `translate(${x} ${y}) rotate(${angle}) scale(${scale})`,
    lineWidth: 2.18 / Math.sqrt(scale),
    shadow: {
      cx: mix(x, 180, 0.3),
      rx: 62 * scale * (1 + (y - 100) * 0.003),
      opacity: 0.35 + scale * 0.58,
    },
    trail: trail(t),
    paper: [tip, left, right].join(' '),
    paperOpacity: (1 - reveal) * (1 - ramp(fold, 0.01, 0.25)),
    panelOpacity: ramp(fold, 0.01, 0.2),
    keel: [tip, keel, point(rightFold, right, 0.31)].join(' '),
    leftWing: [tip, left, leftFold].join(' '),
    valley: [leftFold, tip, rightFold, keel].join(' '),
    rightWing: [tip, rightFold, right].join(' '),
    rib: 'M' + point(rightFold, tip, 0.06) + 'L' + point(rightFold, tip, 0.91),
    ribOpacity: ramp(fold, 0.1, 0.85),
    flaps: progress ? [flap(t, -1, tip, left, progress), flap(t, 1, tip, right, progress)] : [],
    sideOpacity: (1 - reveal) * ramp(progress, 0, 0.3),
    cornerOpacity: (1 - reveal) * ramp(progress, 0.8, 1),
    reveal,
    detailOpacity: band(t, 5.92, 6.14, 6.34, 6.62),
    inkOpacity: band(t, 5.91, 6.12, 6.3, 6.57),
    inkOffset: 24 * (1 - ramp(time, 6.04, 6.43)),
    dotX,
    dotY,
    beat,
    spark: `translate(280 90) rotate(${sparkle * 40 - 20}) scale(${sparkle})`,
    sparkOpacity: 1 - band(t, 0.64, 1.05, 3.91, 4.48),
    speedLines: `translate(${x} ${y}) rotate(${angle - 36}) scale(${scale})`,
    speedOpacity: band(t, 0.69, 0.97, 1.05, 1.29),
  }
}
