
from sqlalchemy import Column, Integer, String, Text, Numeric, Date, ForeignKey
from app.database.connection import Base


class Expense(Base):
    __tablename__ = "expenses"

    id = Column(Integer, primary_key=True, index=True)

    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)

    category = Column(String(100), nullable=False)
    description = Column(Text)

    amount = Column(Numeric(12, 2), nullable=False)
    expense_date = Column(Date, nullable=False)
