# ![RoleLens Ocean · Resume analysis](.github/rolelens.svg)

[**All projects**](PORTFOLIO.md)  /  [FinSight](https://github.com/abhilfc443/Project) · **RoleLens** · [CampusConnect](https://github.com/abhilfc443/CampusConnect)

**RoleLens Ocean** uses a blue and teal palette in light and dark modes. The [original orange edition](https://github.com/abhilfc443/Projects/tree/main) remains on `main`. The two hosted editions keep separate records.

**RoleLens** compares a resume with a job description in the browser. It separates core requirements from preferred skills, explains each part of the score and lets you compare revisions.

[Quick start](#quick-start) · [Scoring](#how-scoring-works) · [Source guide](#source-guide) · [Download ZIP](https://codeload.github.com/abhilfc443/Projects/zip/refs/heads/ocean)

## Quick start

The repository includes a [static build](dist). With Python 3 installed, run this command from the repository root.

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open [localhost on port 4173](http://127.0.0.1:4173) and choose **Sample report**. The example matches six skills, flags TypeScript and testing as core gaps, and lists AWS and Next.js as preferred skills. Choose **Load example** to edit the inputs.

## Take a report for a test drive

1. Open **Skills & keywords**. Select a term to compare the line in the job description with the matching resume text. Mentions outside explicit requirements appear separately.
2. Review **ATS audit** for checks you can make before sending the document.
3. Try **Resume editor**. Make changes to a copy, see how the scores move, then choose **Analyze revision** to generate another report. Export a fresh single-column DOCX or plain text file. The original file layout is discarded.
4. Use **Interview prep** to practice questions based on the role and skill gaps. Export the notes before leaving the report.
5. In **History**, compare two saved versions and track applications from Saved through Applied, Interview, Offer or Closed. The dashboard charts recent scores and recurring gaps.

The sample report opens without saving. Run **Load example** and **Analyze match** for a version you can keep.

## How scoring works

| Factor | Weight | What the engine compares |
| --- | ---: | --- |
| Skills | 40% | Required and preferred skills, including known aliases |
| Experience | 20% | Estimated years against the stated minimum |
| Keywords | 15% | Coverage of distinct job description terms |
| Education | 10% | Detected degree against the requested level |
| Text similarity | 15% | TF-IDF cosine similarity across the two documents |

The engine excludes missing criteria and rescales the remaining weights. A separate ATS audit checks section structure, contact details, action verbs, measurable outcomes and text readability.

English keyword rules can miss synonyms or skill alternatives. Dates can include education, and degree detection is approximate. The audit cannot assess visual layout or predict a hiring decision. Review suggested edits for accuracy before using them. Analysis runs locally without a remote language model.

## Reports and privacy

- **Analyzer** accepts pasted text, TXT, DOCX and PDFs with selectable text. Files can be up to 5 MB, PDFs up to 30 pages and extracted text up to 80,000 characters. Scans need OCR first.
- **Dashboard and history** show average and best scores. Search or sort past analyses, compare two reports and print results.
- **Library** lets you reuse or delete a resume or job description. Auto-save is on by default. Turn it off under **Account & storage** to save individual reports manually. Original file binaries are discarded. Deleting source text leaves the scores intact. Older reports without linked source documents and reports whose source was deleted lack evidence and revision tools.
- **Storage** defaults to the browser profile, where other users of that profile may see your records. The static build uses browser storage only. Browser quotas vary.

The private hosted version offers ChatGPT sign-in and account storage in R2. Writes use version checks and have a limit of four million JSON characters per workspace. Switching storage does not copy records. The Worker relies on a trusted gateway that replaces identity headers. Never expose it directly.

## Source guide

| Source | Responsibility |
| --- | --- |
| [engine.js](engine.js) | Skill matching, weighted scoring and ATS checks |
| [app.js](app.js) | PDF.js and DOCX extraction, reports, comparison and storage controls |
| [worker.js](worker.js) | Account isolation and versioned storage |
| [engine.test.js](engine.test.js) · [worker.test.js](worker.test.js) | Scoring cases and workspace isolation |
| [documents.js](documents.js) | Text extraction and Word export |
| [ui.test.js](ui.test.js) | Simulated UI workflows, source evidence, version comparison and Word round trips |
| [build.js](build.js) | Static bundle and hosted Worker build |

### Development

Use Node.js 24.15 or later in the 24.x line to run the tests and rebuild the application.

```sh
npm ci
npm test
npm run dev
```

The development server rebuilds the local app on start. Run `npm run build` for a standalone build. It produces `dist/server/index.js` with embedded static assets for the hosted version.
