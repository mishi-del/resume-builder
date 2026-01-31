/**
 * ==========================================
 * RESUME BUILDER - ENHANCED VERSION
 * File: public/js/preview.js
 * WITH CV TEMPLATES + MORE FIELDS (NO LOGGER)
 * ==========================================
 */

console.log('✅ preview.js loaded');

// -------------------- IMPORTS --------------------
import { auth, db } from './firebase.js';

import { onAuthStateChanged } from
    'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';

import {
    collection,
    addDoc,
    doc,
    getDoc,
    updateDoc,
    serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

import {
    getStorage,
    ref,
    uploadBytes,
    getDownloadURL
} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-storage.js';

// -------------------- GLOBALS --------------------
const storage = getStorage();

let currentUser = null;
let skills = [];
let languages = [];
let isEditMode = false;
let editingResumeId = null;
let profileImageUrl = '';
let selectedTemplate = 'modern';

// -------------------- LOADING --------------------
function showLoading() {
    const loader =
        document.getElementById('loadingSpinner') ||
        document.getElementById('loading');
    if (loader) loader.style.display = 'flex';
}

function hideLoading() {
    const loader =
        document.getElementById('loadingSpinner') ||
        document.getElementById('loading');
    if (loader) loader.style.display = 'none';
}

// -------------------- AUTH --------------------
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = 'signup.html';
        return;
    }

    currentUser = user;
    console.log('User authenticated:', user.uid);

    const params = new URLSearchParams(window.location.search);
    const resumeId = params.get('id');

    if (resumeId) {
        isEditMode = true;
        editingResumeId = resumeId;
        console.log('Edit mode activated for:', resumeId);
        await loadResume(resumeId);
    } else {
        console.log('Create new resume mode');
    }

    setupEventListeners();
    updatePreview();
    hideLoading();
});

// -------------------- LOAD RESUME --------------------
async function loadResume(resumeId) {
    try {
        showLoading();
        console.log('Loading resume:', resumeId);

        const snap = await getDoc(
            doc(db, 'users', currentUser.uid, 'resumes', resumeId)
        );

        if (!snap.exists()) {
            console.error('Resume not found');
            alert('Resume not found');
            window.location.href = 'dashboard.html';
            return;
        }

        const data = snap.data();
        
        // Populate all form fields
        document.getElementById('resumeTitle').value = data.resumeTitle || '';
        document.getElementById('fullName').value = data.fullName || '';
        document.getElementById('email').value = data.email || '';
        document.getElementById('phone').value = data.phone || '';
        document.getElementById('location').value = data.location || '';
        
        // New fields
        if (document.getElementById('linkedin')) {
            document.getElementById('linkedin').value = data.linkedin || '';
        }
        if (document.getElementById('portfolio')) {
            document.getElementById('portfolio').value = data.portfolio || '';
        }
        if (document.getElementById('github')) {
            document.getElementById('github').value = data.github || '';
        }
        
        document.getElementById('summary').value = data.summary || '';

        // Set template
        selectedTemplate = data.template || 'modern';
        if (document.getElementById('template')) {
            document.getElementById('template').value = selectedTemplate;
        }
        
        // Update template selection UI
        document.querySelectorAll('.template-option').forEach(opt => {
            opt.classList.remove('selected');
            if (opt.dataset.template === selectedTemplate) {
                opt.classList.add('selected');
            }
        });

        skills = data.skills || [];
        languages = data.languages || [];
        profileImageUrl = data.profileImageUrl || '';

        // Show profile image preview if exists
        if (profileImageUrl && document.getElementById('imagePreview')) {
            document.getElementById('imagePreview').src = profileImageUrl;
            document.getElementById('imagePreviewContainer').style.display = 'block';
        }

        renderSkills();
        renderLanguages();

        console.log('Resume loaded successfully');

    } catch (err) {
        console.error('Failed to load resume:', err);
        alert('Failed to load resume');
    } finally {
        hideLoading();
    }
}

