/** Placeholder icon shown until real product photos are uploaded. */
export function productEmoji(category = '', name = ''): string {
  const s = `${category} ${name}`.toLowerCase()
  if (/shrimp|prawn|krevet/.test(s)) return '🦐'
  if (/squid|octopus|seafood|mix|kalmaar/.test(s)) return '🦑'
  if (/sushi|nori|masago|tobiko|wasabi|ginger|rice/.test(s)) return '🍣'
  if (/fish|salmon|cod|tuna|zander|pike|bream|kala|lõhe/.test(s)) return '🐟'
  if (/chicken|poultry|kana/.test(s)) return '🍗'
  if (/pork|beef|lamb|meat|liha|veal/.test(s)) return '🥩'
  if (/berr|blueberr|mustik/.test(s)) return '🫐'
  if (/vegetable|broccoli|edamame|bean/.test(s)) return '🥦'
  return '📦'
}
