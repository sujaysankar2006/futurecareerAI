"""Synthetic resume tests. No private documents or external AI calls."""

import json
import unittest
from io import BytesIO
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from docx import Document
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pypdf import PdfWriter
from pypdf.generic import DictionaryObject, NameObject, DecodedStreamObject
from google.genai.errors import ClientError

from api.ai import router
from services.ai_service import AIService, ai_service
from services.resume_parser import MAX_RESUME_BYTES, ResumeParseError, extract_resume_text


RESUME = (
    "Synthetic Candidate - Software Developer. Skills: Python, FastAPI, SQL, JavaScript. "
    "Projects: Built a REST API with automated Testing and Docker deployment. "
    "Education: Bachelor of Engineering in Computer Science. Experience: Student projects."
)


def pdf_bytes(text=RESUME, password=None):
    writer = PdfWriter()
    page = writer.add_blank_page(width=612, height=792)
    if text:
        font = DictionaryObject({NameObject('/Type'): NameObject('/Font'),
                                 NameObject('/Subtype'): NameObject('/Type1'),
                                 NameObject('/BaseFont'): NameObject('/Helvetica')})
        page[NameObject('/Resources')] = DictionaryObject({
            NameObject('/Font'): DictionaryObject({NameObject('/F1'): font})
        })
        stream = DecodedStreamObject()
        stream.set_data(f'BT /F1 10 Tf 20 700 Td ({text}) Tj ET'.encode())
        page[NameObject('/Contents')] = writer._add_object(stream.flate_encode())
    if password:
        writer.encrypt(password)
    buffer = BytesIO()
    writer.write(buffer)
    return buffer.getvalue()


def docx_bytes():
    document = Document()
    document.add_paragraph(RESUME)
    document.add_table(rows=1, cols=1).cell(0, 0).text = 'Table skills: PostgreSQL'
    buffer = BytesIO()
    document.save(buffer)
    return buffer.getvalue()


class ResumeParserTests(unittest.TestCase):
    def test_compressed_pdf_extracts_text_not_binary(self):
        self.assertIn('Python, FastAPI', extract_resume_text(pdf_bytes(), 'RESUME.PDF'))

    def test_docx_includes_tables(self):
        text = extract_resume_text(docx_bytes(), 'resume.docx')
        self.assertIn('Python, FastAPI', text)
        self.assertIn('PostgreSQL', text)

    def test_utf8_text(self):
        self.assertEqual(extract_resume_text(RESUME.encode('utf-8-sig'), 'resume.txt'), RESUME)

    def test_unreadable_files_have_actionable_errors(self):
        cases = [(pdf_bytes(text=''), 'scan.pdf', 'OCR'),
                 (pdf_bytes(password='secret'), 'locked.pdf', 'password'),
                 (b'not a pdf', 'broken.pdf', 'Re-export'),
                 (b'old doc', 'resume.doc', 'DOCX'),
                 (b'short', 'short.txt', '100 characters'),
                 (b'\xff' * 150, 'bad.txt', 'UTF-8'),
                 (b'', 'empty.docx', 'empty')]
        for data, filename, message in cases:
            with self.subTest(filename=filename):
                with self.assertRaisesRegex(ResumeParseError, message):
                    extract_resume_text(data, filename)


class ResumeRouteTests(unittest.TestCase):
    def setUp(self):
        app = FastAPI()
        app.include_router(router, prefix='/api')
        self.client = TestClient(app)

    def test_formats_reach_analysis_as_readable_text(self):
        for name, data in [('resume.pdf', pdf_bytes()), ('resume.docx', docx_bytes()),
                           ('resume.txt', RESUME.encode())]:
            with self.subTest(name=name):
                with patch.object(ai_service, 'api_key', ''):
                    response = self.client.post('/api/ai/analyze-resume',
                        files={'file': (name, data)},
                        data={'target_role': 'backend', 'job_description': 'Python Docker Redis'})
                self.assertEqual(response.status_code, 200)
                body = response.json()
                self.assertEqual(body['analysis_mode'], 'local')
                self.assertIn('Python', body['data']['skills'])
                self.assertIn('Redis', body['data']['missing_keywords'])
                self.assertIn('keyword', body['notice'])

    def test_invalid_file_does_not_reach_ai(self):
        with patch.object(ai_service, 'analyze_resume', new=AsyncMock()) as analyze:
            for name, data, status in [('bad.pdf', b'broken', 400),
                                       ('big.txt', b'x' * (MAX_RESUME_BYTES + 1), 413)]:
                response = self.client.post('/api/ai/analyze-resume', files={'file': (name, data)})
                self.assertEqual(response.status_code, status)
                self.assertTrue(response.json()['detail'])
            analyze.assert_not_awaited()


class ResumeAITests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.service = AIService()
        self.service.api_key = 'synthetic-key'

    async def test_ai_json_is_validated(self):
        payload = {'ats_score': 75, 'skills_match': {'matched': ['Python']},
                   'recommendations': ['Describe project outcomes']}
        with patch.object(self.service, '_generate_content', new=AsyncMock(
                return_value=SimpleNamespace(text=json.dumps(payload)))) as generate:
            result = await self.service.analyze_resume(RESUME, 'backend', 'Python Redis')
        self.assertEqual(result['analysis_mode'], 'ai')
        self.assertEqual(result['data']['ats_score'], 75)
        self.assertIn('Python Redis', generate.call_args.args[0])

    async def test_provider_and_validation_failures_use_labelled_local_result(self):
        for mock in [AsyncMock(side_effect=TimeoutError()),
                     AsyncMock(return_value=SimpleNamespace(text='not json')),
                     AsyncMock(return_value=SimpleNamespace(text='{"ats_score": 900}'))]:
            with patch.object(self.service, '_generate_content', new=mock):
                result = await self.service.analyze_resume(RESUME, 'backend', 'Python Redis')
            self.assertEqual(result['analysis_mode'], 'local')
            self.assertEqual(result['data']['ats_score'], 50)

    async def test_local_analysis_does_not_invent_skills_or_match_java_in_javascript(self):
        self.service.api_key = ''
        result = await self.service.analyze_resume('JavaScript developer', job_description='Java Python')
        self.assertEqual(result['data']['skills'], ['JavaScript'])
        self.assertEqual(result['data']['ats_score'], 0)
        result = await self.service.analyze_resume('Experienced writer and editor')
        self.assertEqual(result['data']['skills'], [])

    async def test_chat_uses_updated_client(self):
        with patch.object(self.service, '_generate_content', new=AsyncMock(
                return_value=SimpleNamespace(text='Synthetic response'))):
            self.assertEqual((await self.service.chat_response('Hello'))['data']['response'], 'Synthetic response')

    async def test_invalid_key_explains_local_mode_without_exposing_provider_details(self):
        error = ClientError(400, {'error': {'message': 'private-provider-details',
                            'details': [{'reason': 'API_KEY_INVALID'}]}})
        with patch.object(self.service, '_generate_content', new=AsyncMock(side_effect=error)):
            result = await self.service.analyze_resume(RESUME)
        self.assertEqual(result['analysis_mode'], 'local')
        self.assertIn('authentication failed', result['notice'])
        self.assertNotIn('private-provider-details', result['notice'])
