// AI RTL Extension — supports Claude, Perplexity, Gemini, NotebookLM
console.log('[AI RTL] Extension loaded on:', window.location.href);

(function () {
    'use strict';

    const STORAGE_KEY = 'claude-rtl-active';
    const HEBREW_REGEX = /[\u0590-\u05FF]/;
    let isActive = false;
    let observer = null;
    let debounceTimer = null;

    function containsHebrew(text) {
        return HEBREW_REGEX.test(text);
    }

    function applyRTL(el) {
        el.style.setProperty('direction', 'rtl', 'important');
        el.style.setProperty('text-align', 'right', 'important');
    }

    function removeRTL(el) {
        el.style.removeProperty('direction');
        el.style.removeProperty('text-align');
    }

    function processElement(el) {
        if (!isActive) return;
        if (el.closest('pre') || el.closest('code') || el.closest('code-block') || el.closest('.code-block') || el.closest('.markdown-code-block') || el.tagName === 'CODE' || el.tagName === 'PRE' || el.tagName === 'CODE-BLOCK') return;

        const text = el.textContent || '';
        if (containsHebrew(text)) {
            applyRTL(el);

            // Special handling for lists
            if (el.tagName === 'UL' || el.tagName === 'OL') {
                el.style.setProperty('padding-right', '1.5em', 'important');
                el.style.setProperty('padding-left', '0', 'important');
            }

            // Special handling for blockquotes
            if (el.tagName === 'BLOCKQUOTE') {
                el.style.setProperty('border-right', '4px solid #d1d5db', 'important');
                el.style.setProperty('border-left', 'none', 'important');
                el.style.setProperty('padding-right', '1em', 'important');
                el.style.setProperty('padding-left', '0', 'important');
            }
        }
    }

    function processAllMessages() {
        if (!isActive) return;
        const targets = document.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, ul, ol, blockquote, td, th, summary, dt, dd, span, div');
        targets.forEach(el => {
            // Skip code elements and the toggle button
            if (el.closest('pre') || el.closest('code') || el.closest('code-block') || el.closest('.code-block') || el.closest('.markdown-code-block') || el.id === 'claude-rtl-toggle') return;
            if (el.tagName === 'CODE' || el.tagName === 'PRE' || el.tagName === 'CODE-BLOCK') return;
            // Only process leaf/text elements or structural ones like ul/ol/blockquote
            if (['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'LI', 'UL', 'OL', 'BLOCKQUOTE', 'TD', 'TH', 'SUMMARY', 'DT', 'DD'].includes(el.tagName)) {
                processElement(el);
            } else if (el.tagName === 'SPAN' || el.tagName === 'DIV') {
                // For span/div only process if they directly contain Hebrew text (not just in children)
                const directText = Array.from(el.childNodes)
                    .filter(n => n.nodeType === Node.TEXT_NODE)
                    .map(n => n.textContent)
                    .join('');
                if (containsHebrew(directText)) {
                    applyRTL(el);
                }
            }
        });
        console.log('[AI RTL] Processed messages, active:', isActive);
    }

    function removeAllRTL() {
        document.querySelectorAll('[style]').forEach(el => {
            if (el.id === 'claude-rtl-toggle') return;
            if (el.style.direction === 'rtl') {
                el.style.removeProperty('direction');
                el.style.removeProperty('text-align');
                el.style.removeProperty('padding-right');
                el.style.removeProperty('padding-left');
                el.style.removeProperty('border-right');
                el.style.removeProperty('border-left');
            }
        });
    }

    function startObserver() {
        if (observer) observer.disconnect();
        observer = new MutationObserver(() => {
            if (!isActive) return;
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(processAllMessages, 200);
        });
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            characterData: true,
        });
        console.log('[AI RTL] Observer started');
    }

    // --- Fade out logic ---
    let fadeOutTimer = null;

    function scheduleFadeOut(btn) {
        cancelFadeOut();
        fadeOutTimer = setTimeout(() => {
            if (btn && btn.parentNode) {
                btn.style.setProperty('opacity', '0.55', 'important');
            }
        }, 3000);
    }

    function cancelFadeOut() {
        if (fadeOutTimer) {
            clearTimeout(fadeOutTimer);
            fadeOutTimer = null;
        }
    }

    function createToggleButton() {
        const existing = document.getElementById('claude-rtl-toggle');
        if (existing) existing.remove();

        const btn = document.createElement('button');
        btn.id = 'claude-rtl-toggle';
        btn.title = 'Toggle RTL / יישור לימין';
        btn.textContent = '⇄';

        // Restore saved position or use defaults
        let savedX = null, savedY = null;
        try {
            savedX = localStorage.getItem('claude-rtl-btn-x');
            savedY = localStorage.getItem('claude-rtl-btn-y');
        } catch (e) { }

        const posBottom = savedY !== null ? `${savedY}px` : '24px';
        const posLeft = savedX !== null ? `${savedX}px` : '24px';
        const positionMode = savedX !== null ? 'left' : 'left';

        btn.setAttribute('style', [
            'position: fixed !important',
            `bottom: ${posBottom} !important`,
            `left: ${posLeft} !important`,
            'z-index: 2147483647 !important',
            'width: 34px !important',
            'height: 34px !important',
            'border-radius: 12px !important',
            'border: 1px solid rgba(0, 0, 0, 0.25) !important',
            'background: rgba(240, 240, 245, 0.85) !important',
            'backdrop-filter: blur(24px) saturate(200%) !important',
            '-webkit-backdrop-filter: blur(24px) saturate(200%) !important',
            'color: rgba(0, 0, 0, 0.75) !important',
            'font-size: 16px !important',
            'font-weight: 500 !important',
            'cursor: grab !important',
            'box-shadow: 0 1px 8px rgba(0, 0, 0, 0.08), inset 0 0.5px 0 rgba(255, 255, 255, 0.8) !important',
            'display: flex !important',
            'align-items: center !important',
            'justify-content: center !important',
            'font-family: system-ui, -apple-system, sans-serif !important',
            'line-height: 1 !important',
            'padding: 0 !important',
            'margin: 0 !important',
            'opacity: 1 !important',
            'visibility: visible !important',
            'pointer-events: auto !important',
            'transform: none !important',
            'transition: box-shadow 0.3s ease, background 0.3s ease, transform 0.15s ease, opacity 1s ease !important',
            'user-select: none !important',
            '-webkit-user-select: none !important',
        ].join('; '));

        // --- Drag support ---
        let isDragging = false;
        let dragStartX, dragStartY, btnStartX, btnStartY;
        let hasMoved = false;

        btn.addEventListener('mousedown', (e) => {
            isDragging = true;
            hasMoved = false;
            dragStartX = e.clientX;
            dragStartY = e.clientY;
            const rect = btn.getBoundingClientRect();
            btnStartX = rect.left;
            btnStartY = rect.top;
            btn.style.setProperty('cursor', 'grabbing', 'important');
            btn.style.setProperty('transition', 'box-shadow 0.3s ease, background 0.3s ease', 'important');
            e.preventDefault();
        });

        document.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            const dx = e.clientX - dragStartX;
            const dy = e.clientY - dragStartY;
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) hasMoved = true;
            if (!hasMoved) return;

            const newLeft = btnStartX + dx;
            const newTop = btnStartY + dy;
            const newBottom = window.innerHeight - newTop - btn.offsetHeight;

            btn.style.setProperty('left', `${Math.max(0, newLeft)}px`, 'important');
            btn.style.setProperty('bottom', `${Math.max(0, newBottom)}px`, 'important');
        });

        document.addEventListener('mouseup', () => {
            if (!isDragging) return;
            isDragging = false;
            btn.style.setProperty('cursor', 'grab', 'important');
            btn.style.setProperty('transition', 'box-shadow 0.3s ease, background 0.3s ease, transform 0.15s ease', 'important');

            if (hasMoved) {
                // Save position
                try {
                    const rect = btn.getBoundingClientRect();
                    localStorage.setItem('claude-rtl-btn-x', `${rect.left}`);
                    localStorage.setItem('claude-rtl-btn-y', `${window.innerHeight - rect.top - rect.height}`);
                } catch (e) { }
            }
        });

        btn.addEventListener('click', (e) => {
            if (hasMoved) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }
            toggleRTL();
            scheduleFadeOut(btn);
        });

        // Hover effect — restore visibility
        btn.addEventListener('mouseenter', () => {
            cancelFadeOut();
            if (!isDragging) {
                btn.style.setProperty('opacity', '1', 'important');
                btn.style.setProperty('transform', 'scale(1.08)', 'important');
                btn.style.setProperty('background', 'rgba(255, 255, 255, 0.75)', 'important');
            }
        });
        btn.addEventListener('mouseleave', () => {
            if (!isDragging) {
                btn.style.setProperty('transform', 'none', 'important');
                updateButtonStyle(isActive);
                scheduleFadeOut(btn);
            }
        });

        // Initial fade out after 3s
        scheduleFadeOut(btn);

        document.documentElement.appendChild(btn);
        console.log('[AI RTL] Button created');
        return btn;
    }

    function updateButtonStyle(active) {
        const btn = document.getElementById('claude-rtl-toggle');
        if (!btn) return;
        if (active) {
            btn.style.setProperty('background', 'rgba(230, 240, 255, 0.9)', 'important');
            btn.style.setProperty('box-shadow', '0 0 12px rgba(100, 150, 255, 0.4), 0 0 4px rgba(100, 150, 255, 0.2)', 'important');
            btn.style.setProperty('border', '1px solid rgba(100, 150, 255, 0.5)', 'important');
            btn.style.setProperty('color', 'rgba(0, 0, 0, 0.85)', 'important');
            btn.title = 'RTL מופעל - לחץ לביטול';
        } else {
            btn.style.setProperty('background', 'rgba(240, 240, 245, 0.85)', 'important');
            btn.style.setProperty('box-shadow', '0 1px 8px rgba(0, 0, 0, 0.12), inset 0 0.5px 0 rgba(255, 255, 255, 0.8)', 'important');
            btn.style.setProperty('border', '1px solid rgba(0, 0, 0, 0.25)', 'important');
            btn.style.setProperty('color', 'rgba(0, 0, 0, 0.75)', 'important');
            btn.title = 'Toggle RTL / יישור לימין';
        }
    }

    function toggleRTL() {
        isActive = !isActive;
        console.log('[AI RTL] Toggled:', isActive);
        updateButtonStyle(isActive);

        if (isActive) {
            processAllMessages();
            startObserver();
        } else {
            removeAllRTL();
            if (observer) observer.disconnect();
        }

        try { localStorage.setItem(STORAGE_KEY, isActive ? '1' : '0'); } catch (e) { }
    }

    function restoreState() {
        try {
            if (localStorage.getItem(STORAGE_KEY) === '1') {
                isActive = true;
                updateButtonStyle(true);
                processAllMessages();
                startObserver();
                console.log('[AI RTL] Restored active state');
            }
        } catch (e) { }
    }

    function init() {
        console.log('[AI RTL] Initializing...');

        // Wait for documentElement at minimum
        if (!document.documentElement) {
            setTimeout(init, 100);
            return;
        }

        if (document.getElementById('claude-rtl-toggle')) {
            console.log('[AI RTL] Already initialized');
            return;
        }

        createToggleButton();

        // Restore state after a short delay to let page settle
        setTimeout(restoreState, 500);
    }

    // Try to initialize immediately, and also on various ready states
    init();
    if (document.readyState !== 'complete') {
        window.addEventListener('load', init);
    }
    // Safety net: retry after delays in case page is slow (e.g. Cloudflare challenge)
    setTimeout(init, 1000);
    setTimeout(init, 3000);
    setTimeout(init, 5000);
    setTimeout(init, 8000);

    // Watchdog: re-create button if DOM was replaced (SPA navigation, Cloudflare, etc.)
    setInterval(() => {
        if (!document.getElementById('claude-rtl-toggle') && document.body) {
            console.log('[AI RTL] Button missing, re-creating...');
            createToggleButton();
            if (isActive) {
                processAllMessages();
                startObserver();
            }
        }
    }, 2000);
})();
