// ===== Career Fit AI - Main Application =====

// ===== Global State =====
const state = {
    currentQuestion: 1,
    totalQuestions: 6,
    assessmentData: {},
    savedJobs: JSON.parse(localStorage.getItem('savedJobs') || '[]'),
    currentRole: 'fullstack'
};

// ===== DOM Ready =====
document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initThemeToggle();
    initAssessment();
    initResumeUpload();
    initRoadmap();
    initJobs();
    initInterview();
    initInterviewPrep();
    initChat();
    initAnimations();
});

// ===== Navigation =====
function initNavigation() {
    const navbar = document.getElementById('navbar');
    const navLinks = document.querySelectorAll('.nav-link');

    // Scroll effect
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            navbar.classList.add('scrolled');
        } else {
            navbar.classList.remove('scrolled');
        }
    });

    // Active link update on scroll
    const sections = document.querySelectorAll('section[id]');
    window.addEventListener('scroll', () => {
        let current = '';
        sections.forEach(section => {
            const sectionTop = section.offsetTop - 100;
            if (window.scrollY >= sectionTop) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${current}`) {
                link.classList.add('active');
            }
        });
    });

    // Animate stats on load
    animateStats();
}

function scrollToSection(sectionId) {
    document.getElementById(sectionId).scrollIntoView({ behavior: 'smooth' });
}

function animateStats() {
    const statNumbers = document.querySelectorAll('.stat-number');
    statNumbers.forEach(stat => {
        const target = parseInt(stat.dataset.count);
        let current = 0;
        const increment = target / 50;
        const timer = setInterval(() => {
            current += increment;
            if (current >= target) {
                stat.textContent = target.toLocaleString() + (stat.closest('.stat-item').querySelector('.stat-label').textContent.includes('%') ? '%' : '+');
                clearInterval(timer);
            } else {
                stat.textContent = Math.floor(current).toLocaleString();
            }
        }, 30);
    });
}

// ===== Theme Toggle =====
function initThemeToggle() {
    const themeToggle = document.getElementById('themeToggle');
    const savedTheme = localStorage.getItem('theme') || 'dark';

    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);

    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme);
    });
}

function updateThemeIcon(theme) {
    const icon = document.querySelector('#themeToggle i');
    icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

// ===== Assessment Form =====
function initAssessment() {
    const form = document.getElementById('assessmentForm');
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const submitBtn = document.getElementById('submitBtn');

    // Handle radio button changes for conditional fields
    document.querySelectorAll('input[name="knowsProgramming"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            const languagesDiv = document.getElementById('programmingLanguages');
            if (e.target.value === 'yes' || e.target.value === 'learning') {
                languagesDiv.style.display = 'block';
            } else {
                languagesDiv.style.display = 'none';
            }
        });
    });

    document.querySelectorAll('input[name="experience"]').forEach(radio => {
        radio.addEventListener('change', (e) => {
            const detailsDiv = document.getElementById('experienceDetails');
            if (e.target.value !== 'none') {
                detailsDiv.style.display = 'block';
            } else {
                detailsDiv.style.display = 'none';
            }
        });
    });

    // Navigation
    nextBtn.addEventListener('click', () => {
        if (validateCurrentQuestion()) {
            if (state.currentQuestion < state.totalQuestions) {
                state.currentQuestion++;
                updateQuestionDisplay();
            }
        }
    });

    prevBtn.addEventListener('click', () => {
        if (state.currentQuestion > 1) {
            state.currentQuestion--;
            updateQuestionDisplay();
        }
    });

    // Form submission
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        collectFormData();
        generateResults();
    });
}

function validateCurrentQuestion() {
    const currentCard = document.querySelector(`.question-card[data-question="${state.currentQuestion}"]`);
    const requiredInputs = currentCard.querySelectorAll('input[required]');

    for (let input of requiredInputs) {
        if (input.type === 'radio') {
            const name = input.name;
            const checked = currentCard.querySelector(`input[name="${name}"]:checked`);
            if (!checked) {
                showNotification('Please select an option', 'warning');
                return false;
            }
        }
    }
    return true;
}

function updateQuestionDisplay() {
    // Update cards
    document.querySelectorAll('.question-card').forEach(card => {
        card.classList.remove('active');
    });
    document.querySelector(`.question-card[data-question="${state.currentQuestion}"]`).classList.add('active');

    // Update progress bar
    const progressPercentage = (state.currentQuestion / state.totalQuestions) * 100;
    document.querySelector('.progress-fill').style.setProperty('--progress', `${progressPercentage}%`);
    document.querySelector('.progress-fill::after') &&
        document.querySelector('.progress-fill').setAttribute('style', `--after-width: ${progressPercentage}%`);

    // Update step indicators
    document.querySelectorAll('.progress-steps .step').forEach((step, index) => {
        step.classList.remove('active', 'completed');
        if (index + 1 === state.currentQuestion) {
            step.classList.add('active');
        } else if (index + 1 < state.currentQuestion) {
            step.classList.add('completed');
        }
    });

    // Update buttons
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const submitBtn = document.getElementById('submitBtn');

    prevBtn.style.visibility = state.currentQuestion === 1 ? 'hidden' : 'visible';

    if (state.currentQuestion === state.totalQuestions) {
        nextBtn.style.display = 'none';
        submitBtn.style.display = 'flex';
    } else {
        nextBtn.style.display = 'flex';
        submitBtn.style.display = 'none';
    }

    // Update progress fill
    const progressFill = document.querySelector('.progress-fill');
    progressFill.style.cssText = `--progress: ${progressPercentage}%`;
}

function collectFormData() {
    const form = document.getElementById('assessmentForm');
    const formData = new FormData(form);

    state.assessmentData = {
        status: formData.get('status'),
        knowsProgramming: formData.get('knowsProgramming'),
        languages: formData.getAll('languages'),
        interests: formData.getAll('interests'),
        experience: formData.get('experience'),
        experienceDescription: formData.get('experienceDescription'),
        graduationYear: formData.get('graduationYear'),
        companyTypes: formData.getAll('companyType'),
        dreamCompany: formData.get('dreamCompany')
    };
}

function generateResults() {
    const resultsSection = document.getElementById('results');
    const resultsContainer = document.getElementById('resultsContainer');

    // Analyze and generate recommendations
    const recommendations = analyzeProfile(state.assessmentData);

    resultsContainer.innerHTML = `
        <div class="results-grid">
            <div class="result-card match-score">
                <div class="match-ring">
                    <svg viewBox="0 0 100 100">
                        <circle class="match-bg" cx="50" cy="50" r="45"></circle>
                        <circle class="match-fill" cx="50" cy="50" r="45" style="stroke-dashoffset: ${283 - (283 * recommendations.matchScore / 100)}"></circle>
                    </svg>
                    <div class="match-value">${recommendations.matchScore}%</div>
                </div>
                <h4>Career Match Score</h4>
                <p>Based on your skills and interests</p>
            </div>
            
            <div class="result-card">
                <h4><i class="fas fa-briefcase"></i> Recommended Roles</h4>
                <div class="roles-list">
                    ${recommendations.roles.map(role => `
                        <div class="role-item">
                            <span class="role-name">${role.name}</span>
                            <span class="role-match">${role.match}% match</span>
                        </div>
                    `).join('')}
                </div>
            </div>
            
            <div class="result-card">
                <h4><i class="fas fa-building"></i> Suitable Companies</h4>
                <div class="company-list">
                    ${recommendations.companies.map(company => `
                        <a href="https://www.indeed.com/jobs?q=${encodeURIComponent(company)}" target="_blank" class="company-tag" style="text-decoration:none; display:inline-flex; align-items:center; gap:5px; transition: transform 0.2s;">
                            ${company} <i class="fas fa-external-link-alt" style="font-size:0.8em;"></i>
                        </a>
                    `).join('')}
                </div>
            </div>
            
            <div class="result-card explanation">
                <h4><i class="fas fa-lightbulb"></i> Why These Recommendations?</h4>
                <p>${recommendations.explanation}</p>
            </div>
            
            <div class="result-card skills-gap">
                <h4><i class="fas fa-chart-line"></i> Skills to Develop</h4>
                <ul>
                    ${recommendations.skillsGap.map(skill => `<li>${skill}</li>`).join('')}
                </ul>
            </div>
            
            <div class="result-card next-steps">
                <h4><i class="fas fa-arrow-right"></i> Next Steps</h4>
                <ol>
                    ${recommendations.nextSteps.map(step => `<li>${step}</li>`).join('')}
                </ol>
            </div>
        </div>
        
        <div class="results-actions">
            <button class="btn btn-primary" onclick="scrollToSection('resume')">
                <i class="fas fa-file-alt"></i> Analyze Resume
            </button>
            <button class="btn btn-secondary" onclick="scrollToSection('roadmap')">
                <i class="fas fa-road"></i> View Learning Roadmap
            </button>
        </div>
    `;

    // Add styles for results
    addResultsStyles();

    // Show results section
    resultsSection.style.display = 'block';
    resultsSection.scrollIntoView({ behavior: 'smooth' });

    showNotification('Analysis complete!', 'success');
}

function analyzeProfile(data) {
    let matchScore = 50;
    let roles = [];
    let companies = [];
    let skillsGap = [];
    let nextSteps = [];
    let explanation = '';

    // Calculate match score based on experience and skills
    if (data.knowsProgramming === 'yes') matchScore += 20;
    if (data.knowsProgramming === 'learning') matchScore += 10;
    if (data.experience === 'projects_internship') matchScore += 20;
    if (data.experience === 'projects_only' || data.experience === 'internship_only') matchScore += 10;
    if (data.languages && data.languages.length > 3) matchScore += 10;

    matchScore = Math.min(matchScore, 95);

    // Determine roles based on interests
    const interestRoleMap = {
        'backend': { name: 'Backend Developer', baseMatch: 85 },
        'frontend': { name: 'Frontend Developer', baseMatch: 85 },
        'fullstack': { name: 'Full Stack Developer', baseMatch: 90 },
        'aiml': { name: 'ML Engineer', baseMatch: 80 },
        'datascience': { name: 'Data Scientist', baseMatch: 80 },
        'devops': { name: 'DevOps Engineer', baseMatch: 85 },
        'cybersecurity': { name: 'Security Analyst', baseMatch: 75 },
        'mobile': { name: 'Mobile Developer', baseMatch: 85 }
    };

    if (data.interests && data.interests.length > 0) {
        data.interests.forEach(interest => {
            if (interestRoleMap[interest]) {
                const role = interestRoleMap[interest];
                const adjustedMatch = data.knowsProgramming === 'yes' ? role.baseMatch : role.baseMatch - 20;
                roles.push({ name: role.name, match: Math.max(adjustedMatch, 40) });
            }
        });
    } else {
        roles = [
            { name: 'Software Developer', match: 70 },
            { name: 'Technical Support', match: 65 },
            { name: 'QA Engineer', match: 60 }
        ];
    }

    roles.sort((a, b) => b.match - a.match);
    roles = roles.slice(0, 4);

    // Determine companies
    const companyTypeMap = {
        'faang': ['Google', 'Amazon', 'Microsoft', 'Meta', 'Apple'],
        'product': ['Atlassian', 'Salesforce', 'Adobe', 'Uber', 'Razorpay'],
        'service': ['TCS', 'Infosys', 'Wipro', 'Cognizant', 'Accenture'],
        'startup': ['Zerodha', 'Cred', 'Groww', 'PhonePe', 'Swiggy'],
        'mnc': ['IBM', 'Oracle', 'SAP', 'Dell', 'HP']
    };

    if (data.companyTypes && data.companyTypes.length > 0) {
        data.companyTypes.forEach(type => {
            if (companyTypeMap[type]) {
                companies.push(...companyTypeMap[type].slice(0, 2));
            }
        });
    }

    if (data.dreamCompany) {
        companies.unshift(data.dreamCompany);
    }

    companies = [...new Set(companies)].slice(0, 6);
    if (companies.length === 0) {
        companies = ['TCS', 'Infosys', 'Wipro', 'Cognizant'];
    }

    // Skills gap analysis
    const languageSkillMap = {
        'python': ['Django', 'FastAPI', 'Flask'],
        'javascript': ['React', 'Node.js', 'TypeScript'],
        'java': ['Spring Boot', 'Microservices'],
        'sql': ['PostgreSQL', 'MongoDB'],
        'aws': ['Docker', 'Kubernetes', 'Terraform']
    };

    if (data.languages && data.languages.length > 0) {
        data.languages.forEach(lang => {
            if (languageSkillMap[lang]) {
                skillsGap.push(...languageSkillMap[lang]);
            }
        });
    } else {
        skillsGap = ['Python basics', 'Git & GitHub', 'SQL fundamentals', 'DSA basics'];
    }

    skillsGap = skillsGap.slice(0, 5);

    // Next steps
    if (data.experience === 'none') {
        nextSteps = [
            'Build 2-3 personal projects to showcase skills',
            'Complete the recommended learning roadmap',
            'Create a strong GitHub profile',
            'Prepare an ATS-optimized resume',
            'Practice coding on LeetCode/HackerRank'
        ];
    } else {
        nextSteps = [
            'Optimize your resume for target roles',
            'Apply to fresher-friendly job openings',
            'Prepare for technical interviews',
            'Network on LinkedIn with recruiters',
            'Consider relevant certifications'
        ];
    }

    // Generate explanation
    const primaryRole = roles[0]?.name || 'Software Development';
    explanation = `Based on your ${data.knowsProgramming === 'yes' ? 'programming experience' : 'learning journey'} and interest in ${data.interests?.join(', ') || 'technology'}, we recommend focusing on ${primaryRole} roles. ${data.experience === 'none' ? 'Since you\'re just starting out, building projects will be crucial.' : 'Your existing experience is a great foundation.'} ${matchScore >= 70 ? 'Your profile shows strong potential!' : 'With focused preparation, you can significantly improve your chances.'}`;

    return {
        matchScore,
        roles,
        companies,
        skillsGap,
        nextSteps,
        explanation
    };
}

function addResultsStyles() {
    if (document.getElementById('results-styles')) return;

    const styles = document.createElement('style');
    styles.id = 'results-styles';
    styles.textContent = `
        .results-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: var(--space-lg);
            margin-bottom: var(--space-2xl);
        }
        
        .result-card {
            background: var(--glass-bg);
            border: 1px solid var(--glass-border);
            border-radius: var(--radius-lg);
            padding: var(--space-xl);
        }
        
        .result-card h4 {
            display: flex;
            align-items: center;
            gap: var(--space-sm);
            margin-bottom: var(--space-md);
        }
        
        .result-card h4 i {
            color: var(--accent-primary);
        }
        
        .match-score {
            text-align: center;
        }
        
        .match-ring {
            position: relative;
            width: 150px;
            height: 150px;
            margin: 0 auto var(--space-md);
        }
        
        .match-ring svg {
            transform: rotate(-90deg);
        }
        
        .match-bg {
            fill: none;
            stroke: var(--bg-tertiary);
            stroke-width: 8;
        }
        
        .match-fill {
            fill: none;
            stroke: var(--accent-primary);
            stroke-width: 8;
            stroke-linecap: round;
            stroke-dasharray: 283;
            transition: stroke-dashoffset 1s ease;
        }
        
        .match-value {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            font-size: 2.5rem;
            font-weight: 800;
            background: var(--gradient-primary);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        
        .roles-list {
            display: flex;
            flex-direction: column;
            gap: var(--space-sm);
        }
        
        .role-item {
            display: flex;
            justify-content: space-between;
            padding: var(--space-sm);
            background: var(--bg-tertiary);
            border-radius: var(--radius-sm);
        }
        
        .role-match {
            color: var(--accent-primary);
            font-weight: 600;
        }
        
        .company-list {
            display: flex;
            flex-wrap: wrap;
            gap: var(--space-sm);
        }
        
        .company-tag {
            background: rgba(139, 92, 246, 0.1);
            color: var(--accent-secondary);
            padding: var(--space-xs) var(--space-md);
            border-radius: var(--radius-full);
            font-size: 0.875rem;
        }
        
        .explanation p, .skills-gap ul, .next-steps ol {
            color: var(--text-secondary);
        }
        
        .skills-gap ul, .next-steps ol {
            padding-left: var(--space-lg);
        }
        
        .skills-gap li, .next-steps li {
            margin-bottom: var(--space-sm);
        }
        
        .results-actions {
            display: flex;
            justify-content: center;
            gap: var(--space-md);
            flex-wrap: wrap;
        }
    `;
    document.head.appendChild(styles);
}

// ===== Resume Upload =====
let selectedResumeFile = null;
let resumeAnalysisInProgress = false;

function initResumeUpload() {
    const uploadArea = document.getElementById('uploadArea');
    const resumeInput = document.getElementById('resumeInput');
    const resumePreview = document.getElementById('resumePreview');
    const removeFile = document.getElementById('removeFile');
    const analyzeBtn = document.getElementById('analyzeBtn');
    const analysisResults = document.getElementById('analysisResults');
    const optimizeBtn = document.getElementById('optimizeBtn');

    // Click to upload
    uploadArea.addEventListener('click', () => resumeInput.click());

    // Drag and drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragging');
    });

    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragging');
    });

    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragging');
        const files = e.dataTransfer.files;
        if (files.length > 0) {
            handleFileUpload(files[0]);
        }
    });

    // File input change
    resumeInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            handleFileUpload(e.target.files[0]);
        }
    });

    // Remove file
    removeFile.addEventListener('click', () => {
        if (resumeAnalysisInProgress) return;
        selectedResumeFile = null;
        window._resumeSkills = [];
        resumeInput.value = '';
        uploadArea.style.display = 'block';
        resumePreview.style.display = 'none';
        analysisResults.style.display = 'none';
    });

    // Analyze button
    analyzeBtn.addEventListener('click', () => {
        analyzeResume();
    });

    // Optimize button — now triggers JD comparison re-render
    optimizeBtn.addEventListener('click', () => {
        compareJDSkills();
    });
}

function handleFileUpload(file) {
    if (resumeAnalysisInProgress) return;
    selectedResumeFile = null;
    window._resumeSkills = [];
    document.getElementById('analysisResults').style.display = 'none';
    document.getElementById('uploadArea').style.display = 'block';
    document.getElementById('resumePreview').style.display = 'none';
    const extension = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'docx', 'txt'].includes(extension)) {
        showNotification(extension === 'doc'
            ? 'Save your DOC resume as DOCX or PDF, then upload it again.'
            : 'Please upload a PDF, DOCX, or TXT resume.', 'error');
        return;
    }
    if (file.size === 0 || file.size > 5 * 1024 * 1024) {
        showNotification('Upload a non-empty resume of 5 MB or less.', 'error');
        return;
    }

    selectedResumeFile = file;
    document.getElementById('fileName').textContent = file.name;
    document.getElementById('uploadArea').style.display = 'none';
    document.getElementById('resumePreview').style.display = 'block';
}

async function analyzeResume() {
    if (resumeAnalysisInProgress) return;
    const analyzeBtn = document.getElementById('analyzeBtn');
    const jobDescriptionInput = document.getElementById('jobDescription');
    const analysisResults = document.getElementById('analysisResults');
    const scoreCircle = document.getElementById('scoreCircle');
    const resumeScore = document.getElementById('resumeScore');
    const skillsList = document.getElementById('skillsList');
    const missingKeywords = document.getElementById('missingKeywords');
    const recommendationsList = document.getElementById('recommendationsList');

    // Check if file is selected
    if (!selectedResumeFile) {
        showNotification('Please upload a resume first', 'error');
        return;
    }

    const file = selectedResumeFile;
    const jobDescription = jobDescriptionInput ? jobDescriptionInput.value.trim() : null;

    showNotification('Analyzing resume... This may take up to 30 seconds for deep analysis.', 'info');
    resumeAnalysisInProgress = true;
    analyzeBtn.disabled = true;
    analysisResults.style.display = 'none';
    window._resumeSkills = [];

    try {
        // Call the AI API for analysis
        const result = await CareerAPI.aiAnalyzeResume(file, 'software developer', jobDescription);

        if (result && result.success && result.data) {
            const data = result.data;
            let analysisNotice = document.getElementById('analysisNotice');
            if (!analysisNotice) {
                analysisNotice = document.createElement('p');
                analysisNotice.id = 'analysisNotice';
                analysisNotice.setAttribute('role', 'status');
                analysisResults.prepend(analysisNotice);
            }
            analysisNotice.textContent = result.notice || 'AI-generated feedback. Scores are estimates, not hiring predictions.';

            // Animate score
            const score = data.ats_score || 0;
            let currentScore = 0;
            resumeScore.textContent = score;
            setTimeout(() => {
                scoreCircle.style.strokeDashoffset = 283 - (283 * score / 100);
            }, 100);

            // --- Render Detailed Results ---

            // 1. Skills (Hard Skills)
            let skillsHtml = '';
            if (data.skills_match) {
                if (data.skills_match.matched && data.skills_match.matched.length > 0) {
                    skillsHtml += data.skills_match.matched.map(s => `<span class="skill-tag matched" style="background:rgba(16,185,129,0.2); color:#10b981; border:1px solid rgba(16,185,129,0.3); margin:2px;">✔ ${s}</span>`).join('');
                }
                if (data.skills_match.partial && data.skills_match.partial.length > 0) {
                    skillsHtml += data.skills_match.partial.map(s => `<span class="skill-tag partial" style="background:rgba(245,158,11,0.2); color:#f59e0b; border:1px solid rgba(245,158,11,0.3); margin:2px;">⚠ ${s}</span>`).join('');
                }
            } else if (Array.isArray(data.skills)) {
                skillsHtml = data.skills.map(s => `<span class="skill-tag">${s}</span>`).join('');
            }
            skillsList.innerHTML = skillsHtml || '<span class="text-muted">No skills detected</span>';


            // 2. Missing Keywords
            let missingHtml = '';
            if (data.missing_keywords) {
                if (Array.isArray(data.missing_keywords)) {
                    missingHtml = data.missing_keywords.map(kw => `<span class="missing-tag">${kw}</span>`).join('');
                } else {
                    // Object format
                    const allMissing = [
                        ...(data.missing_keywords.skills || []),
                        ...(data.missing_keywords.tools || []),
                        ...(data.missing_keywords.responsibilities || [])
                    ];
                    missingHtml = allMissing.map(kw => `<span class="missing-tag">${kw}</span>`).join('');
                }
            }
            missingKeywords.innerHTML = missingHtml || '<span class="text-muted">Great job! No critical keywords missing.</span>';


            // 3. Recommendations
            if (Array.isArray(data.recommendations)) {
                recommendationsList.innerHTML = data.recommendations.map(rec => `<li>${rec}</li>`).join('');
            }

            // 4. Inject Detailed Analysis (Experience, Soft Skills, Verdict)
            // We append a new container for this deep dive if it doesn't exist, or clear it
            let detailedContainer = document.getElementById('detailedAnalysis');
            if (!detailedContainer) {
                detailedContainer = document.createElement('div');
                detailedContainer.id = 'detailedAnalysis';
                detailedContainer.className = 'analysis-card';
                detailedContainer.style.marginTop = '20px';
                detailedContainer.style.gridColumn = '1 / -1'; // Span full width
                analysisResults.querySelector('.analysis-grid').appendChild(detailedContainer);
            }

            let detailedHtml = `<h4><i class="fas fa-chart-pie"></i> Deep Dive Analysis</h4>`;

            if (data.final_verdict) {
                detailedHtml += `<div style="margin-bottom:15px; padding:10px; background:rgba(255,255,255,0.05); border-radius:8px;">
                    <strong>Startling Verdict:</strong> ${data.final_verdict}
                </div>`;
            }

            if (data.experience_alignment) {
                detailedHtml += `<div style="margin-bottom:15px;">
                    <strong>Experience Alignment:</strong>
                    <p style="font-size:0.9rem; color:var(--text-secondary); margin-top:5px;">${data.experience_alignment.analysis || 'No analysis available.'}</p>
                 </div>`;
            }

            if (data.soft_skills) {
                detailedHtml += `<div style="margin-bottom:15px;">
                    <strong>Soft Skills:</strong>
                    <div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:5px;">
                        ${(data.soft_skills.present || []).map(s => `<span style="font-size:0.8rem; padding:2px 8px; border-radius:12px; background:rgba(99,102,241,0.2); color:var(--accent-primary);">${s}</span>`).join('')}
                        ${(data.soft_skills.missing || []).map(s => `<span style="font-size:0.8rem; padding:2px 8px; border-radius:12px; background:rgba(239,68,68,0.1); color:#ef4444; border:1px dashed #ef4444;">Missing: ${s}</span>`).join('')}
                    </div>
                </div>`;
            }

            if (data.rewrite_suggestions && data.rewrite_suggestions.summary) {
                detailedHtml += `<div style="margin-top:15px; padding-top:15px; border-top:1px solid var(--glass-border);">
                    <strong>Suggested Professional Summary:</strong>
                    <p style="font-style:italic; font-size:0.9rem; color:var(--text-primary); background:var(--bg-tertiary); padding:10px; border-radius:8px; margin-top:5px;">"${data.rewrite_suggestions.summary}"</p>
                 </div>`;
            }

            detailedContainer.innerHTML = detailedHtml;


            // Store resume skills globally for JD comparison
            window._resumeSkills = [
                ...(data.skills_match?.matched || []),
                ...(data.skills_match?.partial || []),
                ...(Array.isArray(data.skills) ? data.skills : [])
            ];

            // Show results
            analysisResults.style.display = 'block';
            analysisResults.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

            // Run JD skill comparison
            compareJDSkills();

            showNotification(result.analysis_mode === 'local'
                ? 'Resume parsed. Local keyword check complete; Gemini is unavailable.'
                : 'Resume analysis complete!', 'success');

            // If roadmap data is available, show it
            if (data.roadmap) {
                displayPersonalizedRoadmap(data.roadmap, data.skills_match?.matched || []);
            }
        } else {
            showNotification(result?.error || result?.detail || 'Analysis failed. Please try again.', 'error');
        }
    } catch (error) {
        console.error('Resume analysis error:', error);
        showNotification('Server connection failed.', 'error');
    } finally {
        resumeAnalysisInProgress = false;
        analyzeBtn.disabled = false;
    }
}

// Display demo analysis when API is not available
function displayDemoAnalysis() {
    const scoreCircle = document.getElementById('scoreCircle');
    const resumeScore = document.getElementById('resumeScore');
    const skillsList = document.getElementById('skillsList');
    const missingKeywords = document.getElementById('missingKeywords');
    const recommendationsList = document.getElementById('recommendationsList');
    const analysisResults = document.getElementById('analysisResults');

    const score = 72;
    const skills = ['Python', 'JavaScript', 'React', 'Node.js', 'SQL', 'Git'];
    const missing = ['Docker', 'AWS', 'CI/CD', 'Kubernetes', 'TypeScript'];
    const recommendations = [
        'Add quantifiable achievements (e.g., "Improved performance by 40%")',
        'Include more industry keywords from job descriptions',
        'Add a professional summary section',
        'List relevant certifications',
        'Use action verbs to describe accomplishments'
    ];

    // Animate score
    let currentScore = 0;
    const scoreInterval = setInterval(() => {
        currentScore++;
        resumeScore.textContent = currentScore;
        scoreCircle.style.strokeDashoffset = 283 - (283 * currentScore / 100);
        if (currentScore >= score) clearInterval(scoreInterval);
    }, 20);

    // Populate skills
    skillsList.innerHTML = skills.map(skill => `<span class="skill-tag">${skill}</span>`).join('');

    // Populate missing keywords
    missingKeywords.innerHTML = missing.map(kw => `<span class="missing-tag">${kw}</span>`).join('');

    // Populate recommendations
    recommendationsList.innerHTML = recommendations.map(rec => `<li>${rec}</li>`).join('');

    analysisResults.style.display = 'block';
}

// ===== JD Skill Extraction & Comparison =====

// Large list of common tech & soft skills to extract from JD text
const KNOWN_SKILLS = [
    // Languages
    'python', 'java', 'javascript', 'typescript', 'c++', 'c#', 'ruby', 'go', 'rust', 'kotlin', 'swift', 'php', 'r', 'scala', 'dart', 'elixir',
    // Frontend
    'react', 'vue', 'angular', 'next.js', 'nuxt', 'svelte', 'html', 'css', 'tailwind', 'bootstrap', 'sass', 'scss', 'jquery', 'webpack', 'vite',
    // Backend
    'node.js', 'django', 'flask', 'fastapi', 'spring', 'express', 'rails', 'laravel', 'asp.net', 'graphql', 'rest', 'grpc',
    // Databases
    'sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'sqlite', 'cassandra', 'dynamodb', 'elasticsearch', 'oracle',
    // Cloud & DevOps
    'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'ansible', 'jenkins', 'github actions', 'ci/cd', 'linux', 'bash', 'nginx', 'apache',
    // Data & ML
    'machine learning', 'deep learning', 'pytorch', 'tensorflow', 'keras', 'pandas', 'numpy', 'scikit-learn', 'spark', 'hadoop', 'tableau', 'power bi', 'data analysis',
    // Tools
    'git', 'jira', 'agile', 'scrum', 'figma', 'postman', 'swagger', 'vs code',
    // Soft skills
    'communication', 'teamwork', 'problem solving', 'leadership', 'critical thinking', 'time management', 'collaboration', 'adaptability'
];

function extractJDSkills(jdText) {
    if (!jdText) return [];
    const lower = jdText.toLowerCase();
    return KNOWN_SKILLS.filter(skill => {
        // Use regex word boundary so e.g. "r" doesn't match "react"
        const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(^|[\\s,.()\/\\-])${escaped}([\\s,.()\/\\-]|$)`, 'i').test(lower);
    });
}

