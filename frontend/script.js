// -------------------------------------------------------------
// APP CONFIGURATION & CONSTANTS
// -------------------------------------------------------------
const BACKEND_URL = 'http://127.0.0.1:8000';
const LOCAL_STORAGE_HISTORY_KEY = 'procard_history';
const LOCAL_STORAGE_THEME_KEY = 'procard_ui_theme';
const LOCAL_STORAGE_CARD_THEME_KEY = 'procard_card_theme';

// Predefined Gradient Card Themes
const THEMES = ['sunset', 'aurora', 'cosmic', 'amber', 'neon-dark'];

// -------------------------------------------------------------
// DOM ELEMENTS
// -------------------------------------------------------------
const htmlElement = document.documentElement;
const themeToggleBtn = document.getElementById('theme-toggle');
const themeToggleIcon = themeToggleBtn.querySelector('i');

// Form Elements
const profileForm = document.getElementById('profile-form');
const inputName = document.getElementById('input-name');
const inputBio = document.getElementById('input-bio');
const inputAvatar = document.getElementById('input-avatar');
const inputSkills = document.getElementById('input-skills');
const bioCharCount = document.getElementById('bio-char-count');
const submitBtn = document.getElementById('submit-btn');

// Social Input Accordion
const socialsAccordionBtn = document.getElementById('socials-accordion-btn');
const socialsAccordionBody = document.getElementById('socials-accordion-body');
const socialInputs = {
    github: document.getElementById('social-github'),
    linkedin: document.getElementById('social-linkedin'),
    twitter: document.getElementById('social-twitter'),
    instagram: document.getElementById('social-instagram'),
    website: document.getElementById('social-website')
};

// Card Preview Elements
const profileCard = document.getElementById('profile-card');
const cardAvatar = document.getElementById('card-avatar');
const cardName = document.getElementById('card-name');
const cardBio = document.getElementById('card-bio');
const cardSkills = document.getElementById('card-skills');
const cardSocialsContainer = document.getElementById('card-socials');
const avatarLoader = document.getElementById('avatar-loader');

// Action & Control Elements
const downloadBtn = document.getElementById('download-btn');
const shareBtn = document.getElementById('share-btn');
const anotherCardBtn = document.getElementById('another-card-btn');
const randomThemeBtn = document.getElementById('random-theme-btn');
const themeChips = document.querySelectorAll('.theme-chip');

// History Elements
const historyListContainer = document.getElementById('history-list-container');
const clearHistoryBtn = document.getElementById('clear-history-btn');

// UI Loaders & Toasts
const globalLoader = document.getElementById('global-loader');
const toast = document.getElementById('toast');
const toastMessage = document.getElementById('toast-message');
const toastIcon = document.getElementById('toast-icon');

// -------------------------------------------------------------
// APP STATE
// -------------------------------------------------------------
let currentCardTheme = 'sunset';
let activeProfileData = null;

// -------------------------------------------------------------
// INITIALIZATION
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
    initUITheme();
    initCardTheme();
    initSocialsAccordion();
    initCharacterCounter();
    loadHistory();
    checkShareableLink();
    setupEventListeners();
});

// -------------------------------------------------------------
// THEMING FUNCTIONS (UI & CARD)
// -------------------------------------------------------------
function initUITheme() {
    const savedTheme = localStorage.getItem(LOCAL_STORAGE_THEME_KEY) || 'dark';
    htmlElement.setAttribute('data-theme', savedTheme);
    updateThemeToggleIcon(savedTheme);
}

function toggleUITheme() {
    const currentTheme = htmlElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    htmlElement.setAttribute('data-theme', newTheme);
    localStorage.setItem(LOCAL_STORAGE_THEME_KEY, newTheme);
    updateThemeToggleIcon(newTheme);
    showToast(`Switched to ${newTheme} mode`, 'success');
}

function updateThemeToggleIcon(theme) {
    if (theme === 'light') {
        themeToggleIcon.className = 'fa-solid fa-sun';
    } else {
        themeToggleIcon.className = 'fa-solid fa-moon';
    }
}

function initCardTheme() {
    const savedCardTheme = localStorage.getItem(LOCAL_STORAGE_CARD_THEME_KEY) || 'sunset';
    applyCardTheme(savedCardTheme);
}

