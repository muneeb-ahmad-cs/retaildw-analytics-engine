import os
import re
from flask import Flask, jsonify, request, render_template
import snowflake.connector
from dotenv import load_dotenv
from google import genai
from google.genai import types

# Load environment variables
load_dotenv()

app = Flask(__name__)

# ─────────────────────────────────────────
# SNOWFLAKE DATABASE CONNECTION HELPERS
# ─────────────────────────────────────────
def get_snowflake_conn():
    return snowflake.connector.connect(
        account=os.getenv("SF_ACCOUNT"),
        user=os.getenv("SF_USER"),
        password=os.getenv("SF_PASSWORD"),
        warehouse=os.getenv("SF_WAREHOUSE"),
        database=os.getenv("SF_DATABASE"),
        schema=os.getenv("SF_SCHEMA_ANALYTICS"),
        role="ACCOUNTADMIN"
    )

# ─────────────────────────────────────────
# API ENDPOINT: RENDER HOME PAGE
# ─────────────────────────────────────────
@app.route("/")
def home():
    return render_template("index.html")

# ─────────────────────────────────────────
# API ENDPOINT: GET DASHBOARD CHARTS DATA
# ─────────────────────────────────────────
@app.route("/api/data")
def get_dashboard_data():
    conn = None
    try:
        conn = get_snowflake_conn()
        cur = conn.cursor()

        # 1. KPI Cards (Total Revenue, Total Profit Margin, Total Orders, Average Order Value)
        cur.execute("""
            SELECT 
                ROUND(SUM(REVENUE), 2) AS total_revenue,
                ROUND(SUM(MARGIN), 2) AS total_margin,
                COUNT(DISTINCT ORDER_ID) AS total_orders,
                ROUND(SUM(REVENUE) / COUNT(DISTINCT ORDER_ID), 2) AS avg_order_value
            FROM FCT_SALES
        """)
        kpis = cur.fetchone()
        kpi_data = {
            "total_revenue": float(kpis[0]) if kpis[0] else 0,
            "total_margin": float(kpis[1]) if kpis[1] else 0,
            "total_orders": int(kpis[2]) if kpis[2] else 0,
            "avg_order_value": float(kpis[3]) if kpis[3] else 0
        }

        # 2. Daily Revenue Trends (last 30 days)
        cur.execute("""
            SELECT 
                DATE_KEY, 
                ROUND(TOTAL_REVENUE, 2) AS revenue,
                ROUND(TOTAL_MARGIN, 2) AS margin
            FROM DAILY_REVENUE
            ORDER BY DATE_KEY ASC
            LIMIT 30
        """)
        daily_trends = cur.fetchall()
        daily_data = {
            "labels": [str(row[0]) for row in daily_trends],
            "revenue": [float(row[1]) if row[1] is not None else 0.0 for row in daily_trends],
            "margin": [float(row[2]) if row[2] is not None else 0.0 for row in daily_trends]
        }

        # 3. Top Categories
        cur.execute("""
            SELECT 
                CATEGORY, 
                ROUND(TOTAL_REVENUE, 2) AS revenue,
                ROUND(TOTAL_MARGIN, 2) AS margin
            FROM TOP_CATEGORIES
            ORDER BY TOTAL_REVENUE DESC
        """)
        top_cats = cur.fetchall()
        cat_data = {
            "labels": [row[0] for row in top_cats],
            "revenue": [float(row[1]) if row[1] is not None else 0.0 for row in top_cats],
            "margin": [float(row[2]) if row[2] is not None else 0.0 for row in top_cats]
        }

        # 4. Competitor Pricing Index
        cur.execute("""
            SELECT 
                CATEGORY, 
                OUR_AVG_PRICE, 
                COMPETITOR_AVG_PRICE,
                COMPETITOR_PRICE_INDEX
            FROM COMPETITOR_PRICE_INDEX
            ORDER BY COMPETITOR_PRICE_INDEX DESC
        """)
        comp_index = cur.fetchall()
        comp_data = {
            "labels": [row[0] for row in comp_index],
            "our_avg": [float(row[1]) if row[1] is not None else 0.0 for row in comp_index],
            "competitor_avg": [float(row[2]) if row[2] is not None else 0.0 for row in comp_index],
            "index": [float(row[3]) if row[3] is not None else 0.0 for row in comp_index]
        }

        # 5. Customer Segment Metrics
        cur.execute("""
            SELECT 
                c.SEGMENT,
                ROUND(SUM(f.REVENUE), 2) AS revenue,
                COUNT(DISTINCT f.ORDER_ID) AS orders
            FROM FCT_SALES f
            JOIN DIM_CUSTOMER c ON f.CUSTOMER_KEY = c.CUSTOMER_KEY
            GROUP BY 1
            ORDER BY revenue DESC
        """)
        cust_segments = cur.fetchall()
        segment_data = {
            "labels": [row[0] for row in cust_segments],
            "revenue": [float(row[1]) if row[1] is not None else 0.0 for row in cust_segments],
            "orders": [int(row[2]) if row[2] is not None else 0 for row in cust_segments]
        }

        return jsonify({
            "success": True,
            "kpis": kpi_data,
            "daily_trends": daily_data,
            "top_categories": cat_data,
            "competitor_index": comp_data,
            "customer_segments": segment_data
        })

    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        if conn:
            conn.close()

