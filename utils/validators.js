const FREQUENCIES = ['weekly', 'monthly']
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i

/**
 * Returns today's date in YYYY-MM-DD format.
 */
export function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Parses a valid 24-character hex MongoDB ObjectId string.
 * Returns the trimmed string if valid, or null otherwise.
 */
export function parseObjectId(value) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return OBJECT_ID_PATTERN.test(trimmed) ? trimmed : null
}

/**
 * Validates a required non-empty name string.
 */
export function validateName(value, fieldLabel = 'Name') {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { error: `${fieldLabel} is required.` }
  }
  return { value: value.trim() }
}

/**
 * Validates that an amount is a finite number strictly greater than 0.
 */
export function validateAmount(value) {
  if (
    value === undefined ||
    value === null ||
    typeof value === 'boolean' ||
    String(value).trim() === ''
  ) {
    return { error: 'Amount is required and must be greater than 0.' }
  }
  const amount = Number(value)
  if (!Number.isFinite(amount) || amount <= 0) {
    return { error: 'Amount must be a valid number greater than 0.' }
  }
  return { value: amount }
}

/**
 * Validates a frequency value ('weekly' or 'monthly'), defaulting when omitted.
 */
export function validateFrequency(value, defaultValue = 'weekly') {
  if (value === undefined) return { value: defaultValue }
  if (typeof value !== 'string' || !FREQUENCIES.includes(value)) {
    return { error: 'Frequency must be "weekly" or "monthly".' }
  }
  return { value }
}

/**
 * Validates an ISO calendar date string (YYYY-MM-DD), defaulting to today when omitted.
 */
export function validateDate(value, defaultValue = todayISO()) {
  if (value === undefined) return { value: defaultValue }
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return { error: 'Date must be a valid YYYY-MM-DD date.' }
  }
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  const isRealCalendarDate =
    date.getUTCFullYear() === year && date.getUTCMonth() + 1 === month && date.getUTCDate() === day

  if (!isRealCalendarDate) {
    return { error: 'Date must be a valid calendar date.' }
  }
  return { value }
}

/**
 * Parses paid/pending state from { paid } (boolean or 'paid'/'pending') or { status }.
 */
export function parsePaidState(body = {}, { required = true, defaultValue = false } = {}) {
  const hasPaid = body.paid !== undefined
  const hasStatus = body.status !== undefined

  if (!hasPaid && !hasStatus) {
    if (required) {
      return { error: 'Provide paid (boolean or "paid"/"pending") to update member status.' }
    }
    return { value: defaultValue }
  }

  const raw = hasPaid ? body.paid : body.status
  if (typeof raw === 'boolean' && hasPaid) {
    return { value: raw }
  }
  if (raw === 'paid') return { value: true }
  if (raw === 'pending') return { value: false }

  return { error: 'Member status must be boolean paid or "paid" / "pending".' }
}

/**
 * Parses an optional `?groupId=` query parameter into a valid ObjectId filter.
 */
export function parseGroupIdFilter(rawGroupId) {
  if (rawGroupId === undefined) {
    return { value: {} }
  }
  const groupId = parseObjectId(rawGroupId)
  if (!groupId) {
    return { error: 'groupId query parameter must be a valid id.' }
  }
  return { value: { groupId } }
}
