
  
    

create or replace transient table RETAIL_DW.ANALYTICS_ANALYTICS.dim_product
    
    
    
    as (-- =============================================================
--  DIMENSION: dim_product.sql
--  Product dimension table
-- =============================================================



WITH products AS (
    SELECT * FROM RETAIL_DW.ANALYTICS_STAGING.stg_products
)

SELECT
    PRODUCT_ID              AS product_key,
    product_name,
    category,
    sub_category,
    brand,
    retail_price,
    base_cost,
    weight_kg,
    is_active,
    created_at
FROM products
    )
;


  