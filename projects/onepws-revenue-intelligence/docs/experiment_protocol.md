# Proposed experiment: problem-led vs product-led B2B outreach

**Status: Design only. Not launched. No real prospects contacted.**

## Question
Does a clear business-problem-led opening improve meaningful positive engagement compared with a standard product-first invitation among relevant qualified prospects?

## Hypothesis
Limited understanding of specialized control room solutions may hinder initial meeting booking. This is a **working, unproven hypothesis**. Message-level response uplift would not by itself establish the underlying awareness mechanism.

## Randomization and eligibility
- Unit: unique qualified prospect (`prospect_id`); suppress duplicates and prior conversions.
- Randomly assign comparable qualified prospects to A/B 50:50, stratified by major role and channel when feasible.
- Maintain consistent sender, CTA, follow-up timing and measurement rules across arms.
- Run only with organizational permission, documented consent/opt-outs and compliance checks.

## Treatments
- Control A: standard product-first invitation.
- Treatment B: problem-led educational invitation emphasizing operator context and possible operational pain points.
- Use equivalent call-to-action and avoid unverified performance claims.

## Metrics and decision rule
- Primary: unique **positive engagement within 30 days** / eligible assigned prospects.
- Secondary: human response within 30 days, qualified booked meeting within 60 days.
- Guardrails: complaints, opt-outs, negative responses, duplicate contacts, bounced messages, and quality of meetings.
- Agree sample-size requirements, stopping rule and minimum meaningful effect *before* starting; avoid peeking and changing definitions mid-test.
- Report confidence intervals and absolute percentage-point differences. Do not promise uplift.

## Status / next action
Approval, feasibility, actual sample-size calculation and implementation remain **pending**. The synthetic KPI figures are **not** experiment results.
