from fastapi import APIRouter
from datetime import datetime, timedelta
from typing import List, Dict
from services.job_service import job_service
from models import JobFilter

router = APIRouter(prefix="/jobs", tags=["jobs"])

# In-memory storage for saved jobs
SAVED_JOBS = []

# Mock Database
JOBS_DATABASE = [
    {
        "id": "mock_1",
        "title": "Software Development Engineer",
        "company": "Google",
        "company_type": "product",
        "type": "fulltime",
        "type_label": "Full Time",
        "experience_level": "Entry Level (0-2 years)",
        "location": {
            "city": "Bangalore",
            "state": "Karnataka",
            "address": "Embassy Golf Links, Challaghatta",
            "pincode": "560071"
        },
        "salary": "₹25-35 LPA",
        "skills": ["Python", "Java", "DSA", "System Design"],
        "role": "fullstack",
        "posted_date": "2d ago",
        "apply_link": "https://careers.google.com/jobs",
        "description": "Build next-generation technologies that change how billions of users connect."
    },
    {
        "id": "mock_2",
        "title": "Frontend Developer Intern",
        "company": "Microsoft",
        "company_type": "product",
        "type": "internship",
        "type_label": "Internship",
        "experience_level": "Fresher",
        "location": {
            "city": "Hyderabad",
            "state": "Telangana",
            "address": "Building 1, Raheja Mindspace, HITEC City",
            "pincode": "500081"
        },
        "salary": "₹50,000/month",
        "skills": ["React", "JavaScript", "CSS", "TypeScript"],
        "role": "frontend",
        "posted_date": "1d ago",
        "apply_link": "https://careers.microsoft.com",
        "description": "Join our team to build beautiful user experiences for millions of users."
    },
    {
        "id": "mock_3",
        "title": "Software Developer",
        "company": "Zoho",
        "company_type": "product",
        "type": "fulltime",
        "type_label": "Full Time",
        "experience_level": "Entry Level",
        "location": {"city": "Chennai", "state": "Tamil Nadu", "address": "Estancia IT Park"},
        "salary": "₹8-12 LPA",
        "skills": ["Java", "C++", "Python", "SQL"],
        "role": "backend",
        "posted_date": "1d ago",
        "apply_link": "https://www.zoho.com/careers",
        "description": "Develop high-performance applications for Zoho's suite of business tools."
    },
    {
        "id": "mock_4",
        "title": "React Native Developer",
        "company": "Freshworks",
        "company_type": "product",
        "type": "fulltime",
        "type_label": "Full Time",
        "experience_level": "Mid Level",
        "location": {"city": "Chennai", "state": "Tamil Nadu", "address": "Global Infocity"},
        "salary": "₹15-22 LPA",
        "skills": ["React Native", "JavaScript", "Redux"],
        "role": "frontend",
        "posted_date": "3h ago",
        "apply_link": "https://www.freshworks.com/company/careers/",
        "description": "Build world-class mobile experiences for our customers."
    },
    {
        "id": "mock_5",
        "title": "Python Developer",
        "company": "CareStack",
        "company_type": "product",
        "type": "fulltime",
        "type_label": "Full Time",
        "experience_level": "Mid Level",
        "location": {"city": "Trivandrum", "state": "Kerala", "address": "Technopark"},
        "salary": "₹10-18 LPA",
        "skills": ["Python", "Django", "PostgreSQL"],
        "role": "backend",
        "posted_date": "5h ago",
        "apply_link": "https://carestack.com/careers",
        "description": "Help us build the most comprehensive dental practice management software."
    },
    {
        "id": "mock_6",
        "title": "Full Stack Engineer",
        "company": "Zomato",
        "company_type": "product",
        "type": "fulltime",
        "type_label": "Full Time",
        "experience_level": "Lead",
        "location": {"city": "Gurgaon", "state": "Delhi NCR", "address": "Zomato HQ"},
        "salary": "₹35-50 LPA",
        "skills": ["Node.js", "React", "MongoDB", "Redis"],
        "role": "fullstack",
        "posted_date": "1h ago",
        "apply_link": "https://www.zomato.com/careers",
        "description": "Leading the team to build the best food delivery experience."
    },
    {
        "id": "mock_7",
        "title": "Java Backend Developer",
        "company": "UST Global",
        "company_type": "service",
        "type": "fulltime",
        "type_label": "Full Time",
        "experience_level": "Mid Level",
        "location": {"city": "Kochi", "state": "Kerala", "address": "Infopark"},
        "salary": "₹8-14 LPA",
        "skills": ["Java", "Spring Boot", "AWS"],
        "role": "backend",
        "posted_date": "1d ago",
        "apply_link": "https://ust.com/careers",
        "description": "Work with global clients on large scale enterprise applications."
    }
]

