
  
    

create or replace transient table RETAIL_DW.ANALYTICS_ANALYTICS.dim_date
    
    
    
    as (-- =============================================================
--  DIMENSION: dim_date.sql
--  Generates a date dimension covering the year 2024
-- =============================================================



WITH date_spine AS (
    -- Generates daily spine for 2024
    SELECT 
        DATEADD(day, seq4(), '2024-01-01') AS date_day
    FROM 
        TABLE(GENERATOR(rowcount => 366))
)

SELECT
    DATE(date_day)                         AS date_key,
    date_day                               AS date_actual,
    EXTRACT(year FROM date_day)            AS year,
    EXTRACT(month FROM date_day)           AS month,
    MONTHNAME(date_day)                    AS month_name,
    EXTRACT(day FROM date_day)             AS day_of_month,
    EXTRACT(dayofweek FROM date_day)       AS day_of_week,
    DAYNAME(date_day)                      AS day_name,
    EXTRACT(quarter FROM date_day)         AS quarter,
    CASE WHEN EXTRACT(dayofweek FROM date_day) IN (0, 6) THEN TRUE ELSE FALSE END AS is_weekend
FROM date_spine
    )
;


  