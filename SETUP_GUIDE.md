# 🚀 CareerFit AI - Setup & Usage Guide

## ✅ What We Fixed

### 1. **Resume Upload Now Works!**
- ✅ Backend text extraction for PDF, DOCX (including tables), and UTF-8 TXT
- ✅ Actual file processing (not mock data)
- ✅ Integration with backend AI API
- ✅ Intelligent fallback when API is unavailable

### 2. **AI-Powered Analysis**
- ✅ Extracts skills from your resume
- ✅ Calculates ATS score (0-100)
- ✅ Identifies missing keywords
- ✅ Provides actionable recommendations
- ✅ **NEW:** Generates personalized learning roadmap
- ✅ **NEW:** Suggests skills to upgrade

### 3. **Smart Fallback System**
- Works even without Gemini API key
- Uses intelligent keyword matching
- Provides useful analysis offline

## 🛠️ Setup Instructions

### Vercel deployment (two services)

Use the repository root as the Vercel project's Root Directory. The root
`vercel.json` defines `backend` (FastAPI, `backend/main.py:app`) and `frontend`
(static HTML/CSS/JavaScript, no framework or build step). `/api` and `/api/*`
route to the backend with the prefix preserved; all other paths route to the
frontend. API documentation is at `/api/docs`, with the schema at
`/api/openapi.json`; `/api/health` is a process health check, not a database check.

No service bindings are needed in this layout: JavaScript runs in the browser
and calls the public, same-origin `/api` endpoints. The frontend has no server
function that can consume a binding. Neither service calls the other internally.
Do not create a `BACKEND_URL` environment variable for browser code. If a server
proxy is introduced later, declare its binding on the calling service and read
the injected URL only inside a runtime function.

Set `OPENWEBNINJA_API_KEY`, optional `GEMINI_API_KEY`/`GEMINI_MODEL`, and a hosted
`MONGODB_URI` in Vercel's project environment settings for each deployment
environment. MongoDB is external infrastructure, not a Vercel HTTP service.
The localhost MongoDB default is only for local development. Keep real keys in
environment settings; `.vercelignore` excludes local secrets and virtualenvs.

The frontend includes a dependency-free npm manifest and lockfile so Vercel CLI
can start its development command. This command requires `python3` and uses the
port assigned by Vercel; deployed frontend files are served statically.

Test the services together from the repository root with a current Vercel CLI:

```bash
vercel dev --local
```

`vercel dev` also works when authenticated. Open the URL printed by the CLI and
check `/`, `/login.html`, `/api/health`, and `/api/docs`. Browser API calls use
relative URLs and need the shared origin; a separate static server on port 3000
does not forward `/api` requests. After routing confirmation, deploy this root
directory as one Vercel project.

Existing application limitations remain: authentication uses an in-memory user
store and a hardcoded JWT signing key, so it needs persistent storage and secret
configuration before production use. The legacy Google OAuth callback also has
placeholder provider credentials; configure Google OAuth and authorized origins
for the deployment before relying on Google sign-in. The deployment configuration
does not provision MongoDB or configure third-party providers.

