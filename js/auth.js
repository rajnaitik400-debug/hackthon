// Authentication Module

let currentUser = null;

/**
 * Initialize authentication on page load
 */
async function initAuth() {
    try {
        currentUser = await getCurrentUser();
        
        if (currentUser) {
            console.log('User logged in:', currentUser.email);
            // Redirect to appropriate dashboard
            if (window.location.pathname.includes('login')) {
                if (currentUser.role === 'teacher') {
                    window.location.href = './teacher-dashboard.html';
                } else {
                    window.location.href = './student-dashboard.html';
                }
            }
        }
    } catch (error) {
        console.error('Auth init error:', error);
    }
}

/**
 * Handle login form submission
 */
function setupLoginForm() {
    const form = document.getElementById('loginForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const role = document.querySelector('.role-btn.active').dataset.role;

        // Reset error message
        const errorMsg = document.getElementById('errorMsg');
        errorMsg.classList.remove('show');

        // Show loading spinner
        const spinner = document.getElementById('loadingSpinner');
        spinner.style.display = 'block';

        try {
            // Validate inputs
            if (!email || !password) {
                throw new Error('Please fill in all fields');
            }

            if (password.length < 6) {
                throw new Error('Password must be at least 6 characters');
            }

            // Check if login or signup is needed
            const existingUser = await getUserByEmail(email);

            let user;
            if (existingUser) {
                // Login existing user
                if (existingUser.password !== password) {
                    throw new Error('Invalid password');
                }
                user = existingUser;
            } else {
                // Create new user (signup)
                user = await signUpUser(email, password, role);
            }

            // Verify role matches
            if (user.role !== role) {
                throw new Error(`This account is registered as a ${user.role}. Please select the correct role.`);
            }

            // Save current user
            currentUser = user;
            localStorage.setItem('currentUser', JSON.stringify(user));

            // Redirect to appropriate dashboard
            setTimeout(() => {
                if (user.role === 'teacher') {
                    window.location.href = './teacher-dashboard.html';
                } else {
                    window.location.href = './student-dashboard.html';
                }
            }, 500);

        } catch (error) {
            console.error('Login error:', error);
            errorMsg.textContent = '❌ ' + (error.message || 'Login failed. Please try again.');
            errorMsg.classList.add('show');
        } finally {
            spinner.style.display = 'none';
        }
    });
}

/**
 * Get user by email from IndexedDB
 */
async function getUserByEmail(email) {
    try {
        const db = await openIndexedDB();
        return new Promise((resolve, reject) => {
            const transaction = db.transaction(['users'], 'readonly');
            const store = transaction.objectStore('users');
            const index = store.index('email');
            const request = index.get(email);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    } catch (error) {
        console.error('Get user by email error:', error);
        return null;
    }
}

/**
 * Enhanced signup with password storage
 */
async function signUpUser(email, password, role) {
    try {
        const user = {
            uid: 'user_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            email: email,
            password: password, // Note: In production, use Firebase Auth - never store passwords in IndexedDB
            role: role,
            displayName: email.split('@')[0],
            createdAt: new Date().toISOString(),
            lessonsCompleted: 0,
            quizzesPassed: 0,
            totalScore: 0
        };

        // Save to IndexedDB
        const db = await openIndexedDB();
        await new Promise((resolve, reject) => {
            const transaction = db.transaction(['users'], 'readwrite');
            const store = transaction.objectStore('users');
            store.put(user);

            transaction.oncomplete = () => resolve(true);
            transaction.onerror = () => reject(transaction.error);
        });

        console.log('User created:', user);
        return user;
    } catch (error) {
        console.error('Sign up error:', error);
        throw error;
    }
}

/**
 * Setup role selector buttons
 */
function setupRoleSelector() {
    const roleBtns = document.querySelectorAll('.role-btn');
    roleBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            roleBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });
}

/**
 * Setup sign-up button
 */
