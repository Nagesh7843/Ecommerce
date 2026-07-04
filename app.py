import os
import json
from datetime import datetime, timezone
from flask import Flask, request, jsonify, render_template, session, send_from_directory

app = Flask(__name__, template_folder='templates', static_folder='static')
app.secret_key = 'ecommerce_secret_key_2026_safe_and_secure'

DB_FILE = os.path.join(os.path.dirname(__file__), 'database.json')

def load_db():
    if not os.path.exists(DB_FILE):
        # Fallback if DB doesn't exist
        return {"accounts": [], "products": [], "orders": []}
    with open(DB_FILE, 'r', encoding='utf-8') as f:
        return json.load(f)

def save_db(data):
    with open(DB_FILE, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2)

# Helper to check if current logged-in user is admin
def is_admin():
    return session.get('role') == 'admin'

@app.route('/')
def index():
    return render_template('index.html')

# Authentication API
@app.route('/api/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    username = data.get('username')
    password = data.get('password')

    db = load_db()
    accounts = db.get('accounts', [])

    for account in accounts:
        if account['username'] == username and account['password'] == password:
            session['username'] = account['username']
            session['name'] = account['name']
            session['role'] = account['role']
            return jsonify({
                "success": True,
                "user": {
                    "username": account['username'],
                    "name": account['name'],
                    "role": account['role']
                }
            })

    return jsonify({"success": False, "message": "Invalid username or password."}), 401

@app.route('/api/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify({"success": True, "message": "Logged out successfully."})

@app.route('/api/user', methods=['GET'])
def get_current_user():
    if 'username' in session:
        return jsonify({
            "logged_in": True,
            "user": {
                "username": session['username'],
                "name": session['name'],
                "role": session['role']
            }
        })
    return jsonify({"logged_in": False})

# Product APIs
@app.route('/api/products', methods=['GET'])
def get_products():
    db = load_db()
    return jsonify(db.get('products', []))

@app.route('/api/products', methods=['POST'])
def add_product():
    if not is_admin():
        return jsonify({"success": False, "message": "Unauthorized. Admin privileges required."}), 403

    data = request.get_json() or {}
    name = data.get('name')
    sku = data.get('sku')
    category = data.get('category')
    price = data.get('price')
    stock = data.get('stock')
    description = data.get('description')
    image_url = data.get('image_url')

    if not all([name, sku, category, price is not None, stock is not None]):
        return jsonify({"success": False, "message": "Missing required fields."}), 400

    db = load_db()
    products = db.get('products', [])

    # Check duplicate SKU
    if any(p['sku'] == sku for p in products):
        return jsonify({"success": False, "message": f"Product with SKU '{sku}' already exists."}), 400

    # Auto-generate ID
    new_id = f"{category.lower().replace(' ', '-')}-{len(products) + 1}"

    new_product = {
        "id": new_id,
        "sku": sku,
        "name": name,
        "category": category,
        "price": float(price),
        "stock": int(stock),
        "description": description or "",
        "image_url": image_url or "https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=600&q=80"
    }

    products.append(new_product)
    db['products'] = products
    save_db(db)

    return jsonify({"success": True, "product": new_product})

@app.route('/api/products/<product_id>', methods=['PUT'])
def update_product(product_id):
    if not is_admin():
        return jsonify({"success": False, "message": "Unauthorized. Admin privileges required."}), 403

    data = request.get_json() or {}
    db = load_db()
    products = db.get('products', [])

    product_idx = -1
    for idx, p in enumerate(products):
        if p['id'] == product_id:
            product_idx = idx
            break

    if product_idx == -1:
        return jsonify({"success": False, "message": "Product not found."}), 404

    product = products[product_idx]
    if 'name' in data: product['name'] = data['name']
    if 'sku' in data: product['sku'] = data['sku']
    if 'category' in data: product['category'] = data['category']
    if 'price' in data: product['price'] = float(data['price'])
    if 'stock' in data: product['stock'] = int(data['stock'])
    if 'description' in data: product['description'] = data['description']
    if 'image_url' in data: product['image_url'] = data['image_url']

    products[product_idx] = product
    db['products'] = products
    save_db(db)

    return jsonify({"success": True, "product": product})

@app.route('/api/products/<product_id>', methods=['DELETE'])
def delete_product(product_id):
    if not is_admin():
        return jsonify({"success": False, "message": "Unauthorized. Admin privileges required."}), 403

    db = load_db()
    products = db.get('products', [])
    new_products = [p for p in products if p['id'] != product_id]

    if len(products) == len(new_products):
        return jsonify({"success": False, "message": "Product not found."}), 404

    db['products'] = new_products
    save_db(db)
    return jsonify({"success": True, "message": "Product deleted successfully."})

# Checkout & Billing API
@app.route('/api/checkout', methods=['POST'])
def checkout():
    data = request.get_json() or {}
    customer_name = data.get('customer_name') or session.get('name') or "Guest Customer"
    cart_items = data.get('items') or []

    if not cart_items:
        return jsonify({"success": False, "message": "Shopping cart is empty."}), 400

    db = load_db()
    products = db.get('products', [])
    orders = db.get('orders', [])

    # Validate inventory availability
    products_map = {p['id']: p for p in products}
    purchased_items = []
    subtotal = 0.0

    for item in cart_items:
        pid = item.get('product_id')
        qty = int(item.get('quantity', 0))

        if pid not in products_map:
            return jsonify({"success": False, "message": f"Product ID '{pid}' does not exist."}), 404

        p = products_map[pid]
        if p['stock'] < qty:
            return jsonify({"success": False, "message": f"Insufficient stock for '{p['name']}'. Only {p['stock']} available."}), 400

        item_subtotal = p['price'] * qty
        subtotal += item_subtotal

        purchased_items.append({
            "product_id": pid,
            "name": p['name'],
            "quantity": qty,
            "price": p['price']
        })

    # Decrement Stock
    for item in cart_items:
        pid = item.get('product_id')
        qty = int(item.get('quantity', 0))
        products_map[pid]['stock'] -= qty

    # Calculate Billing
    tax_rate = 0.08  # 8% Tax
    tax = round(subtotal * tax_rate, 2)
    shipping = 0.0 if subtotal >= 100.0 else 9.99  # Free shipping over $100
    total = round(subtotal + tax + shipping, 2)

    # Create Order record
    order_id = f"ORD-{1000 + len(orders) + 1}"
    new_order = {
        "id": order_id,
        "customer_name": customer_name,
        "date": datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z'),
        "items": purchased_items,
        "subtotal": round(subtotal, 2),
        "tax": tax,
        "shipping": shipping,
        "total": total
    }

    orders.append(new_order)
    db['orders'] = orders
    db['products'] = list(products_map.values())
    save_db(db)

    return jsonify({
        "success": True,
        "order": new_order
    })

# Analytics API (Sales Analytics & Revenue Charts)
@app.route('/api/analytics', methods=['GET'])
def get_analytics():
    if not is_admin():
        return jsonify({"success": False, "message": "Unauthorized. Admin privileges required."}), 403

    db = load_db()
    orders = db.get('orders', [])
    products = db.get('products', [])

    # KPI 1: Total Revenue
    total_revenue = sum(o.get('total', 0) for o in orders)
    
    # KPI 2: Total Orders
    total_orders = len(orders)
    
    # KPI 3: Average Order Value
    avg_order_value = total_revenue / total_orders if total_orders > 0 else 0.0

    # KPI 4: Low Stock Alert Items
    low_stock_count = sum(1 for p in products if p.get('stock', 0) < 10)

    # Chart 1: Monthly Sales Trend (Revenue per month)
    monthly_sales = {}
    for o in orders:
        date_str = o.get('date', '')
        try:
            dt = datetime.strptime(date_str[:10], '%Y-%m-%d')
            month_key = dt.strftime('%b %Y')  # e.g., 'Feb 2026'
            month_sort = dt.strftime('%Y-%m') # for sorting keys
        except Exception:
            continue
        
        if month_key not in monthly_sales:
            monthly_sales[month_key] = {"revenue": 0.0, "orders": 0, "sort": month_sort}
        
        monthly_sales[month_key]["revenue"] += o.get('total', 0)
        monthly_sales[month_key]["orders"] += 1

    sorted_months = sorted(monthly_sales.items(), key=lambda x: x[1]['sort'])
    months_labels = [m[0] for m in sorted_months]
    months_revenue = [round(m[1]['revenue'], 2) for m in sorted_months]
    months_orders = [m[1]['orders'] for m in sorted_months]

    # Chart 2: Category Sales Breakdown
    category_sales = {}
    for o in orders:
        for item in o.get('items', []):
            # Resolve product category
            prod_id = item.get('product_id')
            prod = next((p for p in products if p['id'] == prod_id), None)
            category = prod['category'] if prod else "Other"
            
            revenue = item['price'] * item['quantity']
            category_sales[category] = category_sales.get(category, 0.0) + revenue

    category_labels = list(category_sales.keys())
    category_data = [round(v, 2) for v in category_sales.values()]

    # Chart 3: Top Selling Products
    product_sales = {}
    for o in orders:
        for item in o.get('items', []):
            pid = item.get('product_id')
            pname = item.get('name', pid)
            qty = item.get('quantity', 0)
            revenue = item['price'] * qty
            
            if pid not in product_sales:
                product_sales[pid] = {"name": pname, "quantity": 0, "revenue": 0.0}
            product_sales[pid]["quantity"] += qty
            product_sales[pid]["revenue"] += revenue

    sorted_products = sorted(product_sales.items(), key=lambda x: x[1]['quantity'], reverse=True)[:5]
    top_prod_names = [p[1]['name'] for p in sorted_products]
    top_prod_quantities = [p[1]['quantity'] for p in sorted_products]
    top_prod_revenues = [round(p[1]['revenue'], 2) for p in sorted_products]

    return jsonify({
        "kpis": {
            "total_revenue": round(total_revenue, 2),
            "total_orders": total_orders,
            "avg_order_value": round(avg_order_value, 2),
            "low_stock_count": low_stock_count
        },
        "charts": {
            "sales_trend": {
                "labels": months_labels,
                "revenue": months_revenue,
                "orders": months_orders
            },
            "category_sales": {
                "labels": category_labels,
                "data": category_data
            },
            "top_products": {
                "labels": top_prod_names,
                "quantities": top_prod_quantities,
                "revenues": top_prod_revenues
            }
        }
    })

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
