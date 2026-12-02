from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from typing import Optional
from datetime import datetime
import json
from starlette.concurrency import run_in_threadpool
from services.ai_service import ai_service
from services.resume_parser import MAX_RESUME_BYTES, ResumeParseError, extract_resume_text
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
    content = await file.read(MAX_RESUME_BYTES + 1)
    if len(content) > MAX_RESUME_BYTES:
        raise HTTPException(status_code=413, detail="Resume must be 5 MB or smaller.")
    try:
        resume_text = await run_in_threadpool(extract_resume_text, content, file.filename or "")
    except ResumeParseError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    
    result = await ai_service.analyze_resume(resume_text, target_role, job_description)
    if result["success"]:
        return {
            "success": True,
            "filename": file.filename,
            "data": result["data"],
            "analysis_mode": result.get("analysis_mode", "ai"),
            "notice": result.get("notice"),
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
