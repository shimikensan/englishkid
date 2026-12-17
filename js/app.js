/* ==========================================================================
   SUNNY ENGLISH 3D - Điều Khiển Trò Chơi & Giao Diện Học Tập Cho Bé
   ========================================================================== */

(function () {
  const STORAGE_KEY = 'sunny_english_3d_progress_v1';

  const state = {
    mode: 'explore', // 'explore' | 'quiz' | 'spell'
    topicIdx: 0,
    wordIdx: 0,
    stars: 0,
    unlocked: {},
    // Quiz state
    quizTarget: null,
    quizChoices: [],
    quizLocked: false,
    // Spell state
    spellTarget: null,
    spellLetters: [], // [{ char, id, used }]
    spellFilled: [],  // [{ char, poolIdx }]
    spellShowHint: false
  };

  // Load saved progress
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    if (typeof saved.stars === 'number') state.stars = saved.stars;
    if (saved.unlocked && typeof saved.unlocked === 'object') state.unlocked = saved.unlocked;
  } catch (e) {}

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        stars: state.stars,
        unlocked: state.unlocked
      }));
    } catch (e) {}
  }

  // DOM References
  const el = {
    canvasContainer: document.getElementById('canvas-container'),
    starCount: document.getElementById('star-count'),
    muteBtn: document.getElementById('mute-btn'),
    topicStrip: document.getElementById('topic-strip'),
    promptText: document.getElementById('prompt-text'),
    modeBtns: document.querySelectorAll('.mode-btn'),

    // Panels
    explorePanel: document.getElementById('explore-panel'),
    quizPanel: document.getElementById('quiz-panel'),
    spellPanel: document.getElementById('spell-panel'),

    // Explore controls
    prevWordBtn: document.getElementById('prev-word-btn'),
    nextWordBtn: document.getElementById('next-word-btn'),
    wordEmoji: document.getElementById('word-emoji'),
    wordEnglish: document.getElementById('word-english'),
    wordPhonetic: document.getElementById('word-phonetic'),
    wordVietnamese: document.getElementById('word-vietnamese'),
    wordExample: document.getElementById('word-example'),
    wordDots: document.getElementById('word-dots'),
    speakNormalBtn: document.getElementById('speak-normal-btn'),
    speakSlowBtn: document.getElementById('speak-slow-btn'),
    funJumpBtn: document.getElementById('fun-jump-btn'),

    // Quiz controls
    quizReplayBtn: document.getElementById('quiz-replay-btn'),
    quizTargetWord: document.getElementById('quiz-target-word'),
    quizChoicesRow: document.getElementById('quiz-choices-row'),

    // Spell controls
    spellMeaning: document.getElementById('spell-meaning'),
    spellSpeakBtn: document.getElementById('spell-speak-btn'),
    spellHintBtn: document.getElementById('spell-hint-btn'),
    spellSlots: document.getElementById('spell-slots'),
    letterPool: document.getElementById('letter-pool'),

    // Sticker Modal
    stickerModal: document.getElementById('sticker-modal'),
    closeStickerBtn: document.getElementById('close-sticker-btn'),
    openStickerPill: document.getElementById('star-pill-btn'),
    stickerGrid: document.getElementById('sticker-grid'),
    stickerSummary: document.getElementById('sticker-summary'),

    // Praise Toast
    praiseToast: document.getElementById('praise-toast')
  };

  // Initialize 3D World
  const world = new window.SunnyWorld3D(el.canvasContainer, {
    onModelTap: () => {
      const current = getCurrentWord();
      window.sunnyAudio.playBoing();
      window.sunnyAudio.speak(current.soundText || current.word);
      world.triggerHeroBounce(false);
    },
    onQuizPick: (pickedWordId) => {
      handleQuizAnswer(pickedWordId);
    }
  });

  /* ========================================================================
     HELPERS
     ======================================================================== */
  function getCurrentTopic() {
    return window.SUNNY_TOPICS[state.topicIdx];
  }

  function getCurrentWord() {
    return getCurrentTopic().words[state.wordIdx];
  }

  function getAllWords() {
    return window.SUNNY_TOPICS.reduce((acc, t) => acc.concat(t.words), []);
  }

  function addStars(amount) {
    state.stars += amount;
    el.starCount.textContent = state.stars;
    saveProgress();

    gsap.fromTo('#star-pill-btn',
      { scale: 1.32 },
      { scale: 1, duration: 0.5, ease: 'elastic.out(1.2, 0.4)' }
    );
  }

  function unlockWord(wordId) {
    if (!state.unlocked[wordId]) {
      state.unlocked[wordId] = true;
      saveProgress();
    }
  }

  function showPraise(starsEarned = 1) {
    const msg = window.PRAISE_MESSAGES[Math.floor(Math.random() * window.PRAISE_MESSAGES.length)];
    el.praiseToast.textContent = `${msg.en} ${msg.vi} +${starsEarned}⭐`;
    gsap.killTweensOf(el.praiseToast);
    gsap.fromTo(el.praiseToast,
      { scale: 0, y: 20, opacity: 1 },
      {
        scale: 1,
        y: 0,
        duration: 0.45,
        ease: 'back.out(1.8)',
        onComplete: () => {
          gsap.to(el.praiseToast, {
            scale: 0,
            opacity: 0,
            delay: 0.9,
            duration: 0.3,
            ease: 'back.in(1.5)'
          });
        }
      }
    );
  }

  /* ========================================================================
     TOPICS STRIP
     ======================================================================== */
  function renderTopics() {
    el.topicStrip.innerHTML = '';
    window.SUNNY_TOPICS.forEach((topic, idx) => {
      const btn = document.createElement('button');
      btn.className = 'topic-chip' + (idx === state.topicIdx ? ' active' : '');
      if (idx === state.topicIdx) {
        btn.style.background = topic.color;
      }
      btn.innerHTML = `<span>${topic.icon}</span><span>${topic.name}</span>`;
      btn.addEventListener('click', () => {
        window.sunnyAudio.playPop(640);
        state.topicIdx = idx;
        state.wordIdx = 0;
        world.setIslandColor(topic.islandColor);
        renderTopics();
        refreshCurrentMode(true);
      });
      el.topicStrip.appendChild(btn);
    });
  }

  /* ========================================================================
     MODE 1: KHÁM PHÁ 3D (EXPLORE)
     ======================================================================== */
  function renderExplore(autoSpeak = false) {
    const topic = getCurrentTopic();
    const item = getCurrentWord();
    unlockWord(item.id);

    el.promptText.innerHTML = `👆 Chạm hoặc xoay đồ chơi 3D để nghe phát âm nhé! <span class="touch-hint">Xoay 360°</span>`;

    el.wordEmoji.textContent = item.emoji;
    el.wordEnglish.textContent = item.word;
    el.wordPhonetic.textContent = item.phonetic;
    el.wordVietnamese.textContent = item.vi;
    el.wordExample.textContent = `"${item.example}"`;

    // Animate word title cleanly with GSAP
    gsap.fromTo(el.wordEnglish,
      { scale: 0.75, opacity: 0.4 },
      { scale: 1, opacity: 1, duration: 0.38, ease: 'back.out(2)' }
    );

    // Render progress dots
    el.wordDots.innerHTML = '';
    topic.words.forEach((w, idx) => {
      const dot = document.createElement('div');
      dot.className = 'word-dot' +
        (idx === state.wordIdx ? ' active' : '') +
        (state.unlocked[w.id] && idx !== state.wordIdx ? ' learned' : '');
      dot.addEventListener('click', () => {
        window.sunnyAudio.playPop(580);
        state.wordIdx = idx;
        renderExplore(true);
      });
      el.wordDots.appendChild(dot);
    });

    world.setIslandColor(topic.islandColor);
    world.showSingleWord(item.id);

    if (autoSpeak) {
      window.sunnyAudio.speak(item.word);
    }
  }

  /* ========================================================================
     MODE 2: NGHE & CHẠM 3D (3D LISTEN & POP QUIZ)
     ======================================================================== */
  function startNewQuizRound() {
    state.quizLocked = false;
    const topic = getCurrentTopic();
    const allWords = getAllWords();

    // Pick target primarily from selected topic so kids reinforce what they just explored
    const target = topic.words[Math.floor(Math.random() * topic.words.length)];
    const distractors = allWords
      .filter(w => w.id !== target.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 2);

    const choices = [target, ...distractors].sort(() => Math.random() - 0.5);
    state.quizTarget = target;
    state.quizChoices = choices;

    el.promptText.innerHTML = `🎧 Bé hãy nghe và <b>chạm vào mô hình 3D</b> đúng nhé!`;
    el.quizTargetWord.textContent = target.word;

    // Render bottom accessible choice cards
    el.quizChoicesRow.innerHTML = '';
    choices.forEach(choice => {
      const btn = document.createElement('button');
      btn.className = 'quiz-choice-btn';
      btn.dataset.id = choice.id;
      btn.innerHTML = `
        <span class="choice-emoji">${choice.emoji}</span>
        <span>${choice.word}</span>
        <span class="choice-vi">${choice.vi}</span>
      `;
      btn.addEventListener('click', () => handleQuizAnswer(choice.id));
      el.quizChoicesRow.appendChild(btn);
    });

    world.showQuizChoices(choices);
    setTimeout(() => {
      window.sunnyAudio.speak(`Find the ${target.word.toLowerCase()}!`);
    }, 220);
  }

  function handleQuizAnswer(pickedId) {
    if (state.quizLocked || state.mode !== 'quiz') return;
    const isCorrect = pickedId === state.quizTarget.id;
    const btn = el.quizChoicesRow.querySelector(`[data-id="${pickedId}"]`);

    world.animateQuizResult(pickedId, isCorrect);

    if (isCorrect) {
      state.quizLocked = true;
      if (btn) btn.classList.add('correct');
      unlockWord(state.quizTarget.id);
      window.sunnyAudio.playWin();
      addStars(1);
      showPraise(1);
      setTimeout(() => {
        window.sunnyAudio.speak(`Yes! ${state.quizTarget.word}!`);
      }, 260);
      setTimeout(() => {
        if (state.mode === 'quiz') startNewQuizRound();
      }, 1750);
    } else {
      if (btn) {
        btn.classList.add('wrong');
        gsap.fromTo(btn, { x: -7 }, { x: 0, duration: 0.4, ease: 'elastic.out(2, 0.2)' });
      }
      window.sunnyAudio.playOops();
      window.sunnyAudio.speak(`Try again! Find the ${state.quizTarget.word.toLowerCase()}!`);
    }
  }

  /* ========================================================================
     MODE 3: GHÉP CHỮ THẦN KỲ (MAGIC SPELLING BLOCKS)
     ======================================================================== */
  function startNewSpellRound(useCurrentWord = false) {
    const topic = getCurrentTopic();
    const target = useCurrentWord
      ? getCurrentWord()
      : topic.words[state.wordIdx % topic.words.length];

    state.spellTarget = target;
    state.spellFilled = [];
    state.spellShowHint = false;

    const chars = target.word.split('');
    // Shuffle letters (ensure shuffled order differs if length > 1)
    const indexed = chars.map((char, idx) => ({ char, idx, used: false }));
    for (let i = indexed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
    }
    state.spellLetters = indexed;

    el.promptText.innerHTML = `🔤 Chạm các chữ cái để ghép thành tên đồ chơi 3D nhé!`;
    el.spellMeaning.textContent = `${target.emoji} ${target.vi}`;

    world.setIslandColor(topic.islandColor);
    world.showSingleWord(target.id);
    renderSpellBoard();

    setTimeout(() => {
      window.sunnyAudio.speak(target.word);
    }, 200);
  }

  function renderSpellBoard() {
    const targetChars = state.spellTarget.word.split('');

    // Render slots
    el.spellSlots.innerHTML = '';
    targetChars.forEach((expectedChar, slotIdx) => {
      const slot = document.createElement('div');
      const filledItem = state.spellFilled[slotIdx];
      if (filledItem) {
        slot.className = 'spell-slot filled';
        slot.textContent = filledItem.char;
        slot.title = 'Chạm để bỏ chữ này ra';
        slot.addEventListener('click', () => {
          // Allow undoing from the last filled letter or clicked slot
          window.sunnyAudio.playPop(420);
          state.spellLetters[filledItem.poolIdx].used = false;
          state.spellFilled.splice(slotIdx, 1);
          renderSpellBoard();
        });
      } else {
        slot.className = 'spell-slot' + (state.spellShowHint ? ' hint-ghost' : '');
        slot.textContent = state.spellShowHint ? expectedChar : '';
      }
      el.spellSlots.appendChild(slot);
    });

    // Render letter pool
    el.letterPool.innerHTML = '';
    state.spellLetters.forEach((tile, poolIdx) => {
      const btn = document.createElement('button');
      btn.className = 'letter-tile' + (tile.used ? ' used' : '');
      btn.textContent = tile.char;
      btn.addEventListener('click', () => pickSpellLetter(poolIdx));
      el.letterPool.appendChild(btn);
    });
  }

  function pickSpellLetter(poolIdx) {
    const tile = state.spellLetters[poolIdx];
    if (!tile || tile.used) return;

    const nextSlotIdx = state.spellFilled.length;
    const expectedChar = state.spellTarget.word[nextSlotIdx];

    // Kid-friendly guided spelling: gently wiggle if wrong letter so young kids learn without getting stuck!
    if (tile.char !== expectedChar) {
      window.sunnyAudio.playOops();
      const tileBtns = el.letterPool.querySelectorAll('.letter-tile');
      if (tileBtns[poolIdx]) {
        gsap.fromTo(tileBtns[poolIdx], { x: -8 }, { x: 0, duration: 0.4, ease: 'elastic.out(2, 0.25)' });
      }
      return;
    }

    tile.used = true;
    state.spellFilled.push({ char: tile.char, poolIdx });
    window.sunnyAudio.speakLetter(tile.char);
    renderSpellBoard();

    const slotEls = el.spellSlots.querySelectorAll('.spell-slot');
    if (slotEls[nextSlotIdx]) {
      gsap.fromTo(slotEls[nextSlotIdx],
        { scale: 1.35 },
        { scale: 1, duration: 0.35, ease: 'back.out(2)' }
      );
    }

    // Check word completion!
    if (state.spellFilled.length === state.spellTarget.word.length) {
      unlockWord(state.spellTarget.id);
      setTimeout(() => {
        window.sunnyAudio.playWin();
        world.triggerHeroBounce(true);
        addStars(2);
        showPraise(2);
        window.sunnyAudio.speak(`${state.spellTarget.word}! Awesome!`);
      }, 340);

      setTimeout(() => {
        if (state.mode === 'spell') {
          state.wordIdx = (state.wordIdx + 1) % getCurrentTopic().words.length;
          startNewSpellRound(true);
        }
      }, 2100);
    }
  }

  /* ========================================================================
     MODE 4: SỔ STICKER BÉ NGOAN (STICKER BOOK MODAL)
     ======================================================================== */
  function openStickerBook() {
    window.sunnyAudio.playPop(700);
    const allWords = getAllWords();
    const unlockedCount = allWords.filter(w => state.unlocked[w.id]).length;
    el.stickerSummary.textContent = `Đã sưu tầm: ${unlockedCount}/${allWords.length} huy hiệu • ${state.stars} ⭐`;

    el.stickerGrid.innerHTML = '';
    allWords.forEach(item => {
      const isUnlocked = !!state.unlocked[item.id];
      const card = document.createElement('div');
      card.className = 'sticker-item ' + (isUnlocked ? 'unlocked' : 'locked');
      card.innerHTML = `
        <div class="sticker-emoji">${isUnlocked ? item.emoji : '🔒'}</div>
        <div class="sticker-en">${item.word}</div>
        <div class="sticker-vi">${item.vi}</div>
      `;
      card.addEventListener('click', () => {
        // Jump straight to this word in 3D Explore!
        window.SUNNY_TOPICS.forEach((t, tIdx) => {
          const wIdx = t.words.findIndex(w => w.id === item.id);
          if (wIdx !== -1) {
            state.topicIdx = tIdx;
            state.wordIdx = wIdx;
          }
        });
        closeStickerBook();
        renderTopics();
        setMode('explore', true);
      });
      el.stickerGrid.appendChild(card);
    });

    el.stickerModal.classList.add('open');
  }

  function closeStickerBook() {
    window.sunnyAudio.playPop(480);
    el.stickerModal.classList.remove('open');
  }

  /* ========================================================================
     MODE SWITCHING & EVENT LISTENERS
     ======================================================================== */
  function setMode(newMode, autoSpeak = true) {
    if (newMode === 'stickers') {
      openStickerBook();
      return;
    }

    state.mode = newMode;
    el.modeBtns.forEach(b => {
      b.classList.toggle('active', b.dataset.mode === newMode);
    });

    el.explorePanel.classList.toggle('hidden', newMode !== 'explore');
    el.quizPanel.classList.toggle('hidden', newMode !== 'quiz');
    el.spellPanel.classList.toggle('hidden', newMode !== 'spell');

    refreshCurrentMode(autoSpeak);
  }

  function refreshCurrentMode(autoSpeak = true) {
    if (state.mode === 'explore') {
      renderExplore(autoSpeak);
    } else if (state.mode === 'quiz') {
      startNewQuizRound();
    } else if (state.mode === 'spell') {
      startNewSpellRound(true);
    }
  }

  // Bind UI controls
  el.modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      window.sunnyAudio.playPop(620);
      setMode(btn.dataset.mode, true);
    });
  });

  el.prevWordBtn.addEventListener('click', () => {
    window.sunnyAudio.playPop(520);
    const len = getCurrentTopic().words.length;
    state.wordIdx = (state.wordIdx - 1 + len) % len;
    renderExplore(true);
  });

  el.nextWordBtn.addEventListener('click', () => {
    window.sunnyAudio.playPop(660);
    const len = getCurrentTopic().words.length;
    state.wordIdx = (state.wordIdx + 1) % len;
    renderExplore(true);
  });

  el.speakNormalBtn.addEventListener('click', () => {
    const item = getCurrentWord();
    window.sunnyAudio.playPop(640);
    world.triggerHeroBounce(false);
    window.sunnyAudio.speak(`${item.word}. ${item.example}`);
  });

  el.speakSlowBtn.addEventListener('click', () => {
    const item = getCurrentWord();
    window.sunnyAudio.speakSlow(item.word);
  });

  el.funJumpBtn.addEventListener('click', () => {
    const item = getCurrentWord();
    window.sunnyAudio.playBoing();
    world.triggerHeroBounce(true);
    window.sunnyAudio.speak(item.soundText || item.word);
  });

  el.quizReplayBtn.addEventListener('click', () => {
    if (state.quizTarget) {
      window.sunnyAudio.playPop(600);
      window.sunnyAudio.speak(`Find the ${state.quizTarget.word.toLowerCase()}!`);
    }
  });

  el.spellSpeakBtn.addEventListener('click', () => {
    if (state.spellTarget) {
      window.sunnyAudio.speak(state.spellTarget.word);
      world.triggerHeroBounce(false);
    }
  });

  el.spellHintBtn.addEventListener('click', () => {
    window.sunnyAudio.playPop(720);
    state.spellShowHint = !state.spellShowHint;
    renderSpellBoard();
  });

  el.muteBtn.addEventListener('click', () => {
    const isMuted = window.sunnyAudio.toggleMute();
    el.muteBtn.textContent = isMuted ? '🔇' : '🔊';
  });

  el.openStickerPill.addEventListener('click', openStickerBook);
  el.closeStickerBtn.addEventListener('click', closeStickerBook);
  el.stickerModal.addEventListener('click', e => {
    if (e.target === el.stickerModal) closeStickerBook();
  });

  // Laptop Keyboard shortcuts (Arrow Left/Right in Explore, A-Z in Spell)
  window.addEventListener('keydown', e => {
    if (el.stickerModal.classList.contains('open')) {
      if (e.key === 'Escape') closeStickerBook();
      return;
    }
    if (state.mode === 'explore') {
      if (e.key === 'ArrowRight') el.nextWordBtn.click();
      else if (e.key === 'ArrowLeft') el.prevWordBtn.click();
      else if (e.key === ' ') {
        e.preventDefault();
        el.speakNormalBtn.click();
      }
    } else if (state.mode === 'spell') {
      const key = e.key.toUpperCase();
      if (/^[A-Z]$/.test(key)) {
        const nextExpected = state.spellTarget && state.spellTarget.word[state.spellFilled.length];
        // Prefer matching unused tile
        let idx = state.spellLetters.findIndex(t => !t.used && t.char === key && key === nextExpected);
        if (idx === -1) idx = state.spellLetters.findIndex(t => !t.used && t.char === key);
        if (idx !== -1) pickSpellLetter(idx);
      }
    }
  });

  // Initial render
  el.starCount.textContent = state.stars;
  renderTopics();
  renderExplore(false);
})();
