// Hard scenario cells allow a short run of mistakes and reward finding the beat again.
export function recoveryRule(rule, level) {
  if (level !== 'hard' && level !== 'vhard') return rule
  return {
    ...rule,
    streak: 0.35,
    loss: { near: rule.loss.near * 0.7, miss: rule.loss.miss * 0.85 },
    gain: { ...rule.gain, perfect: 1.4, good: 0.85 },
  }
}
