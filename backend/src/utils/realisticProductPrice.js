import { productData, seedPrefix } from '../seed/seedData.js'

const seededPriceBySku = new Map(productData.map(product => [product.sku, product.price]))

function stableValue(value) {
  return [...String(value)].reduce((sum, character) => (sum * 31 + character.charCodeAt(0)) % 1000003, 7)
}

function variedPrice(identity, minimum, maximum, step = 100) {
  const options = Math.floor((maximum - minimum) / step) + 1
  return minimum + (stableValue(identity) % options) * step
}

export function realisticPriceForProduct(product) {
  if (String(product.seedKey || '').startsWith(seedPrefix) && seededPriceBySku.has(product.sku)) {
    return seededPriceBySku.get(product.sku)
  }

  const name = `${product.name || ''} ${product.description || ''}`.toLowerCase()
  const category = `${product.category?.name || ''} ${product.category?.slug || ''}`.toLowerCase()
  const currentPrice = Number(product.price) || 0
  const rules = [
    [/\b(speaker|soundbar)\b/, 799, 8000, 250],
    [/\b(headphones?|headsets?|earbuds?)\b/, 499, 6000, 250],
    [/\b(keyboards?)\b/, 399, 4000, 200],
    [/\b(mice|mouse)\b/, 199, 2000, 100],
    [/\b(smart\s?watch|fitness\s?watch)\b/, 1000, 10000, 500],
    [/\b(monitors?|displays?)\b/, 5000, 25000, 1000],
    [/\b(power\s?banks?|chargers?|usb\s?cables?|phone\s?cases?|screen\s?protectors?|mobile\s?accessories)\b/, 99, 2000, 100],
    [/\b(laptops?|tablets?)\b/, 15000, 120000, 2500],
  ]

  const specificRule = rules.find(([pattern]) => pattern.test(name))
  if (specificRule) {
    const [, minimum, maximum, step] = specificRule
    return currentPrice >= minimum ? null : variedPrice(product.sku || product.name, minimum, maximum, step)
  }

  let minimum = 99
  let maximum = 999
  let step = 50
  if (/stationery|paper|journal/.test(category)) [minimum, maximum, step] = [99, 999, 50]
  else if (/accessor|clothing|fashion|apparel/.test(category)) [minimum, maximum, step] = [299, 4999, 200]
  else if (/electronics|technology|computer/.test(category)) [minimum, maximum, step] = [499, 7999, 250]
  else if (/home|kitchen|living/.test(category)) [minimum, maximum, step] = [199, 6499, 200]
  else if (/wellness|outdoor/.test(category)) [minimum, maximum, step] = [199, 5999, 200]

  return currentPrice >= minimum ? null : variedPrice(product.sku || product.name, minimum, maximum, step)
}
