// Application State
let appState = {
    notes: [], // Loaded from API
    activeCategory: 'all',
    searchQuery: '',
    sortOrder: 'newest',
    activeTweet: {
        id: '',
        heading: '',
        date: '',
        contentText: '',
        link: '',
        userHasEdited: false
    }
};

// DOM Elements
const elements = {
    refreshBtn: document.getElementById('refresh-btn'),
    refreshIcon: document.getElementById('refresh-icon'),
    syncStatus: document.getElementById('sync-status'),
    lastUpdatedTime: document.getElementById('last-updated-time'),
    searchInput: document.getElementById('search-input'),
    clearSearchBtn: document.getElementById('clear-search'),
    categoryFilters: document.getElementById('category-filters'),
    sortSelect: document.getElementById('sort-select'),
    errorBanner: document.getElementById('error-banner'),
    errorMessage: document.getElementById('error-message'),
    errorRetryBtn: document.getElementById('error-retry-btn'),
    feedLoading: document.getElementById('feed-loading'),
    feedEmpty: document.getElementById('feed-empty'),
    notesContainer: document.getElementById('notes-container'),
    resetFiltersBtn: document.getElementById('reset-filters-btn'),
    
    // Modal Elements
    tweetModal: document.getElementById('tweet-modal'),
    closeModalBtn: document.getElementById('close-modal'),
    cancelTweetBtn: document.getElementById('cancel-tweet-btn'),
    sendTweetBtn: document.getElementById('send-tweet-btn'),
    modalBadge: document.getElementById('modal-badge'),
    modalDate: document.getElementById('modal-date'),
    modalSourceText: document.getElementById('modal-source-text'),
    tweetTextarea: document.getElementById('tweet-textarea'),
    charCount: document.getElementById('char-count'),
    includeLinkCheckbox: document.getElementById('include-link-checkbox'),
    
    // Toast Container
    toastContainer: document.getElementById('toast-container')
};

// Category styling config mapping
const categoryConfig = {
    'feature': { color: 'var(--color-feature)', bg: 'var(--color-feature-bg)' },
    'announcement': { color: 'var(--color-announcement)', bg: 'var(--color-announcement-bg)' },
    'change': { color: 'var(--color-change)', bg: 'var(--color-change-bg)' },
    'breaking': { color: 'var(--color-breaking)', bg: 'var(--color-breaking-bg)' },
    'issue': { color: 'var(--color-issue)', bg: 'var(--color-issue-bg)' },
    'general': { color: 'var(--color-general)', bg: 'var(--color-general-bg)' },
    'default': { color: 'var(--color-general)', bg: 'var(--color-general-bg)' }
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
    setupEventListeners();
    fetchReleaseNotes();
});

// Setup Event Listeners
function setupEventListeners() {
    // Refresh Actions
    elements.refreshBtn.addEventListener('click', () => refreshReleaseNotes());
    elements.errorRetryBtn.addEventListener('click', () => refreshReleaseNotes());
    
    // Search Actions
    elements.searchInput.addEventListener('input', handleSearchInput);
    elements.clearSearchBtn.addEventListener('click', clearSearch);
    
    // Category Badge Filter Click Events
    elements.categoryFilters.addEventListener('click', handleCategoryFilter);
    
    // Sort Select Change Event
    elements.sortSelect.addEventListener('change', handleSortChange);
    
    // Reset Filters Actions
    elements.resetFiltersBtn.addEventListener('click', resetFilters);
    
    // Modal Actions
    elements.closeModalBtn.addEventListener('click', closeTweetModal);
    elements.cancelTweetBtn.addEventListener('click', closeTweetModal);
    elements.sendTweetBtn.addEventListener('click', postTweet);
    
    // Close modal on clicking backdrop
    elements.tweetModal.addEventListener('click', (e) => {
        if (e.target === elements.tweetModal) closeTweetModal();
    });
    
    // Modal toggle inputs
    elements.includeLinkCheckbox.addEventListener('change', () => {
        if (!appState.activeTweet.userHasEdited) {
            regenerateDefaultTweet();
        } else {
            // If user edited, we just add or remove link manually without overriding user changes
            adjustLinkInComposer(elements.includeLinkCheckbox.checked);
        }
    });
    
    elements.tweetTextarea.addEventListener('input', () => {
        appState.activeTweet.userHasEdited = true;
        updateCharCount();
    });
}

