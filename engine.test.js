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
