from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import engine, Base

# Import models
from app.models import candidate, daily_status 

# Import routes (Naya code)
from app.routes import candidates, statuses, dashboard

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Intern Status Tracker API")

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