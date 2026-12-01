// --- EXTENSIVE FONTS DATABASES (Curated Google Fonts for Hindi & English) ---
let HINDI_FONTS = [
    'Noto Sans Devanagari', 'Rozha One', 'Yatra One', 'Kalam', 'Modak', 'Rajdhani',
    'Poppins', 'Khand', 'Teko', 'Gotu', 'Karma', 'Amita', 'Sahitya', 'Kurale',
    'Eczar', 'Ranga', 'Palanquin', 'Laila', 'Jaldi', 'Arya', 'Sarala', 'Tillana',
    'Biryani', 'Halant', 'Cambay', 'Sura', 'Vesper Libre', 'Pragati Narrow',
    'Rhodium Libre', 'Kadwa', 'Jaini', 'Jaini Purva', 'Mukta', 'Tiro Devanagari Hindi'
];

let ENGLISH_FONTS = [
    'Outfit', 'Poppins', 'Montserrat', 'Playfair Display', 'Bebas Neue', 'Inter',
    'Roboto', 'Oswald', 'Pacifico', 'Cinzel', 'Righteous', 'Caveat', 'Abril Fatface',
    'Anton', 'Dancing Script', 'Lobster', 'Satisfy', 'Cinzel Decorative', 'Great Vibes',
    'Sacramento', 'Playball', 'Courgette', 'Permanent Marker', 'Shadows Into Light',
    'Kaushan Script', 'Gloria Hallelujah', 'Alex Brush', 'Bad Script', 'Marck Script',
    'Tangerine', 'Yellowtail', 'Parisienne', 'Italianno', 'Allura', 'Pinyon Script'
];

// --- STATE MANAGEMENT ---
const state = {
    format: '9:16', // '9:16' (1080x1920) or '1:1' (1080x1080)
    bgType: 'color', // 'color' or 'image' (Default: 'color')
    solidColor: '#ffffff', // Default: white
    imageOrientation: 'both', // 'both', 'portrait', or 'landscape'
    selectedImageUrl: '',
    selectedImageElement: null,
    searchPrompt: '',
    loadedCount: 0,
    loadedFonts: new Set(),
    isTextSelected: false,
    resizeCorners: null,
    sideHandles: null,
    brandingEnabled: false,
    brandingTemplate: null,
    activeTextId: 'text-1',
    texts: [
        {
            id: 'text-1',
            text: '',
            fontFamily: "'Noto Sans Devanagari', sans-serif",
            fontName: 'Noto Sans Devanagari',
            fontSize: 52,
            color: '#111111',
            isBold: false,
            isItalic: false,
            isUnderline: false,
            alignment: 'center',
            x: 540,
            y: 960,
            maxWidth: 918,
            bounds: null
        }
    ]
};

// Inline Font Browser State
const fontState = {
    lang: 'hindi', // 'hindi' or 'english'
    query: '',
    page: 1,
    pageSize: 12
};

// Helper accessors for multiple text layers
function getActiveText() {
    if (!state.texts || state.texts.length === 0) return null;
    return state.texts.find(t => t.id === state.activeTextId) || state.texts[0];
}

function getTextIndex(id) {
    return state.texts.findIndex(t => t.id === id);
}

// --- DOM ELEMENTS ---
const quoteInput = document.getElementById('quote-input');
const charCounter = document.getElementById('char-counter');
const promptInput = document.getElementById('prompt-input');
const btnGenerateAi = document.getElementById('btn-generate-ai');
const aiSpinner = document.getElementById('ai-spinner');
const imageGrid = document.getElementById('image-grid');
const btnLoadMore = document.getElementById('btn-load-more');
const loadMoreSpinner = document.getElementById('load-more-spinner');

// Post Format Controls (9:16 Story vs 1:1 Square vs 16:9 YT)
const btnFormatStory = document.getElementById('btn-format-story');
const btnFormatSquare = document.getElementById('btn-format-square');
const btnFormatYt = document.getElementById('btn-format-yt');
const previewAspectContainer = document.getElementById('preview-aspect-container');
const previewFormatPill = document.getElementById('preview-format-pill');

// Image Orientation Controls
const btnOrientBoth = document.getElementById('btn-orient-both');
const btnOrientPortrait = document.getElementById('btn-orient-portrait');
const btnOrientLandscape = document.getElementById('btn-orient-landscape');

// Background Mode & Solid Color Controls
const btnBgSolid = document.getElementById('btn-bg-solid');
const btnBgImage = document.getElementById('btn-bg-image');
const solidColorControls = document.getElementById('solid-color-controls');
const imageBgControls = document.getElementById('image-bg-controls');
const solidColorPicker = document.getElementById('solid-color-picker');
const solidColorVal = document.getElementById('solid-color-val');
const solidColorPresets = document.querySelectorAll('.color-swatch-btn');
const textColorPicker = document.getElementById('text-color-picker');
const textColorVal = document.getElementById('text-color-val');

// Multiple Text Layer Controls
const btnAddTextTop = document.getElementById('btn-add-text-top');
const btnPreviewAddText = document.getElementById('btn-preview-add-text');
const textTabsList = document.getElementById('text-tabs-list');
const activeLayerTitle = document.getElementById('active-layer-title');
const styleTargetLayer = document.getElementById('style-target-layer');
const btnDuplicateText = document.getElementById('btn-duplicate-text');
const btnDeleteText = document.getElementById('btn-delete-text');
const toggleBrandingCheckbox = document.getElementById('toggle-branding');
const brandingPreviewLabel = document.getElementById('branding-preview-label');

// Font Style Buttons (Bold, Italic, Underline)
const btnStyleBold = document.getElementById('btn-style-bold');
const btnStyleItalic = document.getElementById('btn-style-italic');
const btnStyleUnderline = document.getElementById('btn-style-underline');

// File Upload
const btnBrowseImg = document.getElementById('btn-browse-img');
const fileUpload = document.getElementById('file-upload');

// Inline Typography Controls
const activeFontDisplay = document.getElementById('active-font-display');
const btnFontHindi = document.getElementById('btn-font-hindi');
const btnFontEnglish = document.getElementById('btn-font-english');
const fontSearchInput = document.getElementById('font-search-input');
const fontsInlineList = document.getElementById('fonts-inline-list');

// Customizer Controls
const sizeSlider = document.getElementById('size-slider');
const sizeVal = document.getElementById('size-val');
const positionSlider = document.getElementById('position-slider');
const positionVal = document.getElementById('position-val');
const alignButtons = document.querySelectorAll('#align-group .btn-toggle');

// Top App Mode Link (Image -> Video)
const btnModeVideo = document.getElementById('btn-mode-video');

// Canvas
const canvas = document.getElementById('preview-canvas');
const ctx = canvas.getContext('2d');

// Download & Modal
const btnDownload8k = document.getElementById('btn-download-8k');
const downloadSpinner = document.getElementById('download-spinner');
const modalProcessing = document.getElementById('modal-processing');

// --- MOBILE NAVIGATION CONTROLLER ---
let activeMobileTab = 'quote'; // 'quote', 'bg', 'style'

function switchMobileTab(tabName) {
    activeMobileTab = tabName;

    // Update active class on bottom nav items
    document.querySelectorAll('.mob-nav-item').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });

    const panelQuote = document.getElementById('panel-step-quote');
    const panelBg = document.getElementById('panel-step-bg');
    const panelStyle = document.getElementById('panel-step-style');

    if (panelQuote) panelQuote.classList.toggle('mob-panel-hidden', tabName !== 'quote');
    if (panelBg) panelBg.classList.toggle('mob-panel-hidden', tabName !== 'bg');
    if (panelStyle) panelStyle.classList.toggle('mob-panel-hidden', tabName !== 'style');
}

// --- INITIALIZATION ---
window.addEventListener('DOMContentLoaded', () => {
    setupCanvas();
    setupEventListeners();

    // Default to Solid Color (White)
    setBackgroundType('color');
    updateSolidColor('#ffffff');

    // Initialize Format (9:16 default)
    setPostFormat('9:16');

    // Initialize Multiple Text UI
    renderTextTabs();
    syncUIWithActiveText();

    // Initialize Mobile Navigation Tab
    switchMobileTab('quote');

    // Initialize Inline Font Browser
    renderInlineFonts(true);

    // Dynamic Fonts Database from CDN in background
    loadGoogleFontsDatabase();

    document.fonts.ready.then(() => {
        drawCanvasPreview();
    });
});