function setupSignupButton() {
    const signupBtn = document.getElementById('signupBtn');
    if (signupBtn) {
        signupBtn.addEventListener('click', () => {
            // Scroll to top
            window.scrollTo(0, 0);
            
            // Clear form
            document.getElementById('email').value = '';
            document.getElementById('password').value = '';
            document.getElementById('email').focus();
        });
    }
}

/**
 * Setup logout button
 */
function setupLogoutButton() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', async (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            if (confirm('Are you sure you want to logout?')) {
                try {
                    await logoutUser();
                    currentUser = null;
                    localStorage.removeItem('currentUser');
                    localStorage.removeItem('selectedSubject');
                    localStorage.removeItem('selectedLesson');
                    localStorage.removeItem('language');
                    // Redirect to home page
                    setTimeout(() => {
                        window.location.href = './index.html';
                    }, 100);
                } catch (error) {
                    console.error('Logout error:', error);
                    // Force logout even if there's an error
                    localStorage.removeItem('currentUser');
                    window.location.href = './index.html';
                }
            }
        });
    }
}

/**
 * Check if user is authenticated
 */
function requireAuth(role = null) {
    currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');

    if (!currentUser) {
        // Not logged in, redirect to login
        window.location.href = './login.html';
        return false;
    }

    if (role && currentUser.role !== role) {
        // Wrong role, redirect
        if (currentUser.role === 'teacher') {
            window.location.href = './teacher-dashboard.html';
        } else {
            window.location.href = './student-dashboard.html';
        }
        return false;
    }

    return true;
}

/**
 * Update offline status indicator
 */
function updateStatusIndicator() {
    const indicator = document.getElementById('statusIndicator');
    if (!indicator) return;

    if (navigator.onLine) {
        indicator.textContent = '🟢 Online';
        indicator.style.color = 'var(--success-color)';
        document.getElementById('offlineBanner').style.display = 'none';
        document.body.classList.remove('offline');
    } else {
        indicator.textContent = '🔴 Offline';
        indicator.style.color = 'var(--danger-color)';
        document.getElementById('offlineBanner').style.display = 'block';
        document.body.classList.add('offline');
    }
}

/**
 * Setup language toggle
 */
let currentLanguage = 'en';

function setupLanguageToggle() {
    const langToggle = document.getElementById('langToggle');
    if (!langToggle) return;

    // Load saved language
    currentLanguage = localStorage.getItem('language') || 'en';
    updateLanguageButton();

    langToggle.addEventListener('click', () => {
        currentLanguage = currentLanguage === 'en' ? 'hi' : 'en';
        localStorage.setItem('language', currentLanguage);
        updateLanguageButton();
        loadLanguageStrings();
    });
}

function updateLanguageButton() {
    const langToggle = document.getElementById('langToggle');
    if (langToggle) {
        langToggle.textContent = currentLanguage === 'en' ? 'हिंदी' : 'English';
    }
}

async function loadLanguageStrings() {
    try {
        const langFile = currentLanguage === 'en' ? './data/lang-en.json' : './data/lang-hi.json';
        const response = await fetch(langFile);
        const strings = await response.json();
        
        // Apply translations (implement based on your needs)
        console.log('Language changed to:', currentLanguage);
    } catch (error) {
        console.error('Error loading language file:', error);
    }
}

// Initialize auth on page load
window.addEventListener('load', () => {
    initAuth();
    setupLoginForm();
    setupRoleSelector();
    setupSignupButton();
    setupLogoutButton();
    setupLanguageToggle();
    
    // Setup online/offline listeners
    window.addEventListener('online', updateStatusIndicator);
    window.addEventListener('offline', updateStatusIndicator);
    updateStatusIndicator();
});

// Make currentUser accessible globally
Object.defineProperty(window, 'getCurrentUserSync', {
    value: function() {
        return JSON.parse(localStorage.getItem('currentUser') || 'null');
    }
});
