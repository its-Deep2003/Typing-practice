// ================================
// TypeMaster Pro - Main JavaScript
// ================================

class TypeMaster {
    constructor() {
        // DOM Elements
        this.elements = {
            typingText: document.getElementById('text-display'),
            charInput: document.getElementById('char-input'),
            wordInput: document.getElementById('word-input'),
            wordInputContainer: document.getElementById('word-input-container'),
            wpm: document.getElementById('wpm'),
            accuracy: document.getElementById('accuracy'),
            timer: document.getElementById('timer'),
            timerBar: document.getElementById('timer-bar'),
            chars: document.getElementById('chars'),
            rawWpm: document.getElementById('raw-wpm'),
            retryBtn: document.getElementById('retry-btn'),
            newTextBtn: document.getElementById('new-text-btn'),
            settingsToggle: document.getElementById('settings-toggle'),
            settingsPanel: document.getElementById('settings-panel'),
            leaderboardToggle: document.getElementById('leaderboard-toggle'),
            leaderboardPanel: document.getElementById('leaderboard-panel'),
            leaderboardList: document.getElementById('leaderboard-list'),
            clearLeaderboard: document.getElementById('clear-leaderboard'),
            themeToggle: document.getElementById('theme-toggle'),
            themeIcon: document.getElementById('theme-icon'),
            resultsModal: document.getElementById('results-modal'),
            difficultyTag: document.getElementById('difficulty-tag'),
            modeTag: document.getElementById('mode-tag'),
            customTimeInput: document.getElementById('custom-time'),
            playerName: document.getElementById('player-name'),
            saveScoreBtn: document.getElementById('save-score-btn'),
            restartBtn: document.getElementById('restart-btn'),
            newTestBtn: document.getElementById('new-test-btn')
        };

        // Game State
        this.state = {
            timer: null,
            maxTime: 30,
            timeLeft: 30,
            charIndex: 0,
            wordIndex: 0,
            mistakes: 0,
            correctChars: 0,
            totalTyped: 0,
            isTyping: false,
            isFinished: false,
            currentText: '',
            words: [],
            difficulty: 'medium',
            typingMode: 'character',
            soundType: 'click',
            theme: 'dark'
        };

        // Audio Context for sound generation
        this.audioContext = null;

        // Text Collections by Difficulty
        this.texts = {
            easy: [
                "The cat sat on the mat. The dog ran in the park. Birds fly in the sky. Fish swim in the sea.",
                "I like to read books. She plays with her toys. We go to school. They eat lunch together.",
                "The sun is bright today. The flowers are pretty. I see a big tree. The grass is green.",
                "My mom makes good food. Dad goes to work. I have two sisters. We live in a nice house."
            ],
            medium: [
                "The quick brown fox jumps over the lazy dog. Programming is the art of telling another human what one wants the computer to do.",
                "Success is not final, failure is not fatal: It is the courage to continue that counts. Keep coding and keep creating.",
                "In the world of software, the best way to predict the future is to invent it. JavaScript adds interactivity to your web pages.",
                "Learning to code is like learning a new language. Practice makes perfect, and consistency is the key to mastery."
            ],
            hard: [
                "Asynchronous JavaScript enables non-blocking operations, allowing efficient handling of concurrent tasks through promises and async/await syntax.",
                "Object-oriented programming encapsulates data and behavior into reusable classes, promoting modularity and maintainability in complex applications.",
                "The implementation of recursive algorithms requires careful consideration of base cases and stack overflow prevention mechanisms.",
                "Cryptographic hash functions provide one-way transformation of data, ensuring integrity verification without revealing original content."
            ],
            expert: [
                "const memoize = (fn) => { const cache = new Map(); return (...args) => { const key = JSON.stringify(args); return cache.has(key) ? cache.get(key) : cache.set(key, fn(...args)).get(key); }; };",
                "async function* asyncGenerator() { yield await Promise.resolve(1); yield await Promise.resolve(2); yield await Promise.resolve(3); }",
                "type DeepPartial<T> = { [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P]; }; interface Config extends DeepPartial<Settings> {}",
                "const curry = (fn) => (...args) => args.length >= fn.length ? fn(...args) : curry(fn.bind(null, ...args));"
            ]
        };

        this.init();
    }

    init() {
        this.loadSettings();
        this.loadText();
        this.bindEvents();
        this.updateUI();
        this.loadLeaderboard();
    }

