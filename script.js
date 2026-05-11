/* ============================================================
   PROCTOR SHIELD AI — Main JavaScript
   Handles: Auth simulation, session, routing, UI interactions
============================================================ */

'use strict';

/* ── FAKE USER DB ──────────────────────────────────────── */
const USERS = [
    { id: 'u001', name: 'Juan Dela Cruz', email: 'student@demo.com', password: 'student123', role: 'student', avatar: 'JD', avatarBg: 'linear-gradient(135deg,#4f46e5,#7c3aed)' },
    { id: 'u002', name: 'Sir Ramos', email: 'teacher@demo.com', password: 'teacher123', role: 'teacher', avatar: 'SR', avatarBg: 'linear-gradient(135deg,#7c3aed,#4f46e5)' },
    { id: 'u003', name: 'System Admin', email: 'admin@proctorshield.ai', password: 'admin123', role: 'admin', avatar: 'AD', avatarBg: 'linear-gradient(135deg,#ef4444,#f43f5e)' },
    { id: 'u004', name: 'Maria Santos', email: 'maria@demo.com', password: 'student123', role: 'student', avatar: 'MS', avatarBg: 'linear-gradient(135deg,#10b981,#059669)' },
    { id: 'u005', name: 'Prof. Ana Lim', email: 'ana@demo.com', password: 'teacher123', role: 'teacher', avatar: 'AL', avatarBg: 'linear-gradient(135deg,#06b6d4,#0891b2)' },
];

/* ── SESSION MANAGEMENT ────────────────────────────────── */
const Session = {
    KEY: 'ps_session',

    set(user) {
        const session = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            avatar: user.avatar,
            avatarBg: user.avatarBg,
            loginTime: Date.now(),
            expiresAt: Date.now() + (8 * 60 * 60 * 1000), // 8 hours
        };
        localStorage.setItem(this.KEY, JSON.stringify(session));
        return session;
    },

    get() {
        try {
            const raw = localStorage.getItem(this.KEY);
            if (!raw) return null;
            const session = JSON.parse(raw);
            if (Date.now() > session.expiresAt) { this.clear(); return null; }
            return session;
        } catch { this.clear(); return null; }
    },

    clear() {
        localStorage.removeItem(this.KEY);
    },

    isLoggedIn() { return !!this.get(); },

    requireAuth(allowedRoles = []) {
        const session = this.get();
        if (!session) { window.location.href = 'login.html'; return null; }
        if (allowedRoles.length && !allowedRoles.includes(session.role)) {
            this.redirectToDashboard(session.role);
            return null;
        }
        return session;
    },

    redirectToDashboard(role) {
        const map = { student: 'student-dashboard.html', teacher: 'teacher-dashboard.html', admin: 'admin-dashboard.html' };
        window.location.href = map[role] || 'login.html';
    }
};

/* ── TOAST ─────────────────────────────────────────────── */
const Toast = {
    container: null,

    init() {
        if (document.getElementById('toast-container')) {
            this.container = document.getElementById('toast-container');
            return;
        }
        this.container = document.createElement('div');
        this.container.id = 'toast-container';
        document.body.appendChild(this.container);
    },

    show(msg, type = 'info', duration = 3500) {
        if (!this.container) this.init();
        const icons = { success: '✅', error: '❌', info: '💡', warning: '⚠️' };
        const t = document.createElement('div');
        t.className = `toast toast-${type}`;
        t.innerHTML = `<span>${icons[type]}</span><span>${msg}</span>`;
        this.container.appendChild(t);
        setTimeout(() => {
            t.style.animation = 'slideOutRight .3s forwards';
            setTimeout(() => t.remove(), 300);
        }, duration);
    },

    success(m) { this.show(m, 'success'); },
    error(m) { this.show(m, 'error'); },
    info(m) { this.show(m, 'info'); },
    warning(m) { this.show(m, 'warning'); },
};

