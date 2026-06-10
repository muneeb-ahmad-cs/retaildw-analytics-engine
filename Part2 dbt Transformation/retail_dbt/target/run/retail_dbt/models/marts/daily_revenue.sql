
  
    

create or replace transient table RETAIL_DW.ANALYTICS_ANALYTICS.daily_revenue
    
    
    
    as (-- =============================================================
--  AGGREGATE: daily_revenue.sql
--  Daily revenue trends
-- =============================================================



SELECT
    date_key,
    COUNT(DISTINCT order_id) AS total_orders,
    SUM(quantity)             AS total_items_sold,
    SUM(revenue)              AS total_revenue,
    SUM(margin)               AS total_margin
FROM RETAIL_DW.ANALYTICS_ANALYTICS.fct_sales
GROUP BY 1
ORDER BY 1
    )
;


  