function compareJDSkills() {
    const jdInput = document.getElementById('jobDescription');
    const missingKeywordsEl = document.getElementById('missingKeywords');
    if (!missingKeywordsEl) return;

    const jdText = jdInput ? jdInput.value.trim() : '';
    const resumeSkills = (window._resumeSkills || []).map(s => s.toLowerCase());

    if (!jdText) {
        // No JD — keep whatever the AI returned
        return;
    }

    const jdSkills = extractJDSkills(jdText);

    if (jdSkills.length === 0) {
        missingKeywordsEl.innerHTML = '<span style="color:var(--text-muted); font-size:0.9rem;">No recognizable tech skills found in the Job Description.</span>';
        return;
    }

    // Find which JD skills are NOT in the resume
    const missingFromJD = jdSkills.filter(skill => {
        return !resumeSkills.some(rs => rs.includes(skill) || skill.includes(rs));
    });

    // Find which JD skills ARE present in the resume (matched)
    const presentInResume = jdSkills.filter(skill => {
        return resumeSkills.some(rs => rs.includes(skill) || skill.includes(rs));
    });

    let html = '';

    // Section header
    html += `<div style="margin-bottom:10px; font-size:0.85rem; color:var(--text-muted); border-bottom:1px solid var(--glass-border); padding-bottom:6px;">
        <i class="fas fa-file-alt" style="color:var(--accent-primary);"></i>
        <strong>JD Match Analysis</strong> — ${jdSkills.length} skill(s) required by the JD
    </div>`;

    if (missingFromJD.length === 0) {
        html += '<span style="color:#10b981; font-weight:600;"><i class="fas fa-check-circle"></i> Great! Your resume covers all skills mentioned in the JD.</span>';
    } else {
        html += `<div style="margin-bottom:8px; font-size:0.82rem; color:#ef4444; font-weight:600;">
            <i class="fas fa-exclamation-circle"></i> ${missingFromJD.length} skill(s) in the JD not found in your resume:
        </div>`;
        html += missingFromJD.map(kw =>
            `<span class="missing-tag" style="display:inline-block; margin:3px; padding:4px 10px; border-radius:20px; background:rgba(239,68,68,0.12); color:#ef4444; border:1px solid rgba(239,68,68,0.3); font-size:0.8rem;">
                <i class="fas fa-times-circle" style="font-size:0.7rem;"></i> ${kw}
            </span>`
        ).join('');
    }

    if (presentInResume.length > 0) {
        html += `<div style="margin-top:12px; margin-bottom:6px; font-size:0.82rem; color:#10b981; font-weight:600;">
            <i class="fas fa-check-circle"></i> ${presentInResume.length} JD skill(s) found in your resume:
        </div>`;
        html += presentInResume.map(kw =>
            `<span style="display:inline-block; margin:3px; padding:4px 10px; border-radius:20px; background:rgba(16,185,129,0.12); color:#10b981; border:1px solid rgba(16,185,129,0.3); font-size:0.8rem;">
                <i class="fas fa-check" style="font-size:0.7rem;"></i> ${kw}
            </span>`
        ).join('');
    }

    missingKeywordsEl.innerHTML = html;
}

