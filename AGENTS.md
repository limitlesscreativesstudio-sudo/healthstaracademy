# Assessment integrity

- Apply approved marketing metadata through an exact public-path allowlist in the shared SEO helper; leave unlisted route titles/descriptions and all portal code unchanged because marketing edits must remain isolated from the LMS.
- Keep Stockton-specific approved marketing content in a dedicated presentation component selected by the existing city page; other city layouts and routing stay unchanged to isolate owner-approved copy changes.

- Keep public newsletter issue HTML self-contained and unmodified; embed it through same-origin auto-height iframes so email formatting stays independent of site styles.

- Import changed assessments as locked revised versions; preserve attempted quiz and question IDs because saved answers reference them.
- A verified answer key bypasses the repeated-choice heuristic because legitimate uploaded keys may mark every answer with the same choice.
- Course duplication must reject populated targets and authorize both courses because replacement can destroy saved student history.
- Display released quiz grades using the attempt's original maximum because later assessment edits must not change earned percentages.- Questions flagged key_unverified are never auto-scored because their stored answer was not confirmed by an instructor document.
- New sign-ups get the student role only when an invite exists (pending enrollment or course invite), because self-registered accounts must not reach the LMS.
- Quiz answer drafts are scoped to the open quiz's question IDs, because unscoped state leaked one quiz's answers into another attempt.
- Render authored assessment instructions and prompts through the shared sanitized AssessmentText renderer, because plain interpolation exposes markup and loses case-study structure.
- Keep imported student assessment documents in lms_files only, without module_items or document-only lms_pages copies, because Modules must open interactive assessments rather than duplicate worksheets.
- Commit quiz submission and its grade together through a service-only atomic database function; enforce one grade per attempt because concurrent requests must never overwrite submissions or duplicate marks.
- Students may only create ungraded attempts and edit answers before submission; protect grading fields and immutable attempt identity in database triggers because client controls are not authorization.
- Files-only revised student documents use explicit enrollment-scoped metadata and storage read policies, excluding instructor keys because removing module links must not remove authorized document access.
- Block manual grade entry while a student has an open attempt because creating a separate paper attempt would consume attempts and split student history.
- Midterm/Final exams count toward course point totals only while published, and only one published exam per family (fuzzy title match) counts (src/lib/gradePolicy.ts countableQuizzes), because unpublished drafts and similar-titled duplicate versions must not inflate possible points.
- New cohort copies draw quiz questions from question_bank by quizzes.bank_key (case studies rotate whole scenarios and update the matching "N. Case Study" page); existing courses are never re-rotated, because saved attempts reference question IDs.

- MCP server source lives in src/lib/mcp (one tool per file, OAuth via Cloud auth, RLS through caller token); never hand-edit supabase/functions/mcp — it is generated.

- Keep public exam-prep category metadata in the types module without counts; derive display counts from the public practice bank with getPracticeCategories to avoid stale counts and circular imports.

- Keep HHA in a separate questionnaire and webhook handler using the dependency-free shared HHA contract; persist applicants by email and program and exclude priority-list records from CNA lifecycle automation because one email can apply to both programs.
- Share HHA priority list compliance notices through the dependency-free HHA contract so public program controls, result screens and emails stay consistent.
- Courses carry a program (CNA default, HHA); draft HHA courses are blocked from cohorts and student enrollment by database triggers because the HHA program is not yet approved.
- Redirect public paths only on the portal host before rendering; keep auth returns on the caller origin and a portal or admin path so the public-site redirect cannot intercept sign-in.
- Route pages in src/App.tsx load with React.lazy inside one Suspense (HomePage stays eager), because public visitors must not download portal, admin and blog code.
- Admissions regression tests isolate existing pure edge-function code before Deno.serve, so qualification and email status can be verified without sending emails or modifying applicant records.
- Internal blog backup tables use row-level security with service-role-only policies, because backup snapshots must not be exposed through public app access.
- Public "next cohort" wording in React pages comes from getNextCohortInfo in src/data/cohortSchedule.ts (earliest open start across daytime and weekend); static files (index.html, publicSeo.ts) are written out by hand, because a cancelled cohort must not need edits in every page.
- `npm run build` runs scripts/prerender.mjs after `vite build`: src/entry-server.tsx renders each public route to dist/<path>/index.html (home to dist/_home/index.html) while dist/index.html stays the empty shell, because crawlers and AI tools need real HTML and the shell is the fallback for portal and admin routes. Code that renders on public routes must not read window, storage or the backend outside effects.
- Public pages use lazyPage (src/lib/lazyPage.tsx) so main.tsx can load a pre-rendered page's code before the first render; portal and admin pages stay on React.lazy, because only public pages are pre-rendered.
- Every FAQ in structured data must also be on the page with its answer in the HTML (FaqSection keeps closed answers in the page), because search engines ignore questions people cannot see.
- The entrance exam passing score is 75% and it is only for applicants without a diploma or GED (confirmed by Freida on Dec 27, 2026; this replaces the 70% in the Dec 7 roadmap entry); say it that way everywhere, because pages once said 70% and some implied everyone takes it.
