
  
    

create or replace transient table RETAIL_DW.ANALYTICS_ANALYTICS.fct_sales
    
    
    
    as (-- =============================================================
--  FACT: fct_sales.sql
--  Sales fact table containing transactions and metrics
-- =============================================================



WITH orders AS (
    SELECT * FROM RETAIL_DW.ANALYTICS_STAGING.stg_orders
),

order_items AS (
    SELECT * FROM RETAIL_DW.ANALYTICS_STAGING.stg_order_items
),

products AS (
    SELECT * FROM RETAIL_DW.ANALYTICS_STAGING.stg_products
),

competitor_prices_avg AS (
    -- Group competitor prices by category to get an average price per category
    SELECT
        category,
        AVG(competitor_price) AS avg_competitor_price
    FROM RETAIL_DW.ANALYTICS_STAGING.stg_competitor_prices
    GROUP BY 1
)

SELECT
    oi.ORDER_ITEM_ID                       AS sales_key,
    oi.ORDER_ID                            AS order_id,
    o.CUSTOMER_ID                          AS customer_key,
    oi.PRODUCT_ID                          AS product_key,
    o.order_date_key                       AS date_key,
    o.order_date,
    o.status,
    o.channel,
    o.payment_method,
    oi.QUANTITY                            AS quantity,
    oi.UNIT_PRICE                          AS unit_price,
    oi.UNIT_COST                           AS unit_cost,
    oi.LINE_REVENUE                        AS revenue,
    oi.LINE_COST                           AS cost,
    oi.LINE_MARGIN                         AS margin,
    -- Competitor Price Delta: unit price compared to average competitor price in the category
    ROUND(oi.UNIT_PRICE - COALESCE(comp.avg_competitor_price, 0), 2) AS competitor_price_delta
FROM order_items oi
JOIN orders o ON oi.ORDER_ID = o.ORDER_ID
JOIN products p ON oi.PRODUCT_ID = p.PRODUCT_ID
LEFT JOIN competitor_prices_avg comp ON p.category = comp.category
    )
;


  