import assert from 'node:assert/strict'
import { describe, test } from 'node:test'

import { getCountdownValues } from './countdown'

const units = (now: Date) => {
  const { days, hours, minutes, seconds } = getCountdownValues(now)
  return { days, hours, minutes, seconds }
}

describe('UK wall-clock countdown', () => {
  test('does not add an hour when the countdown crosses from BST to GMT', () => {
    const now = new Date('2026-09-14T16:17:39+01:00')
    const { days, hours, minutes, seconds } = getCountdownValues(now)

    assert.deepEqual(
      { days, hours, minutes, seconds },
      {
        days: 136,
        hours: 23,
        minutes: 42,
        seconds: 21
      }
    )
  })

  test('finishes at 4pm UK time on 29 January 2027', () => {
    const deadline = new Date('2027-01-29T16:00:00Z')

    assert.equal(getCountdownValues(deadline).distance, 0)
  })

  test('counts UK winter time the same as UTC', () => {
    // 4 December to 29 January is 56 days; noon to 4pm adds four hours.
    assert.deepEqual(units(new Date('2026-12-04T12:00:00Z')), {
      days: 56,
      hours: 4,
      minutes: 0,
      seconds: 0
    })
  })

  test('rolls the last whole day over into hours', () => {
    assert.deepEqual(units(new Date('2027-01-28T16:00:00Z')), {
      days: 1,
      hours: 0,
      minutes: 0,
      seconds: 0
    })
    assert.deepEqual(units(new Date('2027-01-28T16:00:01Z')), {
      days: 0,
      hours: 23,
      minutes: 59,
      seconds: 59
    })
  })

  test('shows one second left one second before the deadline', () => {
    const values = getCountdownValues(new Date('2027-01-29T15:59:59Z'))

    assert.equal(values.distance, 1_000)
    assert.deepEqual(units(new Date('2027-01-29T15:59:59Z')), {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 1
    })
  })

  test('only finishes once the final fraction of a second has passed', () => {
    const values = getCountdownValues(new Date('2027-01-29T15:59:59.500Z'))

    assert.equal(values.distance, 500)
    assert.equal(values.seconds, 0)
  })

  test('stays at zero after the deadline instead of counting negative', () => {
    assert.deepEqual(
      getCountdownValues(new Date('2027-06-01T12:00:00+01:00')),
      {
        distance: 0,
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0
      }
    )
  })
})
