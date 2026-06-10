-- =============================================================
--  AGGREGATE: top_categories.sql
--  Top performing product categories by revenue and margin
-- =============================================================

{{ config(materialized='table') }}

SELECT
    p.category,
    COUNT(DISTINCT f.order_id) AS total_orders,
    SUM(f.quantity)             AS total_quantity_sold,
    SUM(f.revenue)              AS total_revenue,
    SUM(f.margin)               AS total_margin,
    ROUND(SUM(f.margin) / NULLIF(SUM(f.revenue), 0) * 100, 2) AS profit_margin_pct
FROM {{ ref('fct_sales') }} f
JOIN {{ ref('dim_product') }} p ON f.product_key = p.product_key
GROUP BY 1
ORDER BY total_revenue DESC
