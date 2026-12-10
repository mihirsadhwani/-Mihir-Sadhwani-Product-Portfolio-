-- SQLite | finalized scheduled-month cohort | synthetic dataset only.
-- Latest scheduled month after reschedules, plus 7 calendar days grace.
WITH eligible AS (
  SELECT meeting_id,meeting_status,latest_scheduled_at
  FROM meetings
  WHERE DATE(SUBSTR(latest_scheduled_at,1,7)||'-01','+1 month','+7 days')
          <= '2026-11-25'
    AND meeting_status IN ('Held','Cancelled','No-show')
)
SELECT COUNT(*) AS eligible_meetings,
       SUM(CASE WHEN meeting_status='Held' THEN 1 ELSE 0 END) AS held_meetings,
       ROUND(100.0*SUM(CASE WHEN meeting_status='Held' THEN 1 ELSE 0 END)
             /NULLIF(COUNT(*),0),2) AS meeting_show_rate_pct
FROM eligible;