// Display personalized roadmap based on resume analysis
function displayPersonalizedRoadmap(roadmapData, currentSkills) {
    // This will integrate with the roadmap section
    console.log('Personalized roadmap:', roadmapData);
    console.log('Current skills:', currentSkills);

    // Scroll to roadmap section and highlight it
    setTimeout(() => {
        const roadmapSection = document.getElementById('roadmap');
        if (roadmapSection) {
            showNotification('💡 Check the Learning Roadmap section for personalized recommendations!', 'info');
        }
    }, 2000);
}


// ===== Learning Roadmap =====
function initRoadmap() {
    const roadmapTabs = document.querySelectorAll('.roadmap-tab');

    roadmapTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            roadmapTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            state.currentRole = tab.dataset.role;
            renderRoadmap(state.currentRole);
        });
    });

    // Initial render
    renderRoadmap('fullstack');
}

function renderRoadmap(role) {
    const timeline = document.getElementById('roadmapTimeline');
    const roadmaps = getRoadmapData();
    const roadmap = roadmaps[role] || roadmaps.fullstack;

    timeline.innerHTML = roadmap.map((item, index) => `
        <div class="roadmap-item" style="animation-delay: ${index * 0.1}s">
            <div class="roadmap-card">
                <div class="roadmap-header">
                    <h4>${item.title}</h4>
                    <span class="roadmap-duration">${item.duration}</span>
                </div>
                <p>${item.description}</p>
                <div class="roadmap-resources">
                    ${item.resources.map(res => `
                        <a href="${res.url}" target="_blank" class="resource-link">
                            <i class="fas fa-external-link-alt"></i>
                            ${res.name}
                        </a>
                    `).join('')}
                </div>
            </div>
        </div>
    `).join('');
}

