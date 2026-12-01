from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime, timedelta, timezone
from jose import JWTError, jwt
from passlib.context import CryptContext

# FASTAPI
app = FastAPI(
    title="FastAPI Stock Barang + JWT",
    version="1.0.0"
)

# CORS (Mengizinkan akses dari Front-End port 3000)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# JWT CONFIGURATION
SECRET_KEY = "rahasia_stock_barang_kelompok_is_2026"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

# PASSWORD HASH
pwd_context = CryptContext(
    schemes=["bcrypt"],
    deprecated="auto"
)

# HTTP BEARER
security = HTTPBearer()

# MODEL DATA STOCK BARANG
# MODEL DATA STOCK BARANG DENGAN VALIDASI
class Barang(BaseModel):
    kode_barang: str = Field(..., min_length=1, description="Kode unik barang")
    nama_barang: str = Field(..., min_length=1, description="Nama barang")
    kategori: str = Field(..., min_length=1, description="Kategori barang")
    stok: int = Field(..., ge=0, description="Jumlah stok tidak boleh kurang dari 0")
    harga: float = Field(..., ge=0, description="Harga barang tidak boleh negatif")
    deskripsi: Optional[str] = "-"

# MODEL LOGIN
class LoginRequest(BaseModel):
    username: str
    password: str

# SIMULASI DATABASE USER (Username: admin | Password: agung123)
users_db = {
    "admin": {
        "username": "admin",
        "hashed_password": "$2b$12$CIbJ.ODZfx3Q/iimd6jhaOZWTrlcRjfR2ZHGe2GaW1Jkksl2BhOXq",
        "role": "admin",
    }
}

# SIMULASI DATABASE STOCK BARANG (Dengan 1 data awal agar tabel tidak kosong saat dites)
items_db = {
    1: {
        "kode_barang": "BRG-001",
        "nama_barang": "Laptop Lenovo ThinkPad",
        "kategori": "Elektronik",
        "stok": 15,
        "harga": 12500000.0,
        "deskripsi": "Unit inventaris gudang utama"
    }
}

# VERIFY PASSWORD
def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return pwd_context.verify(plain_password, hashed_password)
    except Exception:
        return False

# CREATE JWT TOKEN
def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

# GET CURRENT USER
def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Token tidak valid atau telah kedaluwarsa.",
        headers={"WWW-Authenticate": "Bearer"},
    )
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        role = payload.get("role")
        if not username or not role:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    user = users_db.get(username)
    if user is None:
        raise credentials_exception
    return user

# ROOT
@app.get("/")
async def root():
    return {
        "message": "FastAPI Stock Barang API is running",
        "authentication": "JWT",
    }

# LOGIN
@app.post("/login")
async def login(request: LoginRequest):
    user = users_db.get(request.username)
    if user is None or not verify_password(request.password, user["hashed_password"]):
        raise HTTPException(
            status_code=401,
            detail="Username atau password salah",
        )
    access_token = create_access_token({
        "sub": user["username"],
        "role": user["role"],
    })
    return {
        "access_token": access_token,
        "token_type": "bearer",
    }

# CEK USER LOGIN
@app.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "username": current_user["username"],
        "role": current_user["role"],
    }

# READ ALL - GET (Untuk menampilkan seluruh daftar stok barang di Tabel Dashboard)
@app.get("/items")
async def read_all_items():
    result = [
        {"id": item_id, **data}
        for item_id, data in items_db.items()
    ]
    return {
        "total": len(result),
        "items": result
    }
# CEK STOK MENIPIS (Stok <= batas tertentu, default 5)
@app.get("/items/low-stock")
async def get_low_stock(threshold: int = 5):
    low_items = [
        {"id": item_id, **data}
        for item_id, data in items_db.items()
        if data["stok"] <= threshold
    ]
    return {
        "threshold": threshold,
        "total_low_stock": len(low_items),
        "items": low_items
    }
# READ BY ID - GET (Untuk tombol "Muat Data (GET)" berdasarkan Target ID)
@app.get("/items/{item_id}")
async def read_item(item_id: int):
    if item_id not in items_db:
        raise HTTPException(
            status_code=404,
            detail="ID Barang tidak ditemukan"
        )
    return {
        "item_id": item_id,
        "item": items_db[item_id],
    }

# CREATE - POST (Wajib JWT)
@app.post("/items/{item_id}")
async def create_item(
    item_id: int,
    item: Barang,
    current_user: dict = Depends(get_current_user)
):
    if item_id in items_db:
        raise HTTPException(
            status_code=409,
            detail="ID Barang sudah terdaftar, gunakan ID lain atau klik Perbarui (PUT)"
        )
    items_db[item_id] = item.model_dump()
    return {
        "message": f"Stok barang berhasil ditambahkan oleh {current_user['username']}",
        "item_id": item_id,
        "item": items_db[item_id],
    }

# UPDATE - PUT (Wajib JWT)
@app.put("/items/{item_id}")
async def update_item(
    item_id: int,
    item: Barang,
    current_user: dict = Depends(get_current_user)
):
    if item_id not in items_db:
        raise HTTPException(
            status_code=404,
            detail="ID Barang tidak ditemukan"
        )
    items_db[item_id] = item.model_dump()
    return {
        "message": f"Stok barang berhasil diperbarui oleh {current_user['username']}",
        "item_id": item_id,
        "item": items_db[item_id],
    }

# DELETE (Wajib JWT)
@app.delete("/items/{item_id}")
async def delete_item(
    item_id: int,
    current_user: dict = Depends(get_current_user)
):
    if item_id not in items_db:
        raise HTTPException(
            status_code=404,
            detail="ID Barang tidak ditemukan"
        )
    deleted_item = items_db.pop(item_id)
    return {
        "message": f"Stok barang berhasil dihapus oleh {current_user['username']}",
        "deleted_item": deleted_item,
    }