from pydantic import BaseModel
from typing import List, Optional

class UserProfile(BaseModel):
    status: str
    knows_programming: str
    languages: List[str] = []
    interests: List[str] = []
    experience: str
    experience_description: Optional[str] = None
    graduation_year: str
    preferred_location: Optional[str] = None
    company_types: List[str] = []
    dream_company: Optional[str] = None

class JobFilter(BaseModel):
    role: Optional[str] = "all"
    job_type: Optional[str] = "all"
    company_type: Optional[str] = "all"
    location: Optional[str] = "all"
    date_posted: Optional[str] = "all"

class JobSearchInput(BaseModel):
    query: str
    location: Optional[str] = "remote"
    page: Optional[int] = 1
    num_pages: Optional[int] = 1
    country: Optional[str] = "us"
    date_posted: Optional[str] = "all"

class NotificationPreferences(BaseModel):
    email: str
    roles: List[str] = []
    companies: List[str] = []
    locations: List[str] = []

class UserRegister(BaseModel):
    email: str
    password: str
    full_name: str

class UserLogin(BaseModel):
    email: str
    password: str
    
class Token(BaseModel):
    access_token: str
    token_type: str
    full_name: Optional[str] = None

class ChatMessage(BaseModel):
    message: str
    context: Optional[dict] = None