// -------------------- EVENT LISTENERS --------------------
function setupEventListeners() {
    console.log('Setting up event listeners');

    // Save button
    const saveBtn =
        document.getElementById('saveResumeBtn') ||
        document.getElementById('saveBtn');

    if (saveBtn) {
        saveBtn.onclick = (e) => {
            e.preventDefault();
            console.log('Save button clicked');
            saveResume();
        };
    }

    // Template selection
    const templateInput = document.getElementById('template');
    if (templateInput) {
        templateInput.addEventListener('input', (e) => {
            selectedTemplate = e.target.value;
            console.log('Template changed to:', selectedTemplate);
            updatePreview();
        });
    }

    // Live preview inputs
    const inputFields = [
        'resumeTitle', 'fullName', 'email', 'phone', 'location',
        'linkedin', 'portfolio', 'github', 'summary'
    ];

    inputFields.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', () => {
                updatePreview();
            });
        }
    });

    // Skills
    setupSkills();
    
    // Languages
    setupLanguages();

    // Profile Image
    const imageInput = document.getElementById('profileImage');
    if (imageInput) {
        imageInput.onchange = async (e) => {
            const file = e.target.files[0];
            if (!file) return;

            console.log('Image selected:', file.name, file.size, file.type);

            // Validate file type
            if (!file.type.startsWith('image/')) {
                alert('Please upload an image file');
                return;
            }

            // Validate file size (5MB limit)
            const maxSize = 5 * 1024 * 1024; // 5MB
            if (file.size > maxSize) {
                alert('Image must be less than 5MB');
                return;
            }

            showLoading();
            try {
                profileImageUrl = await uploadProfileImage(file);
                updatePreview();
                console.log('Image uploaded successfully');
            } catch (error) {
                console.error('Image upload failed:', error);
                alert('Failed to upload image. Please try again.');
            } finally {
                hideLoading();
            }
        };
    }

    console.log('Event listeners setup complete');
}

// -------------------- SKILLS --------------------
function setupSkills() {
    const skillInput = document.getElementById('skillInput') || document.getElementById('skillsInput');
    const addSkillBtn = document.getElementById('addSkillBtn');

    if (skillInput && addSkillBtn) {
        addSkillBtn.onclick = () => {
            const skill = skillInput.value.trim();
            if (skill && !skills.includes(skill)) {
                skills.push(skill);
                skillInput.value = '';
                console.log('Skill added:', skill);
                renderSkills();
                updatePreview();
            } else if (skills.includes(skill)) {
                console.log('Duplicate skill:', skill);
            }
        };

        skillInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                addSkillBtn.click();
            }
        });
    }
}

function renderSkills() {
    const container = document.getElementById('skillsList');
    if (!container) return;

    container.innerHTML = skills.map(skill => `
        <span class="skill-badge"
              style="background:#0d6efd;color:white;padding:6px 14px;
              border-radius:20px;margin:4px;display:inline-block;">
            ${skill}
            <button onclick="removeSkill('${skill}')"
                    style="background:none;border:none;color:white;
                    margin-left:6px;cursor:pointer;">×</button>
        </span>
    `).join('');
}

window.removeSkill = function (skill) {
    skills = skills.filter(s => s !== skill);
    console.log('Skill removed:', skill);
    renderSkills();
    updatePreview();
};

// -------------------- LANGUAGES --------------------
function setupLanguages() {
    const langInput = document.getElementById('languageInput');
    const addLangBtn = document.getElementById('addLanguageBtn');

    if (langInput && addLangBtn) {
        addLangBtn.onclick = () => {
            const language = langInput.value.trim();
            if (language && !languages.includes(language)) {
                languages.push(language);
                langInput.value = '';
                console.log('Language added:', language);
                renderLanguages();
                updatePreview();
            }
        };

        langInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                addLangBtn.click();
            }
        });
    }
}

function renderLanguages() {
    const container = document.getElementById('languagesList');
    if (!container) return;

    container.innerHTML = languages.map(lang => `
        <span class="skill-badge" style="background:#28a745;color:white;padding:6px 14px;
              border-radius:20px;margin:4px;display:inline-block;">
            ${lang}
            <button onclick="removeLanguage('${lang}')"
                    style="background:none;border:none;color:white;
                    margin-left:6px;cursor:pointer;">×</button>
        </span>
    `).join('');
}

window.removeLanguage = function (language) {
    languages = languages.filter(l => l !== language);
    console.log('Language removed:', language);
    renderLanguages();
    updatePreview();
};

// -------------------- IMAGE UPLOAD --------------------
async function uploadProfileImage(file) {
    console.log('Starting image upload');

    try {
        const imageRef = ref(
            storage,
            `profiles/${currentUser.uid}/${Date.now()}_${file.name}`
        );

        await uploadBytes(imageRef, file);
        const url = await getDownloadURL(imageRef);
        
        console.log('Image uploaded:', url);
        return url;
    } catch (error) {
        console.error('Image upload error:', error);
        throw error;
    }
}

