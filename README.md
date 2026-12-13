# RoleLens

A resume analysis workspace for comparing real job descriptions with selectable PDF, DOCX, TXT or pasted resume text. Open **Sample report** for a computed example. **Load example** makes the inputs editable.

## Workflows

- Review five weighted match factors, five ATS categories, core and preferred gaps, keyword evidence, strengths, suggested edits and a printable report.
- Track average and best scores, search and sort history, compare two reports, and reuse or delete resumes and jobs independently.
- Analysis runs in the browser. Each analysis automatically saves a report and reusable text in the selected workspace. No original binary is stored. Browser storage is the default and is visible to others using the same browser profile. Deleting one record leaves related records intact.
- The private Sites deployment offers optional account storage via ChatGPT sign-in and R2. The server scopes records to the trusted Sites identity and checks versions on writes. Switching storage does not copy records. The public static build only uses browser storage. Never expose the Worker without a trusted gateway that replaces identity headers.

## Scoring and limits

Skills 40, experience 20, keywords 15, education 10, TF-IDF cosine similarity 15. Omitted criteria are excluded and the remaining weights normalized. Experience and degree detection are approximate. Dates can include education. English keyword rules cannot reliably infer proficiency or understand every alternative. Editing prompts require applicant review. ATS checks estimate textual readability, not employer decisions or visual layout. No remote language model is used.

Files up to 5 MB, PDFs up to 30 pages, extracted text up to 80,000 characters. Scans require OCR. Account writes are limited to four million JSON characters per workspace. Browser quotas vary.

## Development

Node 22 or newer. Run `npm ci`, `npm test`, then `npm run build`. Serve the generated dist directory over HTTP for local-only use. The Worker entry is generated at dist/server/index.js with the static assets embedded. See engine.js for scoring, app.js for interaction logic and worker.js for account storage.
