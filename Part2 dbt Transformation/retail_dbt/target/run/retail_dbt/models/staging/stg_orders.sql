
  create or replace   view RETAIL_DW.ANALYTICS_STAGING.stg_orders
  
  
  
  
  as (
    -- =============================================================
--  STAGING: stg_orders.sql
--  Cleans and casts raw orders data from STAGING layer
-- =============================================================

WITH source AS (
    SELECT * FROM RETAIL_DW.STAGING.STG_ORDERS
)

SELECT
    ORDER_ID,
    CUSTOMER_ID,
    ORDER_DATE    AS order_date,
    DATE(ORDER_DATE) AS order_date_key,
    LOWER(TRIM(STATUS))                 AS status,
    LOWER(TRIM(CHANNEL))                AS channel,
    LOWER(TRIM(PAYMENT_METHOD))         AS payment_method,
    TRIM(SHIPPING_CITY)                 AS shipping_city,
    TRIM(SHIPPING_STATE)                AS shipping_state,
    TRIM(SHIPPING_COUNTRY)              AS shipping_country,
    COALESCE(DISCOUNT_PCT, 0)           AS discount_pct
FROM source
  );

