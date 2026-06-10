"""
=============================================================
  Part 1 — Synthetic Data Generation using Faker
  Grand Assignment: Enterprise Retail Analytics Engine
  Generates: Customers, Products, Orders, Order_Items
=============================================================
"""

# ── Install in Colab: !pip install faker pandas
import random
import pandas as pd
from faker import Faker
from datetime import datetime, timedelta

fake = Faker()
random.seed(42)
Faker.seed(42)

# ─────────────────────────────────────────
# CONFIGURATION
# ─────────────────────────────────────────
NUM_CUSTOMERS   = 10_000
NUM_PRODUCTS    = 500
NUM_ORDERS      = 50_000
NUM_ORDER_ITEMS = 150_000
DATE_START      = datetime(2024, 1, 1)
DATE_END        = datetime(2024, 12, 31)

CATEGORIES = [
    "Electronics", "Furniture", "Sports", "Clothing",
    "Kitchen", "Health", "Home Decor", "Stationery", "Toys", "Pet Supplies"
]

CATEGORY_PRICE_RANGES = {
    "Electronics":  (20,  500),
    "Furniture":    (50,  800),
    "Sports":       (10,  200),
    "Clothing":     (10,  150),
    "Kitchen":      (8,   200),
    "Health":       (5,   80),
    "Home Decor":   (10,  150),
    "Stationery":   (2,   50),
    "Toys":         (8,   120),
    "Pet Supplies": (5,   100),
}

def random_date(start, end):
    delta = end - start
    return start + timedelta(seconds=random.randint(0, int(delta.total_seconds())))


# ─────────────────────────────────────────
# 1. CUSTOMERS  (10,000 rows)
# ─────────────────────────────────────────
print("Generating customers...")
customers = []
for i in range(1, NUM_CUSTOMERS + 1):
    reg_date = random_date(datetime(2020, 1, 1), DATE_END)
    customers.append({
        "customer_id":   i,
        "first_name":    fake.first_name(),
        "last_name":     fake.last_name(),
        "email":         fake.unique.email(),
        "phone":         fake.phone_number()[:20],
        "gender":        random.choice(["Male", "Female", "Other"]),
        "date_of_birth": fake.date_of_birth(minimum_age=18, maximum_age=70).strftime("%Y-%m-%d"),
        "city":          fake.city(),
        "state":         fake.state(),
        "country":       fake.country()[:50],
        "zip_code":      fake.zipcode()[:10],
        "registered_at": reg_date.strftime("%Y-%m-%d %H:%M:%S"),
        "segment":       random.choice(["Premium", "Standard", "Budget"]),
    })

df_customers = pd.DataFrame(customers)
df_customers.to_csv("customers.csv", index=False)
print(f"  ✅ customers.csv — {len(df_customers):,} rows")


# ─────────────────────────────────────────
# 2. PRODUCTS  (500 rows)
# ─────────────────────────────────────────
print("Generating products...")
products = []
for i in range(1, NUM_PRODUCTS + 1):
    category = random.choice(CATEGORIES)
    low, high = CATEGORY_PRICE_RANGES[category]
    retail_price = round(random.uniform(low, high), 2)
    base_cost    = round(retail_price * random.uniform(0.35, 0.70), 2)
    products.append({
        "product_id":    i,
        "product_name":  fake.catch_phrase()[:100],
        "category":      category,
        "sub_category":  fake.word().capitalize(),
        "brand":         fake.company()[:50],
        "retail_price":  retail_price,
        "base_cost":     base_cost,
        "weight_kg":     round(random.uniform(0.1, 20.0), 2),
        "is_active":     random.choice([True, True, True, False]),  # 75% active
        "created_at":    random_date(datetime(2019, 1, 1), DATE_START).strftime("%Y-%m-%d"),
    })

df_products = pd.DataFrame(products)
df_products.to_csv("products.csv", index=False)
print(f"  ✅ products.csv — {len(df_products):,} rows")


# ─────────────────────────────────────────
# 3. ORDERS  (50,000 rows)
# ─────────────────────────────────────────
print("Generating orders...")
customer_ids = df_customers["customer_id"].tolist()
STATUSES     = ["completed", "completed", "completed", "shipped", "processing", "cancelled", "refunded"]
CHANNELS     = ["web", "mobile", "in-store", "partner"]
PAYMENT_METHODS = ["credit_card", "debit_card", "paypal", "crypto", "cash_on_delivery"]

orders = []
for i in range(1, NUM_ORDERS + 1):
    order_date = random_date(DATE_START, DATE_END)
    orders.append({
        "order_id":        i,
        "customer_id":     random.choice(customer_ids),
        "order_date":      order_date.strftime("%Y-%m-%d %H:%M:%S"),
        "status":          random.choice(STATUSES),
        "channel":         random.choice(CHANNELS),
        "payment_method":  random.choice(PAYMENT_METHODS),
        "shipping_city":   fake.city(),
        "shipping_state":  fake.state(),
        "shipping_country": "US",
        "discount_pct":    round(random.choice([0, 0, 0, 5, 10, 15, 20]), 2),
    })

df_orders = pd.DataFrame(orders)
df_orders.to_csv("orders.csv", index=False)
print(f"  ✅ orders.csv — {len(df_orders):,} rows")


# ─────────────────────────────────────────
# 4. ORDER_ITEMS  (150,000 rows)
# ─────────────────────────────────────────
print("Generating order items...")
product_ids   = df_products["product_id"].tolist()
product_prices = dict(zip(df_products["product_id"], df_products["retail_price"]))
product_costs  = dict(zip(df_products["product_id"], df_products["base_cost"]))
order_ids      = df_orders["order_id"].tolist()

# Distribute 150K items across 50K orders (avg 3 items/order)
order_item_pool = []
for oid in order_ids:
    n_items = random.randint(1, 6)
    for _ in range(n_items):
        order_item_pool.append(oid)
order_item_pool = order_item_pool[:NUM_ORDER_ITEMS]
random.shuffle(order_item_pool)

order_items = []
item_id = 1
for oid in order_item_pool:
    pid      = random.choice(product_ids)
    qty      = random.randint(1, 5)
    unit_price = product_prices[pid]
    unit_cost  = product_costs[pid]
    order_items.append({
        "order_item_id": item_id,
        "order_id":      oid,
        "product_id":    pid,
        "quantity":      qty,
        "unit_price":    unit_price,
        "unit_cost":     unit_cost,
        "line_revenue":  round(qty * unit_price, 2),
        "line_cost":     round(qty * unit_cost, 2),
        "line_margin":   round(qty * (unit_price - unit_cost), 2),
    })
    item_id += 1

df_order_items = pd.DataFrame(order_items)
df_order_items.to_csv("order_items.csv", index=False)
print(f"  ✅ order_items.csv — {len(df_order_items):,} rows")


# ─────────────────────────────────────────
# SUMMARY
# ─────────────────────────────────────────
print("\n" + "="*50)
print("  DATA GENERATION COMPLETE")
print("="*50)
print(f"  customers.csv   → {len(df_customers):>7,} rows")
print(f"  products.csv    → {len(df_products):>7,} rows")
print(f"  orders.csv      → {len(df_orders):>7,} rows")
print(f"  order_items.csv → {len(df_order_items):>7,} rows")
print("="*50)