// -------------------- PREVIEW --------------------
function updatePreview() {
    const preview =
        document.getElementById('resumePreview') ||
        document.getElementById('preview');

    if (!preview) {
        console.warn('Preview container not found');
        return;
    }

    // Get all field values
    const data = {
        fullName: document.getElementById('fullName')?.value || 'Your Name',
        email: document.getElementById('email')?.value || '',
        phone: document.getElementById('phone')?.value || '',
    
        location: document.getElementById('location')?.value || '',
        linkedin: document.getElementById('linkedin')?.value || '',
        portfolio: document.getElementById('portfolio')?.value || '',
        github: document.getElementById('github')?.value || '',
        summary: document.getElementById('summary')?.value || '',

        skills,
        languages,
        profileImageUrl,
        template: selectedTemplate
    };

    // Generate preview based on selected template
    preview.innerHTML = generateTemplatePreview(data);
}

// -------------------- TEMPLATE GENERATORS --------------------
function generateTemplatePreview(data) {
    const templates = {
        modern: generateModernTemplate,
        classic: generateClassicTemplate,
        creative: generateCreativeTemplate,
        professional: generateProfessionalTemplate,
        minimal: generateMinimalTemplate
    };

    const generator = templates[data.template] || templates.modern;
    return generator(data);
}

function generateModernTemplate(data) {
    return `
        <div style="background:white;padding:30px;border-radius:12px;font-family:Arial,sans-serif;">
            ${data.profileImageUrl ? `
                <div style="text-align:center;margin-bottom:20px;">
                    <img src="${data.profileImageUrl}"
                         style="width:120px;height:120px;border-radius:50%;object-fit:cover;border:4px solid #007bff;"
                         alt="Profile">
                </div>
            ` : ''}

            <div style="text-align:center;margin-bottom:25px;">
                <h2 style="color:#007bff;margin-bottom:10px;font-size:32px;">${data.fullName}</h2>
                <div style="color:#666;font-size:14px;">
                    ${data.email ? `<span style="margin:0 10px;">📧 ${data.email}</span>` : ''}
                    ${data.phone ? `<span style="margin:0 10px;">📱 ${data.phone}</span>` : ''}
                    ${data.location ? `<span style="margin:0 10px;">📍 ${data.location}</span>` : ''}
                </div>
                <div style="color:#666;font-size:14px;margin-top:8px;">
                    ${data.linkedin ? `<span style="margin:0 10px;">🔗 LinkedIn</span>` : ''}
                    ${data.portfolio ? `<span style="margin:0 10px;">🌐 Portfolio</span>` : ''}
                    ${data.github ? `<span style="margin:0 10px;">💻 GitHub</span>` : ''}
                </div>
            </div>

            ${data.summary ? `
                <div style="margin-bottom:20px;">
                    <h3 style="color:#007bff;border-bottom:2px solid #007bff;padding-bottom:8px;margin-bottom:12px;">Professional Summary</h3>
                    <p style="color:#333;line-height:1.6;">${data.summary}</p>
                </div>
            ` : ''}

            ${data.skills.length ? `
                <div style="margin-bottom:20px;">
                    <h3 style="color:#007bff;border-bottom:2px solid #007bff;padding-bottom:8px;margin-bottom:12px;">Skills</h3>
                    <div>
                        ${data.skills.map(skill => `
                            <span style="display:inline-block;background:#007bff;color:white;padding:6px 14px;border-radius:20px;margin:4px;font-size:13px;">
                                ${skill}
                            </span>
                        `).join('')}
                    </div>
                </div>
            ` : ''}

            ${data.languages.length ? `
                <div style="margin-bottom:20px;">
                    <h3 style="color:#007bff;border-bottom:2px solid #007bff;padding-bottom:8px;margin-bottom:12px;">Languages</h3>
                    <div>
                        ${data.languages.map(lang => `
                            <span style="display:inline-block;background:#28a745;color:white;padding:6px 14px;border-radius:20px;margin:4px;font-size:13px;">
                                ${lang}
                            </span>
                        `).join('')}
                    </div>
                </div>
            ` : ''}
        </div>
    `;
}

