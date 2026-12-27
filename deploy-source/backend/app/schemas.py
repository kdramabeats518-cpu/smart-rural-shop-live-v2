from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class LoginRequest(BaseModel):
    email: str
    password: str


class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    shop_name: str
    business_type: str
    location: str
    village: str
    language: str = "English"


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    name: str


class ProductCreate(BaseModel):
    name: str
    category: str
    purchase_price: float = Field(ge=0)
    selling_price: float = Field(ge=0)
    quantity: float = Field(ge=0)
    minimum_quantity: float = Field(default=5, ge=0)
    supplier_name: str | None = None
    expiry_date: datetime | None = None
    batch_number: str | None = None


class ProductUpdate(ProductCreate):
    pass


class SaleItemInput(BaseModel):
    product_id: int
    quantity: float = Field(gt=0)


class SaleCreate(BaseModel):
    items: list[SaleItemInput]
    payment_method: str = "Cash"
    customer_id: int | None = None


class CustomerCreate(BaseModel):
    name: str
    phone: str
    due_date: datetime | None = None


class CreditCreate(BaseModel):
    kind: str
    amount: float = Field(gt=0)
    note: str | None = None


class ExpenseCreate(BaseModel):
    category: str
    amount: float = Field(gt=0)
    note: str | None = None


class SupplierCreate(BaseModel):
    name: str
    phone: str
    location: str | None = None
    rating: float = Field(default=4.0, ge=0, le=5)


class ReorderCreate(BaseModel):
    supplier_id: int
    product_id: int
    quantity: float = Field(gt=0)


class TargetCreate(BaseModel):
    month: str
    sales_target: float = Field(ge=0)
    profit_target: float = Field(ge=0)
    expense_budget: float = Field(ge=0)
    customer_target: int = Field(default=0, ge=0)


class ReviewCreate(BaseModel):
    customer_name: str
    rating: int = Field(ge=1, le=5)
    comment: str


class TrainingCreate(BaseModel):
    topic: str
    language: str = "English"
