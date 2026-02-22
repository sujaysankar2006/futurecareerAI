from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional
from datetime import datetime
import json
from services.ai_service import ai_service
from models import UserProfile, ChatMessage

router = APIRouter(prefix="/ai", tags=["ai"])

@router.post("/chat")
async def ai_chat(chat: ChatMessage):
    """AI-powered chat assistant"""
    result = await ai_service.chat_response(chat.message, chat.context)
    if result["success"]:
        return {
            "success": True,
            "data": result["data"],
            "timestamp": datetime.now().isoformat()
        }
    return {"success": False, "error": result.get("error", "Chat response failed")}

@router.post("/analyze-resume")
async def ai_analyze_resume(
    file: UploadFile = File(...),
    target_role: str = Form(default="software developer"),
    job_description: Optional[str] = Form(None)
):
    """AI-powered resume analysis"""
    if not file.filename.endswith(('.pdf', '.doc', '.docx', '.txt')):
        raise HTTPException(status_code=400, detail="Only PDF, DOC, and TXT files are supported")
    
    content = await file.read()
    resume_text = content.decode('utf-8', errors='ignore')
    
    if len(resume_text) < 100:
        raise HTTPException(status_code=400, detail="Resume content too short or unreadable")
    
    result = await ai_service.analyze_resume(resume_text, target_role, job_description)
    if result["success"]:
        return {
            "success": True,
            "filename": file.filename,
            "data": result["data"],
            "analyzed_at": datetime.now().isoformat()
        }
    return {"success": False, "error": result.get("error", "Resume analysis failed")}

@router.post("/career-recommendations")
async def ai_career_recommendations(profile: UserProfile):
    profile_dict = profile.dict() # using pydantic .dict()
    result = await ai_service.generate_career_recommendations(profile_dict)
    if result["success"]:
        return {"success": True, "data": result["data"], "generated_at": datetime.now().isoformat()}
    return {"success": False, "error": result.get("error", "Recommendation generation failed")}

@router.get("/interview-questions/{role}")
async def ai_interview_questions(role: str, resume_text: Optional[str] = None):
    result = await ai_service.generate_interview_questions(role, resume_text)
    if result["success"]:
        return {"success": True, "role": role, "data": result["data"], "generated_at": datetime.now().isoformat()}
    return {"success": False, "error": result.get("error", "Question generation failed")}

@router.get("/roadmap/{role}")
async def ai_learning_roadmap(role: str, current_skills: Optional[str] = None):
    skills_list = current_skills.split(",") if current_skills else None
    result = await ai_service.generate_learning_roadmap(role, skills_list)
    if result["success"]:
        return {"success": True, "data": result["data"], "generated_at": datetime.now().isoformat()}
    return {"success": False, "error": result.get("error", "Roadmap generation failed")}
