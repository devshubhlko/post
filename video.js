// --- VIDEO CREATOR MODULE (Image + Song Search/Upload -> HD Video Export) ---

(function () {
    const videoState = {
        imageElement: null,
        imageName: '',
        imageObjectUrl: null,
        source: 'jiosaavn', // 'jiosaavn' or 'itunes'
        searchResults: [],
        playingSearchId: null,
        isPreviewPlaying: false,
        appliedSong: null,
        decodedBuffer: null,
        decodedBufferPromise: null,
        trimStartSec: 0,
        clipDurationMode: '15', // '15', '30', '60', 'full'
        isExporting: false,
        exportCancelled: false
    };

    // Dedicated audio element for previews
    const previewAudio = new Audio();
    previewAudio.crossOrigin = 'anonymous';
    previewAudio.preload = 'metadata';

    // DOM Elements
    const el = {
        imageUpload: document.getElementById('vid-image-upload'),
        btnUploadImage: document.getElementById('vid-btn-upload-image'),
        btnUsePoster: document.getElementById('vid-btn-use-poster'),
        imageStatus: document.getElementById('vid-image-status'),
        imageThumb: document.getElementById('vid-image-thumb'),
        imageName: document.getElementById('vid-image-name'),
        imageMeta: document.getElementById('vid-image-meta'),
        btnClearImage: document.getElementById('vid-btn-clear-image'),

        audioUpload: document.getElementById('vid-audio-upload'),
        btnUploadAudio: document.getElementById('vid-btn-upload-audio'),
        songQuery: document.getElementById('vid-song-query'),
        sourceDropdown: document.getElementById('vid-source-dropdown'),
        sourceTrigger: document.getElementById('vid-source-trigger'),
        sourceLabel: document.getElementById('vid-source-label'),
        sourceMenu: document.getElementById('vid-source-menu'),
        sourceOptions: document.querySelectorAll('.song-source-option'),
        btnSearchSongs: document.getElementById('vid-btn-search-songs'),
        searchSpinner: document.getElementById('vid-search-spinner'),
        songResults: document.getElementById('vid-song-results'),

        aspectContainer: document.getElementById('vid-preview-aspect-container'),
        canvas: document.getElementById('vid-preview-canvas'),

        appliedArt: document.getElementById('vid-applied-art'),
        appliedArtPlaceholder: document.getElementById('vid-applied-art-placeholder'),
        appliedTitle: document.getElementById('vid-applied-title'),
        appliedArtist: document.getElementById('vid-applied-artist'),
        btnPreviewPlay: document.getElementById('vid-btn-preview-play'),
        trimControls: document.getElementById('vid-trim-controls'),
        trimStart: document.getElementById('vid-trim-start'),
        trimStartVal: document.getElementById('vid-trim-start-val'),
        songTotalLabel: document.getElementById('vid-song-total-label'),
        durationButtons: document.querySelectorAll('#vid-duration-group .btn-toggle'),
        previewProgressFill: document.getElementById('vid-preview-progress-fill'),
        previewTimeLabel: document.getElementById('vid-preview-time-label'),

        exportError: document.getElementById('vid-export-error'),
        btnExportVideo: document.getElementById('vid-btn-export-video'),
        exportSpinner: document.getElementById('vid-export-spinner'),
        modalExport: document.getElementById('vid-modal-export'),
        modalStatus: document.getElementById('vid-modal-status'),
        exportProgressFill: document.getElementById('vid-export-progress-fill'),
        modalPercent: document.getElementById('vid-modal-percent'),
        btnCancelExport: document.getElementById('vid-btn-cancel-export')
    };

    const ctx = el.canvas ? el.canvas.getContext('2d') : null;

    // --- UTILITIES ---
    function decodeHtmlEntities(str) {
        if (!str) return '';
        const textarea = document.createElement('textarea');
        textarea.innerHTML = str;
        return textarea.value;
    }

    function formatTime(sec) {
        const s = Math.max(0, Math.floor(sec || 0));
        const mins = Math.floor(s / 60);
        const rem = s % 60;
        return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
    }

    function sanitizeFilename(name) {
        return (name || 'song').replace(/[\\/:*?"<>|]+/g, '_').trim();
    }

    function showExportError(msg) {
        if (!el.exportError) return;
        if (!msg) {
            el.exportError.textContent = '';
            el.exportError.classList.add('hidden');
        } else {
            el.exportError.textContent = msg;
            el.exportError.classList.remove('hidden');
        }
    }

    // --- CANVAS RENDERING (SHARED BY PREVIEW & EXPORT) ---
    function getVideoDimensions() {
        if (!videoState.imageElement) {
            return { width: 1080, height: 1920 };
        }
        let w = videoState.imageElement.width;
        let h = videoState.imageElement.height;

        // Cap extreme oversized images to 1920px max side while preserving exact aspect ratio
        const maxSide = 1920;
        if (w > maxSide || h > maxSide) {
            const scale = maxSide / Math.max(w, h);
            w = Math.round(w * scale);
            h = Math.round(h * scale);
        }

        // Video codecs require even pixel dimensions
        w = Math.max(2, w - (w % 2));
        h = Math.max(2, h - (h % 2));
        return { width: w, height: h };
    }

    function drawVideoFrame(targetCanvas, targetCtx) {
        const w = targetCanvas.width;
        const h = targetCanvas.height;

        targetCtx.clearRect(0, 0, w, h);

        if (!videoState.imageElement) {
            const grad = targetCtx.createLinearGradient(0, 0, w, h);
            grad.addColorStop(0, '#eef2ff');
            grad.addColorStop(1, '#f8fafc');
            targetCtx.fillStyle = grad;
            targetCtx.fillRect(0, 0, w, h);

            targetCtx.fillStyle = '#64748b';
            targetCtx.textAlign = 'center';
            targetCtx.textBaseline = 'middle';
            targetCtx.font = 'bold 42px Outfit, sans-serif';
            targetCtx.fillText('Upload Image or Use Poster', w / 2, h / 2 - 26);
            targetCtx.font = '500 28px Outfit, sans-serif';
            targetCtx.fillStyle = '#94a3b8';
            targetCtx.fillText('Then select a song & export HD video', w / 2, h / 2 + 28);
            return;
        }

        targetCtx.imageSmoothingEnabled = true;
        targetCtx.imageSmoothingQuality = 'high';
        targetCtx.drawImage(videoState.imageElement, 0, 0, w, h);
    }

    function renderVideoPreview() {
        if (!el.canvas || !ctx) return;
        const dims = getVideoDimensions();
        if (el.canvas.width !== dims.width || el.canvas.height !== dims.height) {
            el.canvas.width = dims.width;
            el.canvas.height = dims.height;
        }
        if (el.aspectContainer) {
            el.aspectContainer.style.aspectRatio = `${dims.width} / ${dims.height}`;
        }
        drawVideoFrame(el.canvas, ctx);
    }

    // --- IMAGE LOADING ---
    function setVideoImageFromSrc(src, displayName, revokeOldUrl = false) {
        showExportError('');
        const img = new Image();
        img.onload = () => {
            if (videoState.imageObjectUrl && videoState.imageObjectUrl !== src) {
                URL.revokeObjectURL(videoState.imageObjectUrl);
                videoState.imageObjectUrl = null;
            }
            if (revokeOldUrl) {
                videoState.imageObjectUrl = src;
            }
            videoState.imageElement = img;
            videoState.imageName = displayName;

            if (el.imageThumb) el.imageThumb.src = src;
            if (el.imageName) el.imageName.textContent = displayName;
            if (el.imageMeta) el.imageMeta.textContent = `${img.width} × ${img.height} px`;
            if (el.imageStatus) el.imageStatus.classList.remove('hidden');

            renderVideoPreview();
        };
        img.onerror = () => {
            showExportError('Image load nahi ho payi. Kripya dusri image try karein.');
        };
        img.src = src;
    }

    function clearVideoImage() {
        if (videoState.imageObjectUrl) {
            URL.revokeObjectURL(videoState.imageObjectUrl);
            videoState.imageObjectUrl = null;
        }
        videoState.imageElement = null;
        videoState.imageName = '';
        if (el.imageUpload) el.imageUpload.value = '';
        if (el.imageStatus) el.imageStatus.classList.add('hidden');
        renderVideoPreview();
    }

    // --- SONG SEARCH (JIOSAAVN & APPLE ITUNES) ---
    function setSongSource(source) {
        videoState.source = source;
        if (el.sourceLabel) {
            el.sourceLabel.textContent = source === 'itunes' ? 'Apple iTunes' : 'JioSaavn';
        }
        el.sourceOptions.forEach((opt) => {
            const active = opt.getAttribute('data-source') === source;
            opt.classList.toggle('active', active);
            opt.setAttribute('aria-selected', String(active));
        });
        closeSourceDropdown();
    }

    function closeSourceDropdown() {
        if (el.sourceDropdown) el.sourceDropdown.classList.remove('open');
        if (el.sourceMenu) el.sourceMenu.classList.add('hidden');
        if (el.sourceTrigger) el.sourceTrigger.setAttribute('aria-expanded', 'false');
    }

    function getHighestBitrateAudio(downloads) {
        if (!Array.isArray(downloads) || downloads.length === 0) return null;
        return downloads.reduce((best, curr) => {
            if (!curr || !curr.url) return best;
            const currKbps = parseInt(curr.quality, 10) || 0;
            const bestKbps = best ? (parseInt(best.quality, 10) || 0) : -1;
            return currKbps >= bestKbps ? curr : best;
        }, null);
    }

    function normalizeJioSaavnResults(json) {
        const list = json && json.data && Array.isArray(json.data.results) ? json.data.results : [];
        return list.map((item) => {
            const images = Array.isArray(item.image) ? item.image : [];
            const artObj = images.find(i => i.quality === '150x150') || images[images.length - 1] || {};
            const downloads = Array.isArray(item.downloadUrl) ? item.downloadUrl : [];
            const audioObj = getHighestBitrateAudio(downloads) || {};
            const primaryArtists = item.artists && Array.isArray(item.artists.primary)
                ? item.artists.primary.map(a => decodeHtmlEntities(a.name)).filter(Boolean).join(', ')
                : '';

            return {
                id: `saavn_${item.id}`,
                title: decodeHtmlEntities(item.name) || 'Unknown Song',
                artist: primaryArtists || decodeHtmlEntities(item.label) || 'Unknown Artist',
                artwork: artObj.url || '',
                audioUrl: audioObj.url || '',
                durationSec: Number(item.duration) || 0,
                source: 'JioSaavn'
            };
        }).filter(s => !!s.audioUrl);
    }

    function normalizeITunesResults(json) {
        const list = json && Array.isArray(json.results) ? json.results : [];
        return list
            .filter(item => !!item.previewUrl)
            .map((item) => ({
                id: `itunes_${item.trackId}`,
                title: item.trackName || 'Unknown Song',
                artist: item.artistName || 'Unknown Artist',
                artwork: item.artworkUrl100 || item.artworkUrl60 || '',
                audioUrl: item.previewUrl,
                // Apple iTunes previewUrl streams ~30s audio preview
                durationSec: 30,
                source: 'Apple iTunes'
            }));
    }

    async function searchSongs() {
        const query = el.songQuery ? el.songQuery.value.trim() : '';
        if (!query) {
            if (el.songQuery) el.songQuery.focus();
            return;
        }

        if (el.btnSearchSongs) el.btnSearchSongs.disabled = true;
        if (el.searchSpinner) el.searchSpinner.classList.remove('hidden');

        el.songResults.innerHTML = '';
        const loadingDiv = document.createElement('div');
        loadingDiv.className = 'song-results-empty';
        loadingDiv.innerHTML = '<i class="fa-solid fa-spinner spinner-icon"></i><span>Searching songs...</span>';
        el.songResults.appendChild(loadingDiv);

        try {
            const url = videoState.source === 'itunes'
                ? `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=100`
                : `https://saavn.sumit.co/api/search/songs?query=${encodeURIComponent(query)}&page=1&limit=100`;

            const res = await fetch(url);
            if (!res.ok) throw new Error(`API error (${res.status})`);
            const data = await res.json();

            videoState.searchResults = videoState.source === 'itunes'
                ? normalizeITunesResults(data)
                : normalizeJioSaavnResults(data);

            renderSongResults();
        } catch (err) {
            el.songResults.innerHTML = '';
            const errDiv = document.createElement('div');
            errDiv.className = 'song-results-empty';
            errDiv.textContent = `Song search failed: ${err.message}`;
            el.songResults.appendChild(errDiv);
        } finally {
            if (el.btnSearchSongs) el.btnSearchSongs.disabled = false;
            if (el.searchSpinner) el.searchSpinner.classList.add('hidden');
        }
    }

    function renderSongResults() {
        if (!el.songResults) return;
        el.songResults.innerHTML = '';

        if (!videoState.searchResults.length) {
            const emptyDiv = document.createElement('div');
            emptyDiv.className = 'song-results-empty';
            emptyDiv.innerHTML = '<i class="fa-regular fa-face-meh"></i><span>No songs found. Try another keyword or switch source.</span>';
            el.songResults.appendChild(emptyDiv);
            return;
        }

        const fragment = document.createDocumentFragment();

        videoState.searchResults.forEach((song) => {
            const isApplied = videoState.appliedSong && videoState.appliedSong.id === song.id;
            const isPlaying = videoState.playingSearchId === song.id && !previewAudio.paused;

            const row = document.createElement('div');
            row.className = `song-result-row ${isApplied ? 'is-applied' : ''}`;

            const left = document.createElement('div');
            left.className = 'song-result-left';

            const img = document.createElement('img');
            img.className = 'song-result-art';
            img.src = song.artwork || '';
            img.alt = song.title;
            img.loading = 'lazy';

            const meta = document.createElement('div');
            meta.className = 'song-result-meta';

            const titleEl = document.createElement('div');
            titleEl.className = 'song-result-title';
            titleEl.textContent = song.title;

            const subEl = document.createElement('div');
            subEl.className = 'song-result-sub';
            const durText = song.durationSec ? ` • ${formatTime(song.durationSec)}` : '';
            subEl.textContent = `${song.artist}${durText}`;

            meta.appendChild(titleEl);
            meta.appendChild(subEl);
            left.appendChild(img);
            left.appendChild(meta);

            const actions = document.createElement('div');
            actions.className = 'song-result-actions';

            // Play / Pause button
            const playBtn = document.createElement('button');
            playBtn.type = 'button';
            playBtn.className = `song-play-btn ${isPlaying ? 'playing' : ''}`;
            playBtn.title = isPlaying ? 'Pause' : 'Play preview';
            playBtn.innerHTML = `<i class="fa-solid ${isPlaying ? 'fa-pause' : 'fa-play'}"></i>`;
            playBtn.addEventListener('click', () => toggleSearchSongPlay(song));

            // Download button
            const dlBtn = document.createElement('button');
            dlBtn.type = 'button';
            dlBtn.className = 'song-download-btn';
            dlBtn.title = 'Download audio';
            dlBtn.innerHTML = '<i class="fa-solid fa-download"></i> Download';
            dlBtn.addEventListener('click', () => downloadSongFile(song, dlBtn));

            // Use button
            const useBtn = document.createElement('button');
            useBtn.type = 'button';
            useBtn.className = `song-use-btn ${isApplied ? 'applied' : ''}`;
            useBtn.title = 'Apply this song to your video';
            useBtn.innerHTML = isApplied
                ? '<i class="fa-solid fa-check"></i> Applied'
                : '<i class="fa-solid fa-plus"></i> Use';
            useBtn.addEventListener('click', () => applySongToVideo(song));

            actions.appendChild(playBtn);
            actions.appendChild(dlBtn);
            actions.appendChild(useBtn);

            row.appendChild(left);
            row.appendChild(actions);
            fragment.appendChild(row);
        });

        el.songResults.appendChild(fragment);
    }

    function stopAllAudioPreviews() {
        previewAudio.pause();
        videoState.playingSearchId = null;
        videoState.isPreviewPlaying = false;
        updatePreviewPlayUI();
        renderSongResults();
    }

    function toggleSearchSongPlay(song) {
        if (videoState.playingSearchId === song.id && !previewAudio.paused) {
            stopAllAudioPreviews();
            return;
        }

        videoState.isPreviewPlaying = false;
        videoState.playingSearchId = song.id;
        previewAudio.src = song.audioUrl;
        previewAudio.currentTime = 0;
        previewAudio.play().catch((err) => {
            console.warn('Audio preview failed:', err);
            videoState.playingSearchId = null;
            renderSongResults();
        });
        updatePreviewPlayUI();
        renderSongResults();
    }

    async function downloadSongFile(song, btnEl) {
        const originalHtml = btnEl.innerHTML;
        btnEl.disabled = true;
        btnEl.innerHTML = '<i class="fa-solid fa-spinner spinner-icon"></i> Saving...';

        try {
            const res = await fetch(song.audioUrl);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const blob = await res.blob();
            const ext = song.audioUrl.toLowerCase().includes('.mp3') ? 'mp3' : 'm4a';
            const filename = `${sanitizeFilename(song.title)} - ${sanitizeFilename(song.artist)}.${ext}`;

            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (err) {
            // Fallback direct open if blob download fails
            window.open(song.audioUrl, '_blank', 'noopener');
        } finally {
            btnEl.disabled = false;
            btnEl.innerHTML = originalHtml;
        }
    }

    // --- APPLY SONG TO VIDEO & TRIM CONTROLS ---
    function getEffectiveClipDuration() {
        const song = videoState.appliedSong;
        if (!song || !song.durationSec) return 15;
        const available = Math.max(1, song.durationSec - videoState.trimStartSec);
        if (videoState.clipDurationMode === 'full') return available;
        const requested = Number(videoState.clipDurationMode) || 15;
        return Math.min(requested, available);
    }

    function syncTrimControlsUI() {
        const song = videoState.appliedSong;
        if (!song || !el.trimControls) return;

        el.trimControls.classList.remove('hidden');
        const total = Math.max(1, Math.floor(song.durationSec || 30));
        const maxStart = Math.max(0, total - 1);
        if (videoState.trimStartSec > maxStart) {
            videoState.trimStartSec = 0;
        }

        if (el.trimStart) {
            el.trimStart.max = String(maxStart);
            el.trimStart.value = String(videoState.trimStartSec);
        }
        if (el.trimStartVal) {
            el.trimStartVal.textContent = formatTime(videoState.trimStartSec);
        }
        if (el.songTotalLabel) {
            el.songTotalLabel.textContent = `Total: ${formatTime(total)}`;
        }

        updatePreviewProgressUI(0);
    }

    function updatePreviewProgressUI(elapsedSec) {
        const clipDur = getEffectiveClipDuration();
        const clamped = Math.min(clipDur, Math.max(0, elapsedSec));
        const pct = clipDur > 0 ? (clamped / clipDur) * 100 : 0;

        if (el.previewProgressFill) {
            el.previewProgressFill.style.width = `${pct.toFixed(1)}%`;
        }
        if (el.previewTimeLabel) {
            el.previewTimeLabel.textContent = `${formatTime(clamped)} / ${formatTime(clipDur)}`;
        }
    }

    function updatePreviewPlayUI() {
        if (!el.btnPreviewPlay) return;
        el.btnPreviewPlay.disabled = !videoState.appliedSong;
        const isPlaying = videoState.isPreviewPlaying && !previewAudio.paused;
        el.btnPreviewPlay.innerHTML = `<i class="fa-solid ${isPlaying ? 'fa-pause' : 'fa-play'}"></i>`;
    }

    async function decodeAudioForSong(song) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;

        let arrayBuffer;
        if (song.file) {
            arrayBuffer = await song.file.arrayBuffer();
        } else {
            const res = await fetch(song.audioUrl);
            if (!res.ok) throw new Error(`Audio fetch failed (${res.status})`);
            arrayBuffer = await res.arrayBuffer();
        }

        const tempCtx = new AudioCtx();
        try {
            const decoded = await tempCtx.decodeAudioData(arrayBuffer);
            return decoded;
        } finally {
            if (tempCtx.state !== 'closed') {
                tempCtx.close().catch(() => {});
            }
        }
    }

    function applySongToVideo(song) {
        showExportError('');
        stopAllAudioPreviews();

        // Revoke previous uploaded audio object URL if replacing
        if (videoState.appliedSong && videoState.appliedSong.objectUrl && videoState.appliedSong.objectUrl !== song.objectUrl) {
            URL.revokeObjectURL(videoState.appliedSong.objectUrl);
        }

        videoState.appliedSong = { ...song };
        videoState.trimStartSec = 0;
        videoState.decodedBuffer = null;

        if (el.appliedTitle) el.appliedTitle.textContent = song.title;
        if (el.appliedArtist) el.appliedArtist.textContent = `${song.artist} • ${song.source}`;

        if (song.artwork && el.appliedArt && el.appliedArtPlaceholder) {
            el.appliedArt.src = song.artwork;
            el.appliedArt.classList.remove('hidden');
            el.appliedArtPlaceholder.classList.add('hidden');
        } else if (el.appliedArt && el.appliedArtPlaceholder) {
            el.appliedArt.classList.add('hidden');
            el.appliedArtPlaceholder.classList.remove('hidden');
        }

        updatePreviewPlayUI();
        syncTrimControlsUI();
        renderSongResults();

        // Pre-fetch & decode audio in background so exact duration & video export are ready
        videoState.decodedBufferPromise = decodeAudioForSong(videoState.appliedSong)
            .then((buffer) => {
                if (buffer && videoState.appliedSong && videoState.appliedSong.id === song.id) {
                    videoState.decodedBuffer = buffer;
                    videoState.appliedSong.durationSec = Math.round(buffer.duration);
                    syncTrimControlsUI();
                }
                return buffer;
            })
            .catch((err) => {
                console.warn('Background audio decode failed:', err);
                return null;
            });
    }

    function toggleAppliedPreviewPlay() {
        if (!videoState.appliedSong) return;

        if (videoState.isPreviewPlaying && !previewAudio.paused) {
            stopAllAudioPreviews();
            return;
        }

        videoState.playingSearchId = null;
        videoState.isPreviewPlaying = true;
        previewAudio.src = videoState.appliedSong.audioUrl;
        previewAudio.currentTime = videoState.trimStartSec;
        previewAudio.play().catch((err) => {
            console.warn('Preview play failed:', err);
            videoState.isPreviewPlaying = false;
            updatePreviewPlayUI();
        });
        updatePreviewPlayUI();
        renderSongResults();
    }

    // --- VIDEO EXPORT (CANVAS + WEB AUDIO + MEDIARECORDER) ---
    function pickSupportedVideoMimeType() {
        if (typeof MediaRecorder === 'undefined') return null;
        const candidates = [
            'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
            'video/mp4',
            'video/webm;codecs=vp9,opus',
            'video/webm;codecs=vp8,opus',
            'video/webm'
        ];
        return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || '';
    }

    async function exportVideo() {
        showExportError('');

        if (!videoState.imageElement) {
            showExportError('Pehle ek image upload karein ya "Use Image Poster" par click karein.');
            return;
        }
        if (!videoState.appliedSong) {
            showExportError('Pehle koi song search karke "Use" karein ya local song upload karein.');
            return;
        }
        if (typeof MediaRecorder === 'undefined') {
            showExportError('Aapke browser me video export (MediaRecorder) supported nahi hai.');
            return;
        }

        stopAllAudioPreviews();
        videoState.isExporting = true;
        videoState.exportCancelled = false;

        if (el.btnExportVideo) el.btnExportVideo.disabled = true;
        if (el.exportSpinner) el.exportSpinner.classList.remove('hidden');
        if (el.modalExport) el.modalExport.classList.remove('hidden');
        if (el.modalStatus) el.modalStatus.textContent = 'Preparing audio & HD canvas...';
        if (el.exportProgressFill) el.exportProgressFill.style.width = '0%';
        if (el.modalPercent) el.modalPercent.textContent = '0%';

        let audioCtx = null;
        let recorder = null;
        let drawInterval = null;
        let progressInterval = null;
        let stopTimeout = null;
        let bufferSource = null;

        const cleanup = () => {
            if (drawInterval) clearInterval(drawInterval);
            if (progressInterval) clearInterval(progressInterval);
            if (stopTimeout) clearTimeout(stopTimeout);
            if (bufferSource) {
                try { bufferSource.stop(); } catch (_) {}
            }
            if (audioCtx && audioCtx.state !== 'closed') {
                audioCtx.close().catch(() => {});
            }
            videoState.isExporting = false;
            if (el.btnExportVideo) el.btnExportVideo.disabled = false;
            if (el.exportSpinner) el.exportSpinner.classList.add('hidden');
            if (el.modalExport) el.modalExport.classList.add('hidden');
        };

        // Wire cancel button for this run
        const onCancel = () => {
            videoState.exportCancelled = true;
            if (recorder && recorder.state !== 'inactive') {
                try { recorder.stop(); } catch (_) {}
            }
            cleanup();
        };
        if (el.btnCancelExport) {
            el.btnCancelExport.onclick = onCancel;
        }

        try {
            let audioBuffer = videoState.decodedBuffer;
            if (!audioBuffer && videoState.decodedBufferPromise) {
                audioBuffer = await videoState.decodedBufferPromise;
            }
            if (!audioBuffer) {
                audioBuffer = await decodeAudioForSong(videoState.appliedSong);
            }
            if (videoState.exportCancelled) return;
            if (!audioBuffer) {
                throw new Error('Selected audio decode nahi ho paya. Kripya dusra song ya MP3/M4A file try karein.');
            }

            videoState.decodedBuffer = audioBuffer;
            videoState.appliedSong.durationSec = Math.round(audioBuffer.duration);

            const trimStart = Math.min(videoState.trimStartSec, Math.max(0, audioBuffer.duration - 0.5));
            const availableDur = Math.max(0.5, audioBuffer.duration - trimStart);
            const clipDuration = videoState.clipDurationMode === 'full'
                ? availableDur
                : Math.min(Number(videoState.clipDurationMode) || 15, availableDur);

            const dims = getVideoDimensions();
            const exportCanvas = document.createElement('canvas');
            exportCanvas.width = dims.width;
            exportCanvas.height = dims.height;
            const exportCtx = exportCanvas.getContext('2d');
            drawVideoFrame(exportCanvas, exportCtx);

            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            audioCtx = new AudioCtx();
            if (audioCtx.state === 'suspended') {
                await audioCtx.resume();
            }

            const audioDest = audioCtx.createMediaStreamDestination();
            bufferSource = audioCtx.createBufferSource();
            bufferSource.buffer = audioBuffer;
            bufferSource.connect(audioDest);

            const canvasStream = exportCanvas.captureStream(30);
            const combinedTracks = [
                ...canvasStream.getVideoTracks(),
                ...audioDest.stream.getAudioTracks()
            ];
            const combinedStream = new MediaStream(combinedTracks);

            const mimeType = pickSupportedVideoMimeType();
            const recorderOptions = mimeType
                ? { mimeType, videoBitsPerSecond: 2500000, audioBitsPerSecond: 128000 }
                : { videoBitsPerSecond: 2500000, audioBitsPerSecond: 128000 };

            recorder = new MediaRecorder(combinedStream, recorderOptions);
            const chunks = [];
            recorder.ondataavailable = (e) => {
                if (e.data && e.data.size > 0) chunks.push(e.data);
            };

            const recordingFinished = new Promise((resolve) => {
                recorder.onstop = () => resolve();
            });

            // Keep feeding frames at 30fps so MediaRecorder records smooth timestamps
            drawInterval = setInterval(() => {
                drawVideoFrame(exportCanvas, exportCtx);
            }, 1000 / 30);

            recorder.start(250);
            bufferSource.start(0, trimStart, clipDuration);

            const startedAt = performance.now();
            const totalMs = clipDuration * 1000;

            progressInterval = setInterval(() => {
                const elapsedMs = performance.now() - startedAt;
                const pct = Math.min(99, Math.round((elapsedMs / totalMs) * 100));
                const elapsedSec = Math.min(clipDuration, elapsedMs / 1000);
                if (el.modalStatus) {
                    el.modalStatus.textContent = `Rendering HD video: ${formatTime(elapsedSec)} / ${formatTime(clipDuration)}`;
                }
                if (el.exportProgressFill) el.exportProgressFill.style.width = `${pct}%`;
                if (el.modalPercent) el.modalPercent.textContent = `${pct}%`;
            }, 150);

            stopTimeout = setTimeout(() => {
                if (recorder && recorder.state !== 'inactive') {
                    recorder.stop();
                }
            }, totalMs + 120);

            await recordingFinished;
            if (videoState.exportCancelled) return;

            if (el.exportProgressFill) el.exportProgressFill.style.width = '100%';
            if (el.modalPercent) el.modalPercent.textContent = '100%';

            const finalMime = (recorder.mimeType || mimeType || 'video/webm').toLowerCase();
            const ext = finalMime.includes('mp4') ? 'mp4' : 'webm';
            const blob = new Blob(chunks, { type: finalMime });

            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `tashveer_video_${dims.width}x${dims.height}_${Date.now()}.${ext}`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (err) {
            if (!videoState.exportCancelled) {
                showExportError(err.message || 'Video export failed.');
            }
        } finally {
            cleanup();
        }
    }

    // --- EVENT LISTENERS ---
    function initVideoTab() {
        renderVideoPreview();

        // Image Upload
        if (el.btnUploadImage && el.imageUpload) {
            el.btnUploadImage.addEventListener('click', () => el.imageUpload.click());
            el.imageUpload.addEventListener('change', (e) => {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                const objUrl = URL.createObjectURL(file);
                setVideoImageFromSrc(objUrl, file.name, true);
            });
        }

        if (el.btnClearImage) {
            el.btnClearImage.addEventListener('click', clearVideoImage);
        }

        // Import clean poster saved from Image page (index.html)
        if (el.btnUsePoster) {
            el.btnUsePoster.addEventListener('click', () => {
                try {
                    const raw = localStorage.getItem('tashveer_latest_poster');
                    if (!raw) {
                        showExportError('Pehle Image page par poster banakar Video tab par aayein, ya direct image upload karein.');
                        return;
                    }
                    const result = JSON.parse(raw);
                    if (result && result.dataUrl) {
                        setVideoImageFromSrc(result.dataUrl, 'Image Page Poster.jpg', false);
                    }
                } catch (_) {
                    showExportError('Image poster load nahi ho paya. Kripya image upload karein.');
                }
            });
        }

        // Local Song Upload
        if (el.btnUploadAudio && el.audioUpload) {
            el.btnUploadAudio.addEventListener('click', () => el.audioUpload.click());
            el.audioUpload.addEventListener('change', (e) => {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                const objUrl = URL.createObjectURL(file);
                const localSong = {
                    id: `local_${Date.now()}`,
                    title: file.name.replace(/\.[^/.]+$/, ''),
                    artist: 'Local Audio File',
                    artwork: '',
                    audioUrl: objUrl,
                    objectUrl: objUrl,
                    durationSec: 30,
                    source: 'Uploaded',
                    file
                };
                applySongToVideo(localSong);
            });
        }

        // Source Dropdown (JioSaavn / Apple iTunes)
        if (el.sourceTrigger && el.sourceMenu && el.sourceDropdown) {
            el.sourceTrigger.addEventListener('click', (e) => {
                e.stopPropagation();
                const isOpen = el.sourceDropdown.classList.toggle('open');
                el.sourceMenu.classList.toggle('hidden', !isOpen);
                el.sourceTrigger.setAttribute('aria-expanded', String(isOpen));
            });

            el.sourceOptions.forEach((opt) => {
                opt.addEventListener('click', () => {
                    const src = opt.getAttribute('data-source');
                    if (src) setSongSource(src);
                });
            });

            document.addEventListener('click', (e) => {
                if (!el.sourceDropdown.contains(e.target)) {
                    closeSourceDropdown();
                }
            });
        }

        // Song Search
        if (el.btnSearchSongs) {
            el.btnSearchSongs.addEventListener('click', searchSongs);
        }
        if (el.songQuery) {
            el.songQuery.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    searchSongs();
                }
            });
        }

        // Applied Song Preview Play & Trim
        if (el.btnPreviewPlay) {
            el.btnPreviewPlay.addEventListener('click', toggleAppliedPreviewPlay);
        }

        if (el.trimStart) {
            el.trimStart.addEventListener('input', () => {
                videoState.trimStartSec = Number(el.trimStart.value) || 0;
                if (el.trimStartVal) {
                    el.trimStartVal.textContent = formatTime(videoState.trimStartSec);
                }
                updatePreviewProgressUI(0);
                if (videoState.isPreviewPlaying && !previewAudio.paused) {
                    previewAudio.currentTime = videoState.trimStartSec;
                }
            });
        }

        el.durationButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
                videoState.clipDurationMode = btn.getAttribute('data-sec') || '15';
                el.durationButtons.forEach(b => b.classList.toggle('active', b === btn));
                updatePreviewProgressUI(0);
            });
        });

        // Audio Timeupdate & Ended
        previewAudio.addEventListener('timeupdate', () => {
            if (!videoState.isPreviewPlaying) return;
            const elapsed = previewAudio.currentTime - videoState.trimStartSec;
            const clipDur = getEffectiveClipDuration();
            updatePreviewProgressUI(elapsed);
            if (elapsed >= clipDur) {
                stopAllAudioPreviews();
                updatePreviewProgressUI(0);
            }
        });

        previewAudio.addEventListener('ended', () => {
            stopAllAudioPreviews();
            updatePreviewProgressUI(0);
        });

        // Export Video
        if (el.btnExportVideo) {
            el.btnExportVideo.addEventListener('click', exportVideo);
        }
    }

    window.pauseVideoTabAudio = stopAllAudioPreviews;
    window.addEventListener('DOMContentLoaded', initVideoTab);
})();
