
from sqlalchemy import Column, Integer, String, Numeric, ForeignKey
from app.database.connection import Base


class TeamMember(Base):
    __tablename__ = "team_members"

    id = Column(Integer, primary_key=True, index=True)

    project_id = Column(
        Integer,
        ForeignKey("projects.id"),
        nullable=False
    )

    name = Column(String(120), nullable=False)
    role = Column(String(100))

    hourly_rate = Column(Numeric(10, 2), default=0)
    availability_hours = Column(Numeric(8, 2), default=40)

    skills = Column(String(500))
