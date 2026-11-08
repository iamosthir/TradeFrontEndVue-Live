// Instrument prices need far more than 2 decimals or distinct ticks collapse
// into the same number on screen (an EUR/USD open of 1.15184 and a close of
// 1.15263 both read as "$1.15"). Decimals scale with magnitude so a 6-figure
// crypto price stays readable while sub-dollar pairs keep their pip precision.
export const priceDecimals = (n) => {
  const a = Math.abs(n)
  if (a >= 1000) return 2
  if (a >= 100) return 3
  if (a >= 1) return 5
  if (a >= 0.01) return 6
  return 8
}

// Rounding at these depths also scrubs the float noise that per-unit division
// leaves behind (1.1518000000000002 -> "1.15180").
export const formatPrice = (value) => {
  const num = parseFloat(value)
  if (isNaN(num)) return '-'
  const decimals = priceDecimals(num)
  return num.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}
