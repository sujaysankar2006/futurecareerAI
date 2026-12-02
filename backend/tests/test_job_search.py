"""Regression checks for the OpenWeb Ninja integration; no network calls."""

import unittest
from unittest.mock import AsyncMock, Mock, patch

import requests
from fastapi import FastAPI
from fastapi.testclient import TestClient

from api.jobs import router
from services.job_service import JobService


JOB = {
    "job_id": "test-job", "job_title": "Python Developer",
    "employer_name": "Example", "job_description": None,
    "job_employment_type": None,
}


class JobSearchTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        with patch.dict("os.environ", {"OPENWEBNINJA_API_KEY": "test-key"}):
            self.service = JobService()

    async def test_v2_request_response_cache_and_cursor(self):
        response = Mock(status_code=200)
        response.json.return_value = {
            "status": "OK", "data": {"jobs": [JOB, JOB], "cursor": "next-page"}
        }
        with patch("services.job_service.requests.get", return_value=response) as get:
            result = await self.service.search_jobs("developer jobs", "chicago", date_posted="last week")
            self.assertTrue(result["success"])
            self.assertEqual(len(result["data"]), 1)
            self.assertEqual(result["data"][0]["title"], "Python Developer")
            self.assertEqual(result["cursor"], "next-page")
            self.assertEqual(get.call_args.args[0], "https://api.openwebninja.com/jsearch/search-v2")
            self.assertEqual(get.call_args.kwargs["headers"], {"X-API-Key": "test-key"})
            params = get.call_args.kwargs["params"]
            self.assertEqual(params["query"], "developer jobs in chicago")
            self.assertEqual(params["date_posted"], "week")
            self.assertNotIn("page", params)
            await self.service.search_jobs("developer jobs", "chicago", date_posted="last week")
            self.assertEqual(get.call_count, 1)
            # Previously seen listings must still appear for another query/page.
            second = await self.service.search_jobs("python", cursor="next-page", page=2)
            self.assertEqual(len(second["data"]), 1)
            self.assertFalse(second["data"][0]["is_new"])
            self.assertEqual(get.call_args.kwargs["params"]["cursor"], "next-page")

    async def test_provider_failures_are_not_cached(self):
        for status, expected in [(401, "key"), (403, "subscription"), (429, "quota"), (500, "500")]:
            with self.subTest(status=status):
                with patch("services.job_service.requests.get", return_value=Mock(status_code=status)):
                    result = await self.service.search_jobs()
                self.assertFalse(result["success"])
                self.assertIn(expected, result["error"])
        self.assertFalse(self.service.search_cache)

    async def test_timeout_and_bad_responses(self):
        for error in [requests.Timeout(), requests.ConnectionError(), ValueError()]:
            with patch("services.job_service.requests.get", side_effect=error):
                self.assertFalse((await self.service.search_jobs())["success"])
        for payload in [{"status": "ERROR"}, {"status": "OK", "data": []},
                        {"status": "OK", "data": {"jobs": ["invalid"]}}]:
            response = Mock(status_code=200)
            response.json.return_value = payload
            with patch("services.job_service.requests.get", return_value=response):
                self.assertFalse((await self.service.search_jobs())["success"])

    async def test_invalid_configuration_does_not_call_provider(self):
        with patch("services.job_service.requests.get") as get:
            self.assertFalse((await self.service.search_jobs(page=2))["success"])
            self.assertFalse((await self.service.search_jobs(num_pages=21))["success"])
            self.service.api_key = ""
            self.assertFalse((await self.service.search_jobs())["success"])
            get.assert_not_called()

    async def test_company_uses_v2(self):
        response = Mock(status_code=200)
        response.json.return_value = {"status": "OK", "data": {"jobs": [JOB]}}
        with patch("services.job_service.requests.get", return_value=response) as get:
            result = await self.service.get_company_jobs("Example")
            self.assertEqual(result["data"][0]["company"], "Example")
            self.assertEqual(get.call_args.kwargs["params"]["query"], "jobs at Example")


class JobRouteTests(unittest.TestCase):
    def setUp(self):
        app = FastAPI()
        app.include_router(router, prefix="/api")
        self.client = TestClient(app)

    def test_errors_and_empty_results_never_become_demo_jobs(self):
        for result in [{"success": False, "error": "Quota reached"},
                       {"success": True, "data": [], "cursor": None}]:
            with patch("api.jobs.job_service.search_jobs", new=AsyncMock(return_value=result)):
                body = self.client.get("/api/jobs/search/real").json()
                self.assertEqual(body["success"], result["success"])
                self.assertEqual(body["data"], [])
                self.assertNotIn("is_offline", body)

    def test_company_jobs_are_not_formatted_twice(self):
        job = {"id": "test-job", "title": "Python Developer", "company": "Example"}
        result = {"success": True, "data": [job], "cursor": "next-page"}
        with patch("api.jobs.job_service.get_company_jobs", new=AsyncMock(return_value=result)):
            body = self.client.get("/api/jobs/company/Example").json()
            self.assertEqual(body["data"], [job])
            self.assertEqual(body["cursor"], "next-page")


if __name__ == "__main__":
    unittest.main()
