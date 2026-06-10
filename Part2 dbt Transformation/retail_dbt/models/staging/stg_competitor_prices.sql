-- =============================================================
--  STAGING: stg_competitor_prices.sql
--  Cleans and casts raw competitor prices data
-- =============================================================

WITH source AS (
    SELECT * FROM {{ source('staging', 'STG_COMPETITOR_PRICES') }}
)

SELECT
    COMPETITOR_PRICE_ID,
    TRIM(PRODUCT_NAME)      AS product_name,
    TRIM(CATEGORY)          AS category,
    COMPETITOR_PRICE,
    SCRAPED_AT AS scraped_at
FROM source
