const corrections = Object.freeze({
  availble: 'available', avilable: 'available',
  montly: 'monthly', monht: 'month',
  revnue: 'revenue', reveneu: 'revenue', reveune: 'revenue',
  ordres: 'orders', ordrs: 'orders', purchses: 'purchases', purchsed: 'purchased',
  produts: 'products', prodcts: 'products', wishlst: 'wishlist',
  runing: 'running', procesing: 'processing', custmers: 'customers',
  purhcases: 'purchases',
})

export function normalizeCommandText(input) {
  return String(input ?? '')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[’‘]/g, "'")
    .replace(/\bwhat's\b/g, 'whats')
    .replace(/\bwhere's\b/g, 'wheres')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim().split(/\s+/).filter(Boolean)
    .map(word => corrections[word] || word)
    .join(' ')
    .replace(/\s+/g, ' ')
}

const matchers = Object.freeze({
  'today-sales': text => {
    const today = /\b(today|todays|this day)\b/.test(text)
    const metric = /\b(sales|revenue|income|earnings|turnover|profit)\b/.test(text)
      || /\b(earn|earned|make|made|sell|sold|bring in|brought in)\b/.test(text)
      || (/\bmoney\b/.test(text) && /\b(make|made|earn|earned|sell|sold|bring|brought)\b/.test(text))
    return today && metric ? 10 : 0
  },
  'monthly-revenue': text => {
    const month = /\b(month|monthly|months|month to date)\b/.test(text)
    const metric = /\b(sales|revenue|income|earnings|turnover|profit)\b/.test(text)
      || /\b(earn|earned|make|made|sell|sold|bring in|brought in)\b/.test(text)
      || (/\bmoney\b/.test(text) && /\b(make|made|earn|earned|sell|sold|bring|brought)\b/.test(text))
    return month && metric ? 10 : 0
  },
  'low-stock': text => {
    const inventoryNoun = /\b(items?|products?|inventory|stock|supplies)\b/.test(text)
    const shortage = /\b(low stock|low inventory|low levels?|running low|running out|run out|almost out|nearly out|out of stock|sold out|need to reorder|reorder(?:ing)?|below (?:the )?threshold|depleted)\b/.test(text)
      || (inventoryNoun && /\b(low|short|empty)\b/.test(text))
    return inventoryNoun && shortage ? 10 : 0
  },
  'pending-orders': text => {
    const order = /\borders?\b/.test(text)
    const waiting = /\b(pending|awaiting|waiting|unprocessed|unfulfilled|need processing|needs processing)\b/.test(text)
    const processing = /\b(process\w*|fulfil\w*|fulfill\w*|shipment)\b/.test(text)
    return order && waiting && (processing || /\b(pending|unprocessed|unfulfilled)\b/.test(text)) ? 10 : 0
  },
  'recent-orders': (text, role) => {
    if (role === 'customer' && /\b(pending|awaiting|processing|unprocessed|unfulfilled|inventory|low stock|stock|revenue|sales|customers?)\b/.test(text)) return 0
    const trackingRequest = /\b(orders?|package|parcel|shipment|delivery)\b/.test(text)
      && /\b(track|tracking|where|status|arrive|delivered|delivery)\b/.test(text)
    if (role === 'customer' && trackingRequest) return 11
    if (role === 'owner' && trackingRequest) return 0
    const orderOrPurchase = /\b(orders?|purchases?|transactions?)\b/.test(text)
    const recency = /\b(recent|recently|latest|last|newest|history|previous)\b/.test(text)
    if (orderOrPurchase && recency) return 9
    if (orderOrPurchase && (role === 'customer' && /\bmy\b/.test(text) || /\b(show|list|view|display|check)\b/.test(text))) return 8
    return 0
  },
  'recent-customers': text => {
    if (/\b(recent customers?|customers? recently)\b/.test(text)) return 10
    if (/\bcustomers?\b/.test(text) && /\b(recently|just)\b/.test(text) && /\b(bought|purchased|ordered)\b/.test(text)) return 10
    return /\bwho\b/.test(text)
      && /\b(recently|just)\b/.test(text)
      && /\b(bought|purchased|ordered)\b/.test(text) ? 10 : 0
  },
  'my-wishlist': text => {
    if (/\b(wishlist|wish list|saved products?|saved items?|favorite products?|favourite products?)\b/.test(text)) return 10
    return /\b(products?|items?)\b/.test(text) && /\b(saved|favorite|favourite|favorited|favourited|favorites|favourites)\b/.test(text) ? 10 : 0
  },
  'browse-products': text => {
    const unrelatedPrivateTopic = /\b(orders?|package|parcel|shipment|delivery|tracking|wishlist|saved|favorite|favourite|inventory|low stock|pending|processing|revenue|sales|customers?)\b/.test(text)
    if (unrelatedPrivateTopic) return 0
    if (/\b(browse|shop|catalog|catalogue|store)\b/.test(text) && /\b(products?|items?|collection|available)\b/.test(text)) return 9
    if (/\b(show|see|view|find)\b/.test(text) && /\b(products?|items?)\b/.test(text)) return 9
    if (/\b(whats available|what is available|what are available|see whats available|see what is available)\b/.test(text)) return 9
    return 0
  },
})

const ownerIntentIds = ['today-sales', 'monthly-revenue', 'low-stock', 'pending-orders', 'recent-orders', 'recent-customers']
const customerIntentIds = ['recent-orders', 'order-tracking', 'my-wishlist', 'browse-products']

export function recognizeCommand(input, role) {
  const text = normalizeCommandText(input)
  if (!text) return { status: 'unsupported', normalized: text, candidateIds: [] }
  const allowedIds = role === 'owner' ? ownerIntentIds : role === 'customer' ? customerIntentIds : []
  const matches = allowedIds
    .map(id => ({ id, score: matchers[id]?.(text, role) || 0 }))
    .filter(candidate => candidate.score > 0)
    .sort((a, b) => b.score - a.score)

  if (!matches.length) return { status: 'unsupported', normalized: text, candidateIds: [] }
  const bestScore = matches[0].score
  const tied = matches.length > 1 && matches[1].score === bestScore
  const compoundRequest = matches.length > 1 && /\b(and|also|plus|or)\b/.test(text)
  const candidates = matches.filter(candidate => tied || compoundRequest ? true : candidate.score === bestScore).map(candidate => candidate.id)
  if (candidates.length > 1) return { status: 'ambiguous', normalized: text, candidateIds: candidates }
  return { status: 'matched', normalized: text, id: candidates[0], candidateIds: candidates }
}

export function recognizeFollowup(input) {
  const text = normalizeCommandText(input)
  if (/^(go back|back|return to dashboard|return to shopping)$/.test(text)) return { kind: 'back' }
  if (/\b(show|see|give me) more\b/.test(text) || /^more( recent customers?| orders?| products?)$/.test(text)) return { kind: 'more' }
  if (/\b(lowest|least) stock\b/.test(text) || /\bwhich one\b.*\blowest\b/.test(text)) return { kind: 'lowest-stock' }
  if (/\b(price|prices|cost|costs)\b/.test(text) && /\b(its|their|this|that|these|those|one)\b/.test(text)) {
    return { kind: 'prices', plural: /\b(prices|costs|these|those|their)\b/.test(text), index: ordinalIndex(text) }
  }
  if (/\b(track|tracking)\b/.test(text) && /\b(first|second|third|fourth|fifth|this|that|one)\b/.test(text)) {
    return { kind: 'track', index: ordinalIndex(text) }
  }
  if (/\b(details?|information)\b/.test(text) && /\b(its|their|this|that|first|second|third|fourth|fifth|one)\b/.test(text)) {
    return { kind: 'details', index: ordinalIndex(text) }
  }
  return null
}

function ordinalIndex(text) {
  const match = text.match(/\b(first|second|third|fourth|fifth)\b/)
  return match ? ['first', 'second', 'third', 'fourth', 'fifth'].indexOf(match[1]) : null
}
