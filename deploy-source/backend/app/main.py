from datetime import datetime, timedelta
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func
from sqlalchemy.orm import Session

from .auth import create_access_token, get_current_user, hash_password, verify_password
from .database import Base, engine, get_db
from .models import (
    CreditTransaction, Customer, Expense, MonthlyTarget, Product, Recommendation,
    Review, Sale, SaleItem, Shop, Supplier, SupplierOrder, TrainingSession, User,
)
from .schemas import (
    CreditCreate, CustomerCreate, ExpenseCreate, LoginRequest, ProductCreate,
    ProductUpdate, ReorderCreate, RegisterRequest, ReviewCreate, SaleCreate,
    SupplierCreate, TargetCreate, TokenResponse, TrainingCreate,
)

app = FastAPI(title="Smart Rural Shop API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def startup():
    Base.metadata.create_all(bind=engine)
    seed_demo_data()


def seed_demo_data():
    db = next(get_db())
    try:
        if db.query(User).first():
            return
        shop = Shop(
            name="Green Valley Store",
            owner_name="Ramesh",
            business_type="Kirana / Grocery shop",
            location="Main Road",
            village="Green Valley",
            language="English",
            phone="9876543210",
            accepts_credit=True,
            offers_delivery=True,
            online_marketing=True,
        )
        db.add(shop)
        db.flush()
        demo_users = [
            ("Ramesh", "shopkeeper@demo.com", "shopkeeper"),
            ("Anita", "customer@demo.com", "customer"),
            ("Suresh", "supplier@demo.com", "supplier"),
            ("Vijay", "delivery@demo.com", "delivery"),
            ("Admin", "admin@demo.com", "admin"),
        ]
        for name, email, role in demo_users:
            db.add(User(name=name, email=email, password_hash=hash_password("demo123"), role=role, shop_id=shop.id))
        products = [
            ("Rice 5kg", "Staples", 300, 390, 22, 8, 45),
            ("Sunflower Oil 1L", "Staples", 120, 155, 7, 10, 35),
            ("Milk Packet", "Dairy", 22, 30, 15, 12, 1),
            ("Sugar 1kg", "Staples", 42, 55, 4, 10, 60),
            ("Wheat Flour 5kg", "Staples", 215, 275, 14, 8, 50),
            ("Soap", "Personal Care", 28, 45, 35, 10, 120),
        ]
        for i, (name, category, purchase, selling, qty, minimum, expiry_days) in enumerate(products):
            db.add(Product(
                shop_id=shop.id, name=name, category=category, purchase_price=purchase,
                selling_price=selling, quantity=qty, minimum_quantity=minimum,
                supplier_name="Rural Wholesale Hub", expiry_date=datetime.utcnow() + timedelta(days=expiry_days),
                batch_number=f"BATCH-{i + 1:03}",
            ))
        customers = [
            Customer(shop_id=shop.id, name="Ravi Kumar", phone="9000000001", due_date=datetime.utcnow() + timedelta(days=8)),
            Customer(shop_id=shop.id, name="Lakshmi", phone="9000000002", due_date=datetime.utcnow() + timedelta(days=12)),
        ]
        db.add_all(customers)
        db.flush()
        db.add_all([
            CreditTransaction(customer_id=customers[0].id, kind="purchase", amount=3000, note="January purchases"),
            CreditTransaction(customer_id=customers[0].id, kind="payment", amount=1500, note="Partial payment"),
            CreditTransaction(customer_id=customers[1].id, kind="purchase", amount=1200, note="Monthly purchases"),
        ])
        db.add_all([
            Supplier(shop_id=shop.id, name="Rural Wholesale Hub", phone="9888888888", location="District Market", rating=4.8),
            Supplier(shop_id=shop.id, name="Fresh Foods Supplier", phone="9777777777", location="Town Market", rating=4.5),
        ])
        db.add_all([
            Expense(shop_id=shop.id, category="Rent", amount=5000, note="Monthly shop rent"),
            Expense(shop_id=shop.id, category="Electricity", amount=1200, note="Power bill"),
            Expense(shop_id=shop.id, category="Transportation", amount=900, note="Delivery transport"),
        ])
        db.add(MonthlyTarget(
            shop_id=shop.id, month=datetime.utcnow().strftime("%Y-%m"),
            sales_target=100000, profit_target=20000, expense_budget=15000, customer_target=250,
        ))
        db.add_all([
            Recommendation(shop_id=shop.id, product_name="Cold Drinks", quantity=48,
                           reason="Summer demand in this locality", expected_demand="High",
                           estimated_investment=1800, suggested_date=datetime.utcnow().date()),
            Recommendation(shop_id=shop.id, product_name="Mosquito Repellent", quantity=24,
                           reason="Rainy-season seasonal rule", expected_demand="Medium",
                           estimated_investment=960, suggested_date=datetime.utcnow().date()),
        ])
        db.add(Review(shop_id=shop.id, customer_name="Lakshmi", rating=5, comment="Very helpful and quick service"))
        db.commit()
    finally:
        db.close()


def require_shop(user: User = Depends(get_current_user)) -> User:
    if user.role not in {"shopkeeper", "admin"}:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Shopkeeper access required")
    return user


@app.post("/auth/register", response_model=TokenResponse)
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == data.email.lower()).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    shop = Shop(
        name=data.shop_name, owner_name=data.name, business_type=data.business_type,
        location=data.location, village=data.village, language=data.language,
        accepts_credit=True, offers_delivery=False, online_marketing=False,
    )
    db.add(shop)
    db.flush()
    user = User(name=data.name, email=data.email.lower(), password_hash=hash_password(data.password),
                role="shopkeeper", shop_id=shop.id)
    db.add(user)
    db.commit()
    db.refresh(user)
    return TokenResponse(access_token=create_access_token(user.id), role=user.role, name=user.name)