/* ── AUTHENTICATION ────────────────────────────────────── */
const Auth = {
    login(email, password, role) {
        const user = USERS.find(u =>
            u.email.toLowerCase() === email.toLowerCase() &&
            u.password === password &&
            u.role === role
        );
        if (!user) return { success: false, error: 'Invalid credentials. Please check your email, password, and role.' };
        const session = Session.set(user);
        return { success: true, session };
    },

    loginAdmin(email, password) {
        const user = USERS.find(u =>
            u.email.toLowerCase() === email.toLowerCase() &&
            u.password === password &&
            u.role === 'admin'
        );
        if (!user) return { success: false, error: 'Invalid admin credentials.' };
        const session = Session.set(user);
        return { success: true, session };
    },

    logout() {
        Session.clear();
        Toast.success('Logged out successfully');
        setTimeout(() => { window.location.href = 'login.html'; }, 800);
    },

    googleLogin(role) {
        // Simulate Google OAuth
        const googleUsers = {
            student: USERS[0],
            teacher: USERS[1],
        };
        const user = googleUsers[role];
        if (!user) return { success: false, error: 'Invalid role' };
        const session = Session.set({ ...user, name: user.name + ' (Google)' });
        return { success: true, session };
    }
};

/* ── FORM VALIDATION ───────────────────────────────────── */
const Validate = {
    email(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); },
    password(v) { return v.length >= 6; },
    required(v) { return v.trim().length > 0; },
    name(v) { return v.trim().length >= 2; },

    showError(inputEl, msg) {
        inputEl.classList.add('error');
        const err = inputEl.parentElement.querySelector('.form-error');
        if (err) { err.textContent = msg; err.classList.add('show'); }
    },

    clearError(inputEl) {
        inputEl.classList.remove('error');
        const err = inputEl.parentElement.querySelector('.form-error');
        if (err) err.classList.remove('show');
    },

    clearAll(form) {
        form.querySelectorAll('.form-input').forEach(i => this.clearError(i));
    }
};

/* ── DARK MODE ─────────────────────────────────────────── */
const DarkMode = {
    KEY: 'ps_darkmode',

    init() {
        const saved = localStorage.getItem(this.KEY);
        if (saved === 'true') document.body.classList.add('dark-mode');
        this.updateToggle();
    },

    toggle() {
        document.body.classList.toggle('dark-mode');
        const on = document.body.classList.contains('dark-mode');
        localStorage.setItem(this.KEY, on);
        this.updateToggle();
        Toast.info(on ? 'Dark mode enabled' : 'Light mode enabled');
    },

    updateToggle() {
        const on = document.body.classList.contains('dark-mode');
        document.querySelectorAll('.dark-toggle').forEach(t => {
            t.classList.toggle('on', on);
        });
    }
};

/* ── SIDEBAR ───────────────────────────────────────────── */
const Sidebar = {
    init() {
        const ham = document.querySelector('.hamburger');
        const overlay = document.querySelector('.sidebar-overlay');
        const sidebar = document.querySelector('.sidebar');
        if (!sidebar) return;

        if (ham) ham.addEventListener('click', () => this.open());
        if (overlay) overlay.addEventListener('click', () => this.close());

        // Active nav item
        const path = window.location.pathname.split('/').pop() || 'index.html';
        document.querySelectorAll('.nav-item[data-page]').forEach(item => {
            if (item.dataset.page === path) item.classList.add('active');
        });
    },

    open() {
        document.querySelector('.sidebar')?.classList.add('open');
        document.querySelector('.sidebar-overlay')?.classList.add('show');
    },

    close() {
        document.querySelector('.sidebar')?.classList.remove('open');
        document.querySelector('.sidebar-overlay')?.classList.remove('show');
    }
};

/* ── MODAL ─────────────────────────────────────────────── */
const Modal = {
    open(id) {
        const m = document.getElementById(id);
        if (m) { m.style.display = 'flex'; }
    },
    close(id) {
        const m = document.getElementById(id);
        if (m) { m.style.display = 'none'; }
    },
    closeAll() {
        document.querySelectorAll('.modal-overlay').forEach(m => m.style.display = 'none');
    }
};