References: [Vercel Services](https://vercel.com/docs/services),
[routing](https://vercel.com/docs/services/routing), and
[bindings](https://vercel.com/docs/services/bindings).

### Step 1: Install Dependencies

```bash
cd /Users/sujay/careerfitAI-APP
uv venv --python 3.12 .venv
uv pip install --python .venv/bin/python -r backend/requirements.txt
source .venv/bin/activate
```

### Job Search API Configuration

Set `OPENWEBNINJA_API_KEY` in `backend/.env` using your OpenWeb Ninja key
(see `backend/.env.example`). Restart the backend after changing it.
The backend sends this key in `X-API-Key` to
`https://api.openwebninja.com/jsearch/search-v2`.
Real searches report API failures or empty results directly; demo jobs remain
available through the frontend's **View Demo Jobs** button.

### Step 2: Get Google Gemini API Key (Optional but Recommended)

1. Go to: https://makersuite.google.com/app/apikey
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy the API key

### Step 3: Configure API Key

**Option A: Environment Variable (Recommended)**
```bash
export GEMINI_API_KEY="your-api-key-here"
```

**Option B: Backend environment file**
Add these values to `backend/.env` (keep your existing job-search key):
```dotenv
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.8-flash
```

Restart the backend after changing configuration. Resume feedback uses the
`google-genai` SDK with a 30-second request timeout. If Gemini is unavailable,
results are explicitly labelled as a local keyword check, not an ATS prediction.

### Step 4: Start the Backend Server

```bash
cd /Users/sujay/careerfitAI-APP/backend
../.venv/bin/python -m uvicorn main:app --reload --port 8000
```

You should see:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete.
```

### Step 5: Start the Frontend

For the single-process Uvicorn workflow above, FastAPI also serves the frontend
when running locally with the sibling `frontend` directory present. No second
server is needed. Use `vercel dev --local` instead to test the two-service layout.

### Step 6: Open in Browser

Navigate to `http://127.0.0.1:8000/` for Uvicorn, or the URL printed by Vercel CLI.

## 📝 How to Use Resume Upload

### 1. **Upload Your Resume**
- Click on the "Resume" section in navigation
- Drag & drop your PDF resume OR click to browse
- Supported formats: text-based PDF, DOCX, and UTF-8 TXT, up to 5 MB
- Convert legacy DOC files to DOCX/PDF. Scanned PDFs need OCR before upload.

### 2. **Analyze**
- Click the "Analyze Resume" button
- Wait 2-3 seconds for processing

### 3. **View Results**
You'll see:
- **ATS Score**: Your resume's compatibility score (0-100)
- **Skills Found**: All technical skills extracted from your resume
- **Missing Keywords**: Important skills you should add
- **Recommendations**: Specific improvements to make
- **Learning Roadmap**: Personalized step-by-step learning plan

### 4. **Example Output**

```
ATS Score: 78/100 ⭐

Skills Found:
[Python] [JavaScript] [React] [Node.js] [SQL] [Git]

Missing Keywords:
[Docker] [AWS] [CI/CD] [Kubernetes] [TypeScript]

Recommendations:
✓ Add quantifiable achievements (e.g., "Improved performance by 40%")
✓ Include software developer specific keywords
✓ Add a professional summary highlighting key skills
✓ List relevant projects with tech stack details
✓ Include certifications if any

Learning Roadmap:
Phase 1: Foundation (2-3 weeks)
  → Master Docker
  → Resources: Official Documentation, YouTube Tutorials, Practice Projects

Phase 2: Intermediate (3-4 weeks)
  → Build projects with AWS
  → Resources: Udemy Courses, Real-world Projects, GitHub Repositories

Phase 3: Advanced (4-6 weeks)
  → System design and best practices
  → Resources: System Design Courses, LeetCode, Open Source Contributions
```

## 🎯 Features Overview

### Resume Analysis Features:
1. **PDF Text Extraction** - Automatically reads your PDF resume
2. **ATS Score Calculation** - Shows how well your resume matches job requirements
3. **Skill Detection** - Identifies all technical skills in your resume
4. **Keyword Analysis** - Finds missing important keywords
5. **Smart Recommendations** - Actionable suggestions to improve
6. **Personalized Roadmap** - Custom learning path based on your skills
7. **Skill Upgrade Suggestions** - What to learn next for career growth

### How It Works:

```
User uploads PDF
    ↓
Sends to backend API (/api/ai/analyze-resume)
    ↓
Backend extracts readable text with pypdf or python-docx
    ↓
AI Service analyzes with Gemini (or fallback)
    ↓
Returns: Score, Skills, Keywords, Recommendations, Roadmap
    ↓
Frontend displays beautiful results with animations
```

## 🔧 Troubleshooting

### Issue: "Could not extract text from resume"
**Solution:** 
- Make sure you're uploading a valid PDF file
- Try a different PDF (some PDFs are image-based and won't work)
- Use a text-based PDF resume

### Issue: "API not available" warning
**Solution:**
- Check `/api/health` on the same origin as the page
- Verify the API URL in `frontend/js/api.js` is `/api`
- Use `vercel dev --local` or the single-process Uvicorn workflow above
- The app will still work with fallback analysis

### Issue: Backend not starting
**Solution:**
```bash
# Install dependencies
uv pip install --python ../.venv/bin/python -r requirements.txt

# Run server
../.venv/bin/python -m uvicorn main:app --reload --port 8000
```

### Issue: CORS errors in browser console
**Solution:** Backend already has CORS enabled. Make sure:
- Backend is running on port 8000
- Frontend is on a different port (e.g., 3000)

## 🎨 Testing the Feature

### Test with a Sample Resume:

Create a simple text file `test_resume.txt`:
```
John Doe
Software Developer

Skills:
- Python, JavaScript, React
- Node.js, Express, MongoDB
- Git, HTML, CSS

Experience:
Software Developer at TechCorp
- Built web applications using React and Node.js
- Improved performance by 40%
- Worked with team of 5 developers

Education:
B.Tech in Computer Science
```

Save as PDF and upload to test!

## 📊 API Endpoints Used

- `POST /api/ai/analyze-resume` - Main resume analysis endpoint
  - Accepts: `multipart/form-data` with `file` and `target_role`
  - Returns: JSON with analysis results

## 🚀 Next Steps

1. **Upload your real resume** and see the analysis
2. **Follow the roadmap** suggestions to improve your skills
3. **Update your resume** based on recommendations
4. **Re-analyze** to see your improved score!

## 💡 Pro Tips

1. **Use a text-based PDF** - Not a scanned image
2. **Include keywords** from job descriptions you're targeting
3. **Add quantifiable achievements** - Numbers stand out to ATS
4. **Keep it updated** - Re-analyze after making changes
5. **Follow the roadmap** - It's personalized to your current skills!

---

**Need Help?** Check the browser console (F12) for detailed error messages.

**Want AI Analysis?** Add your Gemini API key for smarter, more detailed analysis!
