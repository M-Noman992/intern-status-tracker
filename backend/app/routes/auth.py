from fastapi import APIRouter, Depends, HTTPException, status, Form
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from sqlalchemy import or_  # NAYA: Or condition ke liye import
from datetime import datetime, timedelta, timezone
from jose import JWTError, jwt
from passlib.context import CryptContext

from app.database import get_db
from app.models.admin import Admin
from app.models.candidate import Candidate

# Security Settings
SECRET_KEY = "super-secret-intern-tracker-key" 
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 # Token valid for 24 hours

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

def get_password_hash(password):
    return pwd_context.hash(password)

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

# Dependency to protect other APIs and verify token
def get_current_admin(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
        
    admin = db.query(Admin).filter(Admin.username == username).first()
    if admin is None:
        raise credentials_exception
    return admin

# --- ADMIN ENDPOINTS ---

@router.post("/login", summary="Admin Login")
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    # UPDATE: Login Username YA Email dono se ho sakta hai
    admin = db.query(Admin).filter(
        or_(Admin.username == form_data.username, Admin.email == form_data.username)
    ).first()
    
    if not admin or not verify_password(form_data.password, admin.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username/email or password",
        )
        
    if admin.is_approved == False:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account pending! Super Admin has not approved your account yet."
        )

    access_token = create_access_token(data={"sub": admin.username, "role": "admin"})
    return {"access_token": access_token, "token_type": "bearer"}

@router.post("/create-first-admin", summary="Create System Admin (Auto-Approved)")
def create_first_admin(username: str, email: str, password: str, db: Session = Depends(get_db)):
    if db.query(Admin).first():
        existing = db.query(Admin).first()
        existing.is_approved = True
        db.commit()
        return {"message": "Admin already exists and has been approved!"}
    
    hashed_pw = get_password_hash(password)
    new_admin = Admin(username=username, email=email, hashed_password=hashed_pw, is_approved=True)
    db.add(new_admin)
    db.commit()
    return {"message": "Super Admin created successfully!"}

@router.post("/signup", summary="Create New Account (Pending Approval)")
def signup(username: str, email: str, password: str, db: Session = Depends(get_db)):
    # UPDATE: Check karega ke Username ya Email pehle se maujood to nahi
    existing_admin = db.query(Admin).filter(
        or_(Admin.username == username, Admin.email == email)
    ).first()
    if existing_admin:
        raise HTTPException(status_code=400, detail="Username or Email already exists!")
    
    hashed_pw = get_password_hash(password)
    # New accounts are pending approval by default (is_approved=False)
    new_admin = Admin(username=username, email=email, hashed_password=hashed_pw, is_approved=False)
    db.add(new_admin)
    db.commit()
    return {"message": "Account created successfully! Please wait for Super Admin approval."}

@router.put("/approve/{username}", summary="Approve a pending account")
def approve_admin(username: str, db: Session = Depends(get_db), current_admin: Admin = Depends(get_current_admin)):
    user_to_approve = db.query(Admin).filter(Admin.username == username).first()
    if not user_to_approve:
        raise HTTPException(status_code=404, detail="User not found")
    
    user_to_approve.is_approved = True
    db.commit()
    return {"message": f"Account for '{username}' has been approved successfully!"}

# --- NEW: CANDIDATE (INTERN) LOGIN ENDPOINT ---

@router.post("/candidate-login", summary="Intern Candidate Login (Email + PIN)")
def candidate_login(
    email: str = Form(...),
    pin: str = Form(...),
    db: Session = Depends(get_db)
):
    candidate = db.query(Candidate).filter(Candidate.email == email.strip(), Candidate.pin == pin.strip()).first()
    
    if not candidate:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, 
            detail="Invalid Email or PIN! Please check with your Admin."
        )
        
    if not candidate.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Your intern account is Inactive. Contact Admin."
        )

    access_token = create_access_token(data={
        "sub": candidate.email,
        "role": "candidate",
        "candidate_id": candidate.id,
        "candidate_name": candidate.full_name,
        "track": candidate.training_track
    })
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "candidate": {
            "id": candidate.id,
            "full_name": candidate.full_name,
            "email": candidate.email,
            "training_track": candidate.training_track
        }
    }