export const PROJECT_CATEGORIES = [
  'Bespoke Villas',
  'Premium Apartments',
  'Visionary Office Spaces',
  'Serene Farm Houses',
  'Multi-storey Buildings',
]

export const INVESTMENT_RANGES_BY_CATEGORY = {
  'Bespoke Villas': [
    { value: '70l-1.5cr', label: '70 lacs - 1.5 cr' },
    { value: '1.5cr-2.5cr', label: '1.5 cr - 2.5 cr' },
    { value: '2.5cr-5cr', label: '2.5 cr - 5 cr' },
    { value: '5cr-plus', label: '5 cr +' },
  ],
  'Premium Apartments': [
    { value: '25l-50l', label: '25 lacs - 50 lacs' },
    { value: '50l-1cr', label: '50 lacs - 1 cr' },
    { value: '1cr-1.5cr', label: '1 cr - 1.5 cr' },
    { value: '1.5cr-plus', label: '1.5 cr +' },
  ],
  'Visionary Office Spaces': [
    { value: '20l-50l', label: '20 lacs - 50 lacs' },
    { value: '50l-1cr', label: '50 lacs - 1 cr' },
    { value: '1cr-1.5cr', label: '1 cr - 1.5 cr' },
    { value: '1.5cr-plus', label: '1.5 cr +' },
  ],
  'Serene Farm Houses': [
    { value: '50l-1cr', label: '50 lacs - 1 cr' },
    { value: '1cr-1.5cr', label: '1 cr - 1.5 cr' },
    { value: '1.5cr-plus', label: '1.5 cr +' },
  ],
  'Multi-storey Buildings': [
    { value: '2cr-5cr', label: '2 cr - 5 cr' },
    { value: '5cr-10cr', label: '5 cr - 10 cr' },
    { value: '10cr-15cr', label: '10 cr - 15 cr' },
    { value: '15cr-plus', label: '15 cr +' },
  ],
}

/**
 * Normalizes category strings (e.g. "Serene Farmhouses" -> "Serene Farm Houses")
 */
export function normalizeCategory(category) {
  if (!category) return 'Bespoke Villas'
  const trimmed = String(category).trim()
  if (trimmed.toLowerCase().includes('farmhouse') || trimmed.toLowerCase().includes('farm house')) {
    return 'Serene Farm Houses'
  }
  if (trimmed.toLowerCase().includes('apartment') || trimmed.toLowerCase().includes('penthouse')) {
    return 'Premium Apartments'
  }
  if (trimmed.toLowerCase().includes('office') || trimmed.toLowerCase().includes('commercial')) {
    return 'Visionary Office Spaces'
  }
  if (
    trimmed.toLowerCase().includes('multi-storey') ||
    trimmed.toLowerCase().includes('multistorey') ||
    trimmed.toLowerCase().includes('building') ||
    trimmed.toLowerCase().includes('tower')
  ) {
    return 'Multi-storey Buildings'
  }
  return INVESTMENT_RANGES_BY_CATEGORY[trimmed] ? trimmed : 'Bespoke Villas'
}

/**
 * Returns available investment range options for a category
 */
export function getInvestmentRanges(category) {
  const normalized = normalizeCategory(category)
  return INVESTMENT_RANGES_BY_CATEGORY[normalized] || INVESTMENT_RANGES_BY_CATEGORY['Bespoke Villas']
}

/**
 * Returns clean label for WhatsApp message / lead notes
 */
export function getInvestmentRangeLabel(category, rangeValue) {
  const ranges = getInvestmentRanges(category)
  const match = ranges.find((r) => r.value === rangeValue)
  return match ? match.label : rangeValue
}