// Fetch Notes from API
async function fetchReleaseNotes(forceRefresh = false) {
    toggleLoading(true);
    elements.errorBanner.style.display = 'none';
    
    const url = `/api/notes${forceRefresh ? '?refresh=true' : ''}`;
    
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`Server returned code ${response.status}`);
        }
        const result = await response.json();
        
        if (result.status === 'success') {
            appState.notes = result.notes;
            updateSyncStatus(result.last_fetched);
            renderNotes();
            
            if (forceRefresh) {
                showToast('Release notes updated successfully!', 'success');
            }
        } else {
            throw new Error(result.message || 'Unknown server error');
        }
    } catch (err) {
        console.error('Error loading release notes:', err);
        elements.errorBanner.style.display = 'flex';
        elements.errorMessage.textContent = err.message || 'Failed to fetch release notes feed.';
        showToast('Error fetching updates from Google Cloud feed.', 'error');
        toggleLoading(false);
    }
}

// Force Refresh Notes
async function refreshReleaseNotes() {
    elements.refreshBtn.disabled = true;
    elements.refreshIcon.classList.add('spin-fast');
    
    // Update indicator UI to syncing status
    const indicator = elements.syncStatus.querySelector('.status-indicator');
    indicator.className = 'status-indicator syncing';
    elements.lastUpdatedTime.textContent = 'Syncing...';
    
    await fetchReleaseNotes(true);
    
    elements.refreshBtn.disabled = false;
    elements.refreshIcon.classList.remove('spin-fast');
}

// Handle search input values
function handleSearchInput(e) {
    appState.searchQuery = e.target.value.trim();
    if (appState.searchQuery) {
        elements.clearSearchBtn.style.display = 'block';
    } else {
        elements.clearSearchBtn.style.display = 'none';
    }
    renderNotes();
}

// Clear Search Query
function clearSearch() {
    elements.searchInput.value = '';
    appState.searchQuery = '';
    elements.clearSearchBtn.style.display = 'none';
    renderNotes();
}

// Handle category filter click
function handleCategoryFilter(e) {
    const targetBadge = e.target.closest('.filter-badge');
    if (!targetBadge) return;
    
    // Remove active state from current
    elements.categoryFilters.querySelectorAll('.filter-badge').forEach(b => b.classList.remove('active'));
    // Add active state to target
    targetBadge.classList.add('active');
    
    appState.activeCategory = targetBadge.getAttribute('data-category');
    renderNotes();
}

// Handle Sorting Changes
function handleSortChange(e) {
    appState.sortOrder = e.target.value;
    renderNotes();
}

// Reset all filtering
function resetFilters() {
    clearSearch();
    elements.categoryFilters.querySelectorAll('.filter-badge').forEach(b => {
        if (b.getAttribute('data-category') === 'all') {
            b.classList.add('active');
        } else {
            b.classList.remove('active');
        }
    });
    appState.activeCategory = 'all';
    renderNotes();
}

// Update Sync status visual indicator
function updateSyncStatus(timestamp) {
    const indicator = elements.syncStatus.querySelector('.status-indicator');
    indicator.className = 'status-indicator success';
    elements.lastUpdatedTime.textContent = `Last sync: ${timestamp}`;
}

// Toggle loading spinner visibility
function toggleLoading(isLoading) {
    if (isLoading) {
        elements.feedLoading.style.display = 'block';
        elements.notesContainer.style.display = 'none';
        elements.feedEmpty.style.display = 'none';
    } else {
        elements.feedLoading.style.display = 'none';
        elements.notesContainer.style.display = 'flex';
    }
}

