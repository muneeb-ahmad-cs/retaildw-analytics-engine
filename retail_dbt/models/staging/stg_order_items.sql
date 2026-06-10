-- =============================================================
--  STAGING: stg_order_items.sql
--  Cleans and casts raw order items data from STAGING layer
-- =============================================================

WITH source AS (
    SELECT * FROM {{ source('staging', 'STG_ORDER_ITEMS') }}
)

SELECT
    ORDER_ITEM_ID,
    ORDER_ID,
    PRODUCT_ID,
    QUANTITY,
    UNIT_PRICE,
    UNIT_COST,
    LINE_REVENUE,
    LINE_COST,
    LINE_MARGIN
FROM source