async function loadGoogleFontsDatabase() {
    try {
        console.log("Fetching all available free fonts from live CDN...");
        const [hindiRes, englishRes] = await Promise.all([
            fetch('https://cdn.jsdelivr.net/gh/hasinhayder/google-fonts/subsets/devanagari/fonts.json'),
            fetch('https://cdn.jsdelivr.net/gh/hasinhayder/google-fonts/subsets/latin/fonts.json')
        ]);

        if (hindiRes.ok && englishRes.ok) {
            const hindiData = await hindiRes.json();
            const englishData = await englishRes.json();

            if (hindiData.fonts && hindiData.fonts.length > 0) {
                const set = new Set([...HINDI_FONTS, ...hindiData.fonts]);
                HINDI_FONTS = Array.from(set);
            }
            if (englishData.fonts && englishData.fonts.length > 0) {
                const set = new Set([...ENGLISH_FONTS, ...englishData.fonts]);
                ENGLISH_FONTS = Array.from(set);
            }
            console.log(`Successfully loaded ${HINDI_FONTS.length} Hindi fonts and ${ENGLISH_FONTS.length} English fonts dynamically!`);
            renderInlineFonts(false);
            return;
        }
    } catch (cdnErr) {
        console.warn("Failed to load fonts from CDN, trying backend proxy:", cdnErr);
    }

    try {
        if (window.location.protocol.startsWith('http')) {
            const response = await fetch('/api/fonts');
            if (response.ok) {
                const data = await response.json();
                if (data.hindi && data.hindi.length > 0) {
                    const set = new Set([...HINDI_FONTS, ...data.hindi]);
                    HINDI_FONTS = Array.from(set);
                }
                if (data.english && data.english.length > 0) {
                    const set = new Set([...ENGLISH_FONTS, ...data.english]);
                    ENGLISH_FONTS = Array.from(set);
                }
                renderInlineFonts(false);
            }
        }
    } catch (e) {
        console.error("Failed to load dynamic fonts database, using local fallback:", e);
    }
}

function getFormatDimensions(format = state.format) {
    if (format === '1:1') {
        return { width: 1080, height: 1080, label: '1:1 Square', slug: '1x1_square' };
    }
    if (format === '16:9') {
        return { width: 1920, height: 1080, label: '16:9 YT', slug: '16x9_yt' };
    }
    return { width: 1080, height: 1920, label: '9:16 Story', slug: '9x16_story' };
}

function setupCanvas() {
    const dims = getFormatDimensions();
    canvas.width = dims.width;
    canvas.height = dims.height;
}

// --- TEXT LAYERS MANAGEMENT ---
function getContrastDefaultColor() {
    if (state.bgType === 'image') return '#ffffff';
    return isColorLight(state.solidColor) ? '#111111' : '#ffffff';
}

function getTextDisplayName(textItem) {
    if (!textItem) return 'Text 1';
    if (textItem.isBranding) return 'Branding';
    let normalIndex = 0;
    for (const item of state.texts) {
        if (!item.isBranding) normalIndex++;
        if (item.id === textItem.id) return `Text ${normalIndex}`;
    }
    return 'Text 1';
}

function getDefaultBrandingLayer() {
    return {
        id: 'branding-text',
        isBranding: true,
        text: '@the_hindi_diary',
        fontFamily: "'Outfit', sans-serif",
        fontName: 'Outfit',
        fontSize: 32,
        color: getContrastDefaultColor(),
        isBold: false,
        isItalic: false,
        isUnderline: false,
        alignment: 'center',
        x: canvas.width / 2,
        y: Math.round(canvas.height * 0.88),
        maxWidth: Math.round(canvas.width * 0.85),
        bounds: null
    };
}

function updateBrandingPreviewLabel() {
    if (!brandingPreviewLabel) return;
    const activeBranding = state.texts.find(t => t.isBranding) || state.brandingTemplate;
    const label = activeBranding && activeBranding.text ? activeBranding.text.trim() : '';
    brandingPreviewLabel.textContent = label || '@the_hindi_diary';
}

function toggleBranding(enabled) {
    state.brandingEnabled = !!enabled;
    if (toggleBrandingCheckbox) {
        toggleBrandingCheckbox.checked = state.brandingEnabled;
    }

    if (state.brandingEnabled) {
        let brandingLayer = state.texts.find(t => t.isBranding);
        if (!brandingLayer) {
            brandingLayer = state.brandingTemplate
                ? { ...state.brandingTemplate, id: 'branding-text', isBranding: true, bounds: null }
                : getDefaultBrandingLayer();

            brandingLayer.x = Math.min(canvas.width - 40, Math.max(40, brandingLayer.x));
            brandingLayer.y = Math.min(canvas.height - 80, Math.max(80, brandingLayer.y));
            state.texts.push(brandingLayer);
        }
        updateBrandingPreviewLabel();
        setActiveText(brandingLayer.id, false);
        return;
    }

    const brandingIdx = state.texts.findIndex(t => t.isBranding);
    if (brandingIdx !== -1) {
        state.brandingTemplate = { ...state.texts[brandingIdx], bounds: null };
        state.texts.splice(brandingIdx, 1);
    }

    if (state.texts.length === 0) {
        state.texts.push({
            id: `text-${Date.now()}`,
            text: '',
            fontFamily: "'Noto Sans Devanagari', sans-serif",
            fontName: 'Noto Sans Devanagari',
            fontSize: 52,
            color: getContrastDefaultColor(),
            isBold: false,
            isItalic: false,
            isUnderline: false,
            alignment: 'center',
            x: canvas.width / 2,
            y: Math.round(canvas.height / 2),
            maxWidth: 918,
            bounds: null
        });
    }

    if (state.activeTextId === 'branding-text' || !getActiveText()) {
        state.activeTextId = state.texts[0].id;
    }

    updateBrandingPreviewLabel();
    renderTextTabs();
    syncUIWithActiveText(false);
    drawCanvasPreview();
}

function renderTextTabs() {
    if (!textTabsList) return;
    textTabsList.innerHTML = '';

    state.texts.forEach((textItem) => {
        const tab = document.createElement('button');
        tab.type = 'button';
        const isActive = textItem.id === state.activeTextId;
        tab.className = `text-tab-btn ${isActive ? 'active' : ''}`;

        const titleText = getTextDisplayName(textItem);

        const labelSpan = document.createElement('span');
        labelSpan.textContent = titleText;
        tab.appendChild(labelSpan);

        // Delete button on tab if more than 1 text layer
        if (state.texts.length > 1) {
            const closeBtn = document.createElement('span');
            closeBtn.className = 'tab-close-icon';
            closeBtn.innerHTML = '<i class="fa-solid fa-xmark"></i>';
            closeBtn.title = 'Delete Text Layer';
            closeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                deleteTextById(textItem.id);
            });
            tab.appendChild(closeBtn);
        }

        tab.addEventListener('click', () => {
            setActiveText(textItem.id, true);
        });

        textTabsList.appendChild(tab);
    });

    if (btnDeleteText) {
        btnDeleteText.disabled = state.texts.length <= 1;
    }
}

function setActiveText(id, focusInput = false) {
    state.activeTextId = id;
    state.isTextSelected = true;
    renderTextTabs();
    syncUIWithActiveText(focusInput);
    drawCanvasPreview();
}

