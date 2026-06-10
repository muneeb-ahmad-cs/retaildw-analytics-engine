"""
=============================================================
  Part 1 — Web Scraping using BeautifulSoup
  Grand Assignment: Enterprise Retail Analytics Engine
  Scrapes: competitor_site.html → competitor_prices.csv
=============================================================
"""

# ── Install in Colab: !pip install beautifulsoup4 pandas requests
import pandas as pd
from bs4 import BeautifulSoup

# ─────────────────────────────────────────
# OPTION A: Scrape from local file (recommended)
# ─────────────────────────────────────────
print("Scraping competitor_site.html ...")

with open("competitor_site.html", "r", encoding="utf-8") as f:
    html_content = f.read()

# ─────────────────────────────────────────
# OPTION B: Scrape from a URL (uncomment if hosted)
# ─────────────────────────────────────────
# import requests
# response = requests.get("http://your-hosted-page.com/competitor_site.html")
# html_content = response.text

# ─────────────────────────────────────────
# PARSE WITH BEAUTIFULSOUP
# ─────────────────────────────────────────
soup = BeautifulSoup(html_content, "html.parser")

table = soup.find("table", {"id": "product-catalog"})
if not table:
    raise ValueError("Could not find #product-catalog table in the HTML!")

rows = table.find("tbody").find_all("tr")

scraped_data = []
for row in rows:
    cols = row.find_all("td")
    if len(cols) == 3:
        product_name     = cols[0].get_text(strip=True)
        category         = cols[1].get_text(strip=True)
        competitor_price = float(cols[2].get_text(strip=True))
        scraped_data.append({
            "product_name":      product_name,
            "category":          category,
            "competitor_price":  competitor_price,
        })

df_scraped = pd.DataFrame(scraped_data)
df_scraped.to_csv("competitor_prices.csv", index=False)

# ─────────────────────────────────────────
# SUMMARY
# ─────────────────────────────────────────
print(f"\n✅ Scraping complete! {len(df_scraped)} products extracted.")
print(f"\nSample data:")
print(df_scraped.head(10).to_string(index=False))

print("\n" + "="*50)
print("  SCRAPING SUMMARY BY CATEGORY")
print("="*50)
summary = df_scraped.groupby("category")["competitor_price"].agg(["count", "mean", "min", "max"])
summary.columns = ["count", "avg_price", "min_price", "max_price"]
summary["avg_price"] = summary["avg_price"].round(2)
print(summary.to_string())
print("="*50)
print("\nSaved → competitor_prices.csv")