function applyCardTheme(themeId) {
    if (!THEMES.includes(themeId)) return;
    
    // Remove all old theme classes
    THEMES.forEach(t => profileCard.classList.remove(`theme-${t}`));
    
    // Add new theme class
    profileCard.classList.add(`theme-${themeId}`);
    currentCardTheme = themeId;
    localStorage.setItem(LOCAL_STORAGE_CARD_THEME_KEY, themeId);
    
    // Update theme chips selection state
    themeChips.forEach(chip => {
        if (chip.getAttribute('data-theme-id') === themeId) {
            chip.classList.add('active');
        } else {
            chip.classList.remove('active');
        }
    });
}

function randomizeCardTheme() {
    const remainingThemes = THEMES.filter(t => t !== currentCardTheme);
    const randomTheme = remainingThemes[Math.floor(Math.random() * remainingThemes.length)];
    applyCardTheme(randomTheme);
    showToast('Theme randomized!', 'success');
}

// -------------------------------------------------------------
// UI CONTROLS & LISTENERS
// -------------------------------------------------------------
function initSocialsAccordion() {
    socialsAccordionBtn.addEventListener('click', () => {
        socialsAccordionBtn.classList.toggle('active');
        socialsAccordionBody.classList.toggle('open');
    });
}

function initCharacterCounter() {
    inputBio.addEventListener('input', () => {
        const count = inputBio.value.length;
        bioCharCount.textContent = count;
        if (count >= 250) {
            bioCharCount.style.color = 'var(--error)';
        } else {
            bioCharCount.style.color = 'var(--text-muted)';
        }
    });
}

function setupEventListeners() {
    // UI toggles
    themeToggleBtn.addEventListener('click', toggleUITheme);
    randomThemeBtn.addEventListener('click', randomizeCardTheme);
    
    themeChips.forEach(chip => {
        chip.addEventListener('click', (e) => {
            const themeId = e.target.getAttribute('data-theme-id');
            applyCardTheme(themeId);
        });
    });

    // Form submit
    profileForm.addEventListener('submit', handleFormSubmit);

    // Actions
    downloadBtn.addEventListener('click', downloadCardAsPNG);
    shareBtn.addEventListener('click', copyShareLink);
    anotherCardBtn.addEventListener('click', resetSharedFlow);
    clearHistoryBtn.addEventListener('click', clearHistory);
}

// -------------------------------------------------------------
// FORM VALIDATION & API SUBMISSION
// -------------------------------------------------------------
function validateForm() {
    let isValid = true;

    // Reset error visuals
    document.querySelectorAll('.error-msg').forEach(el => {
        el.textContent = '';
        el.classList.remove('visible');
    });
    document.querySelectorAll('.input-wrapper').forEach(el => {
        el.classList.remove('error-input');
    });

    // Name Validation
    if (!inputName.value.trim()) {
        showFieldError(inputName, 'error-name', 'Full name is required.');
        isValid = false;
    } else if (inputName.value.trim().length > 50) {
        showFieldError(inputName, 'error-name', 'Name must be 50 characters or less.');
        isValid = false;
    }

    // Bio Validation
    if (!inputBio.value.trim()) {
        showFieldError(inputBio, 'error-bio', 'Bio is required.');
        isValid = false;
    } else if (inputBio.value.trim().length > 250) {
        showFieldError(inputBio, 'error-bio', 'Bio must be 250 characters or less.');
        isValid = false;
    }

    // Skills Validation
    if (!inputSkills.value.trim()) {
        showFieldError(inputSkills, 'error-skills', 'Please add at least one skill.');
        isValid = false;
    }

    // Avatar URL Validation
    const avatarVal = inputAvatar.value.trim();
    if (avatarVal) {
        try {
            new URL(avatarVal);
        } catch (_) {
            showFieldError(inputAvatar, 'error-avatar', 'Please enter a valid URL.');
            isValid = false;
        }
    }

    // Website URL Validation
    const websiteVal = socialInputs.website.value.trim();
    if (websiteVal) {
        try {
            // Add protocol if not present
            let formattedWeb = websiteVal;
            if (!/^https?:\/\//i.test(websiteVal)) {
                formattedWeb = 'http://' + websiteVal;
            }
            new URL(formattedWeb);
        } catch (_) {
            showToast('Invalid website URL inside social links', 'error');
            isValid = false;
        }
    }

    return isValid;
}

function showFieldError(inputEl, errorId, message) {
    const errorEl = document.getElementById(errorId);
    errorEl.textContent = message;
    errorEl.classList.add('visible');
    inputEl.closest('.input-wrapper').classList.add('error-input');
}

