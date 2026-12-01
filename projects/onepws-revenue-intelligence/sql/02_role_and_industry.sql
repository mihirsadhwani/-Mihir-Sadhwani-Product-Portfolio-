-- SQLite | unique qualified outbound prospects | synthetic dataset only.
WITH eligible AS (
  SELECT f.prospect_id, f.first_contact_at, f.cohort_month,
         p.job_title, c.industry
  FROM v_first_outbound AS f
  JOIN prospects AS p ON p.prospect_id = f.prospect_id
  JOIN companies AS c ON c.company_id = f.company_id
  WHERE DATE(f.cohort_month,'+1 month','+60 days') <= '2026-11-25'
),
flags AS (
  SELECT e.*,
    CASE WHEN EXISTS (
      SELECT 1 FROM meetings AS m
      WHERE m.prospect_id = e.prospect_id
        AND JULIANDAY(m.booked_at) BETWEEN JULIANDAY(e.first_contact_at)
                                         AND JULIANDAY(e.first_contact_at)+60
    ) THEN 1 ELSE 0 END AS booked
  FROM eligible AS e
)
SELECT job_title, COUNT(*) AS eligible, SUM(booked) AS booked,
       ROUND(100.0*SUM(booked)/NULLIF(COUNT(*),0),2) AS booking_rate_pct
FROM flags GROUP BY job_title ORDER BY eligible DESC;

WITH eligible AS (
  SELECT f.prospect_id, f.first_contact_at, f.cohort_month, c.industry
  FROM v_first_outbound AS f
  JOIN companies AS c ON c.company_id=f.company_id
  WHERE DATE(f.cohort_month,'+1 month','+60 days') <= '2026-11-25'
), flags AS (
  SELECT e.*, CASE WHEN EXISTS (
    SELECT 1 FROM meetings m WHERE m.prospect_id=e.prospect_id
      AND JULIANDAY(m.booked_at) BETWEEN JULIANDAY(e.first_contact_at)
                                      AND JULIANDAY(e.first_contact_at)+60
  ) THEN 1 ELSE 0 END AS booked
  FROM eligible e
)
SELECT industry,COUNT(*) AS eligible,SUM(booked) AS booked,
       ROUND(100.0*SUM(booked)/NULLIF(COUNT(*),0),2) AS booking_rate_pct
FROM flags GROUP BY industry ORDER BY eligible DESC;
