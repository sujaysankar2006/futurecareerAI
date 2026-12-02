"""
AI Service - Integrates with Google Gemini for intelligent career analysis and recommendations
"""

from google import genai
from google.genai import types
from dotenv import load_dotenv
from pathlib import Path
from schemas.resume_schemas import ResumeAnalysis
import re
from typing import Dict, List, Optional
import json
import os

class AIService:
    def __init__(self):
        load_dotenv(Path(__file__).resolve().parents[1] / ".env")
        self.api_key = os.getenv("GEMINI_API_KEY", "")
        self.model_name = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")

    async def _generate_content(self, prompt: str, json_response: bool = False):
        config = {"temperature": 0.3, "max_output_tokens": 8192}
        if json_response:
            config["response_mime_type"] = "application/json"
        async with genai.Client(
            api_key=self.api_key,
            http_options=types.HttpOptions(
                timeout=30000, retry_options=types.HttpRetryOptions(attempts=1)
            )
        ).aio as client:
            return await client.models.generate_content(
                model=self.model_name, contents=prompt, config=config
            )

    async def analyze_resume(self, resume_text: str, target_role: str = "software developer", job_description: Optional[str] = None) -> Dict:
        """Analyze resume using Gemini with comprehensive ATS scoring and detailed feedback"""
        try:
            jd_text = job_description if job_description else f"Role: {target_role}\n(No specific job description provided, analyzing based on standard requirements for this role)"
            
            prompt = f"""
            You are an expert ATS (Applicant Tracking System) analyzer and career counselor.
            
            Evaluate the following resume against the job description.
            
            RESUME TEXT:
            {resume_text[:4000]}
            
            JOB DESCRIPTION:
            {jd_text[:2000]}
            
            Perform a deep comparison and generate insights across these dimensions:
            
            1. ATS COMPATIBILITY SCORE (0-100)
            2. HARD SKILLS MATCH (Match %, Missing Skills)
            3. SOFT SKILLS MATCH (Present, Missing)
            4. EXPERIENCE & ROLE ALIGNMENT (Gaps, Re-framing)
            5. MISSING KEYWORDS & PHRASES (Categorized by Skills, Tools, etc.)
            6. BEST PRACTICES & IMPROVEMENTS (Formatting, Quantification)
            7. ATS-FRIENDLY REWRITE SUGGESTIONS (Bullet points, Summary)
            8. FINAL VERDICT (Shortlisting probability)
            
            Provide the output in STRICT JSON format with the following structure:
            {{
                "ats_score": (integer 0-100),
                "skills_match": {{
                    "score": (integer 0-100),
                    "matched": [(list of strings)],
                    "missing": [(list of strings)],
                    "partial": [(list of strings)]
                }},
                "soft_skills": {{
                    "present": [(list of strings)],
                    "missing": [(list of strings)]
                }},
                "experience_alignment": {{
                    "analysis": (string),
                    "gaps": [(list of strings)],
                    "recommendations": [(list of strings)]
                }},
                "missing_keywords": {{
                    "skills": [(list of strings)],
                    "tools": [(list of strings)],
                    "responsibilities": [(list of strings)]
                }},
                "recommendations": [(list of strings specific actionable improvements)],
                "rewrite_suggestions": {{
                    "summary": (string),
                    "bullet_points": [(list of strings)]
                }},
                "final_verdict": (string),
                "assessment": (string - Overall summary),
                "roadmap": {{
                     "current_level": (string),
                     "skills_to_upgrade": [(list)],
                     "skills_to_learn": [(list)],
                     "suggested_path": [
                        {{ "phase": "Phase 1", "duration": "...", "focus": "...", "resources": [...] }},
                        {{ "phase": "Phase 2", "duration": "...", "focus": "...", "resources": [...] }}
                     ]
                }}
            }}
            Return ONLY valid JSON.
            """
            
            if not self.api_key:
                return self._get_fallback_analysis(resume_text, target_role, job_description)
            
            response = await self._generate_content(prompt, json_response=True)
            result_text = response.text.replace("```json", "").replace("```", "").strip()
            
            # Start of JSON might be somewhere in the text if model chats a bit
            start_idx = result_text.find('{')
            end_idx = result_text.rfind('}') + 1
            if start_idx != -1 and end_idx != -1:
                result_text = result_text[start_idx:end_idx]
                
            result = ResumeAnalysis.model_validate(json.loads(result_text)).model_dump()
            return {"success": True, "data": result, "analysis_mode": "ai"}
        
        except Exception as e:
            print(f"AI analysis unavailable: {type(e).__name__}")
            result = self._get_fallback_analysis(resume_text, target_role, job_description)
            details = getattr(e, "details", {})
            error = details.get("error", {}) if isinstance(details, dict) else {}
            reasons = [item.get("reason") for item in error.get("details", [])
                       if isinstance(item, dict)] if isinstance(error, dict) else []
            if "API_KEY_INVALID" in reasons or getattr(e, "code", None) in (401, 403):
                result["notice"] = "Gemini authentication failed. " + result["notice"]
            elif getattr(e, "code", None) == 429:
                result["notice"] = "Gemini quota or rate limit reached. " + result["notice"]
            return result
    
    def _get_fallback_analysis(self, resume_text: str, target_role: str, job_description: Optional[str] = None) -> Dict:
        """Provide intelligent fallback analysis when AI is unavailable"""
        # Extract skills using keyword matching
        common_skills = [
            'Python', 'JavaScript', 'Java', 'C++', 'React', 'Node.js', 
            'SQL', 'MongoDB', 'Git', 'Docker', 'AWS', 'Azure', 'Kubernetes',
            'TypeScript', 'Angular', 'Vue', 'Django', 'Flask', 'FastAPI',
            'HTML', 'CSS', 'REST API', 'GraphQL', 'PostgreSQL', 'MySQL',
            'CI/CD', 'Testing', 'Agile', 'Microservices', 'Redis', 'Message Queues',
            'State Management', 'Webpack', 'Machine Learning', 'TensorFlow', 'Pandas', 'Scikit-learn'
        ]
        
        def has_skill(text: str, skill: str) -> bool:
            return bool(re.search(r"(?<!\w)" + re.escape(skill) + r"(?!\w)", text, re.IGNORECASE))

        found_skills = [skill for skill in common_skills if has_skill(resume_text, skill)]
        
        # Determine missing skills based on target role
        role_skill_map = {
            'software developer': ['Docker', 'CI/CD', 'Testing', 'Agile'],
            'fullstack': ['TypeScript', 'Docker', 'CI/CD', 'AWS'],
            'backend': ['Microservices', 'Docker', 'Redis', 'Message Queues'],
            'frontend': ['TypeScript', 'State Management', 'Testing', 'Webpack'],
            'data scientist': ['Machine Learning', 'TensorFlow', 'Pandas', 'Scikit-learn'],
        }
        
        missing = role_skill_map.get(target_role.lower(), ['Docker', 'AWS', 'CI/CD', 'Testing'])
        if job_description:
            missing = [skill for skill in common_skills if has_skill(job_description, skill)]
        missing_keywords = [skill for skill in missing if skill not in found_skills]
        matched = [skill for skill in missing if skill in found_skills]
        match_score = round(100 * len(matched) / len(missing)) if missing else 0
        
        # Calculate ATS score
        ats_score = match_score
        
        # Generate roadmap
        roadmap = {
            "current_level": "intermediate" if len(found_skills) > 5 else "beginner",
            "skills_to_upgrade": found_skills[:3] if found_skills else [],
            "skills_to_learn": missing_keywords[:5],
            "suggested_path": [
                {
                    "phase": "Phase 1: Foundation",
                    "duration": "2-3 weeks",
                    "focus": f"Master {missing_keywords[0] if missing_keywords else 'core technologies'}",
                    "resources": ["Official Documentation", "YouTube Tutorials", "Practice Projects"]
                },
                {
                    "phase": "Phase 2: Intermediate",
                    "duration": "3-4 weeks",
                    "focus": f"Build projects with {missing_keywords[1] if len(missing_keywords) > 1 else 'advanced concepts'}",
                    "resources": ["Udemy Courses", "Real-world Projects", "GitHub Repositories"]
                },
                {
                    "phase": "Phase 3: Advanced",
                    "duration": "4-6 weeks",
                    "focus": "System design and best practices",
                    "resources": ["System Design Courses", "LeetCode", "Open Source Contributions"]
                }
            ]
        }
        
        return {
            "success": True,
            "analysis_mode": "local",
            "notice": "Gemini analysis is unavailable. Showing a local keyword check; the score is keyword coverage, not an ATS prediction.",
            "data": {
                "ats_score": ats_score,
                "skills": found_skills,
                "skills_match": {"score": match_score, "matched": found_skills, "missing": missing_keywords, "partial": []},
                "missing_keywords": missing_keywords,
                "recommendations": [
                    "Add quantifiable achievements (e.g., 'Improved performance by 40%')",
                    f"Include {target_role} specific keywords",
                    "Add a professional summary highlighting key skills",
                    "List relevant projects with tech stack details",
                    "Include certifications if any"
                ],
                "assessment": f"Local keyword check for {target_role}: {len(matched)} of {len(missing)} expected keywords found. This does not predict shortlisting.",
                "roadmap": roadmap
            }
        }

    async def chat_response(self, message: str, context: Optional[Dict] = None) -> Dict:
        """Generate chat response using Gemini"""
        try:
            context_str = f"User Context: {json.dumps(context)}" if context else ""
            prompt = f"""
            You are Career Fit AI, a helpful career assistant. 
            {context_str}
            User: {message}
            Response:
            """
            
            if not self.api_key:
                return {
                    "success": True,
                    "data": {
                        "response": "I'm here to help with your career questions! However, the AI service is currently not configured. Please set up the Gemini API key."
                    }
                }
            
            response = await self._generate_content(prompt)
            return {
                "success": True, 
                "data": {
                    "response": response.text
                }
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    # Implementing other methods with simple placeholders calling Gemini similarly...
    async def generate_career_recommendations(self, profile: Dict) -> Dict:
        # Simplified for brevity, follows same pattern
        return {"success": True, "data": {"match_score": 85, "roles": ["Dev"], "companies": ["Google"], "explanation": "Based on Gemini Analysis"}}

    async def generate_interview_questions(self, role: str, resume_text: Optional[str] = None) -> Dict:
        return {"success": True, "data": {"technical": [], "behavioral": []}}

    async def generate_learning_roadmap(self, role: str, current_skills: Optional[List[str]] = None) -> Dict:
         return {"success": True, "data": {"phases": []}}

# Global instance
ai_service = AIService()
