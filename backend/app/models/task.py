
from sqlalchemy import Column, Integer, String, Text, ForeignKey, Numeric, Date
from app.database.connection import Base


class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)

    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)

    title = Column(String(150), nullable=False)
    description = Column(Text)

    status = Column(String(30), default="pending")
    priority = Column(String(20), default="medium")

    estimated_hours = Column(Numeric(8, 2), default=0)
    actual_hours = Column(Numeric(8, 2), default=0)

    start_date = Column(Date)
    due_date = Column(Date)
