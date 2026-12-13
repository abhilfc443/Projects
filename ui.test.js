import { JSDOM } from 'jsdom'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { extract } from './documents.js'
import test from 'node:test'
test('analyze, edit, export and track an application in the built UI', async () => {
  const dom = new JSDOM(fs.readFileSync('dist/index.html', 'utf8'), {
    url: 'https://example.org',
  })
  for (const key of [
    'window',
    'document',
    'localStorage',
    'Element',
    'SVGElement',
    'HTMLElement',
    'Node',
    'DOMParser',
  ])
    globalThis[key] = dom.window[key]
  window.scrollTo = () => {}
  window.HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  window.HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  const urls = []
  URL.createObjectURL = (x) => {
    urls.push(x)
    return 'blob:download'
  }
  dom.window.HTMLAnchorElement.prototype.click = () => {}
  global.fetch = async () =>
    Response.json({ email: 'test@example.org', data: [], version: '' })
  await import('./dist/app.js')
  const $ = (id) => document.getElementById(id)
  const q = (s) => document.querySelector(s)
  const tab = (s) => q('[data-tab="' + s + '"]').click()
  const tick = () => new Promise((r) => setImmediate(r))
  const stored = () => JSON.parse(localStorage.getItem('rolelens-v2') || '[]')
  $('sample').click()
  assert.match($('result').textContent, /Sample report/)
  assert.equal(stored().length, 0)
  tab('skills')
  q('[data-key="React"]').click()
  assert.equal(document.querySelectorAll('blockquote').length, 2)
  $('close').click()
  q('[data-key="TypeScript"]').click()
  assert.match($('content').textContent, /No matching/)
  $('close').click()
  tab('audit')
  assert.ok(q('.tick'))
  $('back').click()
  $('demo').click()
  $('run').click()
  await tick()
  assert.equal(stored().length, 3)
  const first = stored()[0]
  assert.equal(first.ats, 80)
  assert.equal(first.found.length, 6)
  assert.equal(first.gaps.length, 2)
  assert.equal(first.preferred.length, 2)
  tab('studio')
  $('draft').value +=
    '\nSKILLS\nTypeScript, testing, Next.js, AWS. C++ & <Control>.\nCrème brûlée • résumé.'
  $('draft').oninput()
  await new Promise((r) => setTimeout(r, 420))
  assert.match($('rescore').textContent, /0 core gaps/)
  $('word').click()
  const text = await extract(new File([urls.at(-1)], 'edited.docx'), () => {})
  assert.equal(text, $('draft').value)
  $('txt').click()
  assert.equal(await urls.at(-1).text(), text)
  $('revision').click()
  await tick()
  assert.equal(stored().length, 5)
  assert(stored()[0].score > first.score)
  assert.equal(
    stored()
      .find((t) => t.id === first.resumeId)
      .text.includes('TypeScript'),
    false,
  )
  tab('practice')
  q('.qa textarea').value = 'Important note'
  $('notes').click()
  assert.match(await urls.at(-1).text(), /Important note/)
  $('history').click()
  q('#rows select').value = 'Interview'
  q('#rows select').dispatchEvent(new window.Event('change'))
  await tick()
  assert.equal(stored()[0].stage, 'Interview')
  $('stage').value = 'Interview'
  $('stage').onchange()
  assert.equal($('rows').children.length, 1)
  $('compare').click()
  assert.match($('difference').textContent, /TypeScript/)
  $('close').click()
  q('#rows .record').click()
  assert.equal($('draft').value, text)
  $('dashboard').click()
  assert.equal(document.querySelectorAll('.trend button').length, 2)
  $('profile').click()
  $('autosave').click()
  $('close').click()
  $('new').click()
  $('demo').click()
  $('company').value = '<svg onload="fail()"/>'
  $('run').click()
  await tick()
  assert.equal(q('svg[onload]'), null)
  assert.equal(stored().length, 5)
  assert.equal($('save').hidden, false)
  $('save').click()
  await tick()
  assert.equal(stored().length, 7)
  $('library').click()
  assert.equal($('job').children.length, 2)
  $('theme').click()
  assert.ok(document.body.classList.contains('dark'))
  $('new').click()
  $('clear').click()
  await $('drop').ondrop({
    preventDefault() {},
    dataTransfer: { files: [new File(['bogus'], 'sample.pdf')] },
  })
  assert.match($('error').textContent, /Choose/)
  await $('drop').ondrop({
    preventDefault() {},
    dataTransfer: { files: [new File([text], 'resume.txt')] },
  })
  assert.equal($('cv').value, text)
  assert.equal($('cvbox').hidden, false)
  dom.window.close()
})
