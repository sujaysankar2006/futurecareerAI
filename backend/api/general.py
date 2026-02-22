from fastapi import APIRouter
from datetime import datetime
import random
from models import UserProfile

router = APIRouter()

@router.post("/analyze-profile")
async def analyze_profile(profile: UserProfile):
    """Analyze user profile and provide career recommendations (Mock)"""
    role = "Software Developer"
    if "data" in str(profile.interests).lower():
        role = "Data Scientist"
    elif "design" in str(profile.interests).lower():
        role = "UI/UX Designer"
        
    return {
        "success": True,
        "role": role,
        "match_score": random.randint(70, 95),
        "explanation": f"Based on your interest in {', '.join(profile.interests[:3])}, {role} is a great fit.",
        "skills_gap": ["React", "System Design"] if "yes" in profile.knows_programming else ["Python", "HTML/CSS"],
        "learning_path": "Full Stack Web Development",
        "estimated_time": "3-6 months"
    }

@router.get("/roadmap/{role}")
async def get_learning_roadmap(role: str):
    return {
        "success": True,
        "role": role,
        "phases": [
            {"phase": 1, "title": "Fundamentals", "duration": "4 weeks", "topics": ["Basics", "Syntax"]},
            {"phase": 2, "title": "Advanced", "duration": "6 weeks", "topics": ["Frameworks", "DBs"]}
        ]
    }
    
@router.get("/interview/{role}")
async def get_interview_prep(role: str):
    return {
        "success": True,
        "role": role,
        "questions": [
            {"q": "What is REST?", "type": "Technical"},
            {"q": "Tell me about yourself", "type": "Behavioral"}
        ]
    }