# ─────────────────────────────────────────
# API ENDPOINT: GET INTERACTIVE PIVOT DATA (SERVER-SIDE AGGREGATION)
# ─────────────────────────────────────────
@app.route("/api/pivot")
def get_pivot_data():
    conn = None
    try:
        # Get query parameters
        row_dim = request.args.get("row", "CATEGORY").upper()
        col_dim = request.args.get("col", "NONE").upper()
        metric = request.args.get("metric", "REVENUE").upper()

        # Mappings to database columns
        dim_mapping = {
            "CATEGORY": "p.CATEGORY",
            "SUB_CATEGORY": "p.SUB_CATEGORY",
            "BRAND": "p.BRAND",
            "SEGMENT": "c.SEGMENT",
            "GENDER": "c.GENDER",
            "CHANNEL": "f.CHANNEL",
            "PAYMENT_METHOD": "f.PAYMENT_METHOD",
            "YEAR": "d.YEAR",
            "MONTH_NAME": "d.MONTH_NAME"
        }

        metric_mapping = {
            "REVENUE": "ROUND(SUM(f.REVENUE), 2)",
            "MARGIN": "ROUND(SUM(f.MARGIN), 2)",
            "QUANTITY": "SUM(f.QUANTITY)",
            "ORDERS": "COUNT(DISTINCT f.ORDER_ID)"
        }

        db_row = dim_mapping.get(row_dim, "p.CATEGORY")
        db_col = dim_mapping.get(col_dim, None) if col_dim != "NONE" else None
        db_metric = metric_mapping.get(metric, "SUM(f.REVENUE)")

        # Build SELECT fields and GROUP BY
        select_fields = [f"{db_row} AS ROW_VAL"]
        group_fields = [db_row]

        if db_col:
            select_fields.append(f"{db_col} AS COL_VAL")
            group_fields.append(db_col)

        select_fields.append(f"{db_metric} AS METRIC_VAL")

        # Build WHERE clauses from filters
        where_clauses = []
        params = []

        categories = request.args.get("categories")
        if categories:
            cat_list = [c.strip() for c in categories.split(",") if c.strip()]
            if cat_list:
                where_clauses.append(f"p.CATEGORY IN ({','.join(['%s']*len(cat_list))})")
                params.extend(cat_list)

        segments = request.args.get("segments")
        if segments:
            seg_list = [s.strip() for s in segments.split(",") if s.strip()]
            if seg_list:
                where_clauses.append(f"c.SEGMENT IN ({','.join(['%s']*len(seg_list))})")
                params.extend(seg_list)

        channels = request.args.get("channels")
        if channels:
            chan_list = [ch.strip() for ch in channels.split(",") if ch.strip()]
            if chan_list:
                where_clauses.append(f"f.CHANNEL IN ({','.join(['%s']*len(chan_list))})")
                params.extend(chan_list)

        years = request.args.get("years")
        if years:
            year_list = [y.strip() for y in years.split(",") if y.strip()]
            if year_list:
                where_clauses.append(f"d.YEAR IN ({','.join(['%s']*len(year_list))})")
                params.extend([int(y) for y in year_list])

        where_str = ""
        if where_clauses:
            where_str = "WHERE " + " AND ".join(where_clauses)

        # Compile SQL Query
        select_str = ", ".join(select_fields)
        group_str = ", ".join(group_fields)

        query = f"""
            SELECT {select_str}
            FROM FCT_SALES f
            JOIN DIM_PRODUCT p ON f.PRODUCT_KEY = p.PRODUCT_KEY
            JOIN DIM_CUSTOMER c ON f.CUSTOMER_KEY = c.CUSTOMER_KEY
            JOIN DIM_DATE d ON f.DATE_KEY = d.DATE_KEY
            {where_str}
            GROUP BY {group_str}
            ORDER BY ROW_VAL ASC
        """

        conn = get_snowflake_conn()
        cur = conn.cursor()
        cur.execute(query, tuple(params))
        results = cur.fetchall()
        columns = [desc[0] for desc in cur.description]

        rows = []
        for row in results:
            rows.append({columns[i]: (float(val) if isinstance(val, (int, float, type(None))) else str(val)) for i, val in enumerate(row)})

        # Query unique filter lists if meta=true requested (only run on page load)
        filter_metadata = {}
        if request.args.get("meta") == "true":
            cur.execute("SELECT DISTINCT CATEGORY FROM DIM_PRODUCT WHERE CATEGORY IS NOT NULL ORDER BY 1")
            filter_metadata["categories"] = [r[0] for r in cur.fetchall()]

            cur.execute("SELECT DISTINCT SEGMENT FROM DIM_CUSTOMER WHERE SEGMENT IS NOT NULL ORDER BY 1")
            filter_metadata["segments"] = [r[0] for r in cur.fetchall()]

            cur.execute("SELECT DISTINCT CHANNEL FROM FCT_SALES WHERE CHANNEL IS NOT NULL ORDER BY 1")
            filter_metadata["channels"] = [r[0] for r in cur.fetchall()]

            cur.execute("SELECT DISTINCT YEAR FROM DIM_DATE WHERE YEAR IS NOT NULL ORDER BY 1")
            filter_metadata["years"] = [int(r[0]) for r in cur.fetchall()]

        return jsonify({
            "success": True,
            "results": rows,
            "metadata": filter_metadata if filter_metadata else None
        })

    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500
    finally:
        if conn:
            conn.close()

