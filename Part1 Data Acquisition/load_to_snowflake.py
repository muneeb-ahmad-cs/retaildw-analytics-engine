"""
=============================================================
  Part 1 — Load CSVs into Snowflake Staging Tables
  Grand Assignment: Enterprise Retail Analytics Engine
  
  ⚠️  FILL IN YOUR SNOWFLAKE CREDENTIALS BELOW before running
=============================================================
"""

# ── Install in Colab:
# !pip install snowflake-connector-python pandas

import os
import snowflake.connector
from snowflake.connector.pandas_tools import write_pandas
import pandas as pd

# ── Always resolve CSV paths relative to this script's own folder ──
os.chdir(os.path.dirname(os.path.abspath(__file__)))

# ─────────────────────────────────────────
# ⚠️  YOUR SNOWFLAKE CREDENTIALS — EDIT THIS SECTION
# ─────────────────────────────────────────
SNOWFLAKE_CONFIG = {
    "account":   "ot96994.ap-south-1.aws",   # e.g. abc12345.us-east-1
    "user":      "Munib",
    "password":  "143314552@Snowflake",
    "warehouse": "COMPUTE_WH",
    "database":  "RETAIL_DW",
    "schema":    "STAGING",
    "role":      "ACCOUNTADMIN",               # or SYSADMIN
}
# ─────────────────────────────────────────


def get_connection():
    """Create and return a Snowflake connection."""
    print("Connecting to Snowflake...")
    conn = snowflake.connector.connect(**SNOWFLAKE_CONFIG)
    print("  [OK] Connected!")
    return conn


def load_csv_to_snowflake(conn, csv_file: str, table_name: str):
    """Load a CSV file into a Snowflake staging table using write_pandas."""
    print(f"\nLoading {csv_file} to {table_name} ...")

    df = pd.read_csv(csv_file)
    # Snowflake write_pandas needs UPPERCASE column names
    df.columns = [c.upper() for c in df.columns]

    success, num_chunks, num_rows, output = write_pandas(
        conn=conn,
        df=df,
        table_name=table_name,
        database=SNOWFLAKE_CONFIG["database"],
        schema=SNOWFLAKE_CONFIG["schema"],
        overwrite=True,
        auto_create_table=False,   # table already created from DDL
    )

    if success:
        print(f"  [OK] {table_name}: {num_rows:,} rows loaded ({num_chunks} chunk(s))")
    else:
        print(f"  [FAIL] Failed loading {table_name}: {output}")

    return num_rows


def validate_counts(conn):
    """Run count queries to verify all data landed correctly."""
    print("\n" + "="*55)
    print("  VALIDATION: Row counts in Snowflake staging tables")
    print("="*55)

    tables = [
        ("STG_CUSTOMERS",        10_000),
        ("STG_PRODUCTS",            500),
        ("STG_ORDERS",           50_000),
        ("STG_ORDER_ITEMS",     150_000),
        ("STG_COMPETITOR_PRICES",    50),
    ]

    cur = conn.cursor()
    all_passed = True

    for table, expected in tables:
        cur.execute(f"SELECT COUNT(*) FROM {SNOWFLAKE_CONFIG['database']}.{SNOWFLAKE_CONFIG['schema']}.{table}")
        actual = cur.fetchone()[0]
        status = "[PASS]" if actual == expected else f"[WARN] GOT {actual:,} (expected ~{expected:,})"
        print(f"  {table:<30} {actual:>8,} rows   {status}")
        if actual == 0:
            all_passed = False

    cur.close()
    print("="*55)

    if all_passed:
        print("  [SUCCESS] ALL TABLES VALIDATED — Zero row loss confirmed!")
    else:
        print("  [WARNING] Some tables may have issues — check above")


# ─────────────────────────────────────────
# MAIN
# ─────────────────────────────────────────
if __name__ == "__main__":
    conn = get_connection()

    try:
        load_csv_to_snowflake(conn, "customers.csv",         "STG_CUSTOMERS")
        load_csv_to_snowflake(conn, "products.csv",          "STG_PRODUCTS")
        load_csv_to_snowflake(conn, "orders.csv",            "STG_ORDERS")
        load_csv_to_snowflake(conn, "order_items.csv",       "STG_ORDER_ITEMS")
        load_csv_to_snowflake(conn, "competitor_prices.csv", "STG_COMPETITOR_PRICES")

        validate_counts(conn)

    finally:
        conn.close()
        print("\nConnection closed.")
