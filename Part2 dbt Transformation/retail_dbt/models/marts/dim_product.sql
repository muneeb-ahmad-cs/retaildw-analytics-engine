-- =============================================================
--  DIMENSION: dim_product.sql
--  Product dimension table
-- =============================================================

{{ config(materialized='table') }}

WITH products AS (
    SELECT * FROM {{ ref('stg_products') }}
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