// Render release notes to feed matching current search/filter
function renderNotes() {
    toggleLoading(false);
    
    const container = elements.notesContainer;
    container.innerHTML = '';
    
    // Process filtering
    let filteredNotes = [];
    
    appState.notes.forEach(note => {
        let matchingUpdates = note.updates.filter(update => {
            // Filter by Category
            if (appState.activeCategory !== 'all') {
                const headingMatch = update.heading.toLowerCase() === appState.activeCategory.toLowerCase();
                // Special edge cases for changes badge naming
                const changeMatch = (appState.activeCategory.toLowerCase() === 'change' && update.heading.toLowerCase() === 'change') ||
                                    (appState.activeCategory.toLowerCase() === 'change' && update.heading.toLowerCase() === 'changed');
                if (!headingMatch && !changeMatch) return false;
            }
            
            // Filter by Search Query
            if (appState.searchQuery) {
                const q = appState.searchQuery.toLowerCase();
                const inText = update.content_text.toLowerCase().includes(q);
                const inHeader = update.heading.toLowerCase().includes(q);
                const inDate = note.date.toLowerCase().includes(q);
                
                if (!inText && !inHeader && !inDate) return false;
            }
            
            return true;
        });
        
        if (matchingUpdates.length > 0) {
            filteredNotes.push({
                ...note,
                updates: matchingUpdates
            });
        }
    });
    
    // Handle Sorting
    if (appState.sortOrder === 'oldest') {
        filteredNotes.sort((a, b) => new Date(a.date_iso) - new Date(b.date_iso));
    } else {
        filteredNotes.sort((a, b) => new Date(b.date_iso) - new Date(a.date_iso));
    }
    
    // Check if feed empty
    if (filteredNotes.length === 0) {
        elements.feedEmpty.style.display = 'block';
        container.style.display = 'none';
        return;
    }
    
    elements.feedEmpty.style.display = 'none';
    container.style.display = 'flex';
    
    // Render groups
    filteredNotes.forEach(note => {
        const dateGroup = document.createElement('div');
        dateGroup.className = 'date-group';
        
        // Date Group Header
        const dateHeader = document.createElement('h3');
        dateHeader.className = 'date-heading';
        dateHeader.innerHTML = `<i class="fa-regular fa-calendar"></i> ${note.date}`;
        dateGroup.appendChild(dateHeader);
        
        // Render updates in group
        note.updates.forEach(update => {
            const card = document.createElement('article');
            card.className = 'update-card';
            
            // Categorize styling
            const headKey = update.heading.toLowerCase();
            const config = categoryConfig[headKey] || categoryConfig['default'];
            card.style.setProperty('--card-accent-color', config.color);
            card.style.setProperty('--card-accent-bg', config.bg);
            
            // Header: Category badge & Direct link
            const cardHeader = document.createElement('div');
            cardHeader.className = 'card-header';
            
            const badge = document.createElement('span');
            badge.className = 'badge';
            badge.textContent = update.heading;
            
            const linkAnchor = document.createElement('a');
            linkAnchor.className = 'card-link-icon';
            linkAnchor.href = update.link;
            linkAnchor.target = '_blank';
            linkAnchor.rel = 'noopener noreferrer';
            linkAnchor.title = 'View original release notes documentation';
            linkAnchor.innerHTML = '<i class="fa-solid fa-arrow-up-right-from-square"></i>';
            
            cardHeader.appendChild(badge);
            cardHeader.appendChild(linkAnchor);
            card.appendChild(cardHeader);
            
            // Body Content (HTML output)
            const cardBody = document.createElement('div');
            cardBody.className = 'card-body';
            cardBody.innerHTML = update.content_html;
            
            // Make sure links inside HTML open in new tabs
            cardBody.querySelectorAll('a').forEach(a => {
                a.target = '_blank';
                a.rel = 'noopener noreferrer';
            });
            
            card.appendChild(cardBody);
            
            // Footer: Tweet Share action Button
            const cardFooter = document.createElement('div');
            cardFooter.className = 'card-footer';
            
            const tweetBtn = document.createElement('button');
            tweetBtn.className = 'btn btn-twitter btn-sm';
            tweetBtn.innerHTML = '<i class="fa-brands fa-x-twitter"></i> Tweet Update';
            tweetBtn.addEventListener('click', () => {
                openTweetModal(update, note.date);
            });
            
            cardFooter.appendChild(tweetBtn);
            card.appendChild(cardFooter);
            
            dateGroup.appendChild(card);
        });
        
        container.appendChild(dateGroup);
    });
}

