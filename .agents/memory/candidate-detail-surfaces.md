---
name: Candidate detail surfaces
description: Which candidate detail UI is actually mounted; where multi-application data comes from.
---

The Talent Pipeline mounts `CandidateDetailPanel.tsx` (split/fullscreen) as the recruiter-facing candidate detail surface. `CandidateDetailView.tsx` (full-page, EditLayout header + "All Applications" table) is NOT imported anywhere at runtime — it is a legacy/full-page variant kept in the tree.

**Why:** A header feature shipped only in CandidateDetailView was rejected in review as unreachable; it had to be duplicated into CandidateDetailPanel's info band to be user-visible.

**How to apply:** Any recruiter-visible candidate-detail change must land in CandidateDetailPanel (or wire CandidateDetailView into the flow first). Multi-application identity = shared candidate email; `GET /api/candidates/:id/applications` returns all of a person's application rows, and `seedMultiApplicationExamples` in seedCandidates.ts seeds Ryan Dela Rosa (CAND-004, 3 apps) and Jasmine Lim (CAND-005, 2 apps) with CAND-MA-* rows.
