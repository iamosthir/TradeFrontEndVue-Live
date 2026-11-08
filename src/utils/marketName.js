import i18n from '@/i18n'

// Market names arrive from the API as free-form English strings ("Stock",
// "Commodities", "Cryptocurrency", ...). We translate them by normalising the
// value into a key under `markets.*` in the locale files, and fall back to the
// raw value so a market the backend adds later still renders readable text
// instead of a missing-key string.

// "Matières premières" -> "matierespremieres", "US Stock" -> "usstock"
export const marketKey = (market) =>
  String(market ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

export const translateMarket = (market) => {
  const raw = String(market ?? '').trim()
  if (!raw) return raw

  const { t, te, locale } = i18n.global
  // Touch the locale ref so templates using this helper re-render on language
  // switch (t/te alone may resolve before the reactive read in some paths).
  void locale.value

  const key = `markets.${marketKey(raw)}`
  if (te(key) || te(key, 'en')) return t(key)
  return raw
}

export default translateMarket
