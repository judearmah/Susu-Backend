const CENTS_PER_UNIT = 100

/**
 * Calculates the total contribution amount rounded to 2 decimal places.
 * Accepts an array of contribution objects (with an `amount` property) or numbers.
 */
export function calculateContributionTotal(contributions = []) {
  if (!Array.isArray(contributions) || contributions.length === 0) {
    return 0
  }

  const total = contributions.reduce((sum, item) => {
    const rawAmount = typeof item === 'number' ? item : item?.amount
    const amount = Number(rawAmount)
    if (!Number.isFinite(amount) || amount <= 0) {
      return sum
    }
    return sum + amount
  }, 0)

  // Scale to integer cents before rounding to avoid IEEE-754 drift (e.g. 10.1 + 20.2 === 30.300000000000004).
  return Math.round(total * CENTS_PER_UNIT) / CENTS_PER_UNIT
}
