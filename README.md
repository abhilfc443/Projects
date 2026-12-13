# RoleLens

A browser-based resume and job comparison tool. Choose **Try an example** and then **Analyze match** to explore it without uploading a document.

- Read selectable PDF text with PDF.js, extract DOCX paragraphs with fflate and DOMParser, or paste plain text.
- Compare recognized skills and distinct job keywords. Skill coverage contributes 70% and keyword coverage 30%. Unrecognized roles fall back to keywords.
- Review five resume checks, print a report, or keep up to 30 reports in local browser storage. Anyone using the same browser profile can see saved reports.
- No accounts, API keys, server uploads, tracking scripts or remote font requests.

## Limits

English text heuristics can miss synonyms, complex qualifications and context. Scores estimate textual alignment and do not predict hiring decisions. Scanned PDFs require OCR. Input files are limited to 5 MB and PDFs to 30 pages.

## Development

Use Node 22 or later. Run `npm ci`, `npm test` and `npm run build`. Serve the generated dist directory over HTTP. The entry point is app.js and the pure scoring functions are in engine.js.