function syncUIWithActiveText(focusInput = false) {
    const activeText = getActiveText();
    if (!activeText) return;

    const displayName = getTextDisplayName(activeText);

    if (activeLayerTitle) activeLayerTitle.textContent = displayName;
    if (styleTargetLayer) styleTargetLayer.textContent = displayName;

    if (quoteInput) {
        quoteInput.value = activeText.text;
        updateCharCount();
        if (focusInput) {
            quoteInput.focus();
            quoteInput.setSelectionRange(quoteInput.value.length, quoteInput.value.length);
        }
    }

    if (activeFontDisplay) {
        activeFontDisplay.textContent = activeText.fontName || 'Noto Sans Devanagari';
    }

    // Font Style Buttons (Bold, Italic, Underline)
    if (btnStyleBold) {
        btnStyleBold.classList.toggle('active', !!activeText.isBold);
    }
    if (btnStyleItalic) {
        btnStyleItalic.classList.toggle('active', !!activeText.isItalic);
    }
    if (btnStyleUnderline) {
        btnStyleUnderline.classList.toggle('active', !!activeText.isUnderline);
    }

    // Alignment Buttons
    if (alignButtons) {
        alignButtons.forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-value') === (activeText.alignment || 'center'));
        });
    }

    // Text Color
    if (textColorPicker) {
        textColorPicker.value = activeText.color || '#111111';
    }
    if (textColorVal) {
        textColorVal.textContent = (activeText.color || '#111111').toUpperCase();
    }

    // Font Size Slider
    if (sizeSlider && sizeVal) {
        sizeSlider.value = activeText.fontSize || 52;
        sizeVal.textContent = `${activeText.fontSize || 52}px`;
    }

    // Vertical Position Slider
    if (positionSlider && positionVal) {
        const perc = Math.round((activeText.y / canvas.height) * 100);
        positionSlider.value = perc;
        positionVal.textContent = `${perc}%`;
    }

    if (btnDeleteText) {
        btnDeleteText.disabled = state.texts.length <= 1;
    }

    updateFontRowsUI();
    updateInlineFontPreviews();
}

function addNewText() {
    const count = state.texts.length + 1;
    const currentActive = getActiveText();

    let newY = Math.round(canvas.height / 2);
    if (currentActive) {
        newY = currentActive.y + 110;
        if (newY > canvas.height - 180) {
            newY = 220 + (((count - 1) % 6) * 110);
        }
    }

    const defaultColor = getContrastDefaultColor();

    const newText = {
        id: `text-${Date.now()}`,
        text: `Text ${count}`,
        fontFamily: currentActive ? currentActive.fontFamily : "'Noto Sans Devanagari', sans-serif",
        fontName: currentActive ? currentActive.fontName : 'Noto Sans Devanagari',
        fontSize: currentActive ? Math.max(28, currentActive.fontSize - 8) : 44,
        color: currentActive ? currentActive.color : defaultColor,
        isBold: false,
        isItalic: false,
        isUnderline: false,
        alignment: 'center',
        x: canvas.width / 2,
        y: newY,
        maxWidth: Math.round(canvas.width * 0.85),
        bounds: null
    };

    state.texts.push(newText);
    setActiveText(newText.id, true);
    drawCanvasPreview();
}

function deleteTextById(id) {
    if (state.texts.length <= 1) return;
    const idx = state.texts.findIndex(t => t.id === id);
    if (idx === -1) return;

    const removed = state.texts[idx];
    state.texts.splice(idx, 1);

    if (removed && removed.isBranding) {
        state.brandingTemplate = { ...removed, bounds: null };
        state.brandingEnabled = false;
        if (toggleBrandingCheckbox) {
            toggleBrandingCheckbox.checked = false;
        }
        updateBrandingPreviewLabel();
    }

    if (state.activeTextId === id) {
        const nextActive = state.texts[Math.max(0, idx - 1)];
        state.activeTextId = nextActive.id;
    }

    renderTextTabs();
    syncUIWithActiveText(false);
    state.isTextSelected = true;
    drawCanvasPreview();
}

function deleteActiveText() {
    deleteTextById(state.activeTextId);
}

function duplicateActiveText() {
    const activeText = getActiveText();
    if (!activeText) return;

    const cloned = {
        ...activeText,
        id: `text-${Date.now()}`,
        isBranding: false,
        y: Math.min(canvas.height - 100, activeText.y + 90),
        bounds: null
    };

    state.texts.push(cloned);
    setActiveText(cloned.id, true);
    state.isTextSelected = true;
    drawCanvasPreview();
}

// --- FONT STYLE CONTROLLERS (BOLD, ITALIC, UNDERLINE) ---
function toggleBold() {
    const t = getActiveText();
    if (!t) return;
    t.isBold = !t.isBold;
    if (btnStyleBold) btnStyleBold.classList.toggle('active', t.isBold);
    drawCanvasPreview();
}

function toggleItalic() {
    const t = getActiveText();
    if (!t) return;
    t.isItalic = !t.isItalic;
    if (btnStyleItalic) btnStyleItalic.classList.toggle('active', t.isItalic);
    drawCanvasPreview();
}

function toggleUnderline() {
    const t = getActiveText();
    if (!t) return;
    t.isUnderline = !t.isUnderline;
    if (btnStyleUnderline) btnStyleUnderline.classList.toggle('active', t.isUnderline);
    drawCanvasPreview();
}

// --- POST FORMAT CONTROLLER (9:16 Story vs 1:1 Square vs 16:9 YT) ---
function setPostFormat(format) {
    const oldWidth = canvas.width;
    const oldHeight = canvas.height;
    state.format = format; // '9:16', '1:1', or '16:9'

    const dims = getFormatDimensions(format);
    canvas.width = dims.width;
    canvas.height = dims.height;

    const btnMobFormatStory = document.getElementById('btn-mob-format-story');
    const btnMobFormatSquare = document.getElementById('btn-mob-format-square');
    const btnMobFormatYt = document.getElementById('btn-mob-format-yt');

    if (previewAspectContainer) {
        previewAspectContainer.classList.toggle('format-square', format === '1:1');
        previewAspectContainer.classList.toggle('format-yt', format === '16:9');
    }
    if (previewFormatPill) previewFormatPill.textContent = dims.label;

    if (btnFormatStory) btnFormatStory.classList.toggle('active', format === '9:16');
    if (btnFormatSquare) btnFormatSquare.classList.toggle('active', format === '1:1');
    if (btnFormatYt) btnFormatYt.classList.toggle('active', format === '16:9');

    if (btnMobFormatStory) btnMobFormatStory.classList.toggle('active', format === '9:16');
    if (btnMobFormatSquare) btnMobFormatSquare.classList.toggle('active', format === '1:1');
    if (btnMobFormatYt) btnMobFormatYt.classList.toggle('active', format === '16:9');

    // Scale text positions and wrapping widths proportionally to the new canvas dimensions
    const widthRatio = canvas.width / oldWidth;
    const heightRatio = canvas.height / oldHeight;
    state.texts.forEach(t => {
        t.y = Math.min(canvas.height - 80, Math.max(80, t.y * heightRatio));
        t.maxWidth = Math.round((t.maxWidth || 918) * widthRatio);
        if (t.alignment === 'center') {
            t.x = canvas.width / 2;
        } else if (t.alignment === 'left') {
            t.x = canvas.width * 0.085;
        } else if (t.alignment === 'right') {
            t.x = canvas.width * 0.915;
        }
    });

    const activeText = getActiveText();
    if (activeText && positionSlider && positionVal) {
        const perc = Math.round((activeText.y / canvas.height) * 100);
        positionSlider.value = perc;
        positionVal.textContent = `${perc}%`;
    }

    drawCanvasPreview();
}

// --- IMAGE ORIENTATION FILTER CONTROLLER ---
function setImageOrientation(orientation) {
    if (state.imageOrientation === orientation) return;
    state.imageOrientation = orientation;

    const orientBtns = [
        { el: btnOrientBoth, val: 'both' },
        { el: btnOrientPortrait, val: 'portrait' },
        { el: btnOrientLandscape, val: 'landscape' }
    ];

    orientBtns.forEach(({ el, val }) => {
        if (el) {
            el.classList.toggle('active', val === orientation);
        }
    });

    const query = promptInput ? promptInput.value.trim() : '';
    if (query) {
        generateAiImages(query, true);
    }
}

