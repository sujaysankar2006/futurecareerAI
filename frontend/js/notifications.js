// ===== Career Fit AI - Notification System =====

const NotificationSystem = {
    alerts: [],
    isOpen: false,

    init() {
        this.bell = document.getElementById('notificationBell');
        this.badge = document.getElementById('notificationBadge');
        this.panel = document.getElementById('notificationPanel');
        this.list = document.getElementById('notificationList');
        this.closeBtn = document.getElementById('closeNotifications');
        this.subscribeBtn = document.getElementById('subscribeAlerts');

        this.setupEventListeners();
        this.loadAlerts();
        this.startPolling();
    },

    setupEventListeners() {
        if (this.bell) {
            this.bell.addEventListener('click', () => this.togglePanel());
        }
        if (this.closeBtn) {
            this.closeBtn.addEventListener('click', () => this.closePanel());
        }
        if (this.subscribeBtn) {
            this.subscribeBtn.addEventListener('click', () => this.showPreferences());
        }

        // Close panel when clicking outside
        document.addEventListener('click', (e) => {
            if (this.isOpen &&
                !this.panel?.contains(e.target) &&
                !this.bell?.contains(e.target)) {
                this.closePanel();
            }
        });
    },

    togglePanel() {
        this.isOpen = !this.isOpen;
        if (this.panel) {
            this.panel.classList.toggle('open', this.isOpen);
        }
        if (this.isOpen) {
            this.markAsRead();
        }
    },

    closePanel() {
        this.isOpen = false;
        if (this.panel) {
            this.panel.classList.remove('open');
        }
    },

    async loadAlerts() {
        const token = localStorage.getItem('accessToken');

        try {
            if (window.CareerAPI) {
                let response;
                if (token) {
                    // Use personalized notifications if logged in
                    response = await CareerAPI.getNotifications();
                } else {
                    // Use public alerts if not logged in
                    response = await CareerAPI.getAlerts('backend,fullstack,aiml');
                }

                if (response?.success) {
                    this.alerts = response.data.map(item => {
                        // Map internal notification structure to UI alert structure if needed
                        return {
                            id: item.id,
                            type: item.type === 'system' ? 'trending' : 'new',
                            title: item.type === 'system' ? 'System Update' : 'Job Alert',
                            message: item.message,
                            location: item.location || 'Remote',
                            salary: item.salary || 'Not Disclosed',
                            apply_link: item.apply_link || '#',
                            posted_days: 0,
                            timestamp: item.timestamp
                        };
                    });
                    this.renderAlerts();
                    return;
                }
            }
        } catch (error) {
            console.error('Error loading notifications:', error);
        }

        // Fallback to mock data
        this.alerts = this.getMockAlerts();
        this.renderAlerts();
    },

    getMockAlerts() {
        return [
            {
                id: 1,
                type: 'new',
                title: 'Google hiring Backend Intern',
                message: 'New internship opportunity in Bangalore',
                company: 'Google',
                role: 'Backend Intern',
                location: 'Bangalore',
                salary: '₹80K/month',
                apply_link: 'https://careers.google.com',
                posted_days: 1,
                timestamp: new Date().toISOString()
            },
            {
                id: 2,
                type: 'new',
                title: 'Microsoft - Frontend Developer',
                message: 'Full-time position in Hyderabad',
                company: 'Microsoft',
                role: 'Frontend Developer',
                location: 'Hyderabad',
                salary: '₹20-30 LPA',
                apply_link: 'https://careers.microsoft.com',
                posted_days: 2,
                timestamp: new Date(Date.now() - 86400000).toISOString()
            },
            {
                id: 3,
                type: 'trending',
                title: 'Python Developer role at Razorpay',
                message: 'Startup opportunity in Bangalore',
                company: 'Razorpay',
                role: 'Python Developer',
                location: 'Bangalore',
                salary: '₹15-22 LPA',
                apply_link: 'https://razorpay.com/careers',
                posted_days: 3,
                timestamp: new Date(Date.now() - 172800000).toISOString()
            }
        ];
    },

    renderAlerts() {
        if (!this.list) return;

        if (this.alerts.length === 0) {
            this.list.innerHTML = `
                <div class="empty-alerts">
                    <i class="fas fa-bell-slash"></i>
                    <p>No new job alerts</p>
                    <small>We'll notify you when jobs match your preferences</small>
                </div>
            `;
            this.updateBadge(0);
            return;
        }

        this.list.innerHTML = this.alerts.map(alert => `
            <div class="notification-item ${alert.type}" data-id="${alert.id}">
                <div class="notification-icon">
                    ${this.getAlertIcon(alert.type)}
                </div>
                <div class="notification-content">
                    <div class="notification-title">${alert.title}</div>
                    <div class="notification-details">
                        <span><i class="fas fa-map-marker-alt"></i> ${alert.location}</span>
                        <span><i class="fas fa-money-bill-wave"></i> ${alert.salary}</span>
                    </div>
                    <div class="notification-time">${this.getTimeAgo(alert.posted_days)}</div>
                </div>
                <div class="notification-actions">
                    <a href="${alert.apply_link}" target="_blank" class="apply-btn" title="Apply Now">
                        <i class="fas fa-external-link-alt"></i>
                    </a>
                    <button class="dismiss-btn" onclick="NotificationSystem.dismissAlert(${alert.id})" title="Dismiss">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            </div>
        `).join('');

        this.updateBadge(this.alerts.length);
    },

    getAlertIcon(type) {
        switch (type) {
            case 'new':
                return '<i class="fas fa-star" style="color: #fbbf24;"></i>';
            case 'trending':
                return '<i class="fas fa-fire" style="color: #ef4444;"></i>';
            case 'saved':
                return '<i class="fas fa-heart" style="color: #ec4899;"></i>';
            default:
                return '<i class="fas fa-briefcase" style="color: #6366f1;"></i>';
        }
    },

    getTimeAgo(days) {
        if (days === 0) return 'Today';
        if (days === 1) return 'Yesterday';
        return `${days} days ago`;
    },

    updateBadge(count) {
        if (this.badge) {
            this.badge.textContent = count;
            this.badge.style.display = count > 0 ? 'flex' : 'none';
        }
    },

    markAsRead() {
        // In production, send to server
        console.log('Alerts marked as read');
    },

    dismissAlert(id) {
        this.alerts = this.alerts.filter(alert => alert.id !== id);
        this.renderAlerts();
        showNotification('Alert dismissed', 'info');
    },

    showPreferences() {
        // Create modal for notification preferences
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.id = 'preferencesModal';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3><i class="fas fa-bell"></i> Notification Preferences</h3>
                    <button class="modal-close" onclick="NotificationSystem.closePreferencesModal()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="preference-group">
                        <h4>Email Address</h4>
                        <input type="email" id="notifEmail" placeholder="your@email.com" class="pref-input">
                    </div>
                    <div class="preference-group">
                        <h4>Preferred Roles</h4>
                        <div class="checkbox-grid-modal">
                            <label><input type="checkbox" name="pref_roles" value="backend" checked> Backend</label>
                            <label><input type="checkbox" name="pref_roles" value="frontend"> Frontend</label>
                            <label><input type="checkbox" name="pref_roles" value="fullstack" checked> Full Stack</label>
                            <label><input type="checkbox" name="pref_roles" value="aiml"> AI/ML</label>
                            <label><input type="checkbox" name="pref_roles" value="devops"> DevOps</label>
                            <label><input type="checkbox" name="pref_roles" value="datascience"> Data Science</label>
                        </div>
                    </div>
                    <div class="preference-group">
                        <h4>Preferred Locations</h4>
                        <div class="checkbox-grid-modal">
                            <label><input type="checkbox" name="pref_locations" value="Bangalore" checked> Bangalore</label>
                            <label><input type="checkbox" name="pref_locations" value="Hyderabad"> Hyderabad</label>
                            <label><input type="checkbox" name="pref_locations" value="Chennai"> Chennai</label>
                            <label><input type="checkbox" name="pref_locations" value="Pune"> Pune</label>
                            <label><input type="checkbox" name="pref_locations" value="Gurgaon"> Gurgaon</label>
                            <label><input type="checkbox" name="pref_locations" value="Remote"> Remote</label>
                        </div>
                    </div>
                    <div class="preference-group">
                        <h4>Alert Frequency</h4>
                        <select id="alertFrequency" class="pref-input">
                            <option value="instant">Instant (as they're posted)</option>
                            <option value="daily" selected>Daily Digest</option>
                            <option value="weekly">Weekly Summary</option>
                        </select>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-outline" onclick="NotificationSystem.closePreferencesModal()">Cancel</button>
                    <button class="btn btn-primary" onclick="NotificationSystem.savePreferences()">
                        <i class="fas fa-save"></i> Save Preferences
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        // Add modal styles
        this.addModalStyles();

        // Animate in
        requestAnimationFrame(() => {
            modal.classList.add('open');
        });
    },

    closePreferencesModal() {
        const modal = document.getElementById('preferencesModal');
        if (modal) {
            modal.classList.remove('open');
            setTimeout(() => modal.remove(), 300);
        }
    },

    async savePreferences() {
        const email = document.getElementById('notifEmail')?.value;
        const roles = Array.from(document.querySelectorAll('input[name="pref_roles"]:checked')).map(el => el.value);
        const locations = Array.from(document.querySelectorAll('input[name="pref_locations"]:checked')).map(el => el.value);
        const frequency = document.getElementById('alertFrequency')?.value;

        if (!email) {
            showNotification('Please enter your email address', 'warning');
            return;
        }

        // Save to localStorage
        const preferences = { email, roles, locations, frequency };
        localStorage.setItem('notificationPreferences', JSON.stringify(preferences));

        // Try to send to API
        try {
            if (window.CareerAPI) {
                await CareerAPI.subscribeNotifications({
                    email,
                    roles,
                    locations
                });
            }
        } catch (error) {
            console.log('Saved locally (API unavailable)');
        }

        this.closePreferencesModal();
        showNotification('Preferences saved! You\'ll receive job alerts matching your criteria.', 'success');
    },

    addModalStyles() {
        if (document.getElementById('modal-styles')) return;

        const styles = document.createElement('style');
        styles.id = 'modal-styles';
        styles.textContent = `
            .modal-overlay {
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0, 0, 0, 0.7);
                backdrop-filter: blur(5px);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10000;
                opacity: 0;
                visibility: hidden;
                transition: all 0.3s ease;
            }
            
            .modal-overlay.open {
                opacity: 1;
                visibility: visible;
            }
            
            .modal-content {
                background: var(--bg-secondary);
                border: 1px solid var(--glass-border);
                border-radius: var(--radius-xl);
                width: 90%;
                max-width: 500px;
                max-height: 90vh;
                overflow-y: auto;
                transform: translateY(20px);
                transition: transform 0.3s ease;
            }
            
            .modal-overlay.open .modal-content {
                transform: translateY(0);
            }
            
            .modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: var(--space-lg);
                border-bottom: 1px solid var(--glass-border);
            }
            
            .modal-header h3 {
                display: flex;
                align-items: center;
                gap: var(--space-sm);
            }
            
            .modal-header h3 i {
                color: var(--accent-primary);
            }
            
            .modal-close {
                background: none;
                border: none;
                color: var(--text-secondary);
                font-size: 1.2rem;
                cursor: pointer;
                padding: var(--space-sm);
                transition: color 0.2s;
            }
            
            .modal-close:hover {
                color: var(--text-primary);
            }
            
            .modal-body {
                padding: var(--space-lg);
            }
            
            .preference-group {
                margin-bottom: var(--space-lg);
            }
            
            .preference-group h4 {
                margin-bottom: var(--space-md);
                color: var(--text-secondary);
                font-size: 0.875rem;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }
            
            .pref-input {
                width: 100%;
                padding: var(--space-md);
                background: var(--bg-tertiary);
                border: 1px solid var(--glass-border);
                border-radius: var(--radius-md);
                color: var(--text-primary);
                font-size: 1rem;
            }
            
            .pref-input:focus {
                outline: none;
                border-color: var(--accent-primary);
            }
            
            .checkbox-grid-modal {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: var(--space-sm);
            }
            
            .checkbox-grid-modal label {
                display: flex;
                align-items: center;
                gap: var(--space-sm);
                padding: var(--space-sm);
                background: var(--bg-tertiary);
                border-radius: var(--radius-sm);
                cursor: pointer;
                transition: background 0.2s;
            }
            
            .checkbox-grid-modal label:hover {
                background: var(--glass-border);
            }
            
            .modal-footer {
                display: flex;
                justify-content: flex-end;
                gap: var(--space-md);
                padding: var(--space-lg);
                border-top: 1px solid var(--glass-border);
            }
        `;
        document.head.appendChild(styles);
    },

    startPolling() {
        // Poll for new alerts every 5 minutes
        setInterval(() => {
            this.loadAlerts();
        }, 300000);
    }
};

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    NotificationSystem.init();
});

// Export for global access
window.NotificationSystem = NotificationSystem;
