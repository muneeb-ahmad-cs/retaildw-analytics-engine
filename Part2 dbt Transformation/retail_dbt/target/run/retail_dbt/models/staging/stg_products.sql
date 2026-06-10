
  create or replace   view RETAIL_DW.ANALYTICS_STAGING.stg_products
  
  
  
  
  as (
    -- =============================================================
--  STAGING: stg_products.sql
--  Cleans and casts raw product data from STAGING layer
-- =============================================================

WITH source AS (
    SELECT * FROM RETAIL_DW.STAGING.STG_PRODUCTS
)

SELECT
    PRODUCT_ID,
    TRIM(PRODUCT_NAME)      AS product_name,
    TRIM(CATEGORY)          AS category,
    TRIM(SUB_CATEGORY)      AS sub_category,
    TRIM(BRAND)             AS brand,
    RETAIL_PRICE,
    BASE_COST,
    WEIGHT_KG,
    IS_ACTIVE,
    TRY_TO_DATE(CREATED_AT) AS created_at
FROM source
  );

