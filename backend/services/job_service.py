"""
Job Discovery Service - Integrates with JSearch RapidAPI for real job listings
"""

import requests
import asyncio
from typing import Optional, List, Dict, Set
from datetime import datetime, timedelta
import json
import os

class JobService:
    def __init__(self):
        self.rapidapi_key = "a0887b9dd3mshd88a63a57b65687p1aedbbjsn9f7e2858155a"
        self.rapidapi_host = "jsearch.p.rapidapi.com"
        self.base_url = "https://jsearch.p.rapidapi.com"
        self.headers = {
            "x-rapidapi-host": self.rapidapi_host,
            "x-rapidapi-key": self.rapidapi_key,
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
        }
        
        # In-memory storage for jobs (mocking a database)
        self.processed_jobs: Dict[str, Dict] = {}
        self.new_jobs_count = 0
        self.timeout = 30.0 # Reduced timeout for better responsiveness
        
        # Cache for search results (query_key -> (timestamp, data))
        self.search_cache: Dict[str, tuple[datetime, Dict]] = {}
        self.cache_ttl = timedelta(minutes=15)
        
        # Valid sectors for categorization
        self.sectors = {
            "software": "Software Engineer, Developer, AI, ML, Data Science",
            "teacher": "Teacher, Professor, Educator, Instructor",
            "nurse": "Nurse, Healthcare, Nursing, Medical Assistant",
            "lawyer": "Lawyer, Attorney, Legal Counsel, Paralegal",
            "technician": "Technician, Maintenance, Support, IT Support",
            "accountant": "Accountant, Finance, Auditor, Tax Professional"
        }

    async def search_jobs(
        self,
        query: str = "software developer",
        location: str = "us",
        page: int = 1,
        num_pages: int = 1,
        country: str = "us",
        date_posted: str = "all"
    ) -> Dict:
        """Search for jobs using JSearch API with caching"""
        cache_key = f"{query}_{location}_{page}_{num_pages}_{country}_{date_posted}"
        
        # Check cache
        if cache_key in self.search_cache:
            ts, cached_data = self.search_cache[cache_key]
            if datetime.now() - ts < self.cache_ttl:
                return cached_data

        try:
            # Handle date_posted mapping
            date_map = {
                "today": "today",
                "yesterday": "3days",
                "last 3 days": "3days",
                "last week": "7days",
                "last month": "all"
            }
            api_date_posted = date_map.get(date_posted.lower(), "all")

            def do_fetch():
                return requests.get(
                    f"{self.base_url}/search",
                    headers=self.headers,
                    params={
                        "query": f"{query} in {location}",
                        "page": str(page),
                        "num_pages": str(num_pages),
                        "country": country,
                        "date_posted": api_date_posted
                    },
                    timeout=self.timeout
                )

            response = await asyncio.to_thread(do_fetch)
            
            if response.status_code == 200:
                data = response.json()
                jobs = data.get("data", [])
                
                processed_batch = self._process_job_batch(jobs)
                result = {"success": True, "data": processed_batch, "total_found": len(jobs)}
                
                # Update cache
                self.search_cache[cache_key] = (datetime.now(), result)
                return result
            else:
                return {"success": False, "error": f"API error: {response.status_code}"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    async def get_company_jobs(self, company: str, locality: str = "in", start: int = 1) -> Dict:
        """Get jobs from a specific company using JSearch API with caching"""
        cache_key = f"company_{company}_{locality}_{start}"
        
        if cache_key in self.search_cache:
            ts, cached_data = self.search_cache[cache_key]
            if datetime.now() - ts < self.cache_ttl:
                return cached_data

        try:
            query = f"jobs at {company}"
            
            def do_fetch():
                return requests.get(
                    f"{self.base_url}/search",
                    headers=self.headers,
                    params={
                        "query": query,
                        "page": str((start // 10) + 1),
                        "num_pages": "1",
                        "country": locality
                    },
                    timeout=self.timeout
                )

            response = await asyncio.to_thread(do_fetch)
            
            if response.status_code == 200:
                data = response.json()
                jobs = data.get("data", [])
                formatted_jobs = [self.format_job_listing(j) for j in jobs]
                result = {"success": True, "data": formatted_jobs, "total_found": len(jobs)}
                
                self.search_cache[cache_key] = (datetime.now(), result)
                return result
            else:
                return {"success": False, "error": f"API error: {response.status_code}"}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def _process_job_batch(self, jobs: List[Dict]) -> List[Dict]:
        """Deduplicate and format a batch of jobs"""
        new_batch = []
        for job in jobs:
            job_id = job.get("job_id")
            if not job_id:
                continue
            
            if job_id in self.processed_jobs:
                self.processed_jobs[job_id]["last_seen"] = datetime.utcnow().isoformat()
                continue
                
            formatted_job = self.format_job_listing(job)
            formatted_job["is_new"] = True
            formatted_job["is_active"] = True
            formatted_job["last_seen"] = datetime.utcnow().isoformat()
            
            self.processed_jobs[job_id] = formatted_job
            new_batch.append(formatted_job)
            
        self.new_jobs_count = len(new_batch)
        return new_batch

    async def fetch_jobs_daily(self):
        """Background task simulation to fetch jobs for all sectors"""
        all_new_jobs = []
        for sector, search_terms in self.sectors.items():
            result = await self.search_jobs(query=f"{search_terms} jobs", date_posted="today")
            if result["success"]:
                all_new_jobs.extend(result["data"])
        return all_new_jobs

    def format_job_listing(self, job: Dict) -> Dict:
        """Format JSearch job data for frontend display with relative time"""
        
        # Raw posting time
        post_date_raw = job.get("job_posted_at_datetime_utc", "")
        formatted_date = "Recently"
        
        if post_date_raw:
            try:
                # Parse: 2024-02-16T15:00:00.000Z
                dt = datetime.fromisoformat(post_date_raw.replace('Z', '+00:00'))
                now = datetime.now(dt.tzinfo)
                diff = now - dt
                
                if diff < timedelta(minutes=60):
                    formatted_date = f"{int(diff.seconds // 60)}m ago"
                elif diff < timedelta(hours=24):
                    formatted_date = f"{int(diff.seconds // 3600)}h ago"
                elif diff < timedelta(days=7):
                    formatted_date = f"{diff.days}d ago"
                else:
                    formatted_date = dt.strftime("%b %d")
            except:
                formatted_date = "Recently"

        return {
            "id": job.get("job_id", "unknown"),
            "title": job.get("job_title", "Unknown Position"),
            "company": job.get("employer_name", "Unknown Company"),
            "company_logo": job.get("employer_logo"),
            "company_type": self._classify_company(job.get("employer_name", "")),
            "type": job.get("job_employment_type", "Fulltime").lower(),
            "type_label": job.get("job_employment_type", "Full Time"),
            "location": {
                "city": job.get("job_city", "Remote"),
                "state": job.get("job_state", ""),
                "country": job.get("job_country", "US"),
                "is_remote": job.get("job_is_remote", False)
            },
            "salary": self._format_salary(job),
            "skills": self._extract_skills(job.get("job_description", "")),
            "experience_level": self._determine_experience(job),
            "posted_date": formatted_date,
            "posted_at_raw": post_date_raw,
            "apply_link": job.get("job_apply_link", "#"),
            "description": job.get("job_description", "No description available.")[:500] + "...",
            "source": "JSearch"
        }

    def _format_salary(self, job: Dict) -> str:
        min_salary = job.get("job_min_salary")
        max_salary = job.get("job_max_salary")
        currency = job.get("job_salary_currency", "$")
        period = job.get("job_salary_period", "year")
        
        if min_salary and max_salary:
            if currency == "INR": currency = "₹"
            return f"{currency}{min_salary:,} - {max_salary:,} / {period}"
        elif min_salary:
            if currency == "INR": currency = "₹"
            return f"From {currency}{min_salary:,} / {period}"
        return "Not Disclosed"

    def _determine_experience(self, job: Dict) -> str:
        desc = job.get("job_description", "").lower()
        if any(word in desc for word in ["intern", "freshur", "graduate", "junior", "0-1", "entry"]):
            return "Entry Level"
        if any(word in desc for word in ["senior", "lead", "manager", "5+", "8+"]):
            return "Senior Level"
        return "Mid Level"

    def _classify_company(self, company_name: str) -> str:
        """Classify company type based on name"""
        product_companies = ["google", "microsoft", "amazon", "meta", "apple", "netflix", "uber", "flipkart", "razorpay", "zerodha", "swiggy", "zomato", "ubisoft"]
        service_companies = ["tcs", "infosys", "wipro", "cognizant", "accenture", "capgemini", "tech mahindra", "hcl"]
        
        if not company_name:
            return "startup"
            
        name_lower = company_name.lower()
        for pc in product_companies:
            if pc in name_lower: return "product"
        for sc in service_companies:
            if sc in name_lower: return "service"
        return "startup"

    def _extract_skills(self, description: str) -> List[str]:
        """Extract skills from job description"""
        if not description:
            return ["Communication", "Problem Solving"]
            
        common_skills = [
            "Python", "Java", "JavaScript", "React", "Node.js", "SQL", "AWS", "Docker",
            "Kubernetes", "Git", "MongoDB", "PostgreSQL", "TypeScript", "Angular", "Vue.js",
            "Django", "FastAPI", "Flask", "Spring", "Machine Learning", "TensorFlow", "PyTorch",
            "HTML", "CSS", "Linux", "DevOps", "CI/CD", "REST API", "GraphQL", "Redis", "C++", "C#", "Go", "Rust"
        ]
        
        found_skills = []
        desc_lower = description.lower()
        for skill in common_skills:
            if skill.lower() in desc_lower:
                found_skills.append(skill)
        
        return found_skills[:6] if found_skills else ["Tech Skills"]

# Global instance
job_service = JobService()
