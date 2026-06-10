
  
    

create or replace transient table RETAIL_DW.ANALYTICS_ANALYTICS.competitor_price_index
    
    
    
    as (-- =============================================================
--  AGGREGATE: competitor_price_index.sql
--  Compares our average retail price to the competitor's average price by category
-- =============================================================



WITH our_prices AS (
    SELECT
        category,
        AVG(retail_price) AS our_avg_price
    FROM RETAIL_DW.ANALYTICS_ANALYTICS.dim_product
    GROUP BY 1
),

competitor_prices AS (
    SELECT
        category,
        AVG(competitor_price) AS competitor_avg_price
    FROM RETAIL_DW.ANALYTICS_STAGING.stg_competitor_prices
    GROUP BY 1
)

SELECT
    o.category,
    ROUND(o.our_avg_price, 2) AS our_avg_price,
    ROUND(c.competitor_avg_price, 2) AS competitor_avg_price,
    ROUND(o.our_avg_price - c.competitor_avg_price, 2) AS price_difference,
    ROUND((o.our_avg_price / NULLIF(c.competitor_avg_price, 0)) * 100, 2) AS competitor_price_index
FROM our_prices o
LEFT JOIN competitor_prices c ON o.category = c.category
ORDER BY competitor_price_index DESC
    )
;


  