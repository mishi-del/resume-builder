/**
 * ==========================================
 * DASHBOARD - ENHANCED VERSION
 * File: public/js/app.js
 * WITH SEARCH & FILTER (NO LOGGER)
 * ==========================================
 */

import { auth, db } from './firebase.js';
import { 
    onAuthStateChanged,
    signOut
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import {
    collection,
    getDocs,
    deleteDoc,
    doc,
    query,
    orderBy
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

let currentUser = null;
let allResumes = [];
let filteredResumes = [];

// Show/hide loading
function showLoading() {
    const loader = document.getElementById('loadingSpinner');
    if (loader) {
        loader.classList.remove('d-none');
        loader.style.display = 'flex';
    }
}

function hideLoading() {
    const loader = document.getElementById('loadingSpinner');
    if (loader) {
        loader.classList.add('d-none');
        loader.style.display = 'none';
    }
}

// Auth state
onAuthStateChanged(auth, async (user) => {
    console.log('Auth:', user ? user.email : 'No user');
    
    if (!user) {
        window.location.href = 'signup.html';
        return;
    }
    
    currentUser = user;
    
    const userEmail = document.getElementById('userEmail');
    if (userEmail) userEmail.textContent = user.email;
    
    setupButtons();
    setupSearchAndFilter();
    await loadResumes();
    hideLoading();
});

// Setup buttons
function setupButtons() {
    // Logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.onclick = async () => {
            try {
                await signOut(auth);
                window.location.href = 'signup.html';
            } catch (error) {
                console.error('Logout failed:', error);
                alert('Logout failed');
            }
        };
    }
    
    // Create resume
    const createBtn = document.getElementById('createResumeBtn');
    if (createBtn) {
        createBtn.onclick = () => {
            window.location.href = 'resume.html';
        };
    }
    
    const createFirstBtn = document.getElementById('createFirstResumeBtn');
    if (createFirstBtn) {
        createFirstBtn.onclick = () => {
            window.location.href = 'resume.html';
        };
    }
}

// Setup search and filter
function setupSearchAndFilter() {
    const searchInput = document.getElementById('searchInput');
    const templateFilter = document.getElementById('templateFilter');

    if (searchInput) {
        searchInput.addEventListener('input', () => {
            applyFilters();
        });
    }

    if (templateFilter) {
        templateFilter.addEventListener('change', () => {
            applyFilters();
        });
    }
}

// Apply search and filters
function applyFilters() {
    const searchQuery = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const templateFilter = document.getElementById('templateFilter')?.value || '';

    filteredResumes = allResumes.filter(resume => {
        // Search filter
        const matchesSearch = !searchQuery || 
            (resume.resumeTitle || '').toLowerCase().includes(searchQuery) ||
            (resume.fullName || '').toLowerCase().includes(searchQuery) ||
            (resume.email || '').toLowerCase().includes(searchQuery) ||
            (resume.skills || []).some(skill => skill.toLowerCase().includes(searchQuery));

        // Template filter
        const matchesTemplate = !templateFilter || resume.template === templateFilter;

        return matchesSearch && matchesTemplate;
    });

    console.log('Filters applied:', {
        searchQuery,
        templateFilter,
        totalResumes: allResumes.length,
        filteredCount: filteredResumes.length
    });

    displayResumes();
}

// Load resumes
async function loadResumes() {
    try {
        showLoading();
        
        const resumesRef = collection(db, 'users', currentUser.uid, 'resumes');
        const q = query(resumesRef, orderBy('createdAt', 'desc'));
        const snapshot = await getDocs(q);
        
        allResumes = [];
        snapshot.forEach((doc) => {
            allResumes.push({
                id: doc.id,
                ...doc.data()
            });
        });
        
        filteredResumes = [...allResumes];

        console.log('Loaded', allResumes.length, 'resumes');

        displayResumes();
        hideLoading();
        
    } catch (error) {
        console.error('Load error:', error);
        alert('Failed to load resumes');
        hideLoading();
        showEmptyState();
    }
}

