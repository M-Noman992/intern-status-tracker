import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Docker ki .env file se URL get karna
SQLALCHEMY_DATABASE_URL = os.getenv(
    "DATABASE_URL", 
    "postgresql://intern_admin:securepassword123@db:5432/intern_tracker_db"
)

# SQLAlchemy engine banana
engine = create_engine(SQLALCHEMY_DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# Database session get karne ka function
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()