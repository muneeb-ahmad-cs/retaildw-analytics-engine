
  
    

create or replace transient table RETAIL_DW.ANALYTICS_ANALYTICS.dim_customer
    
    
    
    as (-- =============================================================
--  DIMENSION: dim_customer.sql
--  Customer dimension table
-- =============================================================



WITH customers AS (
    SELECT * FROM RETAIL_DW.ANALYTICS_STAGING.stg_customers
)

SELECT
    CUSTOMER_ID                         AS customer_key,
    first_name,
    last_name,
    CONCAT(first_name, ' ', last_name)  AS full_name,
    email,
    phone,
    gender,
    date_of_birth,
    city,
    state,
    country,
    zip_code,
    registered_at,
    segment
FROM customers
    )
;


  