# ─────────────────────────────────────────
# API ENDPOINT: NATURAL LANGUAGE CHAT "ASK YOUR DATA"
# ─────────────────────────────────────────
@app.route("/api/chat", methods=["POST"])
def chat():
    data = request.json
    user_query = data.get("query", "").strip()

    if not user_query:
        return jsonify({"success": False, "error": "Query cannot be empty."}), 400

    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return jsonify({
            "success": False, 
            "error": "Gemini API key not found in server .env. Please configure GEMINI_API_KEY."
        }), 400

    # Define the schema context for Gemini to ensure correct SQL generation
    schema_prompt = """
    You are an expert SQL assistant translating natural language questions into valid Snowflake SQL queries for an e-commerce database.
    
    The database name is RETAIL_DW and schema is ANALYTICS_ANALYTICS.
    All query table references MUST use either RETAIL_DW.ANALYTICS_ANALYTICS.<TABLE_NAME> or just <TABLE_NAME>.
    Always output ONLY the raw, executable SQL query. Do NOT wrap the code in markdown (e.g. do NOT use ```sql), do NOT include comments, explanations, or any extra text.

    TABLE SCHEMAS:
    
    1. DIM_CUSTOMER:
       - CUSTOMER_KEY (INTEGER, Primary Key)
       - FIRST_NAME (VARCHAR)
       - LAST_NAME (VARCHAR)
       - FULL_NAME (VARCHAR)
       - EMAIL (VARCHAR)
       - PHONE (VARCHAR)
       - GENDER (VARCHAR)
       - DATE_OF_BIRTH (DATE)
       - CITY (VARCHAR)
       - STATE (VARCHAR)
       - COUNTRY (VARCHAR)
       - ZIP_CODE (VARCHAR)
       - REGISTERED_AT (TIMESTAMP_NTZ)
       - SEGMENT (VARCHAR)

    2. DIM_PRODUCT:
       - PRODUCT_KEY (INTEGER, Primary Key)
       - PRODUCT_NAME (VARCHAR)
       - CATEGORY (VARCHAR)
       - SUB_CATEGORY (VARCHAR)
       - BRAND (VARCHAR)
       - RETAIL_PRICE (NUMERIC)
       - BASE_COST (NUMERIC)
       - WEIGHT_KG (NUMERIC)
       - IS_ACTIVE (BOOLEAN)
       - CREATED_AT (DATE)

    3. DIM_DATE:
       - DATE_KEY (DATE, Primary Key)
       - DATE_ACTUAL (DATE)
       - YEAR (INTEGER)
       - MONTH (INTEGER)
       - MONTH_NAME (VARCHAR)
       - DAY_OF_MONTH (INTEGER)
       - DAY_OF_WEEK (INTEGER)
       - DAY_NAME (VARCHAR)
       - QUARTER (INTEGER)
       - IS_WEEKEND (BOOLEAN)

    4. FCT_SALES:
       - SALES_KEY (INTEGER, Primary Key)
       - ORDER_ID (INTEGER)
       - CUSTOMER_KEY (INTEGER, Foreign Key referencing DIM_CUSTOMER)
       - PRODUCT_KEY (INTEGER, Foreign Key referencing DIM_PRODUCT)
       - DATE_KEY (DATE, Foreign Key referencing DIM_DATE)
       - ORDER_DATE (TIMESTAMP_NTZ)
       - STATUS (VARCHAR)
       - CHANNEL (VARCHAR)
       - PAYMENT_METHOD (VARCHAR)
       - QUANTITY (INTEGER)
       - UNIT_PRICE (NUMERIC)
       - UNIT_COST (NUMERIC)
       - REVENUE (NUMERIC)
       - COST (NUMERIC)
       - MARGIN (NUMERIC)
       - COMPETITOR_PRICE_DELTA (NUMERIC)

    5. DAILY_REVENUE (AGGREGATE TABLE):
       - DATE_KEY (DATE)
       - TOTAL_ORDERS (INTEGER)
       - TOTAL_ITEMS_SOLD (INTEGER)
       - TOTAL_REVENUE (NUMERIC)
       - TOTAL_MARGIN (NUMERIC)

    6. TOP_CATEGORIES (AGGREGATE TABLE):
       - CATEGORY (VARCHAR)
       - TOTAL_ORDERS (INTEGER)
       - TOTAL_QUANTITY_SOLD (INTEGER)
       - TOTAL_REVENUE (NUMERIC)
       - TOTAL_MARGIN (NUMERIC)
       - PROFIT_MARGIN_PCT (NUMERIC)

    7. COMPETITOR_PRICE_INDEX (AGGREGATE TABLE):
       - CATEGORY (VARCHAR)
       - OUR_AVG_PRICE (NUMERIC)
       - COMPETITOR_AVG_PRICE (NUMERIC)
       - PRICE_DIFFERENCE (NUMERIC)
       - COMPETITOR_PRICE_INDEX (NUMERIC)

    RULES FOR SQL GENERATION:
    1. Do NOT make assumptions. Perform aggregations (SUM, AVG, COUNT) where appropriate.
    2. Join tables using correct keys (e.g., FCT_SALES.CUSTOMER_KEY = DIM_CUSTOMER.CUSTOMER_KEY).
    3. Keep string comparison case-insensitive by using LOWER() or UPPER() (e.g. UPPER(segment) = 'PREMIUM').
    4. Only return SELECT statements. Never output INSERT, UPDATE, DELETE or DDL.
    5. Always cap results with LIMIT if requested or if querying list formats, but don't limit aggregates unless requested.
    """

    try:
        # Initialize Gemini Client
        client = genai.Client(api_key=api_key)
        
        # Call Gemini (using gemini-2.5-flash as it is extremely fast and perfect for code generation)
        response = client.models.generate_content(
            model='gemini-2.5-flash',
            contents=[
                schema_prompt,
                f"Question: {user_query}\nSQL Query:"
            ],
            config=types.GenerateContentConfig(
                temperature=0.0, # Determinstic query generation
            )
        )
        
        sql_query = response.text.strip()
        
        # Clean any accidental markdown format the LLM might have outputted
        sql_query = re.sub(r"^```sql\s*", "", sql_query, flags=re.IGNORECASE)
        sql_query = re.sub(r"\s*```$", "", sql_query, flags=re.IGNORECASE)
        sql_query = sql_query.strip("` \n;")

        # Validate generated code is a SELECT statement for safety
        if not sql_query.upper().startswith("SELECT"):
            raise ValueError(f"For safety reasons, only SELECT statements can be executed. LLM output: {sql_query}")

        # Connect to Snowflake and run the generated query
        conn = get_snowflake_conn()
        cur = conn.cursor()
        cur.execute(sql_query)
        
        # Fetch data and column headers
        results = cur.fetchall()
        columns = [desc[0] for desc in cur.description]
        
        # Parse result into JSON-friendly format
        rows = []
        for row in results:
            rows.append({columns[i]: (float(val) if isinstance(val, (int, float, type(None))) else str(val)) for i, val in enumerate(row)})

        return jsonify({
            "success": True,
            "query": sql_query,
            "columns": columns,
            "results": rows
        })

    except Exception as e:
        return jsonify({
            "success": False,
            "error": str(e),
            "query": sql_query if 'sql_query' in locals() else None
        }), 500
    finally:
        if 'conn' in locals() and conn:
            conn.close()

# ─────────────────────────────────────────
# RUN FLASK APP
# ─────────────────────────────────────────
if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True, use_reloader=False)

