import { productData } from '../seed/seedData.js'

const seededImageBySku = new Map(productData.map(product => [product.sku, product.imageUrl]))
const palettes = [
  ['#e0f2fe', '#0369a1'], ['#fef3c7', '#92400e'], ['#dcfce7', '#166534'],
  ['#fce7f3', '#9d174d'], ['#ede9fe', '#5b21b6'], ['#ffedd5', '#9a3412'],
]

export function productImageUrl(product) {
  if (product.imageUrl) return product.imageUrl
  const seeded = seededImageBySku.get(product.sku)
  if (seeded) return seeded

  const [background, foreground] = palettes[[...(product.sku || product.name || '')].reduce((sum, char) => sum + char.charCodeAt(0), 0) % palettes.length]
  const label = `${product.name || 'Product'} · ${product.category?.name || 'WebMorph'}`.replace(/[<>&"']/g, '').slice(0, 52)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480"><rect width="640" height="480" fill="${background}"/><rect x="105" y="55" width="430" height="320" rx="30" fill="#fff" opacity=".75"/><circle cx="320" cy="190" r="82" fill="${foreground}" opacity=".12"/><path d="M265 250h110l-12-78h-86z" fill="${foreground}" opacity=".72"/><circle cx="320" cy="155" r="27" fill="${foreground}" opacity=".55"/><text x="320" y="420" text-anchor="middle" font-family="Arial,sans-serif" font-size="20" fill="${foreground}">${label}</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
