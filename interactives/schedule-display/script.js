document.addEventListener('DOMContentLoaded', () => {
    const sessionGrid = document.getElementById('session-grid');
    const categoryFilter = document.getElementById('category-filter');
    const asyncFilter = document.getElementById('async-filter');
    const inquiredFilter = document.getElementById('inquired-filter');
    const localFilter = document.getElementById('local-filter');
    const sessionCount = document.getElementById('session-count');

    // Smart tooltip repositioning
    sessionGrid.addEventListener('mouseover', (e) => {
        const icon = e.target.closest('.feature-icon');
        if (!icon) return;

        const tooltip = icon.querySelector('.tooltip');
        if (!tooltip) return;

        // Reset
        tooltip.classList.remove('align-left', 'align-right');
        
        // Use visibility: visible briefly to get measurements
        tooltip.style.visibility = 'visible';
        const rect = tooltip.getBoundingClientRect();
        const container = document.querySelector('.container');
        const containerRect = container.getBoundingClientRect();
        tooltip.style.visibility = '';

        // Check bounds (adding a small buffer)
        if (rect.right > containerRect.right) {
            tooltip.classList.add('align-right');
        } else if (rect.left < containerRect.left) {
            tooltip.classList.add('align-left');
        }
    });

    let sessions = [];
    let icons = {
        async: '',
        inquired: '',
        local: ''
    };

    // Load SVG icons
    const loadIcons = async () => {
        try {
            const [asyncRes, inquiredRes, localRes] = await Promise.all([
                fetch('assets/async.svg'),
                fetch('assets/inquired.svg'),
                fetch('assets/local.svg')
            ]);
            icons.async = await asyncRes.text();
            icons.inquired = await inquiredRes.text();
            icons.local = await localRes.text();
        } catch (error) {
            console.error('Error loading icons:', error);
            // Fallback icons if fetch fails (though in self-contained it should work)
            icons.async = '<span>🔄</span>';
            icons.inquired = '<span>🏢</span>';
            icons.local = '<span>📍</span>';
        }
    };

    const init = async () => {
        await loadIcons();
        // sessionData is defined in data.js
        if (typeof sessionData !== 'undefined') {
            sessions = sessionData;
            populateCategories();
            renderSessions();
        } else {
            console.error('sessionData not found');
            sessionGrid.innerHTML = `<p class="message warning">Error loading sessions. sessionData is missing.</p>`;
        }
    };

    const populateCategories = () => {
        const categories = [...new Set(sessions.map(s => s.Category))].filter(Boolean).sort();
        categories.forEach(category => {
            const option = document.createElement('option');
            option.value = category;
            option.textContent = category;
            categoryFilter.appendChild(option);
        });
    };

    const renderSessions = () => {
        const selectedCategory = categoryFilter.value;
        const isAsyncOnly = asyncFilter.checked;
        const isInquiredOnly = inquiredFilter.checked;
        const isLocalOnly = localFilter.checked;

        const filteredSessions = sessions.filter(session => {
            const categoryMatch = selectedCategory === 'all' || session.Category === selectedCategory;
            const asyncMatch = !isAsyncOnly || session['Asynchronous/E-Learning'] === true;
            const inquiredMatch = !isInquiredOnly || session['Facilitated by inquirED'] === true;
            const localMatch = !isLocalOnly || session['Facilitated Locally'] === true;

            return categoryMatch && asyncMatch && inquiredMatch && localMatch;
        });

        sessionCount.textContent = `Showing ${filteredSessions.length} session${filteredSessions.length === 1 ? '' : 's'}`;
        sessionGrid.innerHTML = '';

        if (filteredSessions.length === 0) {
            sessionGrid.innerHTML = '<p class="message warning">No sessions match your current filters.</p>';
            return;
        }

        // Group by category
        const categoriesInFiltered = [...new Set(filteredSessions.map(s => s.Category))].filter(Boolean).sort();

        categoriesInFiltered.forEach(category => {
            // Add Category Heading
            const heading = document.createElement('h2');
            heading.className = 'category-group-header';
            heading.textContent = category;
            sessionGrid.appendChild(heading);

            // Add sessions for this category
            const categorySessions = filteredSessions.filter(s => s.Category === category);
            
            categorySessions.forEach(session => {
                const card = document.createElement('div');
                card.className = 'session-card';

                const featuresHtml = `
                    <div class="session-features">
                        ${session['Asynchronous/E-Learning'] ? `<div class="feature-icon active" title="Asynchronous/E-Learning">${icons.async}<span class="tooltip">Asynchronous/E-Learning</span></div>` : ''}
                        ${session['Facilitated by inquirED'] ? `<div class="feature-icon active" title="Facilitated by inquirED">${icons.inquired}<span class="tooltip">Facilitated by inquirED</span></div>` : ''}
                        ${session['Facilitated Locally'] ? `<div class="feature-icon active" title="Facilitated Locally">${icons.local}<span class="tooltip">Facilitated Locally</span></div>` : ''}
                    </div>
                `;

                card.innerHTML = `
                    <div class="session-info">
                        <h2>${session.Title}</h2>
                    </div>
                    <div class="session-description">${session.Description}</div>
                    <div class="session-meta">
                        <div class="session-duration">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                            ${session.Duration}
                        </div>
                        ${featuresHtml}
                    </div>
                `;
                sessionGrid.appendChild(card);
            });
        });
    };

    categoryFilter.addEventListener('change', renderSessions);
    asyncFilter.addEventListener('change', renderSessions);
    inquiredFilter.addEventListener('change', renderSessions);
    localFilter.addEventListener('change', renderSessions);

    init();
});
