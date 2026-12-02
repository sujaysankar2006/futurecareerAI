"""Extract resume text locally before analysis."""

from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

from docx import Document
from docx.table import Table
from pypdf import PdfReader

MAX_RESUME_BYTES = 5 * 1024 * 1024
SUPPORTED_EXTENSIONS = {".pdf", ".docx", ".txt"}


class ResumeParseError(ValueError):
    pass


def extract_resume_text(content: bytes, filename: str) -> str:
    extension = Path(filename or "").suffix.lower()
    if extension == ".doc":
        raise ResumeParseError("Legacy DOC files are not supported. Save your resume as DOCX or PDF and upload it again.")
    if extension not in SUPPORTED_EXTENSIONS:
        raise ResumeParseError("Please upload a PDF, DOCX, or UTF-8 TXT resume.")
    if len(content) > MAX_RESUME_BYTES:
        raise ResumeParseError("Resume must be 5 MB or smaller.")
    if not content:
        raise ResumeParseError("The uploaded file is empty.")

    try:
        if extension == ".pdf":
            reader = PdfReader(BytesIO(content))
            if reader.is_encrypted and not reader.decrypt(""):
                raise ResumeParseError("This PDF is password-protected. Upload an unlocked copy.")
            if len(reader.pages) > 30:
                raise ResumeParseError("Please upload a resume with no more than 30 pages.")
            text = "\n".join(page.extract_text() or "" for page in reader.pages)
            if not text.strip():
                raise ResumeParseError("No readable text was found in this PDF. For scanned resumes, use OCR or upload a text-based PDF or DOCX.")
        elif extension == ".docx":
            with ZipFile(BytesIO(content)) as archive:
                if sum(entry.file_size for entry in archive.infolist()) > 30 * 1024 * 1024:
                    raise ResumeParseError("This DOCX expands beyond the supported size. Export it as PDF and try again.")
            document = Document(BytesIO(content))
            parts = []
            for block in document.iter_inner_content():
                if isinstance(block, Table):
                    parts.extend(" | ".join(cell.text for cell in row.cells) for row in block.rows)
                else:
                    parts.append(block.text)
            text = "\n".join(parts)
        else:
            text = content.decode("utf-8-sig")
    except ResumeParseError:
        raise
    except Exception as exc:
        raise ResumeParseError("The resume could not be read. Re-export it as PDF, DOCX, or UTF-8 TXT and try again.") from exc

    text = text.replace("\x00", "").strip()
    if len(text) < 100:
        raise ResumeParseError("Not enough readable resume text was found (at least 100 characters required).")
    return text