    // ================================
    // Settings Management
    // ================================
    loadSettings() {
        const savedTheme = localStorage.getItem('typeMasterTheme') || 'dark';
        const savedDifficulty = localStorage.getItem('typeMasterDifficulty') || 'medium';
        const savedTime = localStorage.getItem('typeMasterTime') || '30';
        const savedSound = localStorage.getItem('typeMasterSound') || 'click';
        const savedMode = localStorage.getItem('typeMasterMode') || 'character';

        this.state.theme = savedTheme;
        this.state.difficulty = savedDifficulty;
        this.state.maxTime = parseInt(savedTime);
        this.state.timeLeft = this.state.maxTime;
        this.state.soundType = savedSound;
        this.state.typingMode = savedMode;

        document.documentElement.setAttribute('data-theme', savedTheme);
        this.updateThemeIcon();
    }

    saveSettings() {
        localStorage.setItem('typeMasterTheme', this.state.theme);
        localStorage.setItem('typeMasterDifficulty', this.state.difficulty);
        localStorage.setItem('typeMasterTime', this.state.maxTime.toString());
        localStorage.setItem('typeMasterSound', this.state.soundType);
        localStorage.setItem('typeMasterMode', this.state.typingMode);
    }

    // ================================
    // Event Bindings
    // ================================
    bindEvents() {
        // Typing events
        this.elements.charInput.addEventListener('input', () => this.handleCharInput());
        this.elements.wordInput.addEventListener('input', () => this.handleWordInput());
        this.elements.wordInput.addEventListener('keydown', (e) => this.handleWordKeydown(e));

        // Click to focus
        this.elements.typingText.parentElement.addEventListener('click', () => this.focusInput());
        document.addEventListener('keydown', (e) => {
            if (!this.state.isFinished && !this.isModalOpen()) {
                this.focusInput();
            }
            // Quick restart with Tab + Enter
            if (e.key === 'Tab') {
                e.preventDefault();
                this.elements.retryBtn.focus();
            }
        });

        // Control buttons
        this.elements.retryBtn.addEventListener('click', () => this.resetGame());
        this.elements.newTextBtn.addEventListener('click', () => this.newText());

        // Settings toggle
        this.elements.settingsToggle.addEventListener('click', () => this.toggleSettings());

        // Leaderboard toggle
        this.elements.leaderboardToggle.addEventListener('click', () => this.toggleLeaderboard());
        this.elements.clearLeaderboard.addEventListener('click', () => this.clearLeaderboard());

        // Theme toggle
        this.elements.themeToggle.addEventListener('click', () => this.toggleTheme());

        // Timer options
        document.querySelectorAll('[data-time]').forEach(btn => {
            btn.addEventListener('click', (e) => this.setTimer(e.target.dataset.time));
        });

        // Custom time input
        this.elements.customTimeInput.addEventListener('change', (e) => {
            const time = parseInt(e.target.value);
            if (time >= 10 && time <= 300) {
                this.state.maxTime = time;
                this.state.timeLeft = time;
                this.elements.timer.textContent = time + 's';
                this.saveSettings();
            }
        });

        // Difficulty options
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.setDifficulty(e.target.dataset.difficulty));
        });

        // Sound options
        document.querySelectorAll('.sound-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.setSound(e.target.dataset.sound));
        });

        // Mode options
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.setMode(e.target.dataset.mode));
        });

        // Leaderboard tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchLeaderboardTab(e.target.dataset.tab));
        });

        // Results modal
        this.elements.saveScoreBtn.addEventListener('click', () => this.saveScore());
        this.elements.restartBtn.addEventListener('click', () => this.closeResultsAndRestart());
        this.elements.newTestBtn.addEventListener('click', () => this.closeResultsAndNewTest());
    }

    // ================================
    // Text Loading
    // ================================
    loadText() {
        const textArray = this.texts[this.state.difficulty];
        const randomIndex = Math.floor(Math.random() * textArray.length);
        this.state.currentText = textArray[randomIndex];
        this.state.words = this.state.currentText.split(' ');

        this.renderText();
    }

    renderText() {
        this.elements.typingText.innerHTML = '';

        if (this.state.typingMode === 'character') {
            // Character mode - wrap each character in a span
            this.state.currentText.split('').forEach((char, index) => {
                const span = document.createElement('span');
                span.className = 'char';
                span.textContent = char;
                if (index === 0) span.classList.add('active');
                this.elements.typingText.appendChild(span);
            });
        } else {
            // Word mode - wrap each word in a span
            this.state.words.forEach((word, index) => {
                const span = document.createElement('span');
                span.className = 'word';
                span.textContent = word;
                if (index === 0) span.classList.add('active');
                this.elements.typingText.appendChild(span);

                // Add space after word (except last)
                if (index < this.state.words.length - 1) {
                    const space = document.createTextNode(' ');
                    this.elements.typingText.appendChild(space);
                }
            });
        }
    }

    // ================================
    // Typing Handlers
    // ================================
    handleCharInput() {
        const characters = this.elements.typingText.querySelectorAll('.char');
        const typedValue = this.elements.charInput.value;
        const typedChar = typedValue[typedValue.length - 1];

        // Start timer on first keypress
        if (!this.state.isTyping) {
            this.startTimer();
            this.state.isTyping = true;
        }

        // Play sound
        this.playSound();

        if (this.state.charIndex < characters.length && this.state.timeLeft > 0) {
            const currentChar = characters[this.state.charIndex];

            // Handle backspace
            if (typedValue.length < this.state.totalTyped) {
                if (this.state.charIndex > 0) {
                    this.state.charIndex--;
                    this.state.totalTyped--;
                    const prevChar = characters[this.state.charIndex];
                    if (prevChar.classList.contains('incorrect')) {
                        this.state.mistakes--;
                    } else if (prevChar.classList.contains('correct')) {
                        this.state.correctChars--;
                    }
                    prevChar.classList.remove('correct', 'incorrect');
                }
            } else {
                // Check character
                if (currentChar.textContent === typedChar) {
                    currentChar.classList.add('correct');
                    this.state.correctChars++;
                } else {
                    currentChar.classList.add('incorrect');
                    this.state.mistakes++;
                }
                this.state.charIndex++;
                this.state.totalTyped++;
            }

            // Update active cursor
            characters.forEach(char => char.classList.remove('active'));
            if (characters[this.state.charIndex]) {
                characters[this.state.charIndex].classList.add('active');
            }

            // Auto-scroll
            this.scrollToActive();

            // Update stats
            this.updateStats();

            // Check if finished
            if (this.state.charIndex >= characters.length) {
                this.finishGame();
            }
        }
    }

    handleWordInput() {
        const words = this.elements.typingText.querySelectorAll('.word');
        const typedValue = this.elements.wordInput.value.trim();
        const currentWord = this.state.words[this.state.wordIndex];

        // Start timer on first keypress
        if (!this.state.isTyping && typedValue.length > 0) {
            this.startTimer();
            this.state.isTyping = true;
        }

        // Play sound
        this.playSound();

        // Visual feedback while typing
        if (typedValue.length > 0) {
            if (currentWord.startsWith(typedValue)) {
                this.elements.wordInput.classList.remove('incorrect');
                this.elements.wordInput.classList.add('correct');
            } else {
                this.elements.wordInput.classList.remove('correct');
                this.elements.wordInput.classList.add('incorrect');
            }
        } else {
            this.elements.wordInput.classList.remove('correct', 'incorrect');
        }
    }

    handleWordKeydown(e) {
        if (e.key === ' ' || e.key === 'Enter') {
            e.preventDefault();
            this.submitWord();
        }
    }

    submitWord() {
        const words = this.elements.typingText.querySelectorAll('.word');
        const typedValue = this.elements.wordInput.value.trim();
        const currentWord = this.state.words[this.state.wordIndex];

        if (typedValue === '') return;

        const wordElement = words[this.state.wordIndex];

        // Check if word is correct
        if (typedValue === currentWord) {
            wordElement.classList.add('correct');
            this.state.correctChars += currentWord.length + 1; // +1 for space
        } else {
            wordElement.classList.add('incorrect');
            // Count mistakes for each wrong character
            const minLen = Math.min(typedValue.length, currentWord.length);
            for (let i = 0; i < Math.max(typedValue.length, currentWord.length); i++) {
                if (i >= typedValue.length || i >= currentWord.length || typedValue[i] !== currentWord[i]) {
                    this.state.mistakes++;
                }
            }
        }

        this.state.totalTyped += currentWord.length + 1;
        this.state.wordIndex++;

        // Clear input
        this.elements.wordInput.value = '';
        this.elements.wordInput.classList.remove('correct', 'incorrect');

        // Update active word
        words.forEach(word => word.classList.remove('active'));
        if (words[this.state.wordIndex]) {
            words[this.state.wordIndex].classList.add('active');
        }

        // Scroll to active
        this.scrollToActive();

        // Update stats
        this.updateStats();

        // Check if finished
        if (this.state.wordIndex >= words.length) {
            this.finishGame();
        }
    }

    scrollToActive() {
        const active = this.elements.typingText.querySelector('.active');
        if (active) {
            const container = this.elements.typingText.parentElement;
            const activeRect = active.getBoundingClientRect();
            const containerRect = container.getBoundingClientRect();

            if (activeRect.top > containerRect.bottom - 50) {
                container.scrollTop += activeRect.height * 2;
            }
        }
    }

    // ================================
    // Timer Functions
    // ================================
    startTimer() {
        this.state.timer = setInterval(() => {
            if (this.state.timeLeft > 0) {
                this.state.timeLeft--;
                this.elements.timer.textContent = this.state.timeLeft + 's';

                // Update progress bar
                const progress = (this.state.timeLeft / this.state.maxTime) * 100;
                this.elements.timerBar.style.width = progress + '%';

                // Update stats
                this.updateStats();
            } else {
                this.finishGame();
            }
        }, 1000);
    }

    // ================================
    // Stats Calculation
    // ================================
    updateStats() {
        const timeElapsed = this.state.maxTime - this.state.timeLeft;
        const minutes = timeElapsed / 60;

        // WPM calculation (correct characters / 5 / minutes)
        let wpm = 0;
        let rawWpm = 0;

        if (minutes > 0) {
            wpm = Math.round((this.state.correctChars / 5) / minutes);
            rawWpm = Math.round((this.state.totalTyped / 5) / minutes);
        }

        wpm = wpm < 0 || isNaN(wpm) || !isFinite(wpm) ? 0 : wpm;
        rawWpm = rawWpm < 0 || isNaN(rawWpm) || !isFinite(rawWpm) ? 0 : rawWpm;

        // Accuracy calculation
        let accuracy = 100;
        if (this.state.totalTyped > 0) {
            accuracy = Math.round(((this.state.totalTyped - this.state.mistakes) / this.state.totalTyped) * 100);
            accuracy = Math.max(0, Math.min(100, accuracy));
        }

        // Update display
        this.elements.wpm.textContent = wpm;
        this.elements.rawWpm.textContent = rawWpm;
        this.elements.accuracy.textContent = accuracy + '%';
        this.elements.chars.textContent = `${this.state.correctChars}/${this.state.totalTyped}`;
    }

    // ================================
    // Sound System
    // ================================
    playSound() {
        if (this.state.soundType === 'none') return;

        // Initialize audio context on first use
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }

        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();

        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        // Different sound profiles
        const sounds = {
            click: { freq: 800, type: 'sine', duration: 0.05, gain: 0.1 },
            mechanical: { freq: 400, type: 'square', duration: 0.08, gain: 0.08 },
            typewriter: { freq: 300, type: 'sawtooth', duration: 0.1, gain: 0.06 },
            soft: { freq: 600, type: 'triangle', duration: 0.03, gain: 0.05 }
        };

        const sound = sounds[this.state.soundType] || sounds.click;

        oscillator.type = sound.type;
        oscillator.frequency.setValueAtTime(sound.freq + Math.random() * 100, this.audioContext.currentTime);

        gainNode.gain.setValueAtTime(sound.gain, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + sound.duration);

        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + sound.duration);
    }

    // ================================
    // Game Control
    // ================================
    resetGame() {
        clearInterval(this.state.timer);

        this.state.timeLeft = this.state.maxTime;
        this.state.charIndex = 0;
        this.state.wordIndex = 0;
        this.state.mistakes = 0;
        this.state.correctChars = 0;
        this.state.totalTyped = 0;
        this.state.isTyping = false;
        this.state.isFinished = false;

        this.elements.charInput.value = '';
        this.elements.wordInput.value = '';
        this.elements.timer.textContent = this.state.maxTime + 's';
        this.elements.timerBar.style.width = '100%';
        this.elements.wpm.textContent = '0';
        this.elements.rawWpm.textContent = '0';
        this.elements.accuracy.textContent = '100%';
        this.elements.chars.textContent = '0/0';

        this.renderText();
        this.focusInput();
    }

    newText() {
        this.loadText();
        this.resetGame();
    }

    finishGame() {
        clearInterval(this.state.timer);
        this.state.isFinished = true;
        this.showResults();
    }

    showResults() {
        const timeElapsed = this.state.maxTime - this.state.timeLeft;
        const minutes = timeElapsed / 60 || 1 / 60;

        const wpm = Math.round((this.state.correctChars / 5) / minutes);
        const rawWpm = Math.round((this.state.totalTyped / 5) / minutes);
        const accuracy = this.state.totalTyped > 0
            ? Math.round(((this.state.totalTyped - this.state.mistakes) / this.state.totalTyped) * 100)
            : 100;

        // Update results modal
        document.getElementById('final-wpm').textContent = wpm;
        document.getElementById('final-accuracy').textContent = accuracy + '%';
        document.getElementById('final-raw').textContent = rawWpm;
        document.getElementById('final-chars').textContent = this.state.totalTyped;
        document.getElementById('final-errors').textContent = this.state.mistakes;
        document.getElementById('final-time').textContent = timeElapsed + 's';

        // Result message
        const messageEl = document.getElementById('result-message');
        let message = '';
        let messageClass = '';

        if (wpm >= 80) {
            message = '🎉 Excellent! You\'re a typing master!';
            messageClass = 'excellent';
        } else if (wpm >= 60) {
            message = '👍 Great job! Above average speed!';
            messageClass = 'great';
        } else if (wpm >= 40) {
            message = '✨ Good work! Keep practicing!';
            messageClass = 'good';
        } else {
            message = '💪 Keep practicing to improve!';
            messageClass = 'keep-practicing';
        }

        messageEl.textContent = message;
        messageEl.className = 'result-message ' + messageClass;

        // Enable save button
        this.elements.saveScoreBtn.disabled = false;

        // Show modal
        this.elements.resultsModal.classList.remove('hidden');
    }

    closeResultsAndRestart() {
        this.elements.resultsModal.classList.add('hidden');
        this.resetGame();
    }

    closeResultsAndNewTest() {
        this.elements.resultsModal.classList.add('hidden');
        this.newText();
    }

    // ================================
    // Leaderboard
    // ================================
    loadLeaderboard(timeFilter = '30') {
        const scores = JSON.parse(localStorage.getItem('typeMasterScores') || '[]');
        const filteredScores = scores
            .filter(s => s.time === parseInt(timeFilter))
            .sort((a, b) => b.wpm - a.wpm)
            .slice(0, 10);

        this.elements.leaderboardList.innerHTML = '';

        if (filteredScores.length === 0) {
            this.elements.leaderboardList.innerHTML = `
                <div class="empty-leaderboard">
                    <i class="fas fa-trophy"></i>
                    <p>No scores yet!</p>
                    <p>Complete a test to be the first.</p>
                </div>
            `;
            return;
        }

        filteredScores.forEach((score, index) => {
            const rankClass = index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : 'default';
            const itemClass = index === 0 ? 'gold' : index === 1 ? 'silver' : index === 2 ? 'bronze' : '';

            const item = document.createElement('div');
            item.className = `leaderboard-item ${itemClass}`;
            item.innerHTML = `
                <div class="rank ${rankClass}">${index + 1}</div>
                <div class="player-info">
                    <div class="player-name">${this.escapeHtml(score.name)}</div>
                    <div class="player-date">${new Date(score.date).toLocaleDateString()}</div>
                </div>
                <div class="player-stats">
                    <div class="player-wpm">${score.wpm} WPM</div>
                    <div class="player-accuracy">${score.accuracy}% accuracy</div>
                </div>
            `;
            this.elements.leaderboardList.appendChild(item);
        });
    }

    saveScore() {
        const name = this.elements.playerName.value.trim() || 'Anonymous';
        const timeElapsed = this.state.maxTime - this.state.timeLeft;
        const minutes = timeElapsed / 60 || 1 / 60;

        const wpm = Math.round((this.state.correctChars / 5) / minutes);
        const accuracy = this.state.totalTyped > 0
            ? Math.round(((this.state.totalTyped - this.state.mistakes) / this.state.totalTyped) * 100)
            : 100;

        const scores = JSON.parse(localStorage.getItem('typeMasterScores') || '[]');
        scores.push({
            name: name,
            wpm: wpm,
            accuracy: accuracy,
            time: this.state.maxTime,
            difficulty: this.state.difficulty,
            date: new Date().toISOString()
        });

        localStorage.setItem('typeMasterScores', JSON.stringify(scores));

        this.elements.saveScoreBtn.disabled = true;
        this.elements.saveScoreBtn.innerHTML = '<i class="fas fa-check"></i> Saved!';

        this.loadLeaderboard(this.state.maxTime.toString());
    }

    clearLeaderboard() {
        if (confirm('Are you sure you want to clear all scores?')) {
            localStorage.removeItem('typeMasterScores');
            this.loadLeaderboard();
        }
    }

    switchLeaderboardTab(time) {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === time);
        });
        this.loadLeaderboard(time);
    }

    // ================================
    // Settings
    // ================================
    toggleSettings() {
        this.elements.settingsPanel.classList.toggle('hidden');
        if (!this.elements.leaderboardPanel.classList.contains('hidden')) {
            this.elements.leaderboardPanel.classList.add('hidden');
        }
    }

    toggleLeaderboard() {
        this.elements.leaderboardPanel.classList.toggle('hidden');
        if (!this.elements.settingsPanel.classList.contains('hidden')) {
            this.elements.settingsPanel.classList.add('hidden');
        }
        if (!this.elements.leaderboardPanel.classList.contains('hidden')) {
            this.loadLeaderboard();
        }
    }

    toggleTheme() {
        this.state.theme = this.state.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', this.state.theme);
        this.updateThemeIcon();
        this.saveSettings();
    }

    updateThemeIcon() {
        this.elements.themeIcon.className = this.state.theme === 'dark' ? 'fas fa-moon' : 'fas fa-sun';
    }

    setTimer(time) {
        document.querySelectorAll('[data-time]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.time === time);
        });

        if (time === 'custom') {
            this.elements.customTimeInput.classList.remove('hidden');
            return;
        }

        this.elements.customTimeInput.classList.add('hidden');
        this.state.maxTime = parseInt(time);
        this.state.timeLeft = this.state.maxTime;
        this.elements.timer.textContent = this.state.maxTime + 's';
        this.elements.timerBar.style.width = '100%';
        this.saveSettings();
        this.resetGame();
    }

    setDifficulty(difficulty) {
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.difficulty === difficulty);
        });

        this.state.difficulty = difficulty;
        this.elements.difficultyTag.textContent = difficulty.charAt(0).toUpperCase() + difficulty.slice(1);
        this.elements.difficultyTag.className = 'difficulty-tag ' + difficulty;
        this.saveSettings();
        this.newText();
    }

    setSound(sound) {
        document.querySelectorAll('.sound-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.sound === sound);
        });

        this.state.soundType = sound;
        this.saveSettings();

        // Play test sound
        if (sound !== 'none') {
            this.playSound();
        }
    }

    setMode(mode) {
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });

        this.state.typingMode = mode;
        this.elements.modeTag.textContent = mode === 'character' ? 'Character Mode' : 'Word-by-Word Mode';

        // Toggle input visibility
        if (mode === 'word') {
            this.elements.wordInputContainer.classList.remove('hidden');
        } else {
            this.elements.wordInputContainer.classList.add('hidden');
        }

        this.saveSettings();
        this.newText();
    }

    // ================================
    // Utility Functions
    // ================================
    focusInput() {
        if (this.state.typingMode === 'character') {
            this.elements.charInput.focus();
        } else {
            this.elements.wordInput.focus();
        }
    }

    isModalOpen() {
        return !this.elements.resultsModal.classList.contains('hidden');
    }

    updateUI() {
        // Update difficulty tag
        this.elements.difficultyTag.textContent = this.state.difficulty.charAt(0).toUpperCase() + this.state.difficulty.slice(1);
        this.elements.difficultyTag.className = 'difficulty-tag ' + this.state.difficulty;

        // Update mode tag
        this.elements.modeTag.textContent = this.state.typingMode === 'character' ? 'Character Mode' : 'Word-by-Word Mode';

        // Update timer display
        this.elements.timer.textContent = this.state.maxTime + 's';

        // Toggle word input visibility
        if (this.state.typingMode === 'word') {
            this.elements.wordInputContainer.classList.remove('hidden');
        }

        // Update active buttons
        document.querySelectorAll('[data-time]').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.time === this.state.maxTime.toString());
        });
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.difficulty === this.state.difficulty);
        });
        document.querySelectorAll('.sound-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.sound === this.state.soundType);
        });
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === this.state.typingMode);
        });
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    window.typeMaster = new TypeMaster();
});