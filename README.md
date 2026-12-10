# RetailDW Engine — Enterprise Retail Data Warehouse & AI Analytics

An end-to-end modern data engineering and analytics platform built with **Python**, **Snowflake**, **dbt**, **Flask**, **Chart.js**, and **Google Gemini GenAI**.

## Architecture
1. **Part 1 — Data Acquisition (`Part1 Data Acquisition/`):** Synthetic retail dataset generation (`generate_data.py`), competitor price scraping (`scrape_competitor.py`), Snowflake staging DDL (`staging_ddl.sql`), and batch loading (`load_to_snowflake.py`).
2. **Part 2 — dbt Transformation (`Part2 dbt Transformation/`):** Star-schema dimensional modeling (`dim_customer`, `dim_product`, `dim_date`, `fct_sales`), analytical marts (`daily_revenue`, `top_categories`, `competitor_price_index`), and automated dbt schema/relationship tests.
3. **Part 3 — Analytics Dashboard (`Part3 Dashboard/web_app/`):** Flask backend connected to Snowflake with interactive Chart.js visualizations and a Gemini-powered natural language SQL assistant.

## Environment Setup
Create a `.env` file inside `Part3 Dashboard/web_app/` (never commit `.env` to version control):
```env
SF_ACCOUNT=your_snowflake_account
SF_USER=your_snowflake_user
SF_PASSWORD=your_snowflake_password
SF_WAREHOUSE=your_warehouse
SF_DATABASE=your_database
SF_SCHEMA_ANALYTICS=your_schema
GEMINI_API_KEY=your_gemini_api_key
```

## Running Locally
```bash
pip install -r "Part3 Dashboard/web_app/requirements.txt"
python "Part3 Dashboard/web_app/app.py"
```
