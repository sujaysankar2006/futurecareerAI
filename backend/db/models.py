"""
Interview Preparation Database Models
"""
from sqlalchemy import Column, String, Boolean, Enum, ForeignKey, JSON, Float, DateTime, Table, Integer
from sqlalchemy.dialects.postgresql import UUID, ARRAY, JSONB
from sqlalchemy.orm import relationship
import uuid
from datetime import datetime

# Assuming a shared Base exists in an central db file, 
# but for this module isolation we'll define it or use a separate namespace.
# For now, I'll provide the model definitions.

try:
    from db.session import Base
except ImportError:
    from sqlalchemy.ext.declarative import declarative_base
    Base = declarative_base()

class DSATopicModel(Base):
    __tablename__ = "dsa_topics"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String, nullable=False, index=True)
    description = Column(String)
    complexity = Column(JSONB)  # {"time": "O(N)", "space": "O(1)"}
    video_links = Column(JSONB) # [{"title": "...", "url": "..."}]
    practice_links = Column(JSONB) # [{"platform": "...", "url": "..."}]
    difficulty = Column(String)  # Beginner, Intermediate, Advanced
    company_tags = Column(ARRAY(String))
    category = Column(String) # Arrays, Strings, etc.
    
    progress = relationship("UserDSAProgressModel", back_populates="topic")

class UserDSAProgressModel(Base):
    __tablename__ = "user_dsa_progress"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(String, index=True) # Linking to existing user system
    topic_id = Column(UUID(as_uuid=True), ForeignKey("dsa_topics.id"))
    status = Column(String, default="Not Started")
    submission_links = Column(ARRAY(String), default=[])
    last_updated = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    topic = relationship("DSATopicModel", back_populates="progress")

class SystemDesignArticle(Base):
    __tablename__ = "system_design_articles"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title = Column(String, nullable=False)
    content = Column(String) # Markdown content
    type = Column(String) # LLD, HLD
    architecture_diagram_url = Column(String)
    company_tags = Column(ARRAY(String))

class InterviewQuestionModel(Base):
    __tablename__ = "interview_questions"
    
    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    question = Column(String, nullable=False)
    answer_brief = Column(String)
    company = Column(String)
    year = Column(Integer)
    round_type = Column(String) # OA, Tech, HR
