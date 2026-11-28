// "Explain it back" grading: compares a student's written answer to key ideas.
const STOP = new Set('the a an of to in and or is are was were be by for on with as at that this it its from into than then so'.split(' '))

function tokens(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w))
}
function stem(w: string) { return w.replace(/(ing|ed|es|s|ly)$/, '') }

export function gradeWritten(answer: string, modelAnswer: string, keywords: string[]) {
  const ans = new Set(tokens(answer).map(stem))
  const keys = keywords.length ? keywords.map(k => k.trim()).filter(Boolean) : Array.from(new Set(tokens(modelAnswer))).slice(0, 8)
  const hit: string[] = []
  const miss: string[] = []
  for (const k of keys) {
    const parts = tokens(k).map(stem)
    const ok = parts.length > 0 && parts.every(p => ans.has(p))
    ;(ok ? hit : miss).push(k)
  }
  const score = keys.length ? hit.length / keys.length : 0
  return { score, hit, miss }
}
