// ===== Career Fit AI - Enhanced API Integration =====

const API_BASE_URL = '/api';

// ===== API Service =====
const CareerAPI = {
    async analyzeProfile(profileData) {
        try {
            const response = await fetch(`${API_BASE_URL}/analyze-profile`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(profileData)
            });
            return await response.json();
        } catch (error) {
            console.error('API Error:', error);
            return null;
        }
    },

    async login(email, password) {
        try {
            const formData = new FormData();
            formData.append('username', email);
            formData.append('password', password);

            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                body: formData
            });
            return await response.json();
        } catch (error) {
            console.error('Login Error:', error);
            return { error: 'Login failed' };
        }
    },

    async register(email, password, fullName) {
        try {
            const response = await fetch(`${API_BASE_URL}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password, full_name: fullName })
            });
            return await response.json();
        } catch (error) {
            console.error('Register Error:', error);
            return { error: 'Registration failed' };
        }
    },

    async analyzeResume(file, targetRole = 'fullstack') {
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('target_role', targetRole);

            const response = await fetch(`${API_BASE_URL}/analyze-resume`, {
                method: 'POST',
                body: formData
            });
            return await response.json();
        } catch (error) {
            console.error('Resume analysis error:', error);
            return null;
        }
    },

    async getJobs(filters = {}) {
        try {
            const params = new URLSearchParams(filters);
            const response = await fetch(`${API_BASE_URL}/jobs?${params}`);
            return await response.json();
        } catch (error) {
            console.error('Jobs fetch error:', error);
            return null;
        }
    },

    async getJobDetails(jobId) {
        try {
            const response = await fetch(`${API_BASE_URL}/jobs/${jobId}`);
            return await response.json();
        } catch (error) {
            console.error('Job details error:', error);
            return null;
        }
    },

    async getAlerts(roles) {
        try {
            const response = await fetch(`${API_BASE_URL}/notifications/alerts?user_roles=${roles}`);
            return await response.json();
        } catch (error) {
            console.error('Alerts fetch error:', error);
            return null;
        }
    },

    async getRoadmap(role, level = 'beginner') {
        try {
            const response = await fetch(`${API_BASE_URL}/roadmap/${role}?current_level=${level}`);
            return await response.json();
        } catch (error) {
            console.error('Roadmap fetch error:', error);
            return null;
        }
    },

    async getInterviewQuestions(role, type = 'all') {
        try {
            const response = await fetch(`${API_BASE_URL}/interview/${role}?question_type=${type}`);
            return await response.json();
        } catch (error) {
            console.error('Interview questions error:', error);
            return null;
        }
    },

    getAuthHeaders() {
        const token = localStorage.getItem('accessToken');
        return {
            'Content-Type': 'application/json',
            ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        };
    },

    async getNotifications() {
        try {
            const response = await fetch(`${API_BASE_URL}/notifications`, {
                headers: this.getAuthHeaders()
            });
            return await response.json();
        } catch (error) {
            console.error('Notifications fetch error:', error);
            return null;
        }
    },

    async getAlerts(roles) {
        try {
            const response = await fetch(`${API_BASE_URL}/notifications/alerts?user_roles=${roles}`, {
                headers: this.getAuthHeaders()
            });
            return await response.json();
        } catch (error) {
            console.error('Alerts fetch error:', error);
            return null;
        }
    },

    async subscribeNotifications(preferences) {
        try {
            const response = await fetch(`${API_BASE_URL}/notifications/subscribe`, {
                method: 'POST',
                headers: this.getAuthHeaders(),
                body: JSON.stringify(preferences)
            });
            return await response.json();
        } catch (error) {
            console.error('Subscription error:', error);
            return null;
        }
    },

    // ===== New AI & Real Data Endpoints =====

    async searchRealJobs(query, location = 'remote', datePosted = 'all', page = 1) {
        try {
            const params = new URLSearchParams({
                query: query,
                location: location,
                date_posted: datePosted,
                page: page
            });
            const response = await fetch(`${API_BASE_URL}/jobs/search/real?${params}`);
            return await response.json();
        } catch (error) {
            console.error('Real jobs search error:', error);
            return null;
        }
    },

    async aiChat(message, context = null) {
        try {
            const response = await fetch(`${API_BASE_URL}/ai/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message, context })
            });
            return await response.json();
        } catch (error) {
            console.error('AI chat error:', error);
            return null;
        }
    },

    async aiAnalyzeResume(file, targetRole = 'software developer', jobDescription = null) {
        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('target_role', targetRole);
            if (jobDescription) {
                formData.append('job_description', jobDescription);
            }

            const response = await fetch(`${API_BASE_URL}/ai/analyze-resume`, {
                method: 'POST',
                body: formData
            });
            const result = await response.json();
            if (!response.ok) {
                return { success: false, error: typeof result.detail === 'string'
                    ? result.detail : 'Resume analysis request failed. Check the uploaded file.' };
            }
            return result;
        } catch (error) {
            console.error('AI resume analysis error:', error);
            return { success: false, error: 'Cannot reach the API. Please try again shortly.' };
        }
    }
};

// Export for use in main app
window.CareerAPI = CareerAPI;