function generateClassicTemplate(data) {
    return `
        <div style="background:white;padding:40px;font-family:'Times New Roman',serif;">
            <div style="text-align:center;border-bottom:3px double #000;padding-bottom:20px;margin-bottom:25px;">
                ${data.profileImageUrl ? `
                    <img src="${data.profileImageUrl}"
                         style="width:100px;height:100px;border-radius:50%;object-fit:cover;margin-bottom:15px;"
                         alt="Profile">
                ` : ''}
                <h1 style="font-size:36px;margin-bottom:10px;text-transform:uppercase;letter-spacing:2px;">${data.fullName}</h1>
                <div style="font-size:14px;color:#555;">
                    ${data.email ? `${data.email}` : ''}
                    ${data.phone ? ` | ${data.phone}` : ''}
                    ${data.location ? ` | ${data.location}` : ''}
                </div>
                ${data.linkedin || data.portfolio || data.github ? `
                    <div style="font-size:12px;color:#666;margin-top:8px;">
                        ${data.linkedin ? `LinkedIn` : ''}
                        ${data.portfolio ? ` | Portfolio` : ''}
                        ${data.github ? ` | GitHub` : ''}
                    </div>
                ` : ''}
            </div>

            ${data.summary ? `
                <div style="margin-bottom:25px;">
                    <h2 style="font-size:20px;margin-bottom:12px;border-bottom:1px solid #000;">PROFESSIONAL SUMMARY</h2>
                    <p style="text-align:justify;line-height:1.8;color:#333;">${data.summary}</p>
                </div>
            ` : ''}

            ${data.skills.length ? `
                <div style="margin-bottom:25px;">
                    <h2 style="font-size:20px;margin-bottom:12px;border-bottom:1px solid #000;">SKILLS</h2>
                    <p style="line-height:1.8;">${data.skills.join(' • ')}</p>
                </div>
            ` : ''}

            ${data.languages.length ? `
                <div style="margin-bottom:25px;">
                    <h2 style="font-size:20px;margin-bottom:12px;border-bottom:1px solid #000;">LANGUAGES</h2>
                    <p style="line-height:1.8;">${data.languages.join(' • ')}</p>
                </div>
            ` : ''}
        </div>
    `;
}

function generateCreativeTemplate(data) {
    return `
        <div style="background:linear-gradient(135deg, #667eea 0%, #764ba2 100%);padding:40px;color:white;border-radius:15px;">
            ${data.profileImageUrl ? `
                <div style="text-align:center;margin-bottom:25px;">
                    <img src="${data.profileImageUrl}"
                         style="width:150px;height:150px;border-radius:50%;object-fit:cover;border:5px solid white;box-shadow:0 4px 15px rgba(0,0,0,0.3);"
                         alt="Profile">
                </div>
            ` : ''}

            <h1 style="font-size:48px;text-align:center;margin-bottom:15px;text-shadow:2px 2px 4px rgba(0,0,0,0.3);">${data.fullName}</h1>
            
            <div style="text-align:center;font-size:16px;margin-bottom:30px;opacity:0.95;">
                ${data.email ? `<div>📧 ${data.email}</div>` : ''}
                ${data.phone ? `<div style="margin-top:5px;">📱 ${data.phone}</div>` : ''}
                ${data.location ? `<div style="margin-top:5px;">📍 ${data.location}</div>` : ''}
                ${data.linkedin || data.portfolio || data.github ? `
                    <div style="margin-top:10px;">
                        ${data.linkedin ? `🔗 LinkedIn ` : ''}
                        ${data.portfolio ? `🌐 Portfolio ` : ''}
                        ${data.github ? `💻 GitHub` : ''}
                    </div>
                ` : ''}
            </div>

            ${data.summary ? `
                <div style="background:rgba(255,255,255,0.2);padding:20px;border-radius:10px;margin-bottom:20px;backdrop-filter:blur(10px);">
                    <h2 style="margin-bottom:12px;font-size:24px;">✨ About Me</h2>
                    <p style="line-height:1.8;font-size:15px;">${data.summary}</p>
                </div>
            ` : ''}

            ${data.skills.length ? `
                <div style="background:rgba(255,255,255,0.2);padding:20px;border-radius:10px;margin-bottom:20px;backdrop-filter:blur(10px);">
                    <h2 style="margin-bottom:12px;font-size:24px;">💪 Skills</h2>
                    <div>
                        ${data.skills.map(skill => `
                            <span style="display:inline-block;background:rgba(255,255,255,0.3);padding:8px 16px;border-radius:25px;margin:5px;font-size:14px;backdrop-filter:blur(5px);">
                                ${skill}
                            </span>
                        `).join('')}
                    </div>
                </div>
            ` : ''}

            ${data.languages.length ? `
                <div style="background:rgba(255,255,255,0.2);padding:20px;border-radius:10px;backdrop-filter:blur(10px);">
                    <h2 style="margin-bottom:12px;font-size:24px;">🌍 Languages</h2>
                    <div>
                        ${data.languages.map(lang => `
                            <span style="display:inline-block;background:rgba(255,255,255,0.3);padding:8px 16px;border-radius:25px;margin:5px;font-size:14px;backdrop-filter:blur(5px);">
                                ${lang}
                            </span>
                        `).join('')}
                    </div>
                </div>
            ` : ''}
        </div>
    `;
}