function getRoadmapData() {
    return {
        fullstack: [
            {
                title: 'HTML, CSS & JavaScript Basics',
                duration: '4 weeks',
                description: 'Master the fundamentals of web development. Learn semantic HTML, CSS layouts, and JavaScript basics.',
                resources: [
                    { name: 'MDN Web Docs', url: 'https://developer.mozilla.org/en-US/' },
                    { name: 'JavaScript.info', url: 'https://javascript.info/' }
                ]
            },
            {
                title: 'Frontend Framework (React)',
                duration: '6 weeks',
                description: 'Learn React.js for building modern user interfaces. Understand components, state, and hooks.',
                resources: [
                    { name: 'React Official Docs', url: 'https://react.dev/' },
                    { name: 'React Tutorial', url: 'https://react.dev/learn' }
                ]
            },
            {
                title: 'Backend Development (Node.js)',
                duration: '6 weeks',
                description: 'Build server-side applications with Node.js and Express. Learn REST APIs and authentication.',
                resources: [
                    { name: 'Node.js Docs', url: 'https://nodejs.org/docs/' },
                    { name: 'Express.js', url: 'https://expressjs.com/' }
                ]
            },
            {
                title: 'Databases (SQL & NoSQL)',
                duration: '4 weeks',
                description: 'Master database design with PostgreSQL and MongoDB. Learn data modeling and queries.',
                resources: [
                    { name: 'PostgreSQL Docs', url: 'https://www.postgresql.org/docs/' },
                    { name: 'MongoDB University', url: 'https://university.mongodb.com/' }
                ]
            },
            {
                title: 'DevOps Basics',
                duration: '4 weeks',
                description: 'Learn Git, Docker, and basic CI/CD. Deploy applications to cloud platforms.',
                resources: [
                    { name: 'Git Documentation', url: 'https://git-scm.com/doc' },
                    { name: 'Docker Docs', url: 'https://docs.docker.com/' }
                ]
            }
        ],
        backend: [
            {
                title: 'Programming Fundamentals (Python)',
                duration: '4 weeks',
                description: 'Master Python programming, data structures, and algorithms.',
                resources: [
                    { name: 'Python Official Docs', url: 'https://docs.python.org/3/' },
                    { name: 'Real Python', url: 'https://realpython.com/' }
                ]
            },
            {
                title: 'Web Framework (FastAPI/Django)',
                duration: '6 weeks',
                description: 'Build robust APIs with FastAPI or Django. Learn REST principles and authentication.',
                resources: [
                    { name: 'FastAPI Docs', url: 'https://fastapi.tiangolo.com/' },
                    { name: 'Django Docs', url: 'https://docs.djangoproject.com/' }
                ]
            },
            {
                title: 'Database & ORM',
                duration: '4 weeks',
                description: 'Master SQL, PostgreSQL, and ORMs like SQLAlchemy. Learn database optimization.',
                resources: [
                    { name: 'SQLAlchemy Docs', url: 'https://docs.sqlalchemy.org/' },
                    { name: 'PostgreSQL Tutorial', url: 'https://www.postgresqltutorial.com/' }
                ]
            },
            {
                title: 'System Design & Architecture',
                duration: '4 weeks',
                description: 'Learn microservices, message queues, caching, and scalable system design.',
                resources: [
                    { name: 'System Design Primer', url: 'https://github.com/donnemartin/system-design-primer' }
                ]
            }
        ],
        aiml: [
            {
                title: 'Python & Mathematics',
                duration: '6 weeks',
                description: 'Master Python, NumPy, and essential math (linear algebra, calculus, statistics).',
                resources: [
                    { name: 'NumPy Docs', url: 'https://numpy.org/doc/' },
                    { name: 'Khan Academy Math', url: 'https://www.khanacademy.org/math' }
                ]
            },
            {
                title: 'Machine Learning Fundamentals',
                duration: '8 weeks',
                description: 'Learn supervised and unsupervised learning with Scikit-learn.',
                resources: [
                    { name: 'Scikit-learn Docs', url: 'https://scikit-learn.org/stable/documentation.html' },
                    { name: 'ML Course by Andrew Ng', url: 'https://www.coursera.org/learn/machine-learning' }
                ]
            },
            {
                title: 'Deep Learning',
                duration: '8 weeks',
                description: 'Master neural networks with TensorFlow or PyTorch. Learn CNNs, RNNs, and transformers.',
                resources: [
                    { name: 'PyTorch Docs', url: 'https://pytorch.org/docs/' },
                    { name: 'TensorFlow Docs', url: 'https://www.tensorflow.org/learn' }
                ]
            },
            {
                title: 'MLOps & Deployment',
                duration: '4 weeks',
                description: 'Deploy ML models with Docker, FastAPI, and cloud platforms.',
                resources: [
                    { name: 'MLflow Docs', url: 'https://mlflow.org/docs/latest/index.html' }
                ]
            }
        ],
        devops: [
            {
                title: 'Linux & Scripting',
                duration: '4 weeks',
                description: 'Master Linux commands, Bash scripting, and system administration.',
                resources: [
                    { name: 'Linux Journey', url: 'https://linuxjourney.com/' },
                    { name: 'Bash Guide', url: 'https://guide.bash.academy/' }
                ]
            },
            {
                title: 'Containerization (Docker)',
                duration: '4 weeks',
                description: 'Learn Docker containers, images, and Docker Compose for multi-container apps.',
                resources: [
                    { name: 'Docker Docs', url: 'https://docs.docker.com/' },
                    { name: 'Docker Hub', url: 'https://hub.docker.com/' }
                ]
            },
            {
                title: 'Orchestration (Kubernetes)',
                duration: '6 weeks',
                description: 'Master Kubernetes for container orchestration, deployments, and scaling.',
                resources: [
                    { name: 'Kubernetes Docs', url: 'https://kubernetes.io/docs/' }
                ]
            },
            {
                title: 'CI/CD & Cloud',
                duration: '6 weeks',
                description: 'Implement CI/CD pipelines with GitHub Actions, Jenkins. Learn AWS or GCP.',
                resources: [
                    { name: 'GitHub Actions Docs', url: 'https://docs.github.com/en/actions' },
                    { name: 'AWS Free Tier', url: 'https://aws.amazon.com/free/' }
                ]
            }
        ],
        datascience: [
            {
                title: 'Python for Data Analysis',
                duration: '4 weeks',
                description: 'Master Pandas, NumPy for data manipulation and analysis.',
                resources: [
                    { name: 'Pandas Docs', url: 'https://pandas.pydata.org/docs/' },
                    { name: 'NumPy Docs', url: 'https://numpy.org/doc/' }
                ]
            },
            {
                title: 'Data Visualization',
                duration: '3 weeks',
                description: 'Create compelling visualizations with Matplotlib, Seaborn, and Plotly.',
                resources: [
                    { name: 'Matplotlib Docs', url: 'https://matplotlib.org/stable/contents.html' },
                    { name: 'Seaborn Docs', url: 'https://seaborn.pydata.org/' }
                ]
            },
            {
                title: 'Statistics & Probability',
                duration: '4 weeks',
                description: 'Learn statistical analysis, hypothesis testing, and probability theory.',
                resources: [
                    { name: 'Statistics by Khan Academy', url: 'https://www.khanacademy.org/math/statistics-probability' }
                ]
            },
            {
                title: 'Machine Learning for DS',
                duration: '6 weeks',
                description: 'Apply ML algorithms for predictive modeling and classification.',
                resources: [
                    { name: 'Scikit-learn Docs', url: 'https://scikit-learn.org/stable/' }
                ]
            },
            {
                title: 'SQL & Big Data',
                duration: '4 weeks',
                description: 'Master SQL for data querying and introduction to big data tools.',
                resources: [
                    { name: 'Mode SQL Tutorial', url: 'https://mode.com/sql-tutorial/' }
                ]
            }
        ]
    };
}