@router.get("")
@router.post("")
async def get_jobs(filter: JobFilter = None):
    """Get jobs based on filters (Mock + Real Logic Placeholder)"""
    if filter is None:
        filter = JobFilter()
        
    filtered_jobs = JOBS_DATABASE
    
    if filter.role and filter.role != "all":
        filtered_jobs = [j for j in filtered_jobs if j.get("role") == filter.role]
        
    if filter.job_type and filter.job_type != "all":
        filtered_jobs = [j for j in filtered_jobs if j.get("type") == filter.job_type]
        
    if filter.company_type and filter.company_type != "all":
        filtered_jobs = [j for j in filtered_jobs if j.get("company_type") == filter.company_type]
        
    if filter.location and filter.location != "all":
        filtered_jobs = [j for j in filtered_jobs if filter.location.lower() in j["location"]["city"].lower() or filter.location.lower() in j["location"].get("state", "").lower()]
        
    return {
        "success": True, 
        "count": len(filtered_jobs[:30]), 
        "data": filtered_jobs[:30]
    }

@router.get("/search/real")
async def search_real_jobs(
    query: str = "junior software developer",
    location: str = "india",
    page: int = 1,
    num_pages: int = 1,
    country: str = "in",
    date_posted: str = "all"
):
    """Search for real jobs using JSearch API with deduplication and mock fallback"""
    result = await job_service.search_jobs(
        query=query,
        location=location,
        page=page,
        num_pages=num_pages,
        country=country,
        date_posted=date_posted
    )
    
    if result["success"] and result.get("data"):
        return {
            "success": True,
            "count": len(result["data"][:30]),
            "data": result["data"][:30],
            "source": "JSearch",
            "last_updated": datetime.utcnow().isoformat()
        }
    
    # Fallback to mock data if API fails or returns no results
    mock_filtered = [j for j in JOBS_DATABASE if query.lower() in j["title"].lower() or query.lower() in j["company"].lower()]
    if not mock_filtered:
        mock_filtered = JOBS_DATABASE[:5] # Default to some jobs if no specific match

    return {
        "success": True,
        "count": len(mock_filtered[:30]),
        "data": mock_filtered[:30],
        "source": "Fallback (Mock Data)",
        "error": result.get("error") if not result["success"] else None,
        "is_offline": True
    }

@router.get("/daily-fresh")
async def get_daily_fresh_jobs():
    """Fetch and return new jobs found today across all sectors"""
    new_jobs = await job_service.fetch_jobs_daily()
    return {
        "success": True,
        "count": len(new_jobs),
        "data": new_jobs,
        "message": f"Found {len(new_jobs)} new jobs today"
    }

@router.get("/company/{company}")
async def get_company_jobs(
    company: str,
    locality: str = "in",
    start: int = 1
):
    """Get jobs from a specific company using Indeed API"""
    result = await job_service.get_company_jobs(
        company=company,
        locality=locality,
        start=start
    )
    
    if result["success"]:
        jobs = result.get("data", {})
        formatted_jobs = []
        
        if isinstance(jobs, dict) and "hits" in jobs:
            for job in jobs["hits"][:20]:
                formatted_jobs.append(job_service.format_job_listing(job))
        elif isinstance(jobs, list):
            for job in jobs[:20]:
                formatted_jobs.append(job_service.format_job_listing(job))
        
        return {
            "success": True,
            "company": company,
            "count": len(formatted_jobs),
            "data": formatted_jobs,
            "source": "Indeed"
        }
    
    return {"success": False, "error": result.get("error", "Failed to fetch company jobs")}

@router.get("/saved")
async def get_saved_jobs():
    return {"success": True, "count": len(SAVED_JOBS), "data": SAVED_JOBS}

@router.post("/{job_id}/save")
async def save_job(job_id: int):
    # Mock logic
    job = next((j for j in JOBS_DATABASE if j["id"] == job_id), None)
    if job and job not in SAVED_JOBS:
        SAVED_JOBS.append(job)
        return {"success": True, "message": "Job saved successfully"}
    return {"success": False, "message": "Job not found or already saved"}

@router.get("/{job_id}")
async def get_job_details(job_id: int):
    job = next((j for j in JOBS_DATABASE if j["id"] == job_id), None)
    if job:
        return {"success": True, "data": job}
    # For real jobs (string IDs), we might want to fetch from service if not found in mock
    return {"success": False, "error": "Job not found"}
