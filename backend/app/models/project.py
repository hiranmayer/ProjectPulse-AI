
from sqlalchemy import Column, ForeignKey, Integer, String, Text, Numeric, Date, DateTime
from sqlalchemy.sql import func
from app.database.connection import Base


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)

    name = Column(String(150), nullable=False)
    description = Column(Text)

    status = Column(String(30), default="planning")

    planned_budget = Column(Numeric(12, 2), nullable=False)
    actual_cost = Column(Numeric(12, 2), default=0)

    start_date = Column(Date)
    deadline = Column(Date)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
