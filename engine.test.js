import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze} from './engine.js'
test('word boundaries and optional skills',()=>{
 const r=analyze('JavaScript React.js GitHub','Java React Git Preferred skills Docker')
 assert.deepEqual(r.found,['React'])
 assert.deepEqual(r.gaps,['Java','Git'])
 assert.deepEqual(r.preferred,['Docker'])
})
test('alternative',()=>assert.deepEqual(analyze('Python','Java or Python').gaps,[]))
test('no known skills',()=>assert.equal(analyze('nursing','nursing').score,100))
test('empty',()=>assert.equal(analyze('','').score,0))
test('all factors and five ATS categories',()=>{
 const r=analyze('Projects\nBuilt React systems for 150 users.\nEducation Bachelor degree\n3 years', 'React and Docker, 4 years, Bachelor degree. Preferred skills Python')
 assert.deepEqual(r.gaps,['Docker'])
 assert.deepEqual(r.preferred,['Python'])
 assert.equal(r.parts[1][2],.75)
 assert.equal(r.parts[3][2],1)
 assert.equal(r.checks.length,5)
 assert.ok(r.score>0&&r.score<100)
})
test('no arbitrary experience or degree penalty',()=>{
 const r=analyze('Python','Python, 0–1 years')
 assert.equal(r.parts[1][2],null)
 assert.equal(r.parts[3][2],null)
})