// ===== Jobs Section =====
let currentRealJobs = null;

function initJobs() {
    renderJobs();
    updateSavedJobsList(); // Load saved jobs from localStorage

    // Search listeners
    const jobSearchInput = document.getElementById('jobSearchInput');
    const jobSearchBtn = document.getElementById('jobSearchBtn');

    if (jobSearchBtn) {
        jobSearchBtn.addEventListener('click', () => loadRealJobs());
    }
    if (jobSearchInput) {
        jobSearchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') loadRealJobs();
        });
    }



    // Filter event listeners
    document.getElementById('jobTypeFilter').addEventListener('change', () => renderJobs());
    document.getElementById('locationFilter').addEventListener('change', () => {
        const loc = document.getElementById('locationFilter').value;
        if (loc !== 'all' && loc !== 'remote') {
            loadRealJobs();
        } else {
            renderJobs();
        }
    });
    document.getElementById('sectorFilter').addEventListener('change', () => {
        const sector = document.getElementById('sectorFilter').value;
        if (sector !== 'all') {
            document.getElementById('jobSearchInput').value = `${sector} developer`;
            loadRealJobs();
        } else {
            renderJobs();
        }
    });
    document.getElementById('dateFilter').addEventListener('change', () => loadRealJobs());
}

async function loadRealJobs(query = '') {
    const jobsGrid = document.getElementById('jobsGrid');
    const searchInput = document.getElementById('jobSearchInput');
    const sectorFilter = document.getElementById('sectorFilter').value;
    const dateFilter = document.getElementById('dateFilter').value;
    const locationFilter = document.getElementById('locationFilter').value;
    const offlineNotice = document.getElementById('offlineNotice');

    // Construct search query
    let searchQuery = query || (searchInput ? searchInput.value : '');
    if (!searchQuery && sectorFilter !== 'all') {
        searchQuery = `${sectorFilter} jobs`;
    }
    if (!searchQuery) searchQuery = 'Software Engineer';

    jobsGrid.innerHTML = '<div class="loading-state" style="grid-column: 1/-1; text-align: center; padding: 3rem;"><i class="fas fa-circle-notch fa-spin" style="font-size: 2rem; color: var(--primary);"></i><p style="margin-top: 1rem;">Searching for fresh jobs...</p></div>';

    const results = await CareerAPI.searchRealJobs(
        searchQuery,
        locationFilter === 'all' ? 'india' : locationFilter,
        dateFilter
    );

    // Show/hide offline notice
    if (offlineNotice) {
        offlineNotice.style.display = (results && results.is_offline) ? 'block' : 'none';
        if (results && results.is_offline) {
            offlineNotice.innerHTML = `<i class="fas fa-wifi-slash" style="margin-right: 8px;"></i> Showing results for <strong>${searchQuery}</strong> from local database.`;
        }
    }

    if (results && results.success) {
        currentRealJobs = results.data;
        renderJobs(currentRealJobs);
    } else {
        const errorMsg = results && results.error ? `Error: ${results.error}` : 'Failed to fetch jobs. The API might be busy or the key expired.';
        jobsGrid.innerHTML = `
            <div class="error-state" style="grid-column: 1/-1; text-align: center; padding: 3.5rem 1rem;">
                <i class="fas fa-search-minus" style="font-size: 3rem; color: var(--accent-primary); margin-bottom: 1.5rem; opacity: 0.5;"></i>
                <h4 style="margin-bottom: 0.5rem;">Unable to fetch real-time jobs</h4>
                <p style="color: var(--text-secondary); max-width: 400px; margin: 0 auto 1.5rem;">
                    ${errorMsg}
                </p>
                <div style="display: flex; gap: 10px; justify-content: center;">
                    <button onclick="loadRealJobs()" class="btn btn-primary">Try Again</button>
                    <button onclick="currentRealJobs=null; renderJobs()" class="btn btn-secondary">View Demo Jobs</button>
                </div>
            </div>
        `;
    }
}

