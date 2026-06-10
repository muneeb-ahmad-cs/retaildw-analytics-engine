-- =============================================================
--  Part 1 — Snowflake Staging DDL
--  Grand Assignment: Enterprise Retail Analytics Engine
--  Run this SQL inside your Snowflake worksheet FIRST
-- =============================================================

-- ── STEP 1: Create database and schema
CREATE DATABASE IF NOT EXISTS RETAIL_DW;
USE DATABASE RETAIL_DW;

CREATE SCHEMA IF NOT EXISTS STAGING;
USE SCHEMA STAGING;

-- ── STEP 2: Create warehouse (skip if already exists)
CREATE WAREHOUSE IF NOT EXISTS COMPUTE_WH
  WAREHOUSE_SIZE = 'X-SMALL'
  AUTO_SUSPEND   = 60
  AUTO_RESUME    = TRUE;

USE WAREHOUSE COMPUTE_WH;


-- ─────────────────────────────────────────
-- TABLE 1: STG_CUSTOMERS
-- ─────────────────────────────────────────
CREATE OR REPLACE TABLE STG_CUSTOMERS (
    customer_id     INTEGER        NOT NULL PRIMARY KEY,
    first_name      VARCHAR(100)   NOT NULL,
    last_name       VARCHAR(100)   NOT NULL,
    email           VARCHAR(255)   NOT NULL UNIQUE,
    phone           VARCHAR(20),
    gender          VARCHAR(10),
    date_of_birth   DATE,
    city            VARCHAR(100),
    state           VARCHAR(100),
    country         VARCHAR(50),
    zip_code        VARCHAR(10),
    registered_at   TIMESTAMP_NTZ,
    segment         VARCHAR(20)
);


-- ─────────────────────────────────────────
-- TABLE 2: STG_PRODUCTS
-- ─────────────────────────────────────────
CREATE OR REPLACE TABLE STG_PRODUCTS (
    product_id      INTEGER        NOT NULL PRIMARY KEY,
    product_name    VARCHAR(200)   NOT NULL,
    category        VARCHAR(50)    NOT NULL,
    sub_category    VARCHAR(50),
    brand           VARCHAR(100),
    retail_price    NUMERIC(10,2)  NOT NULL,
    base_cost       NUMERIC(10,2)  NOT NULL,
    weight_kg       NUMERIC(6,2),
    is_active       BOOLEAN,
    created_at      DATE
);


-- ─────────────────────────────────────────
-- TABLE 3: STG_ORDERS
-- ─────────────────────────────────────────
CREATE OR REPLACE TABLE STG_ORDERS (
    order_id          INTEGER       NOT NULL PRIMARY KEY,
    customer_id       INTEGER       NOT NULL,
    order_date        TIMESTAMP_NTZ NOT NULL,
    status            VARCHAR(20),
    channel           VARCHAR(20),
    payment_method    VARCHAR(30),
    shipping_city     VARCHAR(100),
    shipping_state    VARCHAR(100),
    shipping_country  VARCHAR(50),
    discount_pct      NUMERIC(5,2)  DEFAULT 0
);


-- ─────────────────────────────────────────
-- TABLE 4: STG_ORDER_ITEMS
-- ─────────────────────────────────────────
CREATE OR REPLACE TABLE STG_ORDER_ITEMS (
    order_item_id   INTEGER        NOT NULL PRIMARY KEY,
    order_id        INTEGER        NOT NULL,
    product_id      INTEGER        NOT NULL,
    quantity        INTEGER        NOT NULL,
    unit_price      NUMERIC(10,2)  NOT NULL,
    unit_cost       NUMERIC(10,2)  NOT NULL,
    line_revenue    NUMERIC(12,2),
    line_cost       NUMERIC(12,2),
    line_margin     NUMERIC(12,2)
);


-- ─────────────────────────────────────────
-- TABLE 5: STG_COMPETITOR_PRICES
-- ─────────────────────────────────────────
CREATE OR REPLACE TABLE STG_COMPETITOR_PRICES (
    competitor_price_id  INTEGER      NOT NULL AUTOINCREMENT PRIMARY KEY,
    product_name         VARCHAR(200) NOT NULL,
    category             VARCHAR(50),
    competitor_price     NUMERIC(10,2) NOT NULL,
    scraped_at           TIMESTAMP_NTZ DEFAULT CURRENT_TIMESTAMP()
);


-- ─────────────────────────────────────────
-- VALIDATION QUERIES (run after loading)
-- ─────────────────────────────────────────
SELECT 'STG_CUSTOMERS'       AS table_name, COUNT(*) AS row_count FROM STG_CUSTOMERS
UNION ALL
SELECT 'STG_PRODUCTS'        AS table_name, COUNT(*) AS row_count FROM STG_PRODUCTS
UNION ALL
SELECT 'STG_ORDERS'          AS table_name, COUNT(*) AS row_count FROM STG_ORDERS
UNION ALL
SELECT 'STG_ORDER_ITEMS'     AS table_name, COUNT(*) AS row_count FROM STG_ORDER_ITEMS
UNION ALL
SELECT 'STG_COMPETITOR_PRICES' AS table_name, COUNT(*) AS row_count FROM STG_COMPETITOR_PRICES;
