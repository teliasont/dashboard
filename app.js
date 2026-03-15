/**
 * Personal Link Dashboard
 * App Logic - Handles State, LocalStorage, and DOM Updates
 */

// --- STATE MANAGEMENT ---
const STORAGE_KEY = 'dashboard_data';
let dashboardState = [];

// Initial Load Template
const defaultState = [
    {
        id: 'cat-' + Date.now(),
        name: 'Daily',
        links: [
            { id: 'link-1', name: 'GitHub', url: 'https://github.com' },
            { id: 'link-2', name: 'YouTube', url: 'https://youtube.com' }
        ]
    }
];

function loadData() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
        try {
            dashboardState = JSON.parse(raw);
        } catch (e) {
            console.error('Failed to parse dashboard state', e);
            dashboardState = [...defaultState];
        }
    } else {
        dashboardState = [...defaultState];
        saveData();
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dashboardState));
}

// Generate simple unique ID
function generateId(prefix) {
    return `${prefix}-${Math.random().toString(36).substr(2, 9)}`;
}

// Extract base url for favicon
function getFaviconUrl(urlString) {
    try {
        const url = new URL(urlString);
        return `https://icon.horse/icon/${url.hostname}`;
    } catch {
        return null; // Invalid URL fallback handled in UI
    }
}

// --- DOM ELEMENTS ---
const elements = {
    greetingText: document.getElementById('greetingText'),
    dateDisplay: document.getElementById('dateDisplay'),
    categoriesGrid: document.getElementById('categoriesGrid'),
    
    // Header Buttons
    addCategoryBtn: document.getElementById('addCategoryBtn'),
    toggleEditModeBtn: document.getElementById('toggleEditModeBtn'),
    themeSwitcher: document.getElementById('themeSwitcher'),
    
    // Modals
    categoryModal: document.getElementById('categoryModal'),
    linkModal: document.getElementById('linkModal'),
    
    // Forms
    categoryForm: document.getElementById('categoryForm'),
    linkForm: document.getElementById('linkForm'),
    
    // Inputs Form fields
    categoryNameInput: document.getElementById('categoryName'),
    linkNameInput: document.getElementById('linkName'),
    linkUrlInput: document.getElementById('linkUrl'),
    linkIdHidden: document.getElementById('linkId'),
    linkTargetCategoryIdHidden: document.getElementById('linkTargetCategoryId'),
    linkModalTitle: document.getElementById('linkModalTitle')
};

// --- INITIALIZATION ---
function init() {
    loadData();
    initTheme();
    updateHeader();
    setupEventListeners();
    renderDashboard();

    // Setup interval to keep clock updated
    setInterval(updateHeader, 60000); // once a minute
}

// --- THEME MANAGEMENT ---
function initTheme() {
    const savedTheme = localStorage.getItem('dashboard_theme') || 'system';
    elements.themeSwitcher.value = savedTheme;
    applyTheme(savedTheme);

    // Watch for system defaults changing
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (elements.themeSwitcher.value === 'system') applyTheme('system');
    });
}

function applyTheme(themeVal) {
    if (themeVal === 'system') {
        const isSystemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.setAttribute('data-theme', isSystemDark ? 'dark' : 'light');
    } else {
        document.documentElement.setAttribute('data-theme', themeVal);
    }
}

// --- UI UPDATES ---
function updateHeader() {
    const now = new Date();
    const hour = now.getHours();
    
    let greeting = 'Good Evening,';
    if (hour < 12) greeting = 'Good Morning,';
    else if (hour < 17) greeting = 'Good Afternoon,';
    
    elements.greetingText.textContent = greeting;
    
    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    elements.dateDisplay.textContent = now.toLocaleDateString('en-US', options);
}

// Render the full dashboard
function renderDashboard() {
    elements.categoriesGrid.innerHTML = '';
    
    if (dashboardState.length === 0) {
        elements.categoriesGrid.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-layer-group"></i>
                <h2>No categories yet</h2>
                <p>Click "New Category" to get started.</p>
            </div>
        `;
        return;
    }
    
    dashboardState.forEach(category => {
        elements.categoriesGrid.appendChild(createCategoryElement(category));
    });
}

function createCategoryElement(category) {
    const article = document.createElement('article');
    article.className = 'category-card glass-panel';
    article.dataset.id = category.id;
    
    // Header setup
    let headerHTML = `
        <div class="category-header">
            <h3 class="category-title"><i class="fas fa-folder text-accent"></i> ${escapeHTML(category.name)}</h3>
            <div class="category-actions">
                <button class="action-btn delete-btn" onclick="deleteCategory('${category.id}')" title="Delete Category">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;

    // Links setup
    let linksHTML = '<ul class="links-list">';
    category.links.forEach(link => {
        const faviconUrl = getFaviconUrl(link.url);
        const faviconImg = faviconUrl 
            ? `<img src="${faviconUrl}" alt="" class="link-favicon" loading="lazy" onerror="this.outerHTML='<div class=\\'favicon-placeholder\\'>${escapeHTML(link.name.charAt(0).toUpperCase())}</div>'">`
            : `<div class="favicon-placeholder">${escapeHTML(link.name.charAt(0).toUpperCase())}</div>`;
            
        linksHTML += `
            <li class="link-item">
                <a href="${escapeHTML(link.url)}" class="link-content" target="_blank" rel="noopener noreferrer">
                    ${faviconImg}
                    <div class="link-details">
                        <div class="link-name">${escapeHTML(link.name)}</div>
                        <div class="link-url-text">${escapeHTML(new URL(link.url).hostname)}</div>
                    </div>
                </a>
                <div class="link-actions">
                    <button class="action-btn" onclick="openEditLinkModal('${category.id}', '${link.id}')" title="Edit Link">
                        <i class="fas fa-pen"></i>
                    </button>
                    <button class="action-btn delete-btn" onclick="deleteLink('${category.id}', '${link.id}')" title="Delete Link">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </li>
        `;
    });
    linksHTML += '</ul>';

    // Add Link Button
    const addLinkHTML = `
        <button class="add-link-btn" onclick="openAddLinkModal('${category.id}')">
            <i class="fas fa-plus"></i> Add Link
        </button>
    `;

    article.innerHTML = headerHTML + linksHTML + addLinkHTML;
    return article;
}


// --- MODAL HANDLING ---
function showModal(modalElement) {
    modalElement.classList.add('active');
    // Focus first input
    const firstInput = modalElement.querySelector('input');
    if (firstInput) setTimeout(() => firstInput.focus(), 100);
}

function hideModal(modalElement) {
    modalElement.classList.remove('active');
    // Reset forms when hidden
    const form = modalElement.querySelector('form');
    if (form) form.reset();
}

function closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach(hideModal);
}

