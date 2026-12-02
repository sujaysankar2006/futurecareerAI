"""
Job Discovery Service - Integrates with OpenWeb Ninja JSearch for real job listings
"""

import requests
import asyncio
from typing import Optional, List, Dict
from datetime import datetime, timedelta
from pathlib import Path
from dotenv import load_dotenv
import os

class JobService:
    def __init__(self):
        load_dotenv(Path(__file__).resolve().parents[1] / ".env")
        self.api_key = os.getenv("OPENWEBNINJA_API_KEY", "")
        self.base_url = "https://api.openwebninja.com/jsearch/search-v2"
        self.headers = {"X-API-Key": self.api_key}

        # In-memory storage for jobs (mocking a database)
        self.processed_jobs: Dict[str, Dict] = {}
        self.new_jobs_count = 0
        self.timeout = 30.0 # Reduced timeout for better responsiveness
        
        # Cache for search results (query_key -> (timestamp, data))
        self.search_cache: Dict[tuple, tuple[datetime, Dict]] = {}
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

    async def _fetch_search(self, params: Dict) -> Dict:
        if not self.api_key:
            return {"success": False, "error": "Set OPENWEBNINJA_API_KEY in backend/.env and restart the backend."}
        cache_key = tuple(sorted(params.items()))
        if cache_key in self.search_cache:
            ts, cached_data = self.search_cache[cache_key]
            if datetime.now() - ts < self.cache_ttl:
                return cached_data
        try:
            response = await asyncio.to_thread(
                requests.get, self.base_url, headers=self.headers,
                params=params, timeout=self.timeout
            )
            if response.status_code != 200:
                messages = {
                    401: "OpenWeb Ninja rejected the API key. Check OPENWEBNINJA_API_KEY.",
                    403: "OpenWeb Ninja denied access. Check the key and JSearch subscription.",
                    429: "OpenWeb Ninja quota or rate limit reached. Check your plan or try again later.",
                }
                return {"success": False, "error": messages.get(
                    response.status_code, f"OpenWeb Ninja API error: {response.status_code}"
                )}
            payload = response.json()
            if not isinstance(payload, dict) or payload.get("status") != "OK":
                return {"success": False, "error": "OpenWeb Ninja returned an unsuccessful response."}
            data = payload.get("data")
            if not isinstance(data, dict) or not isinstance(data.get("jobs"), list):
                return {"success": False, "error": "OpenWeb Ninja returned an unexpected job response."}
            jobs = data["jobs"]
            if not all(isinstance(job, dict) for job in jobs):
                return {"success": False, "error": "OpenWeb Ninja returned invalid job listings."}
            processed = self._process_job_batch(jobs)
            result = {
                "success": True, "data": processed, "total_found": len(processed),
                "cursor": data.get("cursor")
            }
            self.search_cache[cache_key] = (datetime.now(), result)
            return result
        except requests.exceptions.JSONDecodeError:
            return {"success": False, "error": "OpenWeb Ninja returned invalid JSON."}
        except requests.Timeout:
            return {"success": False, "error": "OpenWeb Ninja request timed out. Please try again."}
        except requests.RequestException:
            return {"success": False, "error": "Unable to connect to OpenWeb Ninja. Please try again."}
        except ValueError:
            return {"success": False, "error": "OpenWeb Ninja returned invalid JSON."}

    async def search_jobs(
        self, query: str = "software developer", location: str = "us",
        page: int = 1, num_pages: int = 1, country: str = "us",
        date_posted: str = "all", cursor: Optional[str] = None
    ) -> Dict:
        """Search JSearch v2; subsequent pages use the returned cursor."""
        if page < 1 or not 1 <= num_pages <= 20:
            return {"success": False, "error": "page must be positive and num_pages must be between 1 and 20."}
        if page > 1 and not cursor:
            return {"success": False, "error": "JSearch v2 requires a cursor for subsequent pages."}
        date_map = {
            "yesterday": "3days", "last 3 days": "3days",
            "last week": "week", "7days": "week", "last month": "month"
        }
        date_value = date_map.get(date_posted.lower(), date_posted.lower())
        if date_value not in {"all", "today", "3days", "week", "month"}:
            return {"success": False, "error": "Unsupported date filter."}
        params = {
            "query": f"{query} in {location}" if location else query,
            "num_pages": str(num_pages), "country": country,
            "date_posted": date_value
        }
        if cursor:
            params["cursor"] = cursor
        return await self._fetch_search(params)

    async def get_company_jobs(
        self, company: str, locality: str = "in", start: int = 1,
        cursor: Optional[str] = None
    ) -> Dict:
        if start != 1 and not cursor:
            return {"success": False, "error": "JSearch v2 requires a cursor for subsequent pages."}
        params = {"query": f"jobs at {company}", "num_pages": "1", "country": locality}
        if cursor:
            params["cursor"] = cursor
        return await self._fetch_search(params)

    def _process_job_batch(self, jobs: List[Dict]) -> List[Dict]:
        """Deduplicate and format a batch of jobs"""
        batch = []
        seen = set()
        new_count = 0
        for job in jobs:
            job_id = job.get("job_id")
            if not job_id or job_id in seen:
                continue
            seen.add(job_id)
            is_new = job_id not in self.processed_jobs
            formatted_job = self.format_job_listing(job)
            formatted_job.update(
                is_new=is_new, is_active=True, last_seen=datetime.utcnow().isoformat()
            )
            self.processed_jobs[job_id] = formatted_job
            batch.append(formatted_job)
            new_count += int(is_new)
        self.new_jobs_count = new_count
        return batch

    async def fetch_jobs_daily(self):
        """Background task simulation to fetch jobs for all sectors"""
        all_new_jobs = []
        for sector, search_terms in self.sectors.items():
            result = await self.search_jobs(query=f"{search_terms} jobs", date_posted="today")
            if result["success"]:
                all_new_jobs.extend(job for job in result["data"] if job.get("is_new"))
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
            "type": (job.get("job_employment_type") or "Fulltime").lower(),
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
            "description": (job.get("job_description") or "No description available.")[:500] + "...",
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
        desc = (job.get("job_description") or "").lower()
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
