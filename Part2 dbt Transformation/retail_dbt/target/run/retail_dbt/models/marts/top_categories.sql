
  
    

create or replace transient table RETAIL_DW.ANALYTICS_ANALYTICS.top_categories
    
    
    
    as (-- =============================================================
--  AGGREGATE: top_categories.sql
--  Top performing product categories by revenue and margin
-- =============================================================



SELECT
    p.category,
    COUNT(DISTINCT f.order_id) AS total_orders,
    SUM(f.quantity)             AS total_quantity_sold,
    SUM(f.revenue)              AS total_revenue,
    SUM(f.margin)               AS total_margin,
    ROUND(SUM(f.margin) / NULLIF(SUM(f.revenue), 0) * 100, 2) AS profit_margin_pct
FROM RETAIL_DW.ANALYTICS_ANALYTICS.fct_sales f
JOIN RETAIL_DW.ANALYTICS_ANALYTICS.dim_product p ON f.product_key = p.product_key
GROUP BY 1
ORDER BY total_revenue DESC
    )
;


  