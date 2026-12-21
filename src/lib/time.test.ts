import { rangesOverlap, toMinutes, toTimeLabel } from './time'

test('detects partial and full overlaps', () => {
  expect(rangesOverlap(630, 690, 600, 660)).toBe(true)
  expect(rangesOverlap(540, 720, 600, 630)).toBe(true)
  expect(rangesOverlap(600, 630, 540, 720)).toBe(true)
})

test('allows back to back ranges', () => {
  expect(rangesOverlap(660, 720, 600, 660)).toBe(false)
  expect(rangesOverlap(540, 600, 600, 660)).toBe(false)
})

test('converts between HH:mm and minutes', () => {
  expect(toMinutes('10:45')).toBe(645)
  expect(toTimeLabel(645)).toBe('10:45')
})
