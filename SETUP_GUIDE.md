# 🚀 CareerFit AI - Setup & Usage Guide

## ✅ What We Fixed

### 1. **Resume Upload Now Works!**
- ✅ Real PDF text extraction using PDF.js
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

### Step 1: Install Dependencies

```bash
cd /Users/sujay/careerfitAI-APP/backend
pip install -r requirements.txt
```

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

**Option B: Direct in Code**
Edit `backend/services/ai_service.py` line 14:
```python
self.api_key = "your-actual-api-key-here"
```

### Step 4: Start the Backend Server

```bash
cd /Users/sujay/careerfitAI-APP/backend
uvicorn main:app --reload --port 8000
```

You should see:
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete.
```

### Step 5: Start the Frontend

**Option A: Using Python HTTP Server**
```bash
cd /Users/sujay/careerfitAI-APP/frontend
python3 -m http.server 3000
```

**Option B: Using Live Server (VS Code)**
- Right-click on `index.html`
- Select "Open with Live Server"

### Step 6: Open in Browser

Navigate to: `http://localhost:3000`

## 📝 How to Use Resume Upload

### 1. **Upload Your Resume**
- Click on the "Resume" section in navigation
- Drag & drop your PDF resume OR click to browse
- Supported formats: PDF, DOC, DOCX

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
Frontend extracts text using PDF.js
    ↓
Sends to backend API (/api/ai/analyze-resume)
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
- Check if backend server is running on port 8000
- Verify the API URL in `frontend/js/api.js` (should be `http://localhost:8000/api`)
- The app will still work with fallback analysis

### Issue: Backend not starting
**Solution:**
```bash
# Install dependencies
pip install fastapi uvicorn google-generativeai python-multipart

# Run server
uvicorn main:app --reload --port 8000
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