function generateProfessionalTemplate(data) {
    return `
        <div style="background:#f8f9fa;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;">
            <div style="background:#2c3e50;color:white;padding:40px;text-align:center;">
                ${data.profileImageUrl ? `
                    <img src="${data.profileImageUrl}"
                         style="width:130px;height:130px;border-radius:10px;object-fit:cover;border:4px solid white;margin-bottom:20px;"
                         alt="Profile">
                ` : ''}
                <h1 style="font-size:42px;margin-bottom:10px;font-weight:300;">${data.fullName}</h1>
                <div style="font-size:16px;opacity:0.9;">
                    ${data.email || data.phone || data.location ? 
                        [data.email, data.phone, data.location].filter(Boolean).join(' | ') 
                        : ''}
                </div>
                ${data.linkedin || data.portfolio || data.github ? `
                    <div style="margin-top:15px;font-size:14px;">
                        ${[
                            data.linkedin ? '🔗 LinkedIn' : '',
                            data.portfolio ? '🌐 Portfolio' : '',
                            data.github ? '💻 GitHub' : ''
                        ].filter(Boolean).join(' | ')}
                    </div>
                ` : ''}
            </div>

            <div style="padding:40px;">
                ${data.summary ? `
                    <div style="background:white;padding:25px;border-radius:8px;margin-bottom:20px;box-shadow:0 2px 4px rgba(0,0,0,0.1);">
                        <h2 style="color:#2c3e50;font-size:22px;margin-bottom:15px;display:flex;align-items:center;">
                            <span style="background:#3498db;width:4px;height:22px;display:inline-block;margin-right:12px;"></span>
                            Professional Summary
                        </h2>
                        <p style="color:#555;line-height:1.8;">${data.summary}</p>
                    </div>
                ` : ''}

                ${data.skills.length ? `
                    <div style="background:white;padding:25px;border-radius:8px;margin-bottom:20px;box-shadow:0 2px 4px rgba(0,0,0,0.1);">
                        <h2 style="color:#2c3e50;font-size:22px;margin-bottom:15px;display:flex;align-items:center;">
                            <span style="background:#3498db;width:4px;height:22px;display:inline-block;margin-right:12px;"></span>
                            Core Competencies
                        </h2>
                        <div>
                            ${data.skills.map(skill => `
                                <span style="display:inline-block;background:#ecf0f1;color:#2c3e50;padding:8px 16px;border-radius:4px;margin:5px;font-size:14px;font-weight:500;">
                                    ${skill}
                                </span>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}

                ${data.languages.length ? `
                    <div style="background:white;padding:25px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1);">
                        <h2 style="color:#2c3e50;font-size:22px;margin-bottom:15px;display:flex;align-items:center;">
                            <span style="background:#3498db;width:4px;height:22px;display:inline-block;margin-right:12px;"></span>
                            Languages
                        </h2>
                        <div>
                            ${data.languages.map(lang => `
                                <span style="display:inline-block;background:#e8f5e9;color:#27ae60;padding:8px 16px;border-radius:4px;margin:5px;font-size:14px;font-weight:500;">
                                    ${lang}
                                </span>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        </div>
    `;
}

function generateMinimalTemplate(data) {
    return `
        <div style="background:white;padding:50px 40px;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;max-width:800px;margin:0 auto;">
            ${data.profileImageUrl ? `
                <div style="margin-bottom:30px;">
                    <img src="${data.profileImageUrl}"
                         style="width:80px;height:80px;border-radius:3px;object-fit:cover;"
                         alt="Profile">
                </div>
            ` : ''}

            <h1 style="font-size:40px;font-weight:700;margin-bottom:8px;letter-spacing:-1px;">${data.fullName}</h1>
            
            <div style="font-size:14px;color:#666;margin-bottom:30px;">
                ${[data.email, data.phone, data.location].filter(Boolean).join(' · ')}
                ${data.linkedin || data.portfolio || data.github ? `<br>` : ''}
                ${[
                    data.linkedin ? 'LinkedIn' : '',
                    data.portfolio ? 'Portfolio' : '',
                    data.github ? 'GitHub' : ''
                ].filter(Boolean).join(' · ')}
            </div>

            ${data.summary ? `
                <div style="margin-bottom:35px;">
                    <p style="font-size:15px;line-height:1.8;color:#333;">${data.summary}</p>
                </div>
            ` : ''}

            ${data.skills.length ? `
                <div style="margin-bottom:35px;">
                    <h2 style="font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin-bottom:15px;color:#000;">Skills</h2>
                    <p style="font-size:14px;line-height:1.8;color:#666;">${data.skills.join(', ')}</p>
                </div>
            ` : ''}

            ${data.languages.length ? `
                <div>
                    <h2 style="font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin-bottom:15px;color:#000;">Languages</h2>
                    <p style="font-size:14px;line-height:1.8;color:#666;">${data.languages.join(', ')}</p>
                </div>
            ` : ''}
        </div>
    `;
}

// -------------------- VALIDATION --------------------
function validateResumeData() {
    const errors = [];
    
    const resumeTitle = document.getElementById('resumeTitle').value.trim();
    const fullName = document.getElementById('fullName').value.trim();
    const email = document.getElementById('email').value.trim();

    if (!resumeTitle) {
        errors.push({ field: 'resumeTitle', message: 'Resume title is required' });
    }

    if (!fullName) {
        errors.push({ field: 'fullName', message: 'Full name is required' });
    }

    if (!email) {
        errors.push({ field: 'email', message: 'Email is required' });
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.push({ field: 'email', message: 'Invalid email format' });
    }

    const isValid = errors.length === 0;
    console.log('Validation result:', isValid ? 'PASS' : 'FAIL', errors);

    return { isValid, errors };
}

// -------------------- SAVE --------------------
async function saveResume() {
    console.log('Attempting to save resume');

    const resumeTitle = document.getElementById('resumeTitle').value.trim();
    const fullName = document.getElementById('fullName').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const location = document.getElementById('location').value.trim();
    
    const linkedin = document.getElementById('linkedin')?.value.trim() || '';
    const portfolio = document.getElementById('portfolio')?.value.trim() || '';
    const github = document.getElementById('github')?.value.trim() || '';
    
    const summary = document.getElementById('summary').value.trim();

    // Validate
    const validation = validateResumeData();
    if (!validation.isValid) {
        console.warn('Validation failed:', validation.errors);
        alert('Please fill all required fields correctly:\n' + 
              validation.errors.map(e => `- ${e.message}`).join('\n'));
        return;
    }

    try {
        showLoading();

        const data = {
            resumeTitle,
            fullName,
            email,
            phone,
            location,
            linkedin,
            portfolio,
            github,
            summary,
            skills,
            languages,
            profileImageUrl,
            template: selectedTemplate,
            updatedAt: serverTimestamp()
        };

        console.log('Saving resume data:', {
            template: selectedTemplate,
            hasImage: !!profileImageUrl,
            skillCount: skills.length,
            languageCount: languages.length
        });

        if (isEditMode) {
            await updateDoc(
                doc(db, 'users', currentUser.uid, 'resumes', editingResumeId),
                data
            );
            console.log('✅ Resume updated successfully');
        } else {
            data.createdAt = serverTimestamp();
            const docRef = await addDoc(
                collection(db, 'users', currentUser.uid, 'resumes'),
                data
            );
            console.log('✅ Resume created successfully:', docRef.id);
        }

        alert('✅ Resume saved successfully!');
        window.location.href = 'dashboard.html';

    } catch (err) {
        console.error('❌ Save failed:', err);
        alert('❌ Failed to save resume. Please try again.');
    } finally {
        hideLoading();
    }
}

console.log('✅ preview.js fully initialized');