-- =============================================================
--  AGGREGATE: daily_revenue.sql
--  Daily revenue trends
-- =============================================================

{{ config(materialized='table') }}

SELECT
    date_key,
    COUNT(DISTINCT order_id) AS total_orders,
    SUM(quantity)             AS total_items_sold,
    SUM(revenue)              AS total_revenue,
    SUM(margin)               AS total_margin
FROM {{ ref('fct_sales') }}
GROUP BY 1
ORDER BY 1