// Expose these for inline onclick handlers in HTML
window.openAddLinkModal = (categoryId) => {
    elements.linkModalTitle.textContent = 'Add Link';
    elements.linkIdHidden.value = '';
    elements.linkTargetCategoryIdHidden.value = categoryId;
    elements.linkNameInput.value = '';
    elements.linkUrlInput.value = '';
    showModal(elements.linkModal);
};

window.openEditLinkModal = (categoryId, linkId) => {
    const category = dashboardState.find(c => c.id === categoryId);
    if (!category) return;
    const link = category.links.find(l => l.id === linkId);
    if (!link) return;

    elements.linkModalTitle.textContent = 'Edit Link';
    elements.linkIdHidden.value = link.id;
    elements.linkTargetCategoryIdHidden.value = categoryId;
    elements.linkNameInput.value = link.name;
    elements.linkUrlInput.value = link.url;
    
    showModal(elements.linkModal);
};


// --- CRUD OPERATIONS ---
function handleAddCategory(e) {
    e.preventDefault();
    const name = elements.categoryNameInput.value.trim();
    if (!name) return;

    dashboardState.push({
        id: generateId('cat'),
        name: name,
        links: []
    });

    saveData();
    renderDashboard();
    hideModal(elements.categoryModal);
}

function handleSaveLink(e) {
    e.preventDefault();
    const categoryId = elements.linkTargetCategoryIdHidden.value;
    const linkId = elements.linkIdHidden.value;
    const name = elements.linkNameInput.value.trim();
    
    let url = elements.linkUrlInput.value.trim();
    // basic protocol fix
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
    }

    if (!name || !url || !categoryId) return;

    const category = dashboardState.find(c => c.id === categoryId);
    if (!category) return;

    if (linkId) {
        // Edit mode
        const linkIndex = category.links.findIndex(l => l.id === linkId);
        if (linkIndex !== -1) {
            category.links[linkIndex] = { ...category.links[linkIndex], name, url };
        }
    } else {
        // Add mode
        category.links.push({
            id: generateId('link'),
            name,
            url
        });
    }

    saveData();
    renderDashboard();
    hideModal(elements.linkModal);
}

window.deleteCategory = (categoryId) => {
    if(confirm('Are you sure you want to delete this category and all its links?')) {
        dashboardState = dashboardState.filter(c => c.id !== categoryId);
        saveData();
        renderDashboard();
    }
};

window.deleteLink = (categoryId, linkId) => {
    const category = dashboardState.find(c => c.id === categoryId);
    if(category) {
        if(confirm('Are you sure you want to delete this link?')) {
            category.links = category.links.filter(l => l.id !== linkId);
            saveData();
            renderDashboard();
        }
    }
};


// --- EVENT LISTENERS ---
function setupEventListeners() {
    // Theme Switcher
    elements.themeSwitcher.addEventListener('change', (e) => {
        const selectedTheme = e.target.value;
        localStorage.setItem('dashboard_theme', selectedTheme);
        applyTheme(selectedTheme);
    });

    // Top Bar Actions
    elements.addCategoryBtn.addEventListener('click', () => showModal(elements.categoryModal));
    
    elements.toggleEditModeBtn.addEventListener('click', (e) => {
        document.body.classList.toggle('edit-mode');
        elements.toggleEditModeBtn.classList.toggle('active');
        
        // Prevent default click behavior on links when in edit mode? 
        // We'll let them click if they want, but actions become visible.
    });

    // Close Modals setup
    document.querySelectorAll('[data-close]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modalId = e.currentTarget.dataset.close;
            hideModal(document.getElementById(modalId));
        });
    });

    // Close modal on click outside
    document.querySelectorAll('.modal-overlay').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) hideModal(modal);
        });
    });
    
    // Close on Escape key
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeAllModals();
    });

    // Forms
    elements.categoryForm.addEventListener('submit', handleAddCategory);
    elements.linkForm.addEventListener('submit', handleSaveLink);
}

// Utility to prevent XSS
function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}

// Boot
document.addEventListener('DOMContentLoaded', init);
