// Integer fixed-point reference for the PURE ZETA research recurrence.
const D = 10n ** 40n
const G = 10n ** 35n
const BAND = D / 10n
const SCALE = D * G

function ceilDiv(x, y) {
  return (x + y - 1n) / y
}

// Retain only public, key-independent tables in this worker.
const intervalCache = new Map()
function makeIntervals(precision) {
  if (intervalCache.has(precision)) return intervalCache.get(precision)
  const shiftBits = BigInt(precision)
  const unit = 1n << shiftBits
  const mask = unit - 1n
  const one = [unit, unit]

  function rational(n, d) {
    const scaled = n * unit
    return [scaled / d, ceilDiv(scaled, d)]
  }

  function multiply([lo, hi], [otherLo, otherHi]) {
    return [(lo * otherLo) >> shiftBits, (hi * otherHi + mask) >> shiftBits]
  }

  function logRatio(n, d) {
    // log(n/d) = 2*atanh(z); for d <= n <= 2d, z <= 1/3.
    if (n === d) return [0n, 0n]
    const z = rational(n - d, n + d)
    const z2 = multiply(z, z)
    let term = z
    let lo = 0n
    let hi = 0n
    for (let odd = 1n; ; odd += 2n) {
      lo += term[0] / odd
      hi += ceilDiv(term[1], odd)
      term = multiply(term, z2)
      // Bound the entire remaining odd-power sum by a geometric tail.
      if (term[1] <= 2n) return [2n * lo, 2n * (hi + ceilDiv(9n * term[1], 8n))]
    }
  }

  const log2 = logRatio(2n, 1n)
  // Split log(n/factor) into a public grid point and a small remainder.
  const grid = Array.from({length:256}, (_,i) => logRatio(BigInt(256+i), 256n))
  // Exact rational range reduction: each residual ratio is at least one
  // and less than 1 + 1/d. Hence the next digit is in [0,255].
  const extraGrids = Array.from({length:3}, (_,i) => {
    const d=1n<<BigInt(16+8*i)
    return Array.from({length:256},(_,j)=>logRatio(d+BigInt(j),d))
  })
  const logCache = new Map()
  function logarithm(n) {
    const cached = logCache.get(n)
    if (cached) return cached
    const result = computeLogarithm(n)
    // A fixed bound also covers all primes in the largest allowed block.
    if (logCache.size < 50000) logCache.set(n, result)
    return result
  }
  function computeLogarithm(n) {
    const shift = 31 - Math.clz32(n)
    const factor = 1n << BigInt(shift)
    const j = Math.floor(n * 256 / Number(factor)) - 256
    const base = grid[j]
    let a=BigInt(n)*256n,b=factor*BigInt(256+j)
    let lo=base[0],hi=base[1]
    for(let i=0;i<extraGrids.length;i++){
      const d=1n<<BigInt(16+8*i)
      const digit=(a-b)*d/b
      const part=extraGrids[i][Number(digit)]
      lo+=part[0];hi+=part[1]
      a*=d;b*=d+digit
    }
    const tail=logRatio(a,b)
    const interval=[lo+tail[0],hi+tail[1]]
    const k = BigInt(shift)
    return [log2[0] * k + interval[0], log2[1] * k + interval[1]]
  }

  function exponentialSlow([lo, hi]) {
    if (hi === 0n) return one
    let squares = 0
    // A smaller reduced argument needs fewer Taylor terms; the same
    // outward rounding and tail bound remain valid.
    while (hi > unit / 2048n) {
      lo /= 2n
      hi = ceilDiv(hi, 2n)
      squares++
    }
    const t = [lo, hi]
    let term = one
    let result = [...one]
    for (let i = 1n; ; i++) {
      const product = multiply(term, t)
      term = [product[0] / i, ceilDiv(product[1], i)]
      if (term[1] <= 1n) {
        // At t <= 1/2, the first excluded term bounds at least half of the tail.
        result[1] += 2n * term[1]
        break
      }
      result[0] += term[0]
      result[1] += term[1]
    }
    for (let i = 0; i < squares; i++) result = multiply(result, result)
    return result
  }

  // Public tables enclose exp(j * 2^(-8*i)); all products round outwards.
  let expTables
  function exponential([lo, hi]) {
    if (hi === 0n) return one
    if (!expTables) {
      expTables = []
      for (let i = 0; i <= 8; i++) {
        const step = unit >> BigInt(8*i)
        const factor = exponentialSlow([step,step])
        const table = [one]
        for (let j = 1; j <= (i===0 ? 4 : 255); j++) table.push(multiply(table[j-1],factor))
        expTables.push(table)
      }
    }
    const shift = shiftBits - 64n
    const grid = (lo >> shift) << shift
    let product = expTables[0][Number(lo >> shiftBits)]
    for(let i=1; i<=8; i++) {
      const digit = Number((lo >> (shiftBits - BigInt(8*i))) & 255n)
      if (digit) product = multiply(product, expTables[i][digit])
    }
    return multiply(product, exponentialSlow([lo-grid,hi-grid]))
  }
  const context = { unit, one, multiply, logarithm, exponential }
  // Most blocks use 224 bits. Avoid retaining all rare fallback tables.
  if (precision === 224) intervalCache.set(precision, context)
  return context
}

