
from sqlalchemy import Column, Integer, String, Text, ForeignKey, Numeric
from app.database.connection import Base


class Risk(Base):
    __tablename__ = "risks"

    id = Column(Integer, primary_key=True, index=True)

    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False)

    title = Column(String(150), nullable=False)
    description = Column(Text)

    probability = Column(Numeric(5, 2), default=0)
    impact = Column(String(30), default="medium")

    mitigation_plan = Column(Text)
    status = Column(String(30), default="open")