function renderJobs(providedJobs = null) {
    const jobsGrid = document.getElementById('jobsGrid');
    const typeFilter = document.getElementById('jobTypeFilter').value;
    const locationFilter = document.getElementById('locationFilter')?.value || 'all';

    let jobs = providedJobs || currentRealJobs || getJobsData();

    // Apply filters (Real API already filters by location and date, but we refine here)
    if (typeFilter !== 'all') {
        jobs = jobs.filter(job => {
            const type = (job.type_label || job.type || '').toLowerCase();
            return type.includes(typeFilter.toLowerCase());
        });
    }

    if (locationFilter !== 'all' && !providedJobs) { // Local filter only if not already filtered by API
        jobs = jobs.filter(job => {
            const loc = typeof job.location === 'string' ? job.location : (job.location.city || job.location.state || '');
            return loc.toLowerCase().includes(locationFilter.toLowerCase());
        });
    }

    if (jobs.length === 0) {
        jobsGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 3rem;">
                <i class="fas fa-search" style="font-size: 3rem; color: var(--text-muted); margin-bottom: 1rem;"></i>
                <h4>No jobs found</h4>
                <p style="color: var(--text-muted);">Try searching elsewhere or adjusting filters</p>
            </div>
        `;
        return;
    }

    jobsGrid.innerHTML = jobs.map(job => {
        const isNew = job.is_new ? '<span class="new-badge" style="background:var(--success); color:white; padding:2px 8px; border-radius:10px; font-size:0.75rem; margin-left:8px; font-weight:600; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">NEW</span>' : '';
        const companyName = job.company || 'Unknown';
        const logoUrl = job.company_logo;

        // Standardize location display
        const locationText = typeof job.location === 'string' ? job.location : (job.location.city || job.location.state || 'Remote');

        return `
        <div class="job-card" data-id="${job.id}" style="transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); border: 1px solid var(--glass-border); position: relative; overflow: hidden;">
            <div class="job-header" style="margin-bottom: 1.25rem;">
                <div class="job-company">
                    <div class="company-logo" style="width: 52px; height: 52px; border-radius: 50% !important; overflow: hidden; background: var(--bg-tertiary); display: flex; align-items: center; justify-content: center; flex-shrink: 0; border: 2px solid var(--glass-border); box-shadow: var(--shadow-sm);">
                        ${logoUrl ? `<img src="${logoUrl}" style="width: 100%; height: 100%; object-fit: contain; border-radius: 50%;">` : `<span style="font-weight: 700; color: var(--accent-primary); font-size: 1.2rem;">${companyName.charAt(0)}</span>`}
                    </div>
                    <div class="job-info" style="margin-left: 1rem;">
                        <h4 style="font-size: 1.1rem; margin-bottom: 0.25rem; font-weight: 700; line-height: 1.3;">${job.title} ${isNew}</h4>
                        <p style="color: var(--text-secondary); font-size: 0.95rem; display: flex; align-items: center; gap: 5px;">
                            <i class="fas fa-building" style="font-size: 0.8rem; opacity: 0.7;"></i> ${companyName}
                        </p>
                    </div>
                </div>
                <button class="save-job ${state.savedJobs.includes(String(job.id)) ? 'saved' : ''}" onclick="toggleSaveJob('${job.id}')" style="background: rgba(255,255,255,0.05); width: 36px; height: 36px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 1px solid var(--glass-border); cursor: pointer; transition: 0.2s;">
                    <i class="fa${state.savedJobs.includes(String(job.id)) ? 's' : 'r'} fa-heart" style="${state.savedJobs.includes(String(job.id)) ? 'color: #ef4444;' : 'color: var(--text-secondary);'}"></i>
                </button>
            </div>
            
            <div class="job-location" style="margin: 0.75rem 0; display: flex; align-items: center; gap: 8px;">
                <span style="font-size: 0.85rem; color: var(--text-secondary); background: rgba(99, 102, 241, 0.08); padding: 4px 10px; border-radius: 6px; display: inline-flex; align-items: center; gap: 6px;">
                    <i class="fas fa-map-marker-alt" style="color: var(--accent-primary); font-size: 0.8rem;"></i>
                    ${locationText}
                </span>
            </div>

            <div class="job-details" style="display: flex; gap: 8px; margin-bottom: 1rem;">
                <span class="job-tag type" style="font-size: 0.8rem; background: rgba(99, 102, 241, 0.05); color: var(--accent-primary); border: 1px solid rgba(99, 102, 241, 0.1);"><i class="fas fa-briefcase"></i> ${job.type_label || job.typeLabel || job.type || 'Full Time'}</span>
                <span class="job-tag salary" style="font-size: 0.8rem; background: rgba(16, 185, 129, 0.05); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.1);"><i class="fas fa-money-bill-wave"></i> ${job.salary || 'Not Disclosed'}</span>
            </div>

            <div class="job-skills" style="margin-top: 10px; display: flex; flex-wrap: wrap; gap: 6px;">
                ${(job.skills || []).slice(0, 3).map(skill => `<span class="job-skill" style="font-size: 0.75rem; background: var(--bg-tertiary); padding: 3px 10px; border-radius: 4px; border: 1px solid var(--glass-border);">${skill}</span>`).join('')}
                ${(job.skills || []).length > 3 ? `<span class="job-skill" style="font-size: 0.75rem; background: var(--bg-tertiary); padding: 3px 10px; border-radius: 4px;">+${job.skills.length - 3}</span>` : ''}
            </div>

            <div class="job-footer" style="margin-top: 1.5rem; padding-top: 1rem; border-top: 1px solid var(--glass-border); display: flex; justify-content: space-between; align-items: center;">
                <span class="job-date" style="font-size: 0.8rem; color: var(--text-muted);"><i class="far fa-clock"></i> ${job.posted_date || 'Recently'}</span>
                <div class="job-actions" style="display: flex; gap: 10px;">
                    <button class="job-details-btn" onclick="showJobDetails('${job.id}')" style="background: rgba(255,255,255,0.03); border: 1px solid var(--glass-border); color: var(--text-primary); padding: 7px 14px; border-radius: 8px; cursor: pointer; transition: 0.3s; font-size: 0.85rem; font-weight: 500;">
                        Details
                    </button>
                    <a href="${job.apply_link || job.applyLink}" target="_blank" class="btn btn-primary job-apply" style="padding: 7px 16px; font-size: 0.85rem; border-radius: 8px; font-weight: 600; box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);">
                        Quick Apply
                    </a>
                </div>
            </div>
        </div>
    `;
    }).join('');
}

function getJobsData() {
    return [
        {
            id: 'mock_1',
            title: 'SDE-I (React)',
            company: 'Google India',
            type: 'fulltime',
            typeLabel: 'Full Time',
            location: { city: 'Bangalore', state: 'Karnataka' },
            salary: '₹25-35 LPA',
            skills: ['React', 'TypeScript', 'DSA'],
            role: 'frontend',
            companyType: 'product',
            posted_date: '2h ago',
            applyLink: 'https://careers.google.com'
        },
        {
            id: 'mock_2',
            title: 'Software Developer',
            company: 'Zoho',
            type: 'fulltime',
            typeLabel: 'Full Time',
            location: { city: 'Chennai', state: 'Tamil Nadu' },
            salary: '₹8-12 LPA',
            skills: ['Java', 'C++', 'Python'],
            role: 'backend',
            companyType: 'product',
            posted_date: '5h ago',
            applyLink: 'https://www.zoho.com/careers'
        },
        {
            id: 'mock_3',
            title: 'Python Backend Intern',
            company: 'CareStack',
            type: 'internship',
            typeLabel: 'Internship',
            location: { city: 'Trivandrum', state: 'Kerala' },
            salary: '₹15,000/mo',
            skills: ['Python', 'Django'],
            role: 'backend',
            companyType: 'product',
            posted_date: '1d ago',
            applyLink: 'https://carestack.com'
        },
        {
            id: 'mock_4',
            title: 'Graduate Engineer Trainee',
            company: 'TCS',
            type: 'fulltime',
            typeLabel: 'Full Time',
            location: { city: 'Delhi', state: 'Delhi NCR' },
            salary: '₹4-7 LPA',
            skills: ['Java', 'SQL', 'DBMS'],
            role: 'fullstack',
            companyType: 'service',
            posted_date: '3h ago',
            applyLink: 'https://tcs.com'
        }
    ];
}
// Cleaned uporphaned block 1


// ===== End of Jobs Logic =====


function toggleSaveJob(jobId) {
    // Convert to string for consistent comparison
    const id = String(jobId);
    const index = state.savedJobs.indexOf(id);

    if (index > -1) {
        state.savedJobs.splice(index, 1);
        showNotification('Job removed from saved', 'info');
    } else {
        state.savedJobs.push(id);
        showNotification('Job saved!', 'success');
    }

    // Persist to localStorage
    localStorage.setItem('savedJobs', JSON.stringify(state.savedJobs));

    renderJobs();
    updateSavedJobsList();
}

function updateSavedJobsList() {
    const savedJobsList = document.getElementById('savedJobsList');
    if (!savedJobsList) return;

    // Get jobs from both real jobs and mock data
    // Find saved jobs from all available sources
    const jobs = state.savedJobs.map(savedId => {
        // Try to find in real jobs first
        let job = null;
        if (currentRealJobs) {
            job = currentRealJobs.find(j => String(j.id) === String(savedId));
        }
        // If not found, try mock data
        if (!job) {
            job = getJobsData().find(j => String(j.id) === String(savedId));
        }
        return job;
    }).filter(job => job && job.id); // Extra safety check for job object integrity

    if (jobs.length === 0) {
        savedJobsList.innerHTML = '<p class="empty-state">No saved jobs yet. Click the heart icon to save!</p>';
        return;
    }

    savedJobsList.innerHTML = jobs.map(job => `
        <div class="saved-job-item" onclick="showJobDetails('${job.id}')">
            <div style="flex: 1; min-width: 0;">
                <div style="font-weight: 600; color: var(--text-primary); margin-bottom: 4px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                    ${job.title}
                </div>
                <div style="font-size: 0.85rem; color: var(--text-secondary); display: flex; align-items: center; gap: 8px;">
                    <i class="fas fa-building" style="color: var(--accent-primary); font-size: 0.75rem;"></i>
                    ${job.company}
                </div>
            </div>
            <div style="display: flex; gap: 8px; align-items: center;">
                <button class="view-btn" onclick="event.stopPropagation(); showJobDetails('${job.id}')" title="View Details">
                    <i class="fas fa-eye"></i>
                </button>
                <button class="remove-btn" onclick="event.stopPropagation(); toggleSaveJob('${job.id}')" title="Remove from saved">
                    <i class="fas fa-heart"></i>
                </button>
            </div>
        </div>
    `).join('');
}

// ===== Job Details Modal =====
function showJobDetails(jobId) {
    // Convert to string for consistent comparison
    const id = String(jobId);

    // Try to find in current results first, then mock data
    let job = null;
    if (currentRealJobs) {
        job = currentRealJobs.find(j => String(j.id) === id);
    }

    if (!job) {
        job = getJobsData().find(j => String(j.id) === id);
    }

    if (!job) {
        showNotification('Job details not found', 'error');
        return;
    }

    // Standardize job properties for the modal
    const jobTitle = job.title || 'Untitled Role';
    const companyName = job.company || 'Unknown Company';
    const typeLabel = job.type_label || job.typeLabel || job.type || 'Full Time';
    const salary = job.salary || 'Not Disclosed';
    const location = typeof job.location === 'string' ? { city: job.location, state: '', address: '' } : job.location;
    const description = job.description || 'No description provided.';
    const experience = job.experience_level || job.experienceLevel || 'Entry Level';
    const skills = job.skills || [];
    const applyLink = job.apply_link || job.applyLink || '#';

    // Create modal overlay
    const modal = document.createElement('div');
    modal.className = 'job-modal-overlay';
    modal.id = 'jobModal';
    modal.innerHTML = `
        <div class="job-modal">
            <div class="job-modal-header">
                <div class="job-company">
                    <div class="company-logo" style="width: 60px; height: 60px; border-radius: 50% !important; font-size: 1.5rem; overflow: hidden; background: var(--bg-tertiary); display: flex; align-items: center; justify-content: center; border: 2px solid var(--glass-border);">
                        ${job.company_logo ? `<img src="${job.company_logo}" style="width:100%; height:100%; object-fit:contain; border-radius: 50%;">` : companyName.charAt(0)}
                    </div>
                    <div class="job-info">
                        <h3>${jobTitle}</h3>
                        <p style="color: var(--text-secondary);">${companyName} • ${typeLabel}</p>
                    </div>
                </div>
                <button class="job-modal-close" onclick="closeJobModal()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="job-modal-body">
                <div class="job-modal-section">
                    <h4><i class="fas fa-info-circle"></i> About the Role</h4>
                    <p>${description}</p>
                </div>
                
                <div class="job-modal-section">
                    <h4><i class="fas fa-map-marker-alt"></i> Location</h4>
                    <div class="job-location" style="margin-top: var(--space-sm); display: flex; align-items: center; gap: 10px;">
                        <i class="fas fa-building" style="color: var(--accent-primary);"></i>
                        <div class="job-location-details">
                            <span class="job-location-city" style="font-weight: 600;">${location.city}${location.state ? ', ' + location.state : ''}</span>
                            ${location.address ? `<span class="job-location-address" style="display: block; font-size: 0.85rem; color: var(--text-secondary);">${location.address}</span>` : ''}
                        </div>
                    </div>
                </div>
                
                <div class="job-modal-section">
                    <h4><i class="fas fa-clipboard-list"></i> Job Highlights</h4>
                    <div class="job-details" style="margin-top: var(--space-sm); display: flex; gap: 10px; flex-wrap: wrap;">
                        <span class="job-tag type" style="background: rgba(99, 102, 241, 0.1); color: var(--accent-primary); padding: 5px 12px; border-radius: 20px;"><i class="fas fa-briefcase"></i> ${typeLabel}</span>
                        <span class="job-tag salary" style="background: rgba(16, 185, 129, 0.1); color: #10b981; padding: 5px 12px; border-radius: 20px;"><i class="fas fa-money-bill-wave"></i> ${salary}</span>
                        <span class="job-tag experience" style="background: rgba(245, 158, 11, 0.1); color: #f59e0b; padding: 5px 12px; border-radius: 20px;"><i class="fas fa-user-clock"></i> ${experience}</span>
                    </div>
                    <div class="job-skills" style="margin-top: var(--space-md); display: flex; gap: 8px; flex-wrap: wrap;">
                        ${skills.map(skill => `<span class="job-skill" style="background: var(--bg-tertiary); padding: 4px 10px; border-radius: 6px; font-size: 0.8rem;">${skill}</span>`).join('')}
                    </div>
                </div>
                
                <div class="job-modal-section">
                    <h4><i class="fas fa-external-link-alt"></i> Apply via Indian Portals</h4>
                    <div style="background: rgba(255,255,255,0.03); padding: 18px; border-radius: 12px; border: 1px solid var(--glass-border);">
                        <p style="font-size: 0.9rem; margin-bottom: 15px; color: var(--text-secondary);">Find this role on India's top job platforms:</p>
                        <div class="apply-options" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px;">
                            <a href="${applyLink}" target="_blank" class="btn btn-primary" style="padding: 12px; font-size: 0.9rem; justify-content: center; font-weight: 600;">
                                <i class="fas fa-briefcase"></i> Direct Apply
                            </a>
                            <a href="https://www.naukri.com/${encodeURIComponent(jobTitle.replace(/\s+/g, '-').toLowerCase())}-jobs?k=${encodeURIComponent(jobTitle)}&l=${encodeURIComponent(location.city)}" target="_blank" class="btn btn-secondary" style="padding: 12px; font-size: 0.9rem; background: #2557a7; color: #fff; border: none; justify-content: center; font-weight: 600;">
                                <i class="fas fa-search"></i> Naukri.com
                            </a>
                            <a href="https://in.indeed.com/jobs?q=${encodeURIComponent(jobTitle + ' ' + companyName)}&l=${encodeURIComponent(location.city)}" target="_blank" class="btn btn-secondary" style="padding: 12px; font-size: 0.9rem; background: #003a9b; color: #fff; border: none; justify-content: center; font-weight: 600;">
                                <i class="fas fa-search"></i> Indeed India
                            </a>
                            <a href="https://www.linkedin.com/search/results/all/?keywords=${encodeURIComponent(jobTitle + ' ' + companyName)}" target="_blank" class="btn btn-secondary" style="padding: 12px; font-size: 0.9rem; background: #0077b5; color: white; border: none; justify-content: center; font-weight: 600;">
                                <i class="fab fa-linkedin"></i> LinkedIn
                            </a>
                            <a href="https://www.timesjobs.com/candidate/job-search.html?txtKeywords=${encodeURIComponent(jobTitle)}&txtLocation=${encodeURIComponent(location.city)}" target="_blank" class="btn btn-secondary" style="padding: 10px; font-size: 0.85rem; background: #d2232a; color: white; border: none; justify-content: center;">
                                <i class="fas fa-search"></i> TimesJobs
                            </a>
                            <a href="https://www.freshersworld.com/jobs/jobsearch/${encodeURIComponent(jobTitle.toLowerCase())}-jobs-in-${encodeURIComponent(location.city.toLowerCase())}" target="_blank" class="btn btn-secondary" style="padding: 10px; font-size: 0.85rem; background: #ff7800; color: white; border: none; justify-content: center;">
                                <i class="fas fa-graduation-cap"></i> Freshersworld
                            </a>
                        </div>
                        ${location.city.toLowerCase().includes('tamil nadu') || location.city.toLowerCase().includes('chennai') || location.city.toLowerCase().includes('coimbatore') ?
            `<div style="margin-top: 15px; padding-top: 12px; border-top: 1px dashed var(--glass-border);">
                            <p style="font-size: 0.8rem; color: var(--accent-primary); font-weight: 600; margin-bottom: 8px;">Tamil Nadu Career Resources:</p>
                            <div style="display: flex; gap: 10px;">
                                <a href="https://www.tn.gov.in/job_browser" target="_blank" style="color: var(--text-secondary); text-decoration: none; font-size: 0.8rem; display: flex; align-items: center; gap: 5px;">
                                    <i class="fas fa-landmark"></i> TN Govt Jobs
                                </a>
                                <a href="https://www.hindustantimes.com/education/employment-news" target="_blank" style="color: var(--text-secondary); text-decoration: none; font-size: 0.8rem; display: flex; align-items: center; gap: 5px;">
                                    <i class="fas fa-newspaper"></i> Career News TN
                                </a>
                            </div>
                        </div>` : ''}
                    </div>
                </div>
            </div>
            <div class="job-modal-footer">
                <button class="btn btn-outline" onclick="closeJobModal()">
                    <i class="fas fa-arrow-left">Back to Jobs</i>
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';

    // Animation trigger
    setTimeout(() => {
        modal.classList.add('active');
        modal.classList.add('open');
    }, 10);

    // Close on overlay click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeJobModal();
    });
}

