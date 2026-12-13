import { unzipSync, strFromU8, zipSync, strToU8 } from 'fflate'
export async function extract(file, progress) {
  if (file.size > 5242880) throw Error('Choose a file under 5 MB.')
  const data = new Uint8Array(await file.arrayBuffer())
  progress(20)
  if (/\.txt$/i.test(file.name)) {
    if (data.includes(0)) throw Error('Choose a UTF-8 text file.')
    return new TextDecoder().decode(data)
  }
  if (/\.docx$/i.test(file.name)) {
    const files = unzipSync(data, {
      filter: (f) => f.name === 'word/document.xml' && f.originalSize < 8000000,
    })
    if (!files['word/document.xml'])
      throw Error('Choose a valid Word document under 5 MB.')
    const doc = new DOMParser().parseFromString(
      strFromU8(files['word/document.xml']),
      'application/xml',
    )
    if (doc.querySelector('parsererror'))
      throw Error('Use a readable DOCX file.')
    return Array.from(doc.getElementsByTagNameNS('*', 'p'), (p) =>
      Array.from(p.getElementsByTagNameNS('*', 't'), (t) => t.textContent).join(
        '',
      ),
    ).join('\n')
  }
  if (
    !/\.pdf$/i.test(file.name) ||
    !new TextDecoder().decode(data.slice(0, 1024)).includes('%PDF-')
  )
    throw Error('Choose a PDF, DOCX or TXT file.')
  const pdf = await import('./pdf.mjs')
  pdf.GlobalWorkerOptions.workerSrc = new URL(
    './pdf.worker.mjs',
    import.meta.url,
  ).href
  const doc = await pdf.getDocument({ data, isEvalSupported: false }).promise
  try {
    if (doc.numPages > 30) throw Error('Choose a PDF of 30 pages or fewer.')
    const lines = []
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n)
      const text = await page.getTextContent()
      lines.push(
        text.items.map((i) => i.str + (i.hasEOL ? '\n' : ' ')).join(' '),
      )
      progress(20 + Math.round((75 * n) / doc.numPages))
    }
    return lines.join('\n')
  } finally {
    await doc.destroy()
  }
}
export function wordDocument(text) {
  const enc = (s) =>
    s
      .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
  const paragraphs = text
    .split(/\r?\n/)
    .map((line, i) => {
      const heading =
        i === 0 ||
        /^(experience|work experience|professional experience|education|skills|projects|summary|profile|training|certifications|awards|technical skills|interests|languages|internships):?$/i.test(
          line.trim(),
        )
      return `<w:p><w:pPr><w:spacing w:before="${heading && i ? 150 : 0}" w:after="65"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>${heading ? '<w:b/>' : ''}<w:sz w:val="${i === 0 ? 34 : heading ? 24 : 22}"/></w:rPr><w:t xml:space="preserve">${enc(line)}</w:t></w:r></w:p>`
    })
    .join('')
  return zipSync({
    '[Content_Types].xml': strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    ),
    '_rels/.rels': strToU8(
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    ),
    'word/document.xml': strToU8(
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs}<w:sectPr><w:pgMar w:top="950" w:bottom="950" w:left="1050" w:right="1050"/></w:sectPr></w:body></w:document>`,
    ),
  })
}
