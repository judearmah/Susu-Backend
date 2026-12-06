import { describe, expect, it } from 'vitest'
import { calculateContributionTotal } from '../utils/totals.js'

describe('calculateContributionTotal (unit)', () => {
  it('sums valid contribution amounts from objects', () => {
    // Arrange
    const contributions = [{ amount: 100 }, { amount: 250 }, { amount: 50 }]

    // Act
    const total = calculateContributionTotal(contributions)

    // Assert
    expect(total).toBe(400)
  })

  it('returns 0 for an empty array or non-array input', () => {
    // Arrange
    const empty = []

    // Act & Assert
    expect(calculateContributionTotal(empty)).toBe(0)
    expect(calculateContributionTotal(null)).toBe(0)
    expect(calculateContributionTotal(undefined)).toBe(0)
  })

  it('rounds floating-point sums cleanly to 2 decimal places', () => {
    // Arrange
    const contributions = [{ amount: 10.1 }, { amount: 20.2 }]

    // Act
    const total = calculateContributionTotal(contributions)

    // Assert
    expect(total).toBe(30.3)
  })

  it('ignores non-positive, NaN, and missing amounts', () => {
    // Arrange
    const contributions = [
      { amount: 75 },
      { amount: -20 },
      { amount: 0 },
      { amount: 'not-a-number' },
      {},
      { amount: 25 },
    ]

    // Act
    const total = calculateContributionTotal(contributions)

    // Assert
    expect(total).toBe(100)
  })
})