function closeJobModal() {
    const modal = document.getElementById('jobModal');
    if (modal) {
        modal.classList.remove('open');
        modal.classList.remove('active');
        document.body.style.overflow = '';
        setTimeout(() => modal.remove(), 300);
    }
}

// ===== Interview Section =====
function initInterview() {
    const tabs = document.querySelectorAll('.interview-tab');

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            renderInterviewContent(tab.dataset.type);
        });
    });

    renderInterviewContent('technical');
}

// ===== Interview Preparation Dashboard =====
function initInterviewPrep() {
    // Restore progress from localStorage
    const savedProgress = JSON.parse(localStorage.getItem('prepProgress') || '{}');
    const savedCheckboxes = JSON.parse(localStorage.getItem('prepCheckboxes') || '{}');

    // Restore progress inputs
    Object.keys(savedProgress).forEach(section => {
        const input = document.getElementById(`progress-${section}`);
        if (input) input.value = savedProgress[section];
    });

    // Restore checkboxes
    Object.keys(savedCheckboxes).forEach(section => {
        const checkbox = document.getElementById(`mark-${section}`);
        if (checkbox) {
            checkbox.checked = savedCheckboxes[section];
            // Add change listener
            checkbox.addEventListener('change', () => {
                const checkboxState = JSON.parse(localStorage.getItem('prepCheckboxes') || '{}');
                checkboxState[section] = checkbox.checked;
                localStorage.setItem('prepCheckboxes', JSON.stringify(checkboxState));
            });
        }
    });

    // Also add listeners for checkboxes not yet saved
    document.querySelectorAll('.prep-card input[type="checkbox"]').forEach(cb => {
        cb.addEventListener('change', () => {
            const section = cb.id.replace('mark-', '');
            const checkboxState = JSON.parse(localStorage.getItem('prepCheckboxes') || '{}');
            checkboxState[section] = cb.checked;
            localStorage.setItem('prepCheckboxes', JSON.stringify(checkboxState));
        });
    });

    // Highlight last visited section
    const lastVisited = localStorage.getItem('lastVisitedPrep');
    if (lastVisited) {
        const card = document.querySelector(`.prep-card[data-section="${lastVisited}"]`);
        if (card) {
            card.style.borderColor = 'var(--accent-secondary)';
            card.style.boxShadow = '0 0 15px rgba(139, 92, 246, 0.15)';
        }
    }

    // Readiness slider
    const slider = document.getElementById('readinessSlider');
    const valueDisplay = document.getElementById('readinessValue');
    if (slider && valueDisplay) {
        const savedReadiness = localStorage.getItem('interviewReadiness');
        if (savedReadiness !== null) {
            slider.value = savedReadiness;
            valueDisplay.textContent = savedReadiness;
        }
        slider.addEventListener('input', () => {
            valueDisplay.textContent = slider.value;
            localStorage.setItem('interviewReadiness', slider.value);
        });
    }
}

function handlePrepClick(url, section) {
    saveLastVisited(section);
    window.open(url, '_blank');
}

function saveLastVisited(section) {
    localStorage.setItem('lastVisitedPrep', section);
}

function updatePrepProgress(section) {
    const input = document.getElementById(`progress-${section}`);
    if (!input) return;

    let value = parseInt(input.value);
    if (isNaN(value) || value < 0) value = 0;
    if (value > 100) value = 100;
    input.value = value;

    const progress = JSON.parse(localStorage.getItem('prepProgress') || '{}');
    progress[section] = value;
    localStorage.setItem('prepProgress', JSON.stringify(progress));
}

function renderInterviewContent(type) {
    const content = document.getElementById('interviewContent');
    const data = getInterviewData();
    const items = data[type] || [];

    if (type === 'tips') {
        content.innerHTML = items.map(tip => `
            <div class="tip-card">
                <h5><i class="fas fa-lightbulb"></i> ${tip.title}</h5>
                <ul>
                    ${tip.points.map(point => `<li>${point}</li>`).join('')}
                </ul>
            </div>
        `).join('');
    } else {
        content.innerHTML = items.map(item => `
            <div class="question-item" onclick="this.classList.toggle('open')">
                <h5><i class="fas fa-question-circle"></i> ${item.question}</h5>
                <p>${item.answer}</p>
            </div>
        `).join('');
    }
}

