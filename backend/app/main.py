from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base

# Import models
from app.models import candidate, daily_status 

# Import routes (Naya code)
from app.routes import candidates, statuses, dashboard

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Intern Status Tracker API 🚀",
    description="""
    Welcome to the Intern Status Tracker API! 
    
    This API helps management track daily progress, manage candidate profiles, and generate insightful reports.
    
    **Features:**
    * Manage Intern Profiles
    * Submit and Track Daily Statuses
    * Generate CSV Reports
    * View Weekly Progress Analytics
    """,
    version="1.0.0",
    contact={
        "name": "Muhammad Noman",
        "email": "chnoman860@gmail.com", # Aapna email daal dein
    }
)

# Baqi saara code (CORS aur routers) waisa hi rahega...

# CORS Setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routes ko app mein register karna (Naya code)
app.include_router(candidates.router)
app.include_router(statuses.router)
app.include_router(dashboard.router)

@app.get("/")
def read_root():
    return {"message": "API is running and Database tables are successfully created!"}