@app.post("/auth/login", response_model=TokenResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    return TokenResponse(access_token=create_access_token(user.id), role=user.role, name=user.name)


@app.get("/auth/me")
def me(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    shop = db.get(Shop, user.shop_id)
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role,
            "shop": {"id": shop.id, "name": shop.name, "business_type": shop.business_type,
                     "village": shop.village, "language": shop.language} if shop else None}


@app.get("/dashboard")
def dashboard(user: User = Depends(require_shop), db: Session = Depends(get_db)):
    products = db.query(Product).filter(Product.shop_id == user.shop_id).all()
    sales = db.query(Sale).filter(Sale.shop_id == user.shop_id).all()
    expenses = db.query(Expense).filter(Expense.shop_id == user.shop_id).all()
    customers = db.query(Customer).filter(Customer.shop_id == user.shop_id).all()
    suppliers = db.query(Supplier).filter(Supplier.shop_id == user.shop_id).all()
    now = datetime.utcnow()
    cash_sales = sum(s.total for s in sales if s.payment_method.lower() != "credit")
    gross_profit = sum(
        item.quantity * (item.unit_price - item.purchase_price)
        for sale in sales for item in sale.items
        if sale.payment_method.lower() != "credit"
    )
    total_expenses = sum(e.amount for e in expenses)
    credit_balance = sum(
        t.amount if t.kind == "purchase" else -t.amount
        for c in customers for t in c.transactions
    )
    expiring = sum(1 for p in products if p.expiry_date and 0 <= (p.expiry_date - now).days <= 7)
    low_stock = sum(1 for p in products if p.quantity <= p.minimum_quantity)
    return {
        "total_products": len(products),
        "inventory_value": round(sum(p.quantity * p.purchase_price for p in products), 2),
        "available_stock": round(sum(p.quantity for p in products), 2),
        "low_stock": low_stock,
        "expiring": expiring,
        "total_customers": len(customers),
        "total_suppliers": len(suppliers),
        "total_sales": round(cash_sales, 2),
        "total_expenses": round(total_expenses, 2),
        "total_profit": round(gross_profit - total_expenses, 2),
        "pending_credit": round(max(credit_balance, 0), 2),
        "monthly_target": 100000,
        "actual_sales": round(cash_sales, 2),
    }


@app.get("/products")
def products(user: User = Depends(require_shop), db: Session = Depends(get_db)):
    return db.query(Product).filter(Product.shop_id == user.shop_id).order_by(Product.name).all()


@app.post("/products", status_code=201)
def create_product(data: ProductCreate, user: User = Depends(require_shop), db: Session = Depends(get_db)):
    product = Product(**data.model_dump(), shop_id=user.shop_id)
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@app.put("/products/{product_id}")
def update_product(product_id: int, data: ProductUpdate, user: User = Depends(require_shop),
                  db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id, Product.shop_id == user.shop_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    for key, value in data.model_dump().items():
        setattr(product, key, value)
    db.commit()
    db.refresh(product)
    return product


@app.delete("/products/{product_id}", status_code=204)
def delete_product(product_id: int, user: User = Depends(require_shop), db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == product_id, Product.shop_id == user.shop_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    db.delete(product)
    db.commit()


@app.get("/sales")
def sales(user: User = Depends(require_shop), db: Session = Depends(get_db)):
    rows = db.query(Sale).filter(Sale.shop_id == user.shop_id).order_by(Sale.created_at.desc()).all()
    return [{"id": r.id, "total": r.total, "payment_method": r.payment_method,
             "created_at": r.created_at.isoformat(),
             "items": [{"product_id": i.product_id, "quantity": i.quantity, "unit_price": i.unit_price}
                       for i in r.items]} for r in rows]


@app.post("/sales", status_code=201)
def create_sale(data: SaleCreate, user: User = Depends(require_shop), db: Session = Depends(get_db)):
    if not data.items:
        raise HTTPException(status_code=400, detail="At least one item is required")
    total = 0
    item_rows = []
    for item in data.items:
        product = db.query(Product).filter(Product.id == item.product_id,
                                           Product.shop_id == user.shop_id).with_for_update().first()
        if not product:
            raise HTTPException(status_code=404, detail=f"Product {item.product_id} not found")
        if product.quantity < item.quantity:
            raise HTTPException(status_code=400, detail=f"Insufficient stock for {product.name}")
        product.quantity -= item.quantity
        total += item.quantity * product.selling_price
        item_rows.append((product, item.quantity))
    sale = Sale(shop_id=user.shop_id, customer_id=data.customer_id, total=total,
                payment_method=data.payment_method)
    db.add(sale)
    db.flush()
    for product, quantity in item_rows:
        db.add(SaleItem(sale_id=sale.id, product_id=product.id, quantity=quantity,
                        unit_price=product.selling_price, purchase_price=product.purchase_price))
    if data.payment_method.lower() == "credit" and data.customer_id:
        db.add(CreditTransaction(customer_id=data.customer_id, kind="purchase",
                                 amount=total, note=f"Sale #{sale.id}"))
    db.commit()
    db.refresh(sale)
    return {"id": sale.id, "total": sale.total, "payment_method": sale.payment_method}


@app.get("/customers")
def customers(user: User = Depends(require_shop), db: Session = Depends(get_db)):
    rows = db.query(Customer).filter(Customer.shop_id == user.shop_id).all()
    result = []
    for customer in rows:
        balance = sum(t.amount if t.kind == "purchase" else -t.amount for t in customer.transactions)
        result.append({"id": customer.id, "name": customer.name, "phone": customer.phone,
                       "due_date": customer.due_date.isoformat() if customer.due_date else None,
                       "balance": round(balance, 2)})
    return result


@app.post("/customers", status_code=201)
def create_customer(data: CustomerCreate, user: User = Depends(require_shop), db: Session = Depends(get_db)):
    customer = Customer(**data.model_dump(), shop_id=user.shop_id)
    db.add(customer)
    db.commit()
    db.refresh(customer)
    return {"id": customer.id, "name": customer.name, "phone": customer.phone, "balance": 0}


@app.get("/customers/{customer_id}/transactions")
def credit_transactions(customer_id: int, user: User = Depends(require_shop), db: Session = Depends(get_db)):
    customer = db.query(Customer).filter(Customer.id == customer_id,
                                         Customer.shop_id == user.shop_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    return [{"id": t.id, "kind": t.kind, "amount": t.amount, "note": t.note,
             "created_at": t.created_at.isoformat()} for t in customer.transactions]


@app.post("/customers/{customer_id}/transactions", status_code=201)
def create_credit(customer_id: int, data: CreditCreate, user: User = Depends(require_shop),
                  db: Session = Depends(get_db)):
    customer = db.query(Customer).filter(Customer.id == customer_id,
                                         Customer.shop_id == user.shop_id).first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    if data.kind not in {"purchase", "payment"}:
        raise HTTPException(status_code=400, detail="Kind must be purchase or payment")
    transaction = CreditTransaction(customer_id=customer_id, **data.model_dump())
    db.add(transaction)
    db.commit()
    db.refresh(transaction)
    return {"id": transaction.id, "kind": transaction.kind, "amount": transaction.amount}


@app.get("/expenses")
def expenses(user: User = Depends(require_shop), db: Session = Depends(get_db)):
    rows = db.query(Expense).filter(Expense.shop_id == user.shop_id).order_by(Expense.created_at.desc()).all()
    return [{"id": r.id, "category": r.category, "amount": r.amount, "note": r.note,
             "created_at": r.created_at.isoformat()} for r in rows]


@app.post("/expenses", status_code=201)
def create_expense(data: ExpenseCreate, user: User = Depends(require_shop), db: Session = Depends(get_db)):
    expense = Expense(**data.model_dump(), shop_id=user.shop_id)
    db.add(expense)
    db.commit()
    db.refresh(expense)
    return {"id": expense.id, "category": expense.category, "amount": expense.amount}


@app.get("/suppliers")
def suppliers(user: User = Depends(require_shop), db: Session = Depends(get_db)):
    return db.query(Supplier).filter(Supplier.shop_id == user.shop_id).all()


@app.post("/suppliers", status_code=201)
def create_supplier(data: SupplierCreate, user: User = Depends(require_shop), db: Session = Depends(get_db)):
    supplier = Supplier(**data.model_dump(), shop_id=user.shop_id)
    db.add(supplier)
    db.commit()
    db.refresh(supplier)
    return supplier


@app.get("/supplier-orders")
def supplier_orders(user: User = Depends(require_shop), db: Session = Depends(get_db)):
    return db.query(SupplierOrder).filter(SupplierOrder.shop_id == user.shop_id).order_by(
        SupplierOrder.created_at.desc()).all()


@app.post("/supplier-orders", status_code=201)
def reorder(data: ReorderCreate, user: User = Depends(require_shop), db: Session = Depends(get_db)):
    product = db.query(Product).filter(Product.id == data.product_id,
                                       Product.shop_id == user.shop_id).first()
    supplier = db.query(Supplier).filter(Supplier.id == data.supplier_id,
                                         Supplier.shop_id == user.shop_id).first()
    if not product or not supplier:
        raise HTTPException(status_code=404, detail="Product or supplier not found")
    order = SupplierOrder(**data.model_dump(), shop_id=user.shop_id)
    db.add(order)
    db.commit()
    db.refresh(order)
    return order


@app.get("/recommendations")
def recommendations(user: User = Depends(require_shop), db: Session = Depends(get_db)):
    return db.query(Recommendation).filter(Recommendation.shop_id == user.shop_id).all()


@app.get("/targets")
def targets(user: User = Depends(require_shop), db: Session = Depends(get_db)):
    rows = db.query(MonthlyTarget).filter(MonthlyTarget.shop_id == user.shop_id).all()
    actual_sales = db.query(func.sum(Sale.total)).filter(
        Sale.shop_id == user.shop_id, Sale.payment_method != "Credit").scalar() or 0
    return [{"id": r.id, "month": r.month, "sales_target": r.sales_target,
             "profit_target": r.profit_target, "expense_budget": r.expense_budget,
             "customer_target": r.customer_target, "actual_sales": round(actual_sales, 2),
             "achievement": round(actual_sales / r.sales_target * 100, 1) if r.sales_target else 0}
            for r in rows]


@app.post("/targets", status_code=201)
def create_target(data: TargetCreate, user: User = Depends(require_shop), db: Session = Depends(get_db)):
    existing = db.query(MonthlyTarget).filter(MonthlyTarget.shop_id == user.shop_id,
                                              MonthlyTarget.month == data.month).first()
    if existing:
        for key, value in data.model_dump().items():
            setattr(existing, key, value)
        db.commit()
        db.refresh(existing)
        return existing
    target = MonthlyTarget(**data.model_dump(), shop_id=user.shop_id)
    db.add(target)
    db.commit()
    db.refresh(target)
    return target


@app.get("/reviews")
def reviews(user: User = Depends(require_shop), db: Session = Depends(get_db)):
    rows = db.query(Review).filter(Review.shop_id == user.shop_id).order_by(Review.created_at.desc()).all()
    return [{"id": r.id, "customer_name": r.customer_name, "rating": r.rating,
             "comment": r.comment, "response": r.response,
             "created_at": r.created_at.isoformat()} for r in rows]


@app.post("/reviews", status_code=201)
def create_review(data: ReviewCreate, user: User = Depends(require_shop), db: Session = Depends(get_db)):
    review = Review(**data.model_dump(), shop_id=user.shop_id)
    db.add(review)
    db.commit()
    db.refresh(review)
    return {"id": review.id, "customer_name": review.customer_name, "rating": review.rating}


@app.get("/training")
def training(user: User = Depends(require_shop), db: Session = Depends(get_db)):
    rows = db.query(TrainingSession).filter(TrainingSession.shop_id == user.shop_id).all()
    return [{"id": r.id, "topic": r.topic, "language": r.language, "status": r.status}
            for r in rows]


@app.post("/training", status_code=201)
def create_training(data: TrainingCreate, user: User = Depends(require_shop), db: Session = Depends(get_db)):
    session = TrainingSession(**data.model_dump(), shop_id=user.shop_id)
    db.add(session)
    db.commit()
    db.refresh(session)
    return {"id": session.id, "topic": session.topic, "status": session.status}