async function handleFormSubmit(e) {
    e.preventDefault();
    
    if (!validateForm()) {
        showToast('Please fix the errors in the form', 'error');
        return;
    }

    // Prepare JSON payload
    const payload = {
        name: inputName.value.trim(),
        bio: inputBio.value.trim(),
        avatar_url: inputAvatar.value.trim() || null,
        skills: inputSkills.value.trim(),
        social_links: {
            github: socialInputs.github.value.trim() || null,
            linkedin: socialInputs.linkedin.value.trim() || null,
            twitter: socialInputs.twitter.value.trim() || null,
            instagram: socialInputs.instagram.value.trim() || null,
            website: socialInputs.website.value.trim() || null
        }
    };

    showGlobalLoader(true);

    try {
        const response = await fetch(`${BACKEND_URL}/generate-profile`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.detail || 'Failed to generate profile.');
        }

        const data = await response.json();
        activeProfileData = data;
        
        // Dynamically update card preview
        updateCardUI(data);

        // Add to history list
        saveToHistory(data);

        showToast('Profile card generated!', 'success');
        
        // Smooth scroll to card on mobile
        if (window.innerWidth <= 868) {
            profileCard.scrollIntoView({ behavior: 'smooth' });
        }
    } catch (err) {
        console.error(err);
        showToast(err.message || 'Server error. Is the backend running?', 'error');
    } finally {
        showGlobalLoader(false);
    }
}