// Display resumes
function displayResumes() {
    const grid = document.getElementById('resumeGrid');
    const emptyState = document.getElementById('emptyState');
    
    if (!grid) return;
    
    if (filteredResumes.length === 0) {
        if (allResumes.length === 0) {
            showEmptyState();
        } else {
            // Show "no results" message
            grid.innerHTML = `
                <div class="col-12 text-center py-5">
                    <i class="fas fa-search fa-3x text-muted mb-3"></i>
                    <h4>No resumes found</h4>
                    <p class="text-muted">Try adjusting your search or filter</p>
                </div>
            `;
            if (emptyState) emptyState.style.display = 'none';
        }
        return;
    }
    
    if (emptyState) emptyState.style.display = 'none';
    
    grid.innerHTML = filteredResumes.map(resume => {
        const template = resume.template || 'modern';
        const templateIcons = {
            modern: 'fa-file-alt',
            classic: 'fa-file-text',
            creative: 'fa-palette',
            professional: 'fa-briefcase',
            minimal: 'fa-file'
        };
        const templateIcon = templateIcons[template] || 'fa-file-alt';
        
        const templateColors = {
            modern: 'primary',
            classic: 'secondary',
            creative: 'success',
            professional: 'info',
            minimal: 'dark'
        };
        const templateColor = templateColors[template] || 'primary';
        
        const skills = resume.skills || [];
        const skillsText = skills.length > 0 ? skills.slice(0, 3).join(', ') : 'No skills';
        
        const hasImage = resume.profileImageUrl ? 
            `<div class="mb-2"><img src="${resume.profileImageUrl}" style="width:60px;height:60px;border-radius:50%;object-fit:cover;" alt="Profile"></div>` : '';
        
        return `
            <div class="col">
                <div class="card h-100 shadow-sm hover-card">
                    <div class="card-body">
                        ${hasImage}
                        <h5 class="card-title fw-bold mb-2">
                            <i class="fas ${templateIcon} text-${templateColor} me-2"></i>
                            ${resume.resumeTitle || 'Untitled'}
                        </h5>
                        <span class="badge bg-${templateColor} mb-3">${template}</span>
                        
                        <p class="mb-1 text-muted small">
                            <i class="fas fa-user me-2"></i>${resume.fullName || 'No name'}
                        </p>
                        <p class="mb-1 text-muted small">
                            <i class="fas fa-envelope me-2"></i>${resume.email || 'No email'}
                        </p>
                        ${resume.phone ? `
                            <p class="mb-1 text-muted small">
                                <i class="fas fa-phone me-2"></i>${resume.phone}
                            </p>
                        ` : ''}
                        ${resume.location ? `
                            <p class="mb-1 text-muted small">
                                <i class="fas fa-map-marker-alt me-2"></i>${resume.location}
                            </p>
                        ` : ''}
                        <p class="mb-3 text-muted small">
                            <i class="fas fa-code me-2"></i>${skillsText}
                        </p>
                        
                        ${skills.length > 3 ? `<p class="text-muted small">+${skills.length - 3} more skills</p>` : ''}
                        
                        <div class="d-grid gap-2 mt-auto">
                            <button class="btn btn-sm btn-primary" onclick="viewResume('${resume.id}')">
                                <i class="fas fa-eye me-1"></i>View
                            </button>
                            <div class="btn-group">
                                <button class="btn btn-sm btn-outline-primary" onclick="editResume('${resume.id}')">
                                    <i class="fas fa-edit me-1"></i>Edit
                                </button>
                                <button class="btn btn-sm btn-outline-danger" onclick="deleteResume('${resume.id}')">
                                    <i class="fas fa-trash me-1"></i>Delete
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Show empty state
function showEmptyState() {
    const grid = document.getElementById('resumeGrid');
    const emptyState = document.getElementById('emptyState');
    
    if (grid) grid.innerHTML = '';
    if (emptyState) emptyState.style.display = 'block';
}

// View resume
window.viewResume = function(id) {
    console.log('View resume:', id);
    window.location.href = `preview.html?id=${id}`;
};

// Edit resume
window.editResume = function(id) {
    console.log('Edit resume:', id);
    window.location.href = `resume.html?id=${id}`;
};

// Delete resume
window.deleteResume = async function(id) {
    console.log('Delete clicked for:', id);
    
    if (!confirm('Are you sure you want to delete this resume? This cannot be undone.')) {
        return;
    }
    
    try {
        showLoading();
        console.log('Deleting resume:', id);
        
        await deleteDoc(doc(db, 'users', currentUser.uid, 'resumes', id));
        
        console.log('✅ Deleted successfully');
        alert('✅ Resume deleted successfully!');
        
        await loadResumes();
        
    } catch (error) {
        console.error('❌ Delete error:', error);
        alert('❌ Failed to delete: ' + error.message);
        hideLoading();
    }
};

const style = document.createElement('style');
style.textContent = `
    .hover-card {
        transition: transform 0.2s, box-shadow 0.2s;
    }
    .hover-card:hover {
        transform: translateY(-5px);
        box-shadow: 0 0.5rem 1rem rgba(0,0,0,0.15) !important;
    }
`;
document.head.appendChild(style);

showLoading();
console.log('✅ Dashboard app.js loaded with search and filtering');