# Huellita Sanitaria — read lab results from PDFs without AI
Objective: fill the existing extraction preview from the text of a lab PDF with a local algorithm (no AI, no external service), and show how each value compares with its reference and with the previous result. Copy-paste to an AI stays as the advanced option.
Branch: `feat/pdf-reader` (from main f0b142a). Delivery: ask-on-risk. Runners: `pnpm test` (vitest), `pnpm lint`, `pnpm build`.

## Specs
- S1 "un algoritmo que interprete los PDF y los procese ... para evitar todo lo de la IA": the app reads text PDFs locally (pdf.js, no external service) and produces the same editable preview the AI flow fills: analyte, value, unit, reference, method, panel, sample date. Scanned PDFs or photos (no text) get a clear message pointing to the AI option. (assumption) OCR is out of this slice.
- S2 "obtener valor actual, valor de referencia": the reader handles the four formats found in the sample reports (table with Resultado/Unidad/Referencia/Método columns; Resultado with unit plus "De X a Y"/"Hasta" references and wrapped names; value+unit with "a–b" references; "Nombre: valor" lines) and a generic table layout. Ambiguous numbers ("2,129") are flagged for review like the AI flow does; prose references (interpretations) are kept as text without a computed flag.
- S3 "diferencia, y comparacion con el valor anterior": result views show, for numeric values, how far the value is outside its reference and the change against the previous result of the same analyte.
- S4 "Aunque tambien dejaria la opcion para quien se sienta mas avanzado": the copy-paste AI extraction keeps working, presented as the advanced option.
- S5 (assumption) Sample reports are personal data: tests use anonymized fixtures (no owner, vet, protocol or lab contact data); the original PDFs never enter the repository.

## Tasks
- [x] T1 S1 S2 S5 PDF text reader: pdfjs-dist adapter, line/cell layout, lab report parser, anonymized fixtures — inline — Risk: item 5 (new dependency pdfjs-dist 6.5.438), item 2 (server parses untrusted files) — dd446d7
- [x] T2 S1 S4 Document page: "read from PDF" action filling the existing preview; AI copy-paste as advanced option; i18n, README — inline — 989b4cc
- [x] T3 S3 Difference vs reference and vs previous result in the results views — inline — Risk: none (read-only display; new optional `previous` prop) — bdb7f52
- [x] T4 Independent verification (Risk items 2 and 5) — delegated verifier — S1–S5 met; B1 fixed (this commit)

## Log
- L1 (2026-12-13, user) "y no se podria implementar un algoritmo que interprete los PDF y los procese? y asi obtener valor actual, valor de referencia, diferencia, y comparacion con el valor anterior? para evitar todo lo de la IA (Aunque tambien dejaria la opcion para quien se sienta mas avanzado)"
- L2 (user) sample reports: "/home/andres/Documents/duque-ai/docs aca hay"; after the analysis of the 4 formats and the plan: "si, dale".
- L3 Evidence: all 15 sample PDFs carry text (no scans). pdf.js positions give clean cells with a 6 pt gap rule (layout.ts). Dependency: pdfjs-dist 6.5.438 (Apache-2.0, Mozilla), pnpm audit clean; v6 removed `isEvalSupported`.
- L4 T1 evidence: reader run on all 15 sample PDFs: the 7 lab reports give 1/1/20/12/27/4/28 rows with dates; the 8 other documents (prescriptions, history, certificates) give noResults. vitest 413 passed, lint OK, `pnpm build` OK with `serverExternalPackages: ["pdfjs-dist"]`.
- L5 T2 evidence: browser on localhost:3100 (test owner): uploaded a PDF rebuilt from the anonymized fixture, "Leer el PDF" → "Se encontraron 27 resultados", saved 27 rows; flags computed by the app (Amilasa 2129 Alto, Glucemia 59 Bajo). readDocumentPdf took 791 ms in dev. The original PDFs cannot be uploaded by the browser tool (not shared with the session).
- L6 T3 evidence: compare.ts RED (module missing) then GREEN, 7 tests; vitest 421 passed, lint and tsc OK. Browser /studies: "Urea 62 mg/dL · 12 (+24 %) por encima del máximo · Antes (14/10/2026): 72 mg/dl · −10 (−14 %)"; leukocytes in 10^3/µL not compared with /ul (different units). Local DB keeps the two test documents and their 55 results (pet Toby).
- L7 T4 verifier: S1–S5 met; tsc/vitest 421/lint OK. Blocker B1: references with thousands dots ("150.000 - 500.000") were read as 150–500 → fixed by normalizing reference numbers with the value rule (RED→GREEN regression test). Advisories applied: instrument names removed from fixtures, 20k text-piece cap + page.cleanup(), size check before buffering. Not applied: `isEvalSupported` (removed in pdf.js v6, see L3); wall-clock timeout (pages, size and pieces are capped); ","-mark reports read "2,129" as a decimal without warning (dominant-mark rule, by design).
- L8 (2026-12-13) RDD review of f0b142a..c717f2a (risk medium per consent envelope, lineage review-7adcbaefb624f592): user chose "Omitir esta vez" (declined). Delivery follows ordinary policy.