/* ── POPULATE SESSION UI ───────────────────────────────── */
function populateUserUI(session) {
    if (!session) return;
    document.querySelectorAll('[data-user-name]').forEach(el => el.textContent = session.name);
    document.querySelectorAll('[data-user-email]').forEach(el => el.textContent = session.email);
    document.querySelectorAll('[data-user-role]').forEach(el => el.textContent = session.role.charAt(0).toUpperCase() + session.role.slice(1));
    document.querySelectorAll('[data-user-avatar]').forEach(el => {
        el.textContent = session.avatar;
        el.style.background = session.avatarBg;
    });
}

/* ── TIMER (exam) ──────────────────────────────────────── */
const ExamTimer = {
    seconds: 5400, // 90 min
    interval: null,
    el: null,

    init(elId, totalSeconds) {
        this.el = document.getElementById(elId);
        if (!this.el) return;
        this.seconds = totalSeconds || 5400;
        this.render();
        this.interval = setInterval(() => {
            this.seconds--;
            this.render();
            if (this.seconds <= 300) this.el.style.color = 'var(--red)';
            if (this.seconds <= 0) this.stop();
        }, 1000);
    },

    render() {
        const h = Math.floor(this.seconds / 3600);
        const m = Math.floor((this.seconds % 3600) / 60);
        const s = this.seconds % 60;
        if (this.el) {
            this.el.textContent = h > 0
                ? `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
                : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
        }
    },

    stop() {
        clearInterval(this.interval);
        Toast.warning('Time is up! Your exam has been submitted.');
    }
};

/* ── PAGE: LOGIN ───────────────────────────────────────── */
function initLoginPage() {
    const session = Session.get();
    if (session) { Session.redirectToDashboard(session.role); return; }

    let activeRole = 'student';
    let activePanel = 'login';

    // Role tabs
    document.querySelectorAll('.role-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.role-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            activeRole = tab.dataset.role;
        });
    });

    // Panel tabs (login / register)
    document.querySelectorAll('[data-panel-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.dataset.panelTab;
            activePanel = target;
            document.querySelectorAll('[data-panel-tab]').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            document.querySelectorAll('[data-panel]').forEach(p => {
                p.classList.toggle('active', p.dataset.panel === target);
            });
        });
    });

    // Login form
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            Validate.clearAll(loginForm);

            const email = document.getElementById('login-email');
            const password = document.getElementById('login-password');
            const terms = document.getElementById('login-terms');
            let valid = true;

            if (!Validate.email(email.value)) { Validate.showError(email, 'Enter a valid email address'); valid = false; }
            if (!Validate.password(password.value)) { Validate.showError(password, 'Password must be at least 6 characters'); valid = false; }
            if (terms && !terms.checked) { Toast.error('Please accept the Terms & Conditions'); valid = false; }
            if (!valid) return;

            const btn = loginForm.querySelector('[type=submit]');
            const origText = btn.innerHTML;
            btn.innerHTML = '<span class="spinner"></span> Signing in...';
            btn.disabled = true;

            await delay(1200);

            const result = Auth.login(email.value, password.value, activeRole);
            if (result.success) {
                Toast.success(`Welcome back, ${result.session.name}! 👋`);
                await delay(800);
                Session.redirectToDashboard(result.session.role);
            } else {
                btn.innerHTML = origText;
                btn.disabled = false;
                Toast.error(result.error);
                Validate.showError(email, result.error);
            }
        });
    }

    // Register form
    const registerForm = document.getElementById('register-form');
    if (registerForm) {
        registerForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            Validate.clearAll(registerForm);

            const name = document.getElementById('reg-name');
            const email = document.getElementById('reg-email');
            const password = document.getElementById('reg-password');
            const confirm = document.getElementById('reg-confirm');
            const terms = document.getElementById('reg-terms');
            let valid = true;

            if (!Validate.name(name.value)) { Validate.showError(name, 'Enter your full name'); valid = false; }
            if (!Validate.email(email.value)) { Validate.showError(email, 'Enter a valid email'); valid = false; }
            if (!Validate.password(password.value)) { Validate.showError(password, 'Min 6 characters required'); valid = false; }
            if (password.value !== confirm.value) { Validate.showError(confirm, 'Passwords do not match'); valid = false; }
            if (terms && !terms.checked) { Toast.error('Accept Terms & Conditions to continue'); valid = false; }
            if (!valid) return;

            const btn = registerForm.querySelector('[type=submit]');
            btn.innerHTML = '<span class="spinner"></span> Creating account...';
            btn.disabled = true;

            await delay(1500);

            // Simulate creating & logging in
            const newUser = {
                id: 'u' + Date.now(),
                name: name.value.trim(),
                email: email.value.trim(),
                role: activeRole,
                avatar: name.value.trim().split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2),
                avatarBg: 'linear-gradient(135deg,#4f46e5,#7c3aed)',
            };
            Session.set(newUser);
            Toast.success('Account created successfully! Welcome to Proctor Shield AI 🎉');
            await delay(800);
            Session.redirectToDashboard(activeRole);
        });
    }

    // Google Sign-In simulation
    document.querySelectorAll('.google-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            btn.innerHTML = '<span class="spinner" style="border-color:rgba(0,0,0,.2);border-top-color:var(--indigo)"></span> Connecting to Google...';
            btn.disabled = true;
            await delay(1400);
            const result = Auth.googleLogin(activeRole);
            if (result.success) {
                Toast.success('Google Sign-In successful! 🎉');
                await delay(600);
                Session.redirectToDashboard(result.session.role);
            }
        });
    });

    // Forgot password
    document.querySelectorAll('.forgot-link').forEach(a => {
        a.addEventListener('click', (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email')?.value;
            if (email && Validate.email(email)) {
                Toast.success(`Password reset link sent to ${email}`);
            } else {
                Modal.open('forgot-modal');
            }
        });
    });

    const fpForm = document.getElementById('fp-form');
    if (fpForm) {
        fpForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('fp-email');
            if (!Validate.email(email.value)) { Validate.showError(email, 'Enter a valid email'); return; }
            await delay(1000);
            Toast.success(`Reset link sent to ${email.value}`);
            Modal.close('forgot-modal');
        });
    }
}

/* ── PAGE: ADMIN LOGIN ─────────────────────────────────── */
function initAdminLoginPage() {
    const session = Session.get();
    if (session?.role === 'admin') { window.location.href = 'admin-dashboard.html'; return; }
    if (session && session.role !== 'admin') {
        Toast.warning('Admin access only. You have been redirected.');
        Session.redirectToDashboard(session.role);
        return;
    }

    const form = document.getElementById('admin-login-form');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        Validate.clearAll(form);

        const email = document.getElementById('admin-email');
        const password = document.getElementById('admin-password');
        let valid = true;

        if (!Validate.email(email.value)) { Validate.showError(email, 'Valid email required'); valid = false; }
        if (!Validate.required(password.value)) { Validate.showError(password, 'Password is required'); valid = false; }
        if (!valid) return;

        const btn = form.querySelector('[type=submit]');
        const orig = btn.innerHTML;
        btn.innerHTML = '<span class="spinner"></span> Authenticating...';
        btn.disabled = true;

        await delay(1500);

        const result = Auth.loginAdmin(email.value, password.value);
        if (result.success) {
            Toast.success('Admin authentication successful');
            await delay(600);
            window.location.href = 'admin-dashboard.html';
        } else {
            btn.innerHTML = orig;
            btn.disabled = false;
            Toast.error(result.error);
            Validate.showError(email, result.error);
        }
    });
}

/* ── PAGE: STUDENT DASHBOARD ───────────────────────────── */
function initStudentDashboard() {
    const session = Session.requireAuth(['student']);
    if (!session) return;
    populateUserUI(session);

    // Animate stat values
    animateNumbers();

    // Exam take buttons
    document.querySelectorAll('[data-action="take-exam"]').forEach(btn => {
        btn.addEventListener('click', () => {
            const examName = btn.dataset.exam || 'Exam';
            Toast.info(`Loading ${examName}...`);
            setTimeout(() => { window.location.href = 'exam-interface.html'; }, 800);
        });
    });

    // Nav items
    document.querySelectorAll('.nav-item[data-section]').forEach(item => {
        item.addEventListener('click', () => {
            document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            const sec = item.dataset.section;
            document.querySelectorAll('[data-section-content]').forEach(s => {
                s.classList.toggle('hidden', s.dataset.sectionContent !== sec);
            });
        });
    });

    // Logout
    document.querySelectorAll('[data-action="logout"]').forEach(btn => {
        btn.addEventListener('click', () => Auth.logout());
    });
}

/* ── PAGE: TEACHER DASHBOARD ───────────────────────────── */
function initTeacherDashboard() {
    const session = Session.requireAuth(['teacher']);
    if (!session) return;
    populateUserUI(session);
    animateNumbers();

    // Filter / search
    const search = document.getElementById('student-search');
    if (search) {
        search.addEventListener('input', (e) => {
            const q = e.target.value.toLowerCase();
            document.querySelectorAll('[data-student-row]').forEach(row => {
                const name = row.querySelector('.s-name')?.textContent.toLowerCase() || '';
                row.classList.toggle('hidden', !name.includes(q));
            });
        });
    }

    // New exam modal
    const newExamBtn = document.getElementById('new-exam-btn');
    if (newExamBtn) newExamBtn.addEventListener('click', () => Modal.open('new-exam-modal'));

    // View violations
    document.querySelectorAll('[data-action="view-violations"]').forEach(btn => {
        btn.addEventListener('click', () => {
            Toast.info('Opening evidence replay...');
            setTimeout(() => window.location.href = 'teacher-dashboard.html#violations', 600);
        });
    });

    // Replay evidence
    document.querySelectorAll('[data-action="replay"]').forEach(btn => {
        btn.addEventListener('click', () => {
            Toast.info('Loading evidence replay...');
        });
    });

    // Logout
    document.querySelectorAll('[data-action="logout"]').forEach(btn => {
        btn.addEventListener('click', () => Auth.logout());
    });

    // Create exam form
    const examForm = document.getElementById('create-exam-form');
    if (examForm) {
        examForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const title = document.getElementById('exam-title')?.value;
            if (!title) { Toast.error('Exam title is required'); return; }
            const btn = examForm.querySelector('[type=submit]');
            btn.innerHTML = '<span class="spinner"></span> Creating...';
            btn.disabled = true;
            await delay(1200);
            Toast.success(`Exam "${title}" created successfully! 🎉`);
            Modal.close('new-exam-modal');
            btn.innerHTML = 'Create Exam';
            btn.disabled = false;
        });
    }
}

/* ── PAGE: ADMIN DASHBOARD ─────────────────────────────── */
function initAdminDashboard() {
    const session = Session.requireAuth(['admin']);
    if (!session) return;
    populateUserUI(session);
    animateNumbers();

    // User action buttons
    document.querySelectorAll('[data-action="edit-user"]').forEach(btn => {
        btn.addEventListener('click', () => {
            const name = btn.dataset.name || 'User';
            document.getElementById('edit-user-name').textContent = name;
            Modal.open('edit-user-modal');
        });
    });

    document.querySelectorAll('[data-action="suspend-user"]').forEach(btn => {
        btn.addEventListener('click', () => {
            Toast.warning('User has been suspended.');
            const row = btn.closest('tr');
            const badge = row?.querySelector('.rtag');
            if (badge) { badge.className = 'rtag rtag-suspended'; badge.textContent = 'Suspended'; }
        });
    });

    // Logout
    document.querySelectorAll('[data-action="logout"]').forEach(btn => {
        btn.addEventListener('click', () => Auth.logout());
    });
}

/* ── PAGE: EXAM INTERFACE ──────────────────────────────── */
function initExamPage() {
    const session = Session.requireAuth(['student']);
    if (!session) return;

    // Timer
    ExamTimer.init('exam-timer', 5400); // 90 min

    // Question navigation
    let currentQ = 14; // start at Q15 for demo
    const answered = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]);
    const flagged = new Set([16]);

    function renderQNav() {
        document.querySelectorAll('.q-nav-btn').forEach((btn, i) => {
            const n = i + 1;
            btn.classList.remove('answered', 'current', 'flagged');
            if (n === currentQ) btn.classList.add('current');
            else if (answered.has(n)) btn.classList.add('answered');
            else if (flagged.has(n)) btn.classList.add('flagged');
        });
    }
    renderQNav();

    // Option selection
    document.querySelectorAll('.q-option').forEach(opt => {
        opt.addEventListener('click', () => {
            document.querySelectorAll('.q-option').forEach(o => o.classList.remove('selected'));
            opt.classList.add('selected');
            answered.add(currentQ);
            renderQNav();
        });
    });

    // Nav buttons
    document.getElementById('prev-btn')?.addEventListener('click', () => {
        if (currentQ > 1) { currentQ--; renderQNav(); updateQDisplay(); }
    });
    document.getElementById('next-btn')?.addEventListener('click', () => {
        if (currentQ < 50) {
            answered.add(currentQ); currentQ++; renderQNav(); updateQDisplay();
            document.querySelectorAll('.q-option').forEach(o => o.classList.remove('selected'));
        }
    });
    document.getElementById('flag-btn')?.addEventListener('click', () => {
        flagged.has(currentQ) ? flagged.delete(currentQ) : flagged.add(currentQ);
        renderQNav();
        Toast.info(flagged.has(currentQ) ? `Question ${currentQ} flagged` : `Flag removed from Q${currentQ}`);
    });

    function updateQDisplay() {
        const numEl = document.getElementById('q-number');
        if (numEl) numEl.textContent = `Question ${currentQ} of 50`;
        const progress = document.getElementById('exam-progress');
        if (progress) progress.style.width = `${(answered.size / 50) * 100}%`;
        const answeredCount = document.getElementById('answered-count');
        if (answeredCount) answeredCount.textContent = `${answered.size} / 50 answered`;
    }
    updateQDisplay();

    // Submit
    document.getElementById('submit-exam-btn')?.addEventListener('click', () => Modal.open('submit-modal'));
    document.getElementById('confirm-submit-btn')?.addEventListener('click', async () => {
        Modal.close('submit-modal');
        Toast.info('Submitting exam and running AI analysis...');
        await delay(2000);
        Toast.success('Exam submitted! AI analysis in progress.');
        await delay(1500);
        window.location.href = 'student-dashboard.html';
    });

    // Fullscreen request
    document.getElementById('fullscreen-btn')?.addEventListener('click', () => {
        document.documentElement.requestFullscreen?.().catch(() => { });
    });

    // Proctoring simulation (visual only)
    simulateProctoring();

    // Logout
    document.querySelectorAll('[data-action="logout"]').forEach(btn => {
        btn.addEventListener('click', () => Auth.logout());
    });
}

/* ── PROCTORING SIMULATION (visual) ─────────────────────── */
function simulateProctoring() {
    const statuses = ['✓ Face Detected', '⚠ Looking Away', '✓ Face Detected', '✓ Face Detected', '⚠ No Face'];
    const colors = ['var(--emerald)', 'var(--amber)', 'var(--emerald)', 'var(--emerald)', 'var(--red)'];
    let idx = 0;

    setInterval(() => {
        idx = (idx + 1) % statuses.length;
        const el = document.getElementById('face-status');
        if (el) { el.textContent = statuses[idx]; el.style.color = colors[idx]; }
        const label = document.getElementById('cam-label');
        if (label) {
            label.textContent = statuses[idx];
            label.style.color = colors[idx];
        }
        if (statuses[idx].includes('Away') || statuses[idx].includes('No Face')) {
            addViolationBadge(statuses[idx].includes('Away') ? 'Looking Away' : 'No Face Detected');
        }
    }, 8000);

    // Audio meter simulation
    const bars = document.querySelectorAll('.audio-bar');
    if (bars.length) {
        setInterval(() => {
            bars.forEach(b => {
                const h = Math.floor(Math.random() * 80) + 10;
                b.style.height = h + '%';
                b.style.background = h > 65 ? 'var(--amber)' : 'var(--emerald)';
            });
        }, 300);
    }
}

function addViolationBadge(type) {
    const log = document.getElementById('violation-log');
    if (!log) return;
    const item = document.createElement('div');
    item.className = 'alert alert-warn';
    item.style.cssText = 'margin-bottom:6px;animation:slideInRight .3s';
    item.innerHTML = `<span class="alert-icon">⚠️</span><div><div class="alert-title">${type}</div><div class="alert-sub">Just now · Recorded automatically</div></div>`;
    log.prepend(item);
    if (log.children.length > 5) log.lastChild?.remove();
}

/* ── HELPERS ───────────────────────────────────────────── */
function delay(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

function animateNumbers() {
    document.querySelectorAll('[data-count]').forEach(el => {
        const target = parseInt(el.dataset.count);
        let current = 0;
        const step = target / 30;
        const interval = setInterval(() => {
            current = Math.min(current + step, target);
            el.textContent = el.dataset.prefix
                ? el.dataset.prefix + Math.floor(current).toLocaleString()
                : Math.floor(current).toLocaleString() + (el.dataset.suffix || '');
            if (current >= target) clearInterval(interval);
        }, 30);
    });
}

/* ── GLOBAL INIT ───────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
    Toast.init();
    DarkMode.init();
    Sidebar.init();

    // Modal close buttons
    document.querySelectorAll('.modal-close, [data-modal-close]').forEach(btn => {
        btn.addEventListener('click', () => {
            const modal = btn.closest('.modal-overlay');
            if (modal) modal.style.display = 'none';
        });
    });

    // Close modal clicking backdrop
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.style.display = 'none';
        });
    });

    // Dark mode toggle buttons
    document.querySelectorAll('.dark-toggle').forEach(btn => {
        btn.addEventListener('click', () => DarkMode.toggle());
    });

    // Nav logout
    document.querySelectorAll('[data-action="logout"]').forEach(btn => {
        btn.addEventListener('click', () => Auth.logout());
    });

    // Settings toggle switches
    document.querySelectorAll('.toggle[data-setting]').forEach(t => {
        t.addEventListener('click', () => {
            t.classList.toggle('on');
            const setting = t.dataset.setting;
            const on = t.classList.contains('on');
            Toast.info(`${setting} ${on ? 'enabled' : 'disabled'}`);
        });
    });

    // Page-specific inits
    const page = document.body.dataset.page;
    const inits = {
        'login': initLoginPage,
        'admin-login': initAdminLoginPage,
        'student-dashboard': initStudentDashboard,
        'teacher-dashboard': initTeacherDashboard,
        'admin-dashboard': initAdminDashboard,
        'exam': initExamPage,
    };
    if (inits[page]) inits[page]();

    // Demo hint for login pages
    if (page === 'login') {
        setTimeout(() => {
            Toast.info('Demo: student@demo.com / student123');
        }, 1500);
    }
    if (page === 'admin-login') {
        setTimeout(() => {
            Toast.info('Demo: admin@proctorshield.ai / admin123');
        }, 1500);
    }
});