let cachedFactors
function smallestFactors(steps) {
  if (cachedFactors && cachedFactors.length > steps) return cachedFactors
  const table = new Uint32Array(steps + 1)
  for (let prime = 2; prime * prime <= steps; prime++) {
    if (table[prime]) continue
    for (let n = prime * prime; n <= steps; n += prime) if (!table[n]) table[n] = prime
  }
  cachedFactors = table
  return table
}

function exactIntegerPower(n, factors, numerator, denominator) {
  let value = 1n
  while (n > 1) {
    const p = factors[n] || n
    let count = 0n
    do {
      n /= p
      count++
    } while (n % p === 0)
    const exponent = count * numerator
    if (exponent % denominator !== 0n) return null
    value *= BigInt(p) ** (exponent / denominator)
  }
  return value
}

function runRecurrence(k, bits, steps, precision, factors, emit, progress, exactCoefficient) {
  const { one, multiply, logarithm, exponential } = makeIntervals(precision)
  const exponentShift = BigInt(bits + 2)
  const denominator = 1n << exponentShift
  const shiftBits = BigInt(precision)
  const numerator = 2n * denominator + k
  const powers = [null, one]
  let state = D / 2n
  for (let n = 1; n <= steps; n++) {
    const square = BigInt(n) ** 2n
    let a, q
    if (n === 1 || k === 0n) {
      a = SCALE * square
    } else {
      const p = factors[n]
      if (p) {
        powers[n] = multiply(powers[p], powers[n / p])
      } else {
        const log = logarithm(n)
        powers[n] = exponential([(k * log[0]) >> exponentShift, (k * log[1] + denominator - 1n) >> exponentShift])
      }
      const [lo, hi] = powers[n]
      const coefficientScale = SCALE * square
      a = (lo * coefficientScale) >> shiftBits
      const upper = (hi * coefficientScale) >> shiftBits
      // A is enclosed by [a, upper]. The integer quotient is monotone in A.
      // If both endpoint quotients agree, every possible exact A gives
      // precisely the same next state. Full coefficient traces still use
      // the original exact-coefficient path.
      if (a !== upper && !exactCoefficient) {
        const divisor = D + state
        const lowQ = (D / G) * a / divisor
        // The upper endpoint is in the same quotient interval exactly
        // when its numerator lies below the next quotient boundary.
        if ((D / G) * upper < (lowQ + 1n) * divisor) q = lowQ
      }
      if (a !== upper && q === undefined) {
        const integer = exactIntegerPower(n, factors, numerator, denominator)
        if (integer === null) return n
        a = integer * SCALE
      }
    }
    q ??= (D / G) * a / (D + state)
    state = q % D
    emit(n, Number((state / BAND) % 2n), a, state)
    if (progress && (n % 512 === 0 || n === steps)) progress(n, steps)
  }
  return 0
}

export function generatePureZeta(k, keyBits, count, warmup, onProgress, trace) {
  if (typeof k !== 'bigint' || !Number.isSafeInteger(keyBits) || keyBits < 1 || keyBits > 128 ||
      k < 0n || k >= (1n << BigInt(keyBits))) throw new Error('無効な試験鍵です。')
  if (!Number.isSafeInteger(count) || count < 0 || !Number.isSafeInteger(warmup) || warmup < 0 ||
      count + warmup > 8 * (65536 + 4098) + 40) throw new Error('出力範囲が無効です。')
  const steps = count + warmup
  const factors = smallestFactors(steps)
  let failure
  for (const precision of trace ? [320, 384, 448, 512] : [224, 256, 320, 384, 448, 512]) {
    const result = new Uint8Array(Math.ceil(count / 8))
    const detail = trace ? [] : null
    failure = runRecurrence(k, keyBits, steps, precision, factors, (n, bit, a, state) => {
      if (n > warmup) {
        const offset = n - warmup - 1
        result[offset >> 3] |= bit << (7 - (offset & 7))
      }
      if (detail) detail.push({ n, bit, a, state })
    }, onProgress, Boolean(trace))
    if (!failure) {
      if (trace) for (const row of detail) trace(row)
      return result
    }
  }
  throw new Error(`第${failure}ステップの係数の丸めを確定できませんでした。`)
}
