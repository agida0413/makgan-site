// A short recovery margin for hard scenario charts. Timing windows and note density
// provide the difficulty progression between cells.
export function recoveryRule(rule, level) {
  if (level !== 'hard' && level !== 'vhard') return rule
  return {
    ...rule,
    streak: level === 'hard' ? 0.98 : 0.9,
    gain: level === 'hard' ? rule.gain : { ...rule.gain, perfect: 1.1, good: 0.48 },
  }
}
