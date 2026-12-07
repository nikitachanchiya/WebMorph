import { dashboardWidgets, defaultDashboardPreferences, validateDashboardPreferences } from '../../../shared/dashboardPreferences.mjs'

export function readDashboardPreferences(user, role) {
  return validateDashboardPreferences(user?.dashboardPreferences, role) || defaultDashboardPreferences(role)
}

export function applyDashboardChange(current, change, role) {
  const allowed = new Set((dashboardWidgets[role] || []).map(widget => widget.key))
  if (change.operation === 'restore') return defaultDashboardPreferences(role)

  const preferences = {
    visibleWidgets: [...current.visibleWidgets],
    widgetOrder: [...current.widgetOrder],
  }
  if (change.operation === 'focus-sales' && role === 'owner') {
    preferences.visibleWidgets = ['revenue', 'revenueTrend', 'orders']
    preferences.widgetOrder = ['revenue', 'revenueTrend', 'orders', ...preferences.widgetOrder.filter(key => !['revenue', 'revenueTrend', 'orders'].includes(key))]
    return preferences
  }
  if (change.key && !allowed.has(change.key)) return null
  if (change.before && !allowed.has(change.before)) return null
  if (change.operation === 'hide') {
    preferences.visibleWidgets = preferences.visibleWidgets.filter(key => key !== change.key)
  } else if (change.operation === 'show') {
    if (!preferences.visibleWidgets.includes(change.key)) preferences.visibleWidgets.push(change.key)
  } else if (change.operation === 'show-first') {
    if (!preferences.visibleWidgets.includes(change.key)) preferences.visibleWidgets.push(change.key)
    preferences.widgetOrder = [change.key, ...preferences.widgetOrder.filter(key => key !== change.key)]
  } else if (change.operation === 'move-before') {
    preferences.widgetOrder = preferences.widgetOrder.filter(key => key !== change.key)
    const beforeIndex = preferences.widgetOrder.indexOf(change.before)
    if (beforeIndex < 0) return null
    preferences.widgetOrder.splice(beforeIndex, 0, change.key)
    for (const key of [change.key, change.before]) if (!preferences.visibleWidgets.includes(key)) preferences.visibleWidgets.push(key)
  } else return null

  return validateDashboardPreferences(preferences, role)
}
