from pydantic import BaseModel, HttpUrl
from typing import List, Optional, Dict, Any
from enum import Enum
from datetime import datetime
import uuid

class DifficultyLevel(str, Enum):
    BEGINNER = "Beginner"
    INTERMEDIATE = "Intermediate"
    ADVANCED = "Advanced"

class ProgressStatus(str, Enum):
    NOT_STARTED = "Not Started"
    IN_PROGRESS = "In Progress"
    COMPLETED = "Completed"

class DSATopicBase(BaseModel):
    title: str
    description: str
    complexity: Dict[str, str] # e.g., {"time": "O(log N)", "space": "O(1)"}
    video_links: List[Dict[str, str]] # e.g., [{"title": "Striver Binary Search", "url": "..."}]
    practice_links: List[Dict[str, str]] # e.g., [{"platform": "LeetCode", "url": "..."}]
    difficulty: DifficultyLevel
    company_tags: List[str]

class DSATopic(DSATopicBase):
    id: uuid.UUID
    
    class Config:
        from_attributes = True

class UserProgressUpdate(BaseModel):
    topic_id: uuid.UUID
    status: ProgressStatus
    submission_link: Optional[str] = None

class AptitudeQuestion(BaseModel):
    id: str
    question: str
    options: List[str]
    correct_answer: str
    explanation: Optional[str] = None

class AptitudeTestStart(BaseModel):
    category: str
    num_questions: Optional[int] = 10

class MockInterviewFeedback(BaseModel):
    user_id: uuid.UUID
    type: str # HR, Technical, etc.
    session_id: uuid.UUID
    transcript: str
    ai_score: float
    feedback_points: List[str]
    strengths: List[str]
    weaknesses: List[str]

class DashboardStats(BaseModel):
    readiness_score: float
    completed_topics: int
    total_topics: int
    weak_areas: List[str]
    recommendations: List[str]
