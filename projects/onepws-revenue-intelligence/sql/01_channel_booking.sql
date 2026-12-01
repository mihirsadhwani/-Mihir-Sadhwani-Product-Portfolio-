-- SQLite | 60-day-mature first-contact cohorts | synthetic dataset only.
-- Run against ONEPWS_CRM_Ready_to_Open_SQLite.sqlite (includes v_first_outbound).
WITH eligible AS (
  SELECT f.prospect_id, f.first_channel, f.first_contact_at, f.cohort_month
  FROM v_first_outbound AS f
  WHERE DATE(f.cohort_month,'+1 month','+60 days') <= '2026-11-25'
),
prospect_outcomes AS (
  SELECT prospect_id, first_channel,
    CASE WHEN EXISTS (
      SELECT 1 FROM meetings AS m
      WHERE m.prospect_id = e.prospect_id
        AND JULIANDAY(m.booked_at) BETWEEN JULIANDAY(e.first_contact_at)
                                         AND JULIANDAY(e.first_contact_at)+60
    ) THEN 1 ELSE 0 END AS booked_within_60d
  FROM eligible AS e
)
SELECT first_channel AS channel,
       COUNT(*) AS eligible_prospects,
       SUM(booked_within_60d) AS booked_prospects,
       ROUND(100.0 * SUM(booked_within_60d)/NULLIF(COUNT(*),0), 2) AS booking_rate_pct
FROM prospect_outcomes
GROUP BY first_channel
ORDER BY channel;