// -------------------------------------------------------------
// CARD RENDERING CONTROLS
// -------------------------------------------------------------
function updateCardUI(data) {
    // Show avatar loader while loading image
    avatarLoader.classList.add('loading');
    
    // Set avatar source
    cardAvatar.src = data.avatar_url;
    
    cardAvatar.onload = () => {
        avatarLoader.classList.remove('loading');
    };
    
    cardAvatar.onerror = () => {
        avatarLoader.classList.remove('loading');
        // fallback directly if image load fails on client
        cardAvatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(data.name)}&background=6366f1&color=ffffff&size=150&bold=true`;
    };

    // Set Text Content
    cardName.textContent = data.name;
    cardBio.textContent = data.bio;

    // Build Skills Badges
    cardSkills.innerHTML = '';
    data.skills.forEach(skill => {
        const span = document.createElement('span');
        span.className = 'skill-badge';
        span.textContent = skill;
        cardSkills.appendChild(span);
    });

    // Build Social Links
    // Reset individual link tags
    const platforms = ['github', 'linkedin', 'twitter', 'instagram', 'website'];
    
    platforms.forEach(platform => {
        const linkEl = document.getElementById(`card-social-${platform}`);
        if (data.social_links[platform]) {
            linkEl.href = data.social_links[platform];
            linkEl.classList.remove('hidden');
        } else {
            linkEl.classList.add('hidden');
        }
    });

    // Toggle custom border-glow when cyber neon theme is selected
    if (currentCardTheme === 'neon-dark') {
        profileCard.style.boxShadow = '0 0 30px rgba(0, 242, 254, 0.25)';
    } else {
        profileCard.style.boxShadow = '';
    }
}

// -------------------------------------------------------------
// SHARING & SHARING LINK ROUTER
// -------------------------------------------------------------
function checkShareableLink() {
    const urlParams = new URLSearchParams(window.location.search);
    const shareParam = urlParams.get('p');
    
    if (shareParam) {
        try {
            // Decode Base64 UTF-8
            const decodedJson = decodeURIComponent(escape(atob(shareParam)));
            const data = JSON.parse(decodedJson);
            
            activeProfileData = data;
            
            // Render directly onto Card
            updateCardUI(data);
            
            // Set card theme if present in sharing payload
            if (data.card_theme) {
                applyCardTheme(data.card_theme);
            }

            // Adjust workspace layout: hide form panel, show "Create New Card" button
            document.querySelector('.form-panel').classList.add('hidden');
            document.querySelector('.history-panel').classList.add('hidden');
            anotherCardBtn.classList.remove('hidden');
            
            // Centered layout logic (hide sidebar panel, let preview stretch)
            document.querySelector('.workspace-sidebar').classList.add('hidden');
            document.querySelector('.workspace').style.gridTemplateColumns = '1fr';
            
            showToast('Loading shared card...', 'success');
        } catch (e) {
            console.error('Error decoding share link:', e);
            showToast('Unable to parse sharing link.', 'error');
        }
    }
}

function copyShareLink() {
    const dataToShare = activeProfileData || {
        name: cardName.textContent,
        bio: cardBio.textContent,
        avatar_url: cardAvatar.src,
        skills: Array.from(cardSkills.children).map(badge => badge.textContent),
        social_links: {
            github: document.getElementById('card-social-github').classList.contains('hidden') ? null : document.getElementById('card-social-github').href,
            linkedin: document.getElementById('card-social-linkedin').classList.contains('hidden') ? null : document.getElementById('card-social-linkedin').href,
            twitter: document.getElementById('card-social-twitter').classList.contains('hidden') ? null : document.getElementById('card-social-twitter').href,
            instagram: document.getElementById('card-social-instagram').classList.contains('hidden') ? null : document.getElementById('card-social-instagram').href,
            website: document.getElementById('card-social-website').classList.contains('hidden') ? null : document.getElementById('card-social-website').href
        },
        card_theme: currentCardTheme
    };

    try {
        // Stringify & base64 encode Unicode safe
        const jsonStr = JSON.stringify(dataToShare);
        const base64Str = btoa(unescape(encodeURIComponent(jsonStr)));
        const shareUrl = `${window.location.origin}${window.location.pathname}?p=${base64Str}`;
        
        // Copy to clipboard
        navigator.clipboard.writeText(shareUrl).then(() => {
            showToast('Share link copied to clipboard!', 'success');
        }).catch(err => {
            console.error(err);
            showToast('Failed to copy link. Try copying URL manually.', 'error');
        });
    } catch (e) {
        console.error(e);
        showToast('Error generating shareable link', 'error');
    }
}

function resetSharedFlow() {
    // Clear URL parameters
    window.history.pushState({}, document.title, window.location.pathname);
    
    // Restore sidebar layouts
    document.querySelector('.form-panel').classList.remove('hidden');
    document.querySelector('.history-panel').classList.remove('hidden');
    document.querySelector('.workspace-sidebar').classList.remove('hidden');
    document.querySelector('.workspace').style.gridTemplateColumns = '';
    anotherCardBtn.classList.add('hidden');
    
    // Clear input form
    profileForm.reset();
    bioCharCount.textContent = '0';
    
    // Re-render empty sample profile card
    const defaultSample = {
        name: 'Your Name',
        bio: 'Enter your bio details in the form to get started. Choose custom themes and download as PNG or share with others.',
        avatar_url: 'https://ui-avatars.com/api/?name=Your+Name&background=6366f1&color=ffffff&size=150&bold=true',
        skills: ['HTML', 'CSS', 'JavaScript'],
        social_links: {
            github: 'https://github.com',
            linkedin: 'https://linkedin.com'
        }
    };
    updateCardUI(defaultSample);
}

// -------------------------------------------------------------
// LOCAL STORAGE & HISTORY PANEL
// -------------------------------------------------------------
function saveToHistory(profile) {
    let history = getHistoryFromStorage();
    
    // Check duplicate by name + bio to avoid stacking same card
    history = history.filter(p => !(p.name === profile.name && p.bio === profile.bio));
    
    // Insert at front
    history.unshift({
        ...profile,
        card_theme: currentCardTheme,
        timestamp: new Date().getTime()
    });
    
    // Cap history size to 5
    if (history.length > 5) {
        history.pop();
    }
    
    localStorage.setItem(LOCAL_STORAGE_HISTORY_KEY, JSON.stringify(history));
    renderHistory(history);
}

function getHistoryFromStorage() {
    const historyStr = localStorage.getItem(LOCAL_STORAGE_HISTORY_KEY);
    if (!historyStr) return [];
    try {
        return JSON.parse(historyStr);
    } catch (e) {
        return [];
    }
}

function loadHistory() {
    const history = getHistoryFromStorage();
    renderHistory(history);
}

function renderHistory(history) {
    historyListContainer.innerHTML = '';
    
    if (history.length === 0) {
        historyListContainer.innerHTML = `<div class="empty-history-msg">No profiles generated yet. Your recent designs will appear here.</div>`;
        return;
    }
    
    history.forEach((profile, index) => {
        const item = document.createElement('div');
        item.className = 'history-item';
        
        // Truncate skills list for subheader
        const skillsSnippet = profile.skills.join(', ');
        
        item.innerHTML = `
            <div class="history-item-meta" data-index="${index}">
                <img src="${profile.avatar_url}" class="history-item-avatar" alt="Avatar">
                <div class="history-item-details" data-index="${index}">
                    <div class="history-item-name">${profile.name}</div>
                    <div class="history-item-skills">${skillsSnippet}</div>
                </div>
            </div>
            <div class="history-item-actions">
                <button class="history-action-btn" data-delete-index="${index}" title="Remove">
                    <i class="fa-regular fa-trash-can"></i>
                </button>
            </div>
        `;
        
        // Add click behavior on meta to reload the profile
        item.querySelector('.history-item-meta').addEventListener('click', () => {
            reloadProfileFromHistory(profile);
        });
        
        // Delete handler
        item.querySelector('[data-delete-index]').addEventListener('click', (e) => {
            e.stopPropagation();
            deleteHistoryItem(index);
        });
        
        historyListContainer.appendChild(item);
    });
}

function reloadProfileFromHistory(profile) {
    activeProfileData = profile;
    updateCardUI(profile);
    if (profile.card_theme) {
        applyCardTheme(profile.card_theme);
    }
    
    // Repopulate form
    inputName.value = profile.name;
    inputBio.value = profile.bio;
    bioCharCount.textContent = profile.bio.length;
    inputAvatar.value = profile.is_default_avatar ? '' : profile.avatar_url;
    inputSkills.value = profile.skills.join(', ');
    
    // Populate social links
    const platforms = ['github', 'linkedin', 'twitter', 'instagram', 'website'];
    platforms.forEach(p => {
        socialInputs[p].value = profile.social_links[p] || '';
    });
    
    showToast('Loaded profile details', 'success');
}

function deleteHistoryItem(index) {
    let history = getHistoryFromStorage();
    history.splice(index, 1);
    localStorage.setItem(LOCAL_STORAGE_HISTORY_KEY, JSON.stringify(history));
    renderHistory(history);
    showToast('Profile deleted from history', 'success');
}

function clearHistory() {
    if (confirm('Are you sure you want to clear your generation history?')) {
        localStorage.removeItem(LOCAL_STORAGE_HISTORY_KEY);
        renderHistory([]);
        showToast('History cleared!', 'success');
    }
}

// -------------------------------------------------------------
// DOWNLOAD CARD AS PNG
// -------------------------------------------------------------
function downloadCardAsPNG() {
    showToast('Preparing download image...', 'success');
    
    // Options for html2canvas to ensure clean glassmorphism render
    const options = {
        useCORS: true,
        allowTaint: false,
        backgroundColor: null,
        scale: 2, // Retains high resolution
        logging: false
    };
    
    // Momentarily cancel transform hover effect for screenshot safety
    const previousTransform = profileCard.style.transform;
    profileCard.style.transform = 'none';

    setTimeout(() => {
        html2canvas(profileCard, options).then(canvas => {
            // Restore transform
            profileCard.style.transform = previousTransform;

            try {
                // Convert to data URI
                const imageUri = canvas.toDataURL('image/png');
                
                // Create virtual anchor link and click it
                const downloadLink = document.createElement('a');
                const safeName = (activeProfileData?.name || 'profile').toLowerCase().replace(/\s+/g, '-');
                downloadLink.download = `${safeName}-card.png`;
                downloadLink.href = imageUri;
                document.body.appendChild(downloadLink);
                downloadLink.click();
                document.body.removeChild(downloadLink);
                
                showToast('Card downloaded successfully!', 'success');
            } catch (err) {
                console.error(err);
                showToast('Failed to compile card. Dynamic avatar CORS issue?', 'error');
            }
        }).catch(err => {
            profileCard.style.transform = previousTransform;
            console.error(err);
            showToast('Screenshot processing failed.', 'error');
        });
    }, 200); // Small timeout to ensure transform is completely reset
}

// -------------------------------------------------------------
// UTILITY FUNCTIONS (TOAST & GLOBAL LOADER)
// -------------------------------------------------------------
let toastTimeout;
function showToast(message, type = 'success') {
    clearTimeout(toastTimeout);
    
    toastMessage.textContent = message;
    
    // Set styles
    if (type === 'error') {
        toast.classList.add('toast-error');
        toastIcon.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i>`;
    } else {
        toast.classList.remove('toast-error');
        toastIcon.innerHTML = `<i class="fa-solid fa-circle-check"></i>`;
    }
    
    toast.classList.remove('hidden');
    
    toastTimeout = setTimeout(() => {
        toast.classList.add('hidden');
    }, 3000);
}

function showGlobalLoader(show) {
    if (show) {
        globalLoader.classList.remove('hidden');
    } else {
        globalLoader.classList.add('hidden');
    }
}