// Generate Default Tweet text template within X boundaries
function generateTweetText(heading, date, contentText, link, includeLink) {
    const prefix = `BigQuery [${heading}] (${date}): `;
    const suffix = includeLink ? `\n\n${link}` : '';
    const hashtag = ` #GoogleCloud #BigQuery`;
    
    // Determine maximum content text length to prevent overflow of X status limits
    const reservedChars = prefix.length + suffix.length + hashtag.length;
    const maxDescLength = 280 - reservedChars;
    
    let desc = contentText.trim();
    if (desc.length > maxDescLength) {
        desc = desc.substring(0, maxDescLength - 3) + '...';
    }
    
    return `${prefix}${desc}${hashtag}${suffix}`;
}

// Open Composer dialog modal
function openTweetModal(update, dateStr) {
    // Populate modal cache state
    appState.activeTweet = {
        id: update.id,
        heading: update.heading,
        date: dateStr,
        contentText: update.content_text,
        link: update.link,
        userHasEdited: false
    };
    
    // Set headers
    elements.modalDate.textContent = dateStr;
    elements.modalBadge.textContent = update.heading;
    
    // Get colors
    const headKey = update.heading.toLowerCase();
    const config = categoryConfig[headKey] || categoryConfig['default'];
    elements.modalBadge.style.background = config.bg;
    elements.modalBadge.style.color = config.color;
    
    // Source box text display
    elements.modalSourceText.textContent = update.content_text;
    
    // Defaults checkboxes
    elements.includeLinkCheckbox.checked = true;
    
    // Set text areas values
    regenerateDefaultTweet();
    
    // Show Modal
    elements.tweetModal.classList.add('open');
    elements.tweetTextarea.focus();
}

// Regenerate default tweet text based on current options
function regenerateDefaultTweet() {
    const t = appState.activeTweet;
    const text = generateTweetText(
        t.heading,
        t.date,
        t.contentText,
        t.link,
        elements.includeLinkCheckbox.checked
    );
    elements.tweetTextarea.value = text;
    updateCharCount();
}

// Adjust reference link string inside textarea manually
function adjustLinkInComposer(includeLink) {
    let currentText = elements.tweetTextarea.value.trim();
    const linkStr = appState.activeTweet.link;
    
    if (includeLink) {
        if (!currentText.includes(linkStr)) {
            // Append link
            elements.tweetTextarea.value = currentText + `\n\n${linkStr}`;
        }
    } else {
        if (currentText.includes(linkStr)) {
            // Remove link and any leading newlines before it
            const regex = new RegExp(`(\\s*)${linkStr.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')}`);
            elements.tweetTextarea.value = currentText.replace(regex, '');
        }
    }
    updateCharCount();
}

// Update Character limit and highlight counts
function updateCharCount() {
    const len = elements.tweetTextarea.value.length;
    elements.charCount.textContent = len;
    
    const countContainer = elements.charCount.parentElement;
    countContainer.classList.remove('warning', 'error');
    elements.sendTweetBtn.disabled = false;
    
    if (len > 280) {
        countContainer.classList.add('error');
        elements.sendTweetBtn.disabled = true; // Disable sending if over limit
    } else if (len > 250) {
        countContainer.classList.add('warning');
    }
}

// Close Modal
function closeTweetModal() {
    elements.tweetModal.classList.remove('open');
}

// Post Tweet Web intent redirection action
function postTweet() {
    const tweetText = elements.tweetTextarea.value;
    if (tweetText.length > 280) {
        showToast("Cannot post: Tweet text exceeds the 280 character limit.", "error");
        return;
    }
    
    const intentUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}`;
    
    // Open X Intent
    window.open(intentUrl, '_blank', 'noopener,noreferrer');
    
    closeTweetModal();
    showToast("Opened Twitter sharing window!", "info");
}

// Toast notification trigger
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconClass = 'fa-solid fa-circle-info';
    if (type === 'success') iconClass = 'fa-solid fa-circle-check';
    if (type === 'error') iconClass = 'fa-solid fa-circle-exclamation';
    
    toast.innerHTML = `
        <i class="${iconClass}"></i>
        <div class="toast-message">${message}</div>
        <button class="toast-close"><i class="fa-solid fa-xmark"></i></button>
    `;
    
    // Add close action
    toast.querySelector('.toast-close').addEventListener('click', () => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    });
    
    elements.toastContainer.appendChild(toast);
    
    // Slide in
    setTimeout(() => toast.classList.add('show'), 50);
    
    // Auto-dismiss after 4 seconds
    setTimeout(() => {
        if (toast.parentNode) {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 400);
        }
    }, 4500);
}
