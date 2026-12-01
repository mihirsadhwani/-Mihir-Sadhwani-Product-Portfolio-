# Methodology, QA and Limitations

## Context
This is a self-initiated B2B sales-funnel analytics exercise modelled on mission-critical control room solution discovery. **All CRM performance records are entirely fictional/synthetic.**

## Data model
Six tables: companies (350), prospects (1,250), outreach_events (1,864), meetings (168), meeting_status_history (37), opportunities (59). Total: 3,728 synthetic rows.

Entity keys: `company_id`, `prospect_id`, `interaction_id`, `meeting_id`, and `opportunity_id`. Do not count raw joined outreach rows as unique prospects.

## Stage definitions
- Qualified: organization fit + relevant prospect role, with no active project required.
- Contacted: unique qualified outbound prospect with first eligible contact; retain attempts separately.
- Responded: genuine human response, including negative responses; no opens or automated replies.
- Positive: relevant interest, including catalogue requests.
- Booked: mutually confirmed date and time, counted once per prospect.
- Held: meaningful two-way meeting, even if no current project.
- Opportunity: specific requirement + agreed next step; do not confuse proposal or win.

## Cohort definitions
- Response/positive engagement: 30 days from first contact; Jan–Sep 2026 mature cohorts.
- Meeting booking: 60 days from first contact; Jan–Aug mature cohorts.
- Response-to-booking: genuine response before the booking; different eligible subset.
- Meeting show: meeting-level scheduled-month cohorts with seven-day grace, including Held, Cancelled and No-show.
- Held-meeting-to-opportunity: 60-day window after prospect's first held meeting; exclude pre-existing opportunities.

## QA
- Synthetic dataset generator: 23 internal consistency checks passed.
- Source data cleaning: 65 checks; 0 blockers, 2 overdue On Hold review-only warnings retained.
- Six KPI overall values independently validated and verified against published Power BI model.
- 137 analysis rows are available in the separate original SQL results package.
- SQLite queries in this folder were executed against the original SQLite file; their results match the synthetic Power BI aggregates.
- PostgreSQL execution is not independently verified. Do not claim PostgreSQL database deployment.

## Reporting caveats
Different KPI denominators/observation windows are **not one sequential funnel**. All comparisons are descriptive; simulated data cannot establish customer awareness problems, causality, real baseline, ROI or measured improvement. Small sample warnings apply to Qatar (3/9) and month-to-month rates. Original official Power BI report requires viewer access unless explicitly made public.