// --- INLINE TYPOGRAPHY CONTROLLERS ---
function loadWebFont(family) {
    if (!family) return;
    const cleanFamily = family.replace(/['"]/g, '').split(',')[0].trim();
    if (state.loadedFonts.has(cleanFamily)) return;

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    const url = `https://fonts.googleapis.com/css2?family=${cleanFamily.replace(/ /g, '+')}&display=swap`;
    link.href = url;
    document.head.appendChild(link);
    state.loadedFonts.add(cleanFamily);
}

function getSamplePreviewText() {
    const activeText = getActiveText();
    const rawQuote = activeText && activeText.text ? activeText.text.trim() : '';
    if (rawQuote) {
        return rawQuote;
    }
    return fontState.lang === 'hindi' ? 'तस्वीर AI - शायरी और विचार' : 'Tashveer AI - Stylish Quotes';
}

function createFontItemRow(font) {
    const row = document.createElement('div');
    row.className = 'font-item-row';
    row.setAttribute('data-font', font);

    const activeText = getActiveText();
    const isCurrent = activeText && (activeText.fontName === font || activeText.fontFamily.includes(`'${font}'`));
    if (isCurrent) {
        row.classList.add('active-font');
    }

    loadWebFont(font);

    const info = document.createElement('div');
    info.className = 'font-item-info';

    const nameEl = document.createElement('div');
    nameEl.className = 'font-item-name';
    nameEl.textContent = font;

    const previewEl = document.createElement('div');
    previewEl.className = 'font-item-preview';
    previewEl.style.fontFamily = `'${font}', sans-serif`;
    previewEl.textContent = getSamplePreviewText();

    info.appendChild(nameEl);
    info.appendChild(previewEl);

    const applyBtn = document.createElement('button');
    applyBtn.type = 'button';
    applyBtn.className = 'btn-font-apply' + (isCurrent ? ' applied' : '');
    applyBtn.innerHTML = isCurrent ? '<i class="fa-solid fa-check"></i> Applied' : 'Apply';

    applyBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        applyInlineFont(font);
    });

    row.addEventListener('click', () => {
        applyInlineFont(font);
    });

    row.appendChild(info);
    row.appendChild(applyBtn);

    return row;
}

function renderInlineFonts(reset = false) {
    if (!fontsInlineList) return;

    if (reset) {
        fontState.page = 1;
        fontsInlineList.innerHTML = '';
    }

    const fullList = fontState.lang === 'hindi' ? HINDI_FONTS : ENGLISH_FONTS;
    const query = fontState.query.trim().toLowerCase();
    const filtered = query ? fullList.filter(f => f.toLowerCase().includes(query)) : fullList;

    if (filtered.length === 0) {
        fontsInlineList.innerHTML = '<div style="text-align: center; padding: 2rem; color: var(--text-muted); font-size: 0.88rem;">No fonts found matching your search.</div>';
        return;
    }

    const startIdx = (fontState.page - 1) * fontState.pageSize;
    const currentSlice = filtered.slice(reset ? 0 : startIdx, fontState.page * fontState.pageSize);

    if (reset) {
        fontsInlineList.innerHTML = '';
    }

    currentSlice.forEach(font => {
        if (!fontsInlineList.querySelector(`[data-font="${font}"]`)) {
            const row = createFontItemRow(font);
            fontsInlineList.appendChild(row);
        }
    });
}

function handleFontLoadMore() {
    fontState.page++;
    renderInlineFonts(false);
}

function applyInlineFont(font) {
    loadWebFont(font);
    const activeText = getActiveText();
    if (activeText) {
        activeText.fontFamily = `'${font}', sans-serif`;
        activeText.fontName = font;
    }

    if (activeFontDisplay) {
        activeFontDisplay.textContent = font;
    }

    updateFontRowsUI();

    document.fonts.ready.then(() => {
        drawCanvasPreview();
    });
    drawCanvasPreview();
}

function updateFontRowsUI() {
    const activeText = getActiveText();
    if (!activeText) return;
    const currentFont = activeText.fontName;

    document.querySelectorAll('.font-item-row').forEach(r => {
        const font = r.getAttribute('data-font');
        const isMatch = font === currentFont;
        r.classList.toggle('active-font', isMatch);
        const btn = r.querySelector('.btn-font-apply');
        if (btn) {
            if (isMatch) {
                btn.classList.add('applied');
                btn.innerHTML = '<i class="fa-solid fa-check"></i> Applied';
            } else {
                btn.classList.remove('applied');
                btn.innerHTML = 'Apply';
            }
        }
    });
}

function switchInlineFontLang(lang) {
    if (fontState.lang === lang) return;
    fontState.lang = lang;
    if (lang === 'hindi') {
        if (btnFontHindi) btnFontHindi.classList.add('active');
        if (btnFontEnglish) btnFontEnglish.classList.remove('active');
    } else {
        if (btnFontHindi) btnFontHindi.classList.remove('active');
        if (btnFontEnglish) btnFontEnglish.classList.add('active');
    }
    renderInlineFonts(true);
}

function updateInlineFontPreviews() {
    const text = getSamplePreviewText();
    document.querySelectorAll('.font-item-row .font-item-preview').forEach(el => {
        el.textContent = text;
    });
}

