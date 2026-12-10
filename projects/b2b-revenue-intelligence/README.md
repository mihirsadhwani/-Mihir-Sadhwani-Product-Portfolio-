# B2B Revenue Funnel & Conversion Intelligence

**SQL · Power BI · Cohort Analytics · Growth Strategy**

> **Portfolio case study using 100% synthetic CRM data.** No figures in this project represent actual employer revenue, customer behavior, marketing outcomes, or verified conversion rates. The case study demonstrates a reproducible analytical approach, not an implemented sales intervention.

## Business challenge

How might a B2B team understand where qualified prospects stop progressing toward meaningful replies, booked sales meetings, held meetings, and new opportunities? The original hypothesis, that limited understanding of specialized control-room solutions might reduce meeting booking, remains **untested**. A simulated dataset cannot prove it.

## What I built

- Defined unique prospect-level funnel stages, qualification rules, and 30/60-day observation windows.
- Generated **3,728 fictional source rows** across six linked CRM tables and performed an audit with **65 checks; zero blocking errors and two review-only items**.
- Validated six non-sequential cohort-aware metrics using SQLite/SQL reference queries.
- Prepared **137 SQL analysis output rows** and a **five-page, 29-visual Power BI report**.
- Developed evidence-aware recommendations and a proposed outreach experiment (not implemented).

## Six headline KPI calculations

| Metric | Synthetic result | Maturity rule |
|:--|--:|:--|
| Unique prospect response | 76 / 379 = **20.05%** | 30-day, Jan–Sep cohorts |
| Positive engagement | 30 / 379 = **7.92%** | 30-day, Jan–Sep cohorts |
| Qualified meeting booking | 36 / 334 = **10.78%** | 60-day, Jan–Aug cohorts |
| Response to meeting booking | 23 / 72 = **31.94%** | 60-day, Jan–Aug cohorts |
| Meeting show rate | 102 / 153 = **66.67%** | scheduled month, 7-day grace |
| Held meeting to new opportunity | 17 / 64 = **26.56%** | 60-day first-held-meeting cohort |

**Do not multiply these as if they are a single sequential funnel**. They use different eligibility criteria, windows, and units (unique prospects vs meetings).

## Reproducible SQL examples

The `sql/` folder contains 3 tested SQLite queries, checked against the independently validated snapshot on 1 December 2026:
- [01_channel_booking.sql](sql/01_channel_booking.sql): channel-level booking within 60 days
- [02_role_and_industry.sql](sql/02_role_and_industry.sql): job-title and industry booking
- [03_meeting_show.sql](sql/03_meeting_show.sql): eligible meeting show rate

These scripts depend on the synthetic SQLite database and its `v_first_outbound` view from the original project package. This GitHub folder includes verified aggregate tables, **not** the full 3,728-row source database. To reproduce from raw records, use the source archive maintained with the project rather than guessing at the base data.

## Key descriptive findings (illustrative)

1. **Early-stage engagement:** 20.05% of eligible first-contact prospects responded; 7.92% positively engaged.
2. **Meeting attendance:** 66.67% of eligible finalized scheduled-month meetings were held.
3. **Role differences:** Control Room Lead booked 12/58 (20.69%) versus Engineering Manager 4/60 (6.67%). These are not experimental differences.
4. **Channel differences are modest:** Email 10.83%, LinkedIn 10.43%, Phone 11.11%. No justified channel winner from this simulation.
5. **Small bases can mislead:** Qatar 3/9 (33.33%) must not be used as a confident market ranking.

## Proposed decisions, not achieved impact

- Test problem-led versus product-led messages using comparable eligible prospect cohorts.
- Introduce confirmation/reminder workflows to evaluate attendance.
- Test role-specific outreach messages and monitor qualified booking rates.
- Prioritize market research using external evidence and adequate sample size.

No actual intervention, uplift, revenue increase, causal result, or market demand conclusion is claimed.

## Power BI / project presentation

- [Open published Power BI report (Microsoft account access may be required)](https://app.powerbi.com/groups/bd6993b7-7fd4-477c-8eaf-295591d24dc1/reports/e624de42-0fa8-4b7b-8ede-8aa86fd3cc13)
- [Dedicated portfolio case study](../../revenue-funnel-intelligence.html)
- Detailed working notes are maintained in a private Notion project hub; do not assume Notion pages are publicly accessible.

## Structure

```
README.md
sql/
  01_channel_booking.sql
  02_role_and_industry.sql
  03_meeting_show.sql
data/
  kpi_overall_verified.csv
  channel_booking_verified.csv
docs/
  approach_and_limits.md
  experiment_protocol.md
```

## Data integrity and limitations

All CRM organizations/contacts are fictional. The synthetic dataset is internally consistent but was **not calibrated to actual employer behaviour**. The original Phase 4 audit retained two overdue On Hold review items. The PostgreSQL variant was prepared separately, but execution on the owner's PostgreSQL connection is unverified. Scripts here are SQLite tested. The report is not a live CRM feed.
