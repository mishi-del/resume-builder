// Authentication Module
import { auth } from './firebase.js';
import { 
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signInWithPopup,
    GoogleAuthProvider,
    onAuthStateChanged
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';

console.log('✅ Auth module loaded');

// ===== UTILITY FUNCTIONS =====
function showLoading() {
    const spinner = document.getElementById('loadingSpinner');
    if (spinner) {
        spinner.classList.remove('d-none');
        spinner.style.display = 'flex';
    }
}

function hideLoading() {
    const spinner = document.getElementById('loadingSpinner');
    if (spinner) {
        spinner.classList.add('d-none');
        spinner.style.display = 'none';
    }
}

function showToast(message, type = 'info') {
    // Try to use Bootstrap toast if available
    const container = document.getElementById('toastContainer');
    if (container && typeof bootstrap !== 'undefined') {
        const toastEl = document.createElement('div');
        toastEl.className = `toast align-items-center text-white bg-${type === 'error' ? 'danger' : type === 'success' ? 'success' : 'primary'} border-0`;
        toastEl.setAttribute('role', 'alert');
        toastEl.innerHTML = `
            <div class="d-flex">
                <div class="toast-body">
                    ${message}
                </div>
                <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
            </div>
        `;
        
        container.appendChild(toastEl);
        const toast = new bootstrap.Toast(toastEl);
        toast.show();
        
        setTimeout(() => {
            toastEl.remove();
        }, 3000);
    } else {
        // Fallback to alert
        alert((type === 'success' ? '✅ ' : type === 'error' ? '❌ ' : 'ℹ️ ') + message);
    }
}

// ===== EMAIL/PASSWORD SIGNUP =====
const signupForm = document.getElementById('signupForm');
if (signupForm) {
    console.log('✅ Signup form found');
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('signupEmail').value.trim();
        const password = document.getElementById('signupPassword').value;
        const confirmPassword = document.getElementById('confirmPassword')?.value;
        
        // Validation
        if (!email || !password) {
            showToast('Please fill in all fields', 'error');
            return;
        }
        
        if (password.length < 6) {
            showToast('Password must be at least 6 characters', 'error');
            return;
        }
        
        if (confirmPassword && password !== confirmPassword) {
            showToast('Passwords do not match', 'error');
            return;
        }
        
        try {
            showLoading();
            console.log('Creating account for:', email);
            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            console.log('✅ Account created:', userCredential.user.email);
            showToast('Account created successfully!', 'success');
            
            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
            
        } catch (error) {
            hideLoading();
            console.error('Signup error:', error);
            
            // Handle specific Firebase errors
            let errorMessage = 'Failed to create account';
            if (error.code === 'auth/email-already-in-use') {
                errorMessage = 'Email already in use';
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = 'Invalid email address';
            } else if (error.code === 'auth/weak-password') {
                errorMessage = 'Password is too weak';
            }
            
            showToast(errorMessage, 'error');
        }
    });
}

// ===== EMAIL/PASSWORD LOGIN =====
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    console.log('✅ Login form found');
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('loginEmail').value.trim();
        const password = document.getElementById('loginPassword').value;
        
        // Validation
        if (!email || !password) {
            showToast('Please fill in all fields', 'error');
            return;
        }
        
        try {
            showLoading();
            console.log('Logging in:', email);
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            console.log('✅ Login successful:', userCredential.user.email);
            showToast('Login successful!', 'success');
            
            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
            
        } catch (error) {
            hideLoading();
            console.error('Login error:', error);
            
            // Handle specific Firebase errors
            let errorMessage = 'Failed to login';
            if (error.code === 'auth/user-not-found') {
                errorMessage = 'No account found with this email';
            } else if (error.code === 'auth/wrong-password') {
                errorMessage = 'Incorrect password';
            } else if (error.code === 'auth/invalid-email') {
                errorMessage = 'Invalid email address';
            } else if (error.code === 'auth/too-many-requests') {
                errorMessage = 'Too many attempts. Please try again later';
            } else if (error.code === 'auth/invalid-credential') {
                errorMessage = 'Invalid email or password';
            }
            
            showToast(errorMessage, 'error');
        }
    });
}

// ===== GOOGLE AUTHENTICATION =====
const googleProvider = new GoogleAuthProvider();

// Function to handle Google sign-in
async function handleGoogleSignIn() {
    console.log('🔥 Google sign-in clicked');
    try {
        showLoading();
        console.log('Opening Google popup...');
        const result = await signInWithPopup(auth, googleProvider);
        console.log('✅ Google sign-in successful:', result.user.email);
        showToast('Login successful!', 'success');
        
        // Redirect to dashboard
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1000);
        
    } catch (error) {
        hideLoading();
        console.error('❌ Google sign-in error:', error);
        
        let errorMessage = 'Failed to sign in with Google';
        if (error.code === 'auth/popup-closed-by-user') {
            errorMessage = 'Sign-in cancelled';
        } else if (error.code === 'auth/popup-blocked') {
            errorMessage = 'Popup blocked. Please allow popups for this site';
        } else if (error.code === 'auth/cancelled-popup-request') {
            // User clicked button multiple times, ignore
            return;
        }
        
        showToast(errorMessage, 'error');
    }
}

// Try all possible Google button IDs
const googleButtonIds = [
    'googleLoginBtn',
    'googleSignupBtn',
    'googleSignIn',
    'googleSignUp',
    'continueWithGoogle'
];

googleButtonIds.forEach(id => {
    const btn = document.getElementById(id);
    if (btn) {
        console.log('✅ Found Google button:', id);
        btn.addEventListener('click', handleGoogleSignIn);
    }
});

// Also try finding buttons by class or text
const googleButtons = document.querySelectorAll('button[class*="google"], button[id*="google"]');
googleButtons.forEach(btn => {
    if (!btn.onclick && !btn.dataset.listenerAttached) {
        console.log('✅ Found Google button by class');
        btn.addEventListener('click', handleGoogleSignIn);
        btn.dataset.listenerAttached = 'true';
    }
});

// ===== AUTH STATE OBSERVER =====
// Check if user is already logged in
onAuthStateChanged(auth, (user) => {
    console.log('Auth state:', user ? user.email : 'Not logged in');
    hideLoading();
    
    if (user) {
        // User is signed in
        console.log('User logged in:', user.email);
        // Only redirect if we're on the signup/login page
        const currentPage = window.location.pathname;
        if (currentPage.includes('signup.html') || 
            currentPage.includes('login.html') || 
            currentPage.includes('index.html')) {
            console.log('Redirecting to dashboard...');
            window.location.href = 'dashboard.html';
        }
    } else {
        // User is signed out
        console.log('No user logged in');
    }
});

console.log('✅ Auth setup complete');