// --- GALLERY IMAGE CARDS ---
function createImageCard(url, altText, isSelected = false) {
    const card = document.createElement('div');
    card.className = `gallery-card ${isSelected ? 'selected' : ''}`;

    const loadingOverlay = document.createElement('div');
    loadingOverlay.className = 'img-loading-overlay';
    loadingOverlay.innerHTML = '<i class="fa-solid fa-spinner spinner-icon"></i>';
    card.appendChild(loadingOverlay);

    const img = document.createElement('img');
    img.alt = altText;
    img.crossOrigin = 'anonymous';
    img.src = url;

    img.onload = () => {
        loadingOverlay.classList.add('hidden');
    };

    img.onerror = () => {
        loadingOverlay.innerHTML = '<i class="fa-solid fa-triangle-exclamation" style="color: #ef4444;"></i>';
    };

    card.appendChild(img);

    card.addEventListener('click', () => {
        document.querySelectorAll('.gallery-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        selectBackgroundImage(url);
    });

    imageGrid.appendChild(card);
}

function selectBackgroundImage(url) {
    state.selectedImageUrl = url;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = url;

    img.onload = () => {
        state.selectedImageElement = img;
        drawCanvasPreview();
    };

    img.onerror = () => {
        console.error("Failed to load background image:", url);
    };
}

// --- BACKGROUND TYPE & COLOR MANAGERS ---
function setBackgroundType(type) {
    state.bgType = type;
    if (type === 'color') {
        if (btnBgSolid) btnBgSolid.classList.add('active');
        if (btnBgImage) btnBgImage.classList.remove('active');
        if (solidColorControls) solidColorControls.classList.remove('hidden');
        if (imageBgControls) imageBgControls.classList.add('hidden');

        // Auto contrast text if on light background
        if (isColorLight(state.solidColor)) {
            state.texts.forEach(t => {
                if (t.color.toLowerCase() === '#ffffff') t.color = '#111111';
            });
        }
    } else {
        if (btnBgImage) btnBgImage.classList.add('active');
        if (btnBgSolid) btnBgSolid.classList.remove('active');
        if (imageBgControls) imageBgControls.classList.remove('hidden');
        if (solidColorControls) solidColorControls.classList.add('hidden');

        // Switch to white text for image background if text is still default dark
        state.texts.forEach(t => {
            if (t.color.toLowerCase() === '#111111') t.color = '#ffffff';
        });
    }

    const activeText = getActiveText();
    if (activeText) {
        if (textColorPicker) textColorPicker.value = activeText.color;
        if (textColorVal) textColorVal.textContent = activeText.color.toUpperCase();
    }

    drawCanvasPreview();
}

function updateSolidColor(color) {
    state.solidColor = color;
    if (solidColorPicker) solidColorPicker.value = color;
    if (solidColorVal) solidColorVal.textContent = color.toUpperCase();

    // Update active swatch
    if (solidColorPresets) {
        solidColorPresets.forEach(btn => {
            const btnColor = btn.getAttribute('data-color');
            if (btnColor && btnColor.toLowerCase() === color.toLowerCase()) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    }

    // Auto-adjust text contrast if using pure black or white
    const isLight = isColorLight(color);
    state.texts.forEach(t => {
        if (isLight && t.color.toLowerCase() === '#ffffff') {
            t.color = '#111111';
        } else if (!isLight && t.color.toLowerCase() === '#111111') {
            t.color = '#ffffff';
        }
    });

    const activeText = getActiveText();
    if (activeText) {
        if (textColorPicker) textColorPicker.value = activeText.color;
        if (textColorVal) textColorVal.textContent = activeText.color.toUpperCase();
    }

    drawCanvasPreview();
}

function updateActiveTextColor(color) {
    const activeText = getActiveText();
    if (activeText) {
        activeText.color = color;
    }
    if (textColorPicker) textColorPicker.value = color;
    if (textColorVal) textColorVal.textContent = color.toUpperCase();
    drawCanvasPreview();
}

function isColorLight(hexColor) {
    if (!hexColor) return true;
    const hex = hexColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16) || 0;
    const g = parseInt(hex.substring(2, 4), 16) || 0;
    const b = parseInt(hex.substring(4, 6), 16) || 0;
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 155;
}

function updateCharCount() {
    if (charCounter && quoteInput) {
        charCounter.textContent = `${quoteInput.value.length}/200`;
    }
}

// --- EVENT LISTENERS SETUP ---
function setupEventListeners() {
    // Post Format Listeners (9:16 Story vs 1:1 Square vs 16:9 YT)
    if (btnFormatStory) {
        btnFormatStory.addEventListener('click', () => setPostFormat('9:16'));
    }
    if (btnFormatSquare) {
        btnFormatSquare.addEventListener('click', () => setPostFormat('1:1'));
    }
    if (btnFormatYt) {
        btnFormatYt.addEventListener('click', () => setPostFormat('16:9'));
    }

    // Mobile Top Bar Format Buttons
    const btnMobFormatStory = document.getElementById('btn-mob-format-story');
    const btnMobFormatSquare = document.getElementById('btn-mob-format-square');
    const btnMobFormatYt = document.getElementById('btn-mob-format-yt');
    if (btnMobFormatStory) {
        btnMobFormatStory.addEventListener('click', () => setPostFormat('9:16'));
    }
    if (btnMobFormatSquare) {
        btnMobFormatSquare.addEventListener('click', () => setPostFormat('1:1'));
    }
    if (btnMobFormatYt) {
        btnMobFormatYt.addEventListener('click', () => setPostFormat('16:9'));
    }

    // Mobile Top Bar Download 8K Button
    const btnMobDownload8k = document.getElementById('btn-mob-download-8k');
    if (btnMobDownload8k) {
        btnMobDownload8k.addEventListener('click', handleDownload8K);
    }

    // Save current Image poster before navigating to video.html
    if (btnModeVideo) {
        btnModeVideo.addEventListener('click', () => {
            try {
                if (typeof window.exportImagePosterAsDataUrl === 'function') {
                    const poster = window.exportImagePosterAsDataUrl();
                    localStorage.setItem('tashveer_latest_poster', JSON.stringify(poster));
                }
            } catch (_) {}
        });
    }

    // Mobile Bottom Navigation Bar Items
    document.querySelectorAll('.mob-nav-item').forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.getAttribute('data-tab');
            if (tab) switchMobileTab(tab);
        });
    });

    // Add More Text Buttons
    if (btnAddTextTop) {
        btnAddTextTop.addEventListener('click', addNewText);
    }
    if (btnPreviewAddText) {
        btnPreviewAddText.addEventListener('click', addNewText);
    }

    // Duplicate & Delete Text
    if (btnDuplicateText) {
        btnDuplicateText.addEventListener('click', duplicateActiveText);
    }
    if (btnDeleteText) {
        btnDeleteText.addEventListener('click', deleteActiveText);
    }

    // Default Branding Toggle (OFF by default)
    if (toggleBrandingCheckbox) {
        toggleBrandingCheckbox.checked = state.brandingEnabled;
        toggleBrandingCheckbox.addEventListener('change', (e) => {
            toggleBranding(e.target.checked);
        });
    }

    // Font Style Buttons (Bold, Italic, Underline)
    if (btnStyleBold) {
        btnStyleBold.addEventListener('click', toggleBold);
    }
    if (btnStyleItalic) {
        btnStyleItalic.addEventListener('click', toggleItalic);
    }
    if (btnStyleUnderline) {
        btnStyleUnderline.addEventListener('click', toggleUnderline);
    }

    // Keyboard Shortcuts (Ctrl+B, Ctrl+I, Ctrl+U)
    window.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
            e.preventDefault();
            toggleBold();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
            e.preventDefault();
            toggleItalic();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'u') {
            e.preventDefault();
            toggleUnderline();
        }
    });

    // Image Orientation Filter Listeners (Both, Portrait, Landscape)
    if (btnOrientBoth) {
        btnOrientBoth.addEventListener('click', () => setImageOrientation('both'));
    }
    if (btnOrientPortrait) {
        btnOrientPortrait.addEventListener('click', () => setImageOrientation('portrait'));
    }
    if (btnOrientLandscape) {
        btnOrientLandscape.addEventListener('click', () => setImageOrientation('landscape'));
    }

    // Background Mode Toggle
    if (btnBgSolid) {
        btnBgSolid.addEventListener('click', () => setBackgroundType('color'));
    }
    if (btnBgImage) {
        btnBgImage.addEventListener('click', () => setBackgroundType('image'));
    }

    // Solid Color Custom Picker
    if (solidColorPicker) {
        solidColorPicker.addEventListener('input', (e) => updateSolidColor(e.target.value));
    }

    // Solid Color Preset Swatches
    if (solidColorPresets) {
        solidColorPresets.forEach(btn => {
            btn.addEventListener('click', () => {
                const color = btn.getAttribute('data-color');
                if (color) updateSolidColor(color);
            });
        });
    }

    // Text Color Custom Picker (updates currently active text)
    if (textColorPicker) {
        textColorPicker.addEventListener('input', (e) => {
            updateActiveTextColor(e.target.value);
        });
    }

    // Quote Input (updates currently active text)
    if (quoteInput) {
        quoteInput.addEventListener('input', () => {
            const activeText = getActiveText();
            if (activeText) {
                activeText.text = quoteInput.value;
                if (activeText.isBranding) {
                    updateBrandingPreviewLabel();
                }
            }
            updateCharCount();
            updateInlineFontPreviews();
            drawCanvasPreview();
        });
    }

    // File Browse Handler
    if (btnBrowseImg && fileUpload) {
        btnBrowseImg.addEventListener('click', () => fileUpload.click());
        fileUpload.addEventListener('change', handleFileUpload);
    }

    // Drag-to-Move Text Canvas Event Listeners
    if (canvas) {
        canvas.addEventListener('mousedown', startDrag);
        canvas.addEventListener('mousemove', drag);
        window.addEventListener('mouseup', endDrag);

        canvas.addEventListener('touchstart', startDrag, { passive: false });
        canvas.addEventListener('touchmove', drag, { passive: false });
        window.addEventListener('touchend', endDrag);
    }

    // Pexels Search Actions
    if (btnGenerateAi && promptInput) {
        btnGenerateAi.addEventListener('click', () => {
            const query = promptInput.value.trim();
            if (query) {
                generateAiImages(query, true);
            }
        });

        promptInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                const query = promptInput.value.trim();
                if (query) {
                    generateAiImages(query, true);
                }
            }
        });
    }

    // Pexels Load More action
    if (btnLoadMore) {
        btnLoadMore.addEventListener('click', () => {
            if (state.searchPrompt) {
                generateAiImages(state.searchPrompt, false);
            }
        });
    }

    // Inline Typography Listeners
    if (btnFontHindi) {
        btnFontHindi.addEventListener('click', () => switchInlineFontLang('hindi'));
    }
    if (btnFontEnglish) {
        btnFontEnglish.addEventListener('click', () => switchInlineFontLang('english'));
    }
    if (fontSearchInput) {
        fontSearchInput.addEventListener('input', (e) => {
            fontState.query = e.target.value.trim().toLowerCase();
            renderInlineFonts(true);
        });
    }
    if (fontsInlineList) {
        fontsInlineList.addEventListener('scroll', () => {
            if (fontsInlineList.scrollTop + fontsInlineList.clientHeight >= fontsInlineList.scrollHeight - 50) {
                const fullList = fontState.lang === 'hindi' ? HINDI_FONTS : ENGLISH_FONTS;
                const query = fontState.query.trim().toLowerCase();
                const filtered = query ? fullList.filter(f => f.toLowerCase().includes(query)) : fullList;
                const totalRendered = fontsInlineList.querySelectorAll('.font-item-row').length;
                if (totalRendered < filtered.length) {
                    handleFontLoadMore();
                }
            }
        });
    }

    // Text Size Slider (updates currently active text)
    if (sizeSlider && sizeVal) {
        sizeSlider.addEventListener('input', (e) => {
            const activeText = getActiveText();
            if (activeText) {
                activeText.fontSize = parseInt(e.target.value);
            }
            sizeVal.textContent = `${e.target.value}px`;
            drawCanvasPreview();
        });
    }

    // Vertical Position Slider (updates currently active text)
    if (positionSlider && positionVal) {
        positionSlider.addEventListener('input', (e) => {
            const activeText = getActiveText();
            if (activeText) {
                activeText.y = canvas.height * (parseInt(e.target.value) / 100);
            }
            positionVal.textContent = `${e.target.value}%`;
            drawCanvasPreview();
        });
    }

    // Text Alignment Buttons (updates currently active text)
    if (alignButtons) {
        alignButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                alignButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const align = btn.getAttribute('data-value');
                const activeText = getActiveText();
                if (activeText) {
                    activeText.alignment = align;
                    if (align === 'left') {
                        activeText.x = canvas.width * 0.085;
                    } else if (align === 'right') {
                        activeText.x = canvas.width * 0.915;
                    } else {
                        activeText.x = canvas.width / 2;
                    }
                }
                drawCanvasPreview();
            });
        });
    }

    // Download Button
    if (btnDownload8k) {
        btnDownload8k.addEventListener('click', handleDownload8K);
    }
}

// --- FILE UPLOAD PROCESSING ---
function handleFileUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const dataUrl = event.target.result;
        const galleryContainer = document.getElementById('gallery-container');
        if (galleryContainer) {
            galleryContainer.classList.remove('hidden');
        }

        createImageCard(dataUrl, "Uploaded Image", true);

        document.querySelectorAll('.gallery-card').forEach(c => {
            const img = c.querySelector('img');
            if (img && img.src !== dataUrl) {
                c.classList.remove('selected');
            }
        });

        selectBackgroundImage(dataUrl);
    };
    reader.readAsDataURL(file);
}

// --- IMAGE SEARCH FROM PEXELS API ---
async function generateAiImages(prompt, clearGrid = true) {
    state.searchPrompt = prompt;

    if (clearGrid) {
        state.loadedCount = 0;
        imageGrid.innerHTML = '';
        btnGenerateAi.disabled = true;
        aiSpinner.classList.remove('hidden');
    } else {
        btnLoadMore.disabled = true;
        loadMoreSpinner.classList.remove('hidden');
    }

    const perPage = 12;
    const pageNum = Math.floor(state.loadedCount / perPage) + 1;

    let orientationParam = '';
    if (state.imageOrientation === 'portrait') {
        orientationParam = '&orientation=portrait';
    } else if (state.imageOrientation === 'landscape') {
        orientationParam = '&orientation=landscape';
    }

    try {
        const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(prompt)}&per_page=${perPage}&page=${pageNum}${orientationParam}`;
        const response = await fetch(url, {
            headers: {
                'Authorization': 'F5GY5xTk5YuS3NslDKxmhW94LAL51xpts7av26v3BE6mHFvCB5H5KQCn'
            }
        });
        if (!response.ok) {
            const errData = await response.json().catch(() => ({}));
            throw new Error(errData.error || `HTTP ${response.status}`);
        }

        const data = await response.json();
        const results = data.photos || [];
        const images = results.map(item => {
            const src = item.src || {};
            return {
                id: item.id || '',
                thumb: src.portrait || src.medium || '',
                full: src.original || src.large || ''
            };
        });

        const galleryContainer = document.getElementById('gallery-container');
        if (galleryContainer) {
            galleryContainer.classList.remove('hidden');
        }

        if (images.length === 0 && clearGrid) {
            imageGrid.innerHTML = '<div style="grid-column: span 3; text-align: center; padding: 2rem; color: var(--text-muted);">No images found on Pexels. Try other keywords or orientation.</div>';
            btnLoadMore.classList.add('hidden');
        } else {
            images.forEach((imgObj, index) => {
                const isFirst = clearGrid && index === 0;
                createImageCard(imgObj.thumb, `Pexels Photo ${imgObj.id}`, isFirst);
                if (isFirst) {
                    selectBackgroundImage(imgObj.full);
                }
            });

            state.loadedCount += images.length;
            if (images.length < perPage) {
                btnLoadMore.classList.add('hidden');
            } else {
                btnLoadMore.classList.remove('hidden');
            }
        }
    } catch (e) {
        console.error("Pexels search failed:", e);
        if (clearGrid) {
            imageGrid.innerHTML = `<div style="grid-column: span 3; text-align: center; padding: 2rem; color: #ef4444;">Search failed: ${e.message}. Please check your internet connection and Pexels API key.</div>`;
        }
    } finally {
        btnGenerateAi.disabled = false;
        aiSpinner.classList.add('hidden');
        btnLoadMore.disabled = false;
        loadMoreSpinner.classList.add('hidden');
    }
}

// --- RENDER ALL TEXT OVERLAYS & CANVAS DRAW ---
function drawCanvasPreview(customCanvas = null, customCtx = null, targetWidth = null, targetHeight = null) {
    const activeCanvas = customCanvas || canvas;
    const activeCtx = customCtx || ctx;
    const w = targetWidth !== null ? targetWidth : activeCanvas.width;
    const canvasH = targetHeight !== null ? targetHeight : activeCanvas.height;

    activeCtx.clearRect(0, 0, w, canvasH);

    // 1. Draw Background (Solid Color or Image)
    if (state.bgType === 'color') {
        activeCtx.fillStyle = state.solidColor || '#ffffff';
        activeCtx.fillRect(0, 0, w, canvasH);
    } else {
        if (state.selectedImageElement) {
            const img = state.selectedImageElement;
            const imgRatio = img.width / img.height;
            const canvasRatio = w / canvasH;

            let sx, sy, sWidth, sHeight;

            if (imgRatio > canvasRatio) {
                sHeight = img.height;
                sWidth = img.height * canvasRatio;
                sx = (img.width - sWidth) / 2;
                sy = 0;
            } else {
                sWidth = img.width;
                sHeight = img.width / canvasRatio;
                sx = 0;
                sy = (img.height - sHeight) / 2;
            }

            activeCtx.drawImage(img, sx, sy, sWidth, sHeight, 0, 0, w, canvasH);
        } else {
            const fallbackGrad = activeCtx.createRadialGradient(
                w / 2, canvasH / 2, 50,
                w / 2, canvasH / 2, w
            );
            fallbackGrad.addColorStop(0, '#1c1917');
            fallbackGrad.addColorStop(1, '#0c0a09');
            activeCtx.fillStyle = fallbackGrad;
            activeCtx.fillRect(0, 0, w, canvasH);
        }
    }

    const scaleFactor = w / canvas.width;
    const heightScale = canvasH / canvas.height;

    // Reset shadow completely
    activeCtx.shadowColor = 'transparent';
    activeCtx.shadowBlur = 0;
    activeCtx.shadowOffsetX = 0;
    activeCtx.shadowOffsetY = 0;

    const activeText = getActiveText();

    // 2. Draw Each Text Layer
    state.texts.forEach((textItem) => {
        const rawQuote = textItem.text ? textItem.text.trim() : '';
        if (!rawQuote) {
            textItem.bounds = null;
            return;
        }

        const baseFontSize = (textItem.fontSize || 52) * scaleFactor;
        const fontStyle = textItem.isItalic ? 'italic' : 'normal';
        const fontWeight = textItem.isBold ? 'bold' : 'normal';
        const fontFamily = textItem.fontFamily || "'Noto Sans Devanagari', sans-serif";

        activeCtx.font = `${fontStyle} ${fontWeight} ${baseFontSize}px ${fontFamily}`;
        activeCtx.fillStyle = textItem.color || '#111111';
        activeCtx.textAlign = textItem.alignment || 'center';
        activeCtx.textBaseline = 'middle';

        const maxTextWidth = (textItem.maxWidth || Math.round(canvas.width * 0.85)) * scaleFactor;
        const lines = wrapText(activeCtx, rawQuote, maxTextWidth);

        const lineSpacing = baseFontSize * 1.5;
        const totalTextHeight = (lines.length - 1) * lineSpacing;

        const centerY = (textItem.y || Math.round(canvas.height / 2)) * heightScale;
        const xPos = (textItem.x || (canvas.width / 2)) * scaleFactor;

        let startY = centerY - (totalTextHeight / 2);

        lines.forEach((line) => {
            activeCtx.fillText(line, xPos, startY);

            // Draw Underline if enabled
            if (textItem.isUnderline) {
                const metrics = activeCtx.measureText(line);
                const textWidth = metrics.width;
                let startUnderlineX = xPos;
                if (textItem.alignment === 'center') {
                    startUnderlineX = xPos - textWidth / 2;
                } else if (textItem.alignment === 'right') {
                    startUnderlineX = xPos - textWidth;
                }
                const underlineY = startY + (baseFontSize * 0.46);
                const underlineThickness = Math.max(2 * scaleFactor, baseFontSize * 0.055);

                activeCtx.save();
                activeCtx.strokeStyle = textItem.color || '#111111';
                activeCtx.lineWidth = underlineThickness;
                activeCtx.lineCap = 'round';
                activeCtx.beginPath();
                activeCtx.moveTo(startUnderlineX, underlineY);
                activeCtx.lineTo(startUnderlineX + textWidth, underlineY);
                activeCtx.stroke();
                activeCtx.restore();
            }

            startY += lineSpacing;
        });

        // Store bounds for click detection and dragging (only on preview canvas)
        if (!customCanvas) {
            let maxLineWidth = 0;
            lines.forEach(l => {
                const w = activeCtx.measureText(l).width;
                if (w > maxLineWidth) maxLineWidth = w;
            });
            maxLineWidth = Math.max(60, maxLineWidth);

            const textHeightTotal = (lines.length - 1) * lineSpacing + baseFontSize;
            const startYPos = centerY - (baseFontSize / 2) - ((lines.length - 1) * lineSpacing / 2);

            let minXPos, maxXPos;
            if (textItem.alignment === 'left') {
                minXPos = xPos;
                maxXPos = xPos + maxLineWidth;
            } else if (textItem.alignment === 'right') {
                minXPos = xPos - maxLineWidth;
                maxXPos = xPos;
            } else {
                minXPos = xPos - maxLineWidth / 2;
                maxXPos = xPos + maxLineWidth / 2;
            }

            textItem.bounds = {
                minX: minXPos - 12,
                maxX: maxXPos + 12,
                minY: startYPos - 10,
                maxY: startYPos + textHeightTotal + 10
            };
        }
    });

    // 3. Draw outline & resize handles ONLY for active text on preview canvas
    if (!customCanvas && state.isTextSelected && activeText && activeText.bounds) {
        const bounds = activeText.bounds;
        const pad = 8;
        const outlineX = bounds.minX - pad;
        const outlineY = bounds.minY - pad;
        const outlineW = (bounds.maxX - bounds.minX) + 2 * pad;
        const outlineH = (bounds.maxY - bounds.minY) + 2 * pad;

        // Dashed Selection Box
        activeCtx.strokeStyle = 'rgba(99, 102, 241, 0.85)';
        activeCtx.lineWidth = 1.5;
        activeCtx.setLineDash([5, 5]);
        activeCtx.strokeRect(outlineX, outlineY, outlineW, outlineH);
        activeCtx.setLineDash([]);

        // 4 Corner handles for font resizing
        const corners = [
            { x: outlineX, y: outlineY, cursor: 'nwse-resize' },
            { x: outlineX + outlineW, y: outlineY, cursor: 'nesw-resize' },
            { x: outlineX, y: outlineY + outlineH, cursor: 'nesw-resize' },
            { x: outlineX + outlineW, y: outlineY + outlineH, cursor: 'nwse-resize' }
        ];

        activeCtx.fillStyle = '#6366f1';
        activeCtx.strokeStyle = '#ffffff';
        activeCtx.lineWidth = 2;
        corners.forEach(corner => {
            activeCtx.beginPath();
            activeCtx.arc(corner.x, corner.y, 7, 0, 2 * Math.PI);
            activeCtx.fill();
            activeCtx.stroke();
        });
        state.resizeCorners = corners;

        // 2 Side handles for wrapping width
        const sides = [
            { x: outlineX, y: outlineY + outlineH / 2, cursor: 'ew-resize', type: 'left' },
            { x: outlineX + outlineW, y: outlineY + outlineH / 2, cursor: 'ew-resize', type: 'right' }
        ];

        activeCtx.fillStyle = '#ffffff';
        activeCtx.strokeStyle = '#6366f1';
        activeCtx.lineWidth = 2;
        sides.forEach(side => {
            activeCtx.beginPath();
            if (activeCtx.roundRect) {
                activeCtx.roundRect(side.x - 4, side.y - 10, 8, 20, 4);
            } else {
                activeCtx.rect(side.x - 4, side.y - 10, 8, 20);
            }
            activeCtx.fill();
            activeCtx.stroke();
        });
        state.sideHandles = sides;
    } else if (!customCanvas) {
        state.resizeCorners = null;
        state.sideHandles = null;
    }
}

function wrapText(context, text, maxWidth) {
    const paragraphs = text.split('\n');
    let allLines = [];

    paragraphs.forEach(paragraph => {
        const words = paragraph.split(' ');
        let currentLine = '';

        for (let i = 0; i < words.length; i++) {
            const word = words[i];
            const testLine = currentLine ? currentLine + ' ' + word : word;
            const metrics = context.measureText(testLine);

            if (metrics.width > maxWidth && i > 0) {
                allLines.push(currentLine);
                currentLine = word;
            } else {
                currentLine = testLine;
            }
        }
        if (currentLine) {
            allLines.push(currentLine);
        }
    });

    return allLines;
}

// --- FULL HD COMPACT EXPORT HANDLING ---
/**
 * Encodes a canvas as JPEG, stepping down quality if needed to stay under maxBytes.
 */
function canvasToCompactJpegBlob(canvasEl, maxBytes = 1024 * 1024) {
    const qualities = [0.92, 0.86, 0.80, 0.74];

    const encodeAt = (quality) => new Promise((resolve) => {
        canvasEl.toBlob((blob) => resolve(blob), 'image/jpeg', quality);
    });

    return (async () => {
        let lastBlob = null;
        for (const q of qualities) {
            const blob = await encodeAt(q);
            if (!blob) continue;
            lastBlob = blob;
            if (blob.size <= maxBytes) {
                return blob;
            }
        }
        return lastBlob;
    })();
}

function handleDownload8K() {
    const btnMobDownload = document.getElementById('btn-mob-download-8k');
    btnDownload8k.disabled = true;
    if (btnMobDownload) btnMobDownload.disabled = true;
    downloadSpinner.classList.remove('hidden');

    modalProcessing.classList.remove('hidden');
    updateModalStep(1, 'active');
    updateModalStep(2, 'pending');
    updateModalStep(3, 'pending');
    updateModalStep(4, 'pending');

    const dims = getFormatDimensions();
    const exportWidth = dims.width;
    const exportHeight = dims.height;

    const step1El = document.querySelector('#pstep-1 span');
    if (step1El) {
        step1El.textContent = `Preparing Full HD ${exportWidth}x${exportHeight} canvas...`;
    }

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = exportWidth;
    exportCanvas.height = exportHeight;
    const exportCtx = exportCanvas.getContext('2d');
    exportCtx.imageSmoothingEnabled = true;
    exportCtx.imageSmoothingQuality = 'high';

    setTimeout(() => {
        updateModalStep(1, 'completed');
        updateModalStep(2, 'active');

        setTimeout(() => {
            updateModalStep(2, 'completed');
            updateModalStep(3, 'active');

            drawCanvasPreview(exportCanvas, exportCtx, exportWidth, exportHeight);

            setTimeout(() => {
                updateModalStep(3, 'completed');
                updateModalStep(4, 'active');

                setTimeout(async () => {
                    try {
                        const blob = await canvasToCompactJpegBlob(exportCanvas, 1024 * 1024);
                        if (blob) {
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `tashveer_ai_${dims.slug}_HD_${Date.now()}.jpg`;
                            document.body.appendChild(a);
                            a.click();
                            document.body.removeChild(a);
                            URL.revokeObjectURL(url);
                        }
                    } finally {
                        updateModalStep(4, 'completed');
                        setTimeout(() => {
                            modalProcessing.classList.add('hidden');
                            btnDownload8k.disabled = false;
                            if (btnMobDownload) btnMobDownload.disabled = false;
                            downloadSpinner.classList.add('hidden');
                        }, 400);
                    }
                }, 400);
            }, 350);
        }, 350);
    }, 350);
}

function updateModalStep(stepNumber, status) {
    const stepEl = document.getElementById(`pstep-${stepNumber}`);
    if (!stepEl) return;

    stepEl.classList.remove('active', 'completed');

    if (status === 'active') {
        stepEl.classList.add('active');
    } else if (status === 'completed') {
        stepEl.classList.add('completed');
    }
}

// --- DRAG AND RESIZE TEXT CONTROLLERS ---
let isDragging = false;
let isResizing = false;
let isWrapping = false;

let startDragX = 0;
let startDragY = 0;
let startResizeX = 0;
let startResizeY = 0;
let startFontSize = 52;

let startWrapX = 0;
let startMaxTextWidth = 918;
let activeSideHandle = null;

function startDrag(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    const clickX = (clientX - rect.left) * (canvas.width / rect.width);
    const clickY = (clientY - rect.top) * (canvas.height / rect.height);

    const activeText = getActiveText();

    // 1. Check click on side handles (for box stretching)
    if (state.sideHandles && state.isTextSelected && activeText) {
        for (let side of state.sideHandles) {
            const dist = Math.hypot(clickX - side.x, clickY - side.y);
            if (dist <= 14) {
                isWrapping = true;
                activeSideHandle = side;
                startWrapX = clickX;
                startMaxTextWidth = activeText.maxWidth || 918;
                canvas.style.cursor = 'ew-resize';
                if (e.cancelable) e.preventDefault();
                return;
            }
        }
    }

    // 2. Check click on any of the 4 corner handles (for proportional font resizing)
    if (state.resizeCorners && state.isTextSelected && activeText) {
        for (let corner of state.resizeCorners) {
            const dist = Math.hypot(clickX - corner.x, clickY - corner.y);
            if (dist <= 12) {
                isResizing = true;
                canvas.style.cursor = corner.cursor;
                startResizeX = clickX;
                startResizeY = clickY;
                startFontSize = activeText.fontSize || 52;
                if (e.cancelable) e.preventDefault();
                return;
            }
        }
    }

    // 3. Check click inside any text item boundaries (reverse order: top layer first)
    for (let i = state.texts.length - 1; i >= 0; i--) {
        const textItem = state.texts[i];
        if (textItem.bounds &&
            clickX >= textItem.bounds.minX &&
            clickX <= textItem.bounds.maxX &&
            clickY >= textItem.bounds.minY &&
            clickY <= textItem.bounds.maxY) {

            if (state.activeTextId !== textItem.id) {
                setActiveText(textItem.id, false);
            }

            state.isTextSelected = true;
            isDragging = true;
            canvas.style.cursor = 'grabbing';

            startDragX = clickX - textItem.x;
            startDragY = clickY - textItem.y;

            drawCanvasPreview();
            if (e.cancelable) e.preventDefault();
            return;
        }
    }

    // 4. Clicked outside: deselect text box
    state.isTextSelected = false;
    drawCanvasPreview();
}

function drag(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;

    const currentX = (clientX - rect.left) * (canvas.width / rect.width);
    const currentY = (clientY - rect.top) * (canvas.height / rect.height);

    const activeText = getActiveText();

    // A. Wrapping drag action
    if (isWrapping && activeSideHandle && activeText) {
        let newWidth = startMaxTextWidth;
        if (activeText.alignment === 'center') {
            newWidth = Math.abs(currentX - activeText.x) * 2;
        } else if (activeText.alignment === 'left') {
            newWidth = currentX - activeText.x;
        } else if (activeText.alignment === 'right') {
            newWidth = activeText.x - currentX;
        }

        activeText.maxWidth = Math.max(150, Math.min(canvas.width - 80, newWidth));
        drawCanvasPreview();
        if (e.cancelable) e.preventDefault();
        return;
    }

    // B. Proportional font resizing drag action
    if (isResizing && activeText) {
        const dx = currentX - startResizeX;
        const dy = currentY - startResizeY;

        const change = Math.abs(dx) > Math.abs(dy) ? dx : dy;
        const newSize = startFontSize + (change * 0.25);

        const sliderVal = Math.max(16, Math.min(140, Math.round(newSize)));
        activeText.fontSize = sliderVal;
        if (sizeSlider) sizeSlider.value = sliderVal;
        if (sizeVal) sizeVal.textContent = `${sliderVal}px`;

        drawCanvasPreview();
        if (e.cancelable) e.preventDefault();
        return;
    }

    // C. Position moving drag action
    if (isDragging && activeText) {
        activeText.x = currentX - startDragX;
        activeText.y = currentY - startDragY;

        activeText.x = Math.max(40, Math.min(canvas.width - 40, activeText.x));
        activeText.y = Math.max(60, Math.min(canvas.height - 60, activeText.y));

        const sliderPercent = Math.round((activeText.y / canvas.height) * 100);
        if (positionSlider) positionSlider.value = sliderPercent;
        if (positionVal) positionVal.textContent = `${sliderPercent}%`;

        drawCanvasPreview();
        if (e.cancelable) e.preventDefault();
        return;
    }

    // D. Normal hover cursor feedback
    if (state.isTextSelected) {
        // Check side handles hover
        if (state.sideHandles) {
            for (let side of state.sideHandles) {
                if (Math.hypot(currentX - side.x, currentY - side.y) <= 12) {
                    canvas.style.cursor = side.cursor;
                    return;
                }
            }
        }

        // Check corner handles hover
        if (state.resizeCorners) {
            for (let corner of state.resizeCorners) {
                if (Math.hypot(currentX - corner.x, currentY - corner.y) <= 10) {
                    canvas.style.cursor = corner.cursor;
                    return;
                }
            }
        }
    }

    // Check hover over any text bounds
    for (let i = state.texts.length - 1; i >= 0; i--) {
        const textItem = state.texts[i];
        if (textItem.bounds &&
            currentX >= textItem.bounds.minX &&
            currentX <= textItem.bounds.maxX &&
            currentY >= textItem.bounds.minY &&
            currentY <= textItem.bounds.maxY) {
            canvas.style.cursor = 'grab';
            return;
        }
    }

    canvas.style.cursor = 'default';
}

function endDrag() {
    isDragging = false;
    isResizing = false;
    isWrapping = false;
    activeSideHandle = null;
    canvas.style.cursor = 'default';
}

/**
 * Renders the current Image tab poster cleanly (without selection box) for Video tab import.
 */
window.exportImagePosterAsDataUrl = function () {
    const dims = getFormatDimensions();
    const exportWidth = dims.width;
    const exportHeight = dims.height;
    const offCanvas = document.createElement('canvas');
    offCanvas.width = exportWidth;
    offCanvas.height = exportHeight;
    const offCtx = offCanvas.getContext('2d');
    offCtx.imageSmoothingEnabled = true;
    offCtx.imageSmoothingQuality = 'high';
    drawCanvasPreview(offCanvas, offCtx, exportWidth, exportHeight);
    return {
        dataUrl: offCanvas.toDataURL('image/jpeg', 0.92),
        format: state.format
    };
};
