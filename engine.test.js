import test from 'node:test'
import assert from 'node:assert/strict'
import { analyze } from './engine.js'
test('word boundaries and optional skills', () => {
  const r = analyze(
    'JavaScript React.js GitHub',
    'Java React Git Preferred skills Docker',
  )
  assert.deepEqual(r.found, ['React'])
  assert.deepEqual(r.gaps, ['Java', 'Git'])
  assert.deepEqual(r.preferred, ['Docker'])
})
test('alternative', () =>
  assert.deepEqual(analyze('Python', 'Java or Python').gaps, []))
test('no known skills', () =>
  assert.equal(analyze('nursing', 'nursing').score, 100))
test('empty', () => assert.equal(analyze('', '').score, 0))
test('all factors and five ATS categories', () => {
  const r = analyze(
    'Projects\nBuilt React systems for 150 users.\nEducation Bachelor degree\n3 years of professional experience',
    'React and Docker, 4 years, Bachelor degree. Preferred skills Python',
  )
  assert.deepEqual(r.gaps, ['Docker'])
  assert.deepEqual(r.preferred, ['Python'])
  assert.equal(r.parts[1][2], 0.75)
  assert.equal(r.parts[3][2], 1)
  assert.equal(r.checks.length, 5)
  assert.ok(r.score > 0 && r.score < 100)
})
test('no arbitrary experience or degree penalty', () => {
  const r = analyze('Python', 'Python, 0–1 years')
  assert.equal(r.parts[1][2], null)
  assert.equal(r.parts[3][2], null)
})
test('education dates alone do not earn work experience points', () => {
  const result = analyze(
    'Education\nBSc Physics 2019–2024\n3 years of study',
    '3 years of experience',
  )
  assert.equal(result.experience, 0)
  assert.equal(result.parts[1][2], 0)
})
test('preferred list takes precedence over mentions and repeated alternatives count once', () => {
  const result = analyze(
    'React and Java, Python',
    'Develop with AWS. Required skills: React.js, Java or Python, and SQL. Preferred skills: AWS',
  )
  assert.deepEqual(result.gaps, ['SQL'])
  assert.deepEqual(result.preferred, ['AWS'])
  assert.equal(result.groups.length, 4)
  assert.equal(result.parts[0][2], (2 / 3) * 0.85)
})
test('work years exclude overlapping jobs', () => {
  assert.equal(
    analyze(
      'Work experience\n2018-2021\n2019-2022\nEducation\n2010-2018',
      '5 years',
    ).experience,
    4,
  )
})
test('React.js is separate from JavaScript and incidental mentions stay in context', () => {
  const r = analyze(
    'React.js',
    'Build with AWS. Required skills: React.js, JavaScript',
  )
  assert.deepEqual(r.found, ['React'])
  assert.deepEqual(r.gaps, ['JavaScript'])
  assert.deepEqual(r.context, ['AWS'])
})
