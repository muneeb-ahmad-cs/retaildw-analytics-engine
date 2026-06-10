
  create or replace   view RETAIL_DW.ANALYTICS_STAGING.stg_customers
  
  
  
  
  as (
    -- =============================================================
--  STAGING: stg_customers.sql
--  Cleans and casts raw customer data from STAGING layer
-- =============================================================

WITH source AS (
    SELECT * FROM RETAIL_DW.STAGING.STG_CUSTOMERS
)

SELECT
    CUSTOMER_ID,
    TRIM(FIRST_NAME)                        AS first_name,
    TRIM(LAST_NAME)                         AS last_name,
    LOWER(TRIM(EMAIL))                      AS email,
    PHONE,
    UPPER(GENDER)                           AS gender,
    TRY_TO_DATE(DATE_OF_BIRTH)              AS date_of_birth,
    TRIM(CITY)                              AS city,
    TRIM(STATE)                             AS state,
    TRIM(COUNTRY)                           AS country,
    ZIP_CODE,
    REGISTERED_AT                           AS registered_at,
    SEGMENT
FROM source
  );