function getInterviewData() {
    return {
        technical: [
            {
                question: 'What is the difference between REST and GraphQL?',
                answer: 'REST uses multiple endpoints for different resources with fixed data structures, while GraphQL uses a single endpoint where clients specify exactly what data they need. REST can lead to over-fetching or under-fetching, while GraphQL solves this by allowing precise queries.'
            },
            {
                question: 'Explain the concept of closures in JavaScript.',
                answer: 'A closure is a function that has access to variables from its outer (enclosing) scope, even after that outer function has returned. Closures are created every time a function is created, allowing data encapsulation and creating private variables.'
            },
            {
                question: 'What is the time complexity of HashMap operations?',
                answer: 'HashMap provides O(1) average time complexity for get, put, and remove operations. However, in worst case (many hash collisions), it can degrade to O(n). Java 8+ uses balanced trees for buckets with many collisions, improving worst case to O(log n).'
            },
            {
                question: 'Explain database indexing and when to use it.',
                answer: 'Database indexing creates a data structure that improves query speed on specific columns. Use indexes on columns frequently used in WHERE clauses, joins, or ORDER BY. Avoid over-indexing as it slows down INSERT/UPDATE operations.'
            },
            {
                question: 'What is the difference between SQL and NoSQL databases?',
                answer: 'SQL databases are relational with fixed schemas, ACID compliance, and use structured queries. NoSQL databases are non-relational, schema-flexible, and optimize for scalability. Choose SQL for complex queries and relationships, NoSQL for horizontal scaling and flexible data.'
            }
        ],
        behavioral: [
            {
                question: 'Tell me about a challenging project you worked on.',
                answer: 'Structure your answer using STAR method: Situation (context), Task (your responsibility), Action (what you did), Result (outcome). Focus on technical challenges, how you overcame them, and what you learned. Quantify results if possible.'
            },
            {
                question: 'How do you handle disagreements with team members?',
                answer: 'Emphasize active listening, focusing on data and facts rather than opinions, finding common ground, and being willing to compromise. Mention a specific example where you resolved a conflict professionally and maintained a good working relationship.'
            },
            {
                question: 'Describe a time you had to learn something quickly.',
                answer: 'Share a specific example of rapid learning. Explain your approach: breaking down the topic, using multiple resources, practicing hands-on, asking for help when needed. Highlight the outcome and how this skill has benefited you since.'
            },
            {
                question: 'Where do you see yourself in 5 years?',
                answer: 'Show ambition while being realistic. Mention growing technically (senior/lead roles), taking on more responsibility, contributing to impactful projects, and continuous learning. Align your goals with what the company offers.'
            }
        ],
        resume: [
            {
                question: 'Walk me through your resume.',
                answer: 'Start with a brief intro, then chronologically discuss your education, key projects, and any work experience. Highlight technical skills used, problems solved, and impact made. Keep it concise (2-3 minutes) and focus on what\'s relevant to the role.'
            },
            {
                question: 'Tell me about your most impactful project.',
                answer: 'Choose a project that demonstrates relevant skills. Explain: the problem it solved, your role and contributions, technologies used, challenges faced and overcome, and measurable outcomes (users, performance improvements, etc.).'
            },
            {
                question: 'Why do you want to work here?',
                answer: 'Research the company thoroughly. Mention specific products, culture, or values that attract you. Connect your skills and career goals to what the company offers. Show genuine enthusiasm and how you can contribute.'
            },
            {
                question: 'What is your biggest weakness?',
                answer: 'Choose a genuine but manageable weakness. Explain what you\'ve done to improve it. Example: "I used to struggle with public speaking, so I joined a Toastmasters club and now regularly present in team meetings."'
            }
        ],
        tips: [
            {
                title: 'Before the Interview',
                points: [
                    'Research the company, its products, and recent news',
                    'Review the job description and match your skills',
                    'Practice coding problems on LeetCode/HackerRank',
                    'Prepare questions to ask the interviewer',
                    'Test your setup if it\'s a video call'
                ]
            },
            {
                title: 'During the Interview',
                points: [
                    'Think out loud while solving problems',
                    'Ask clarifying questions before diving in',
                    'It\'s okay to say "I don\'t know" but show how you\'d find out',
                    'Maintain eye contact and positive body language',
                    'Take a moment to think before answering'
                ]
            },
            {
                title: 'Technical Interview Tips',
                points: [
                    'Start with a brute force solution, then optimize',
                    'Discuss time and space complexity',
                    'Write clean, readable code',
                    'Test your code with edge cases',
                    'Explain your thought process clearly'
                ]
            },
            {
                title: 'After the Interview',
                points: [
                    'Send a thank-you email within 24 hours',
                    'Reflect on what went well and what to improve',
                    'Follow up politely if you don\'t hear back',
                    'Keep interviewing with other companies',
                    'Don\'t get discouraged by rejections'
                ]
            }
        ]
    };
}

// ===== Chat Assistant =====
function initChat() {
    const chatToggle = document.getElementById('chatToggle');
    const chatWindow = document.getElementById('chatWindow');
    const chatClose = document.getElementById('chatClose');
    const chatInput = document.getElementById('chatInput');
    const chatSend = document.getElementById('chatSend');

    chatToggle.addEventListener('click', () => {
        chatWindow.classList.toggle('open');
    });

    chatClose.addEventListener('click', () => {
        chatWindow.classList.remove('open');
    });

    chatSend.addEventListener('click', sendMessage);
    chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
    });
}

async function sendMessage() {
    const chatInput = document.getElementById('chatInput');
    const chatMessages = document.getElementById('chatMessages');
    const message = chatInput.value.trim();

    if (!message) return;

    // Add user message
    chatMessages.innerHTML += `
        <div class="message user">
            <p>${message}</p>
        </div>
    `;

    chatInput.value = '';
    chatMessages.scrollTop = chatMessages.scrollHeight;

    // Show typing indicator
    const typingId = 'typing-' + Date.now();
    chatMessages.innerHTML += `
        <div class="message bot" id="${typingId}">
            <p><i class="fas fa-ellipsis-h fa-beat"></i></p>
        </div>
    `;
    chatMessages.scrollTop = chatMessages.scrollHeight;

    try {
        // Collect context from app state
        const context = {
            currentRole: state.currentRole,
            savedJobsCount: state.savedJobs.length
        };

        const response = await CareerAPI.aiChat(message, context);

        // Remove typing indicator
        document.getElementById(typingId).remove();

        if (response && response.success) {
            chatMessages.innerHTML += `
                <div class="message bot">
                    <p>${response.data.response.replace(/\n/g, '<br>')}</p>
                </div>
            `;
        } else {
            chatMessages.innerHTML += `
                <div class="message bot">
                    <p>I'm having trouble connecting to my brain right now. Please try again later.</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Chat error:', error);
        document.getElementById(typingId).remove();
        chatMessages.innerHTML += `
            <div class="message bot">
                <p>Sorry, something went wrong. Please check your connection.</p>
            </div>
    `;
    }

    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// ===== Animations & Utilities =====
function initAnimations() {
    // Intersection Observer for scroll animations
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate-in');
            }
        });
    }, observerOptions);

    document.querySelectorAll('.section').forEach(section => {
        observer.observe(section);
    });
}

// ===== Notification System =====
function showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    const iconMap = {
        success: 'check-circle',
        error: 'exclamation-circle',
        warning: 'exclamation-triangle',
        info: 'info-circle'
    };
    const icon = iconMap[type] || 'info-circle';

    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${icon}"></i>
        <span>${message}</span>
    `;

    // Add notification styles if not exists
    if (!document.getElementById('notification-styles')) {
        const styles = document.createElement('style');
        styles.id = 'notification-styles';
        styles.textContent = `
            .notification {
                position: fixed;
                top: 100px;
                right: 20px;
                padding: 1rem 1.5rem;
                background: var(--bg-secondary);
                border: 1px solid var(--glass-border);
                border-radius: var(--radius-md);
                display: flex;
                align-items: center;
                gap: 0.75rem;
                z-index: 10000;
                animation: slideInRight 0.3s ease, fadeOut 0.3s ease 2.7s forwards;
                box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
            }

            .notification-success { border-left: 4px solid #10b981; }
            .notification-success i { color: #10b981; }

            .notification-error { border-left: 4px solid #ef4444; }
            .notification-error i { color: #ef4444; }

            .notification-warning { border-left: 4px solid #f59e0b; }
            .notification-warning i { color: #f59e0b; }

            .notification-info { border-left: 4px solid #6366f1; }
            .notification-info i { color: #6366f1; }

            @keyframes slideInRight {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }

            @keyframes fadeOut {
                from { opacity: 1; }
                to { opacity: 0; }
            }
        `;
        document.head.appendChild(styles);
    }

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Make scrollToSection globally available
window.scrollToSection = scrollToSection;
window.toggleSaveJob = toggleSaveJob;

// ===== Authentication Logic =====

window.showAuthModal = function () {
    window.location.href = 'login.html';
}

// Check if we just logged in
document.addEventListener('DOMContentLoaded', () => {
    // Check if token exists in URL (e.g. from OAuth redirect) or localStorage
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');

    if (token) {
        localStorage.setItem('accessToken', token);
        const name = urlParams.get('name');
        if (name) localStorage.setItem('userName', name);

        const email = urlParams.get('email');
        if (email) localStorage.setItem('userEmail', email);

        // Clean URL
        window.history.replaceState({}, document.title, window.location.pathname);
        showNotification('Successfully logged in!', 'success');
    }

    // Add global click listener for profile dropdown
    document.addEventListener('click', (e) => {
        const dropdown = document.getElementById('profileDropdown');
        const trigger = document.getElementById('profileDropdownTrigger');
        if (dropdown && trigger && !trigger.contains(e.target) && dropdown.classList.contains('active')) {
            dropdown.classList.remove('active');
        }
    });

    updateAuthUI();
});

function updateAuthUI() {
    const token = localStorage.getItem('accessToken') || localStorage.getItem('token');
    // Find button by either initial ID or transformed ID
    const authBtn = document.getElementById('authBtn') || document.getElementById('profileDropdownTrigger');

    if (authBtn) {
        if (token) {
            const userName = localStorage.getItem('userName') || 'User';
            const userEmail = localStorage.getItem('userEmail') || '';
            const initial = userName.charAt(0).toUpperCase();

            // Replace button with profile dropdown
            authBtn.className = 'profile-btn';
            authBtn.removeAttribute('onclick'); // Remove default onclick
            authBtn.id = 'profileDropdownTrigger'; // Change ID logic for dropdown logic

            authBtn.innerHTML = `
    <button class="profile-avatar" type="button"> ${initial}</button>
        <div class="profile-dropdown" id="profileDropdown">
            <div class="profile-header">
                <strong>${userName}</strong>
                <small>${userEmail}</small>
            </div>
            <button onclick="window.location.href='#profile'" class="profile-item"><i class="fas fa-user"></i> My Profile</button>
            <button onclick="logout()" class="profile-item text-danger"><i class="fas fa-sign-out-alt"></i> Logout</button>
        </div>
`;

            // Toggle dropdown
            authBtn.onclick = (e) => {
                // Prevent toggling if clicking inside the dropdown
                if (e.target.closest('.profile-dropdown')) return;
                const dropdown = document.getElementById('profileDropdown');
                dropdown.classList.toggle('active');
            };

        } else {
            // Restore default login button
            authBtn.className = 'btn btn-primary btn-sm';
            authBtn.id = 'authBtn'; // crucial to maintain ID for other logic if needed, but we used authBtn var
            authBtn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Login';
            authBtn.title = '';
            authBtn.onclick = showAuthModal; // Restore function reference
            // Clean up any inline onclick attribute if it interferes
            authBtn.setAttribute('onclick', 'showAuthModal()');
        }
    }
}

window.logout = function () {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('userEmail');
    localStorage.removeItem('userName');
    showNotification('Logged out successfully', 'info');
    setTimeout(() => {
        window.location.href = 'login.html';
    }, 1000);
}

// Check auth status on load
document.addEventListener('DOMContentLoaded', () => {
    updateAuthUI();
});
