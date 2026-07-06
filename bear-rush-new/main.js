    import { applyLanguageVisibility } from '/assets/js/lang.js';
    import { CHARACTERS as CHAR_DATABASE } from '/chars/database.js';

    const RUSH_CHARACTER_ENTRIES = [
      { id: 'beary', charsId: 'beary', folder: 'img/beary' },
      { id: 'little-bear', charsId: 'little-bear', folder: 'img/little-bear'},
      { id: 'drb', charsId: 'dr-chubie', folder: 'img/drb' },
      { id: 'goddess', folder: 'img/goddess', nameEng: 'Goddess of Beauty', nameChn: '美少女神' },
      { id: 'angel', folder: 'img/angel', nameEng: 'Mechnical Angel', nameChn: '机械天使' },
      { id: 'dark', folder: 'img/dark', nameEng: 'Dark Fairy', nameChn: '暗黑仙子' },
    ];

    const SKILL_CHARGE_INTERVAL = 500;
    const STARTING_SKILL_CHARGES = 1;

    const CHARACTER_PASSIVE_SKILLS = {
      drb: 'shield',
      goddess: 'wing',
      'little-bear': 'helmet',
    };

    const SKILL_ICON_CLASS = {
      shield: 'skill-icon--shield',
      wing: 'skill-icon--wing',
      helmet: 'skill-icon--helmet',
    };

    const CHARACTER_SKILLS = {
      drb: {
        eng: 'Gain a shield every 500 points',
        chn: '每500分获得一面盾牌',
      },
      goddess: {
        eng: 'Gain a wing every 500 points',
        chn: '每500分获得一对翅膀',
      },
      angel: {
        eng: 'Gain points by 1.25× (rounded down)',
        chn: '得分倍率 ×1.25（向下取整）',
      },
      dark: {
        eng: 'Speed slow down slightly',
        chn: '速度略微减慢',
      },
      'little-bear': {
        eng: 'Gain a helmet every 500 points',
        chn: '每500分获得一顶头盔',
      },
    };

    const CHARACTERS = RUSH_CHARACTER_ENTRIES.map((entry) => {
      const meta = entry.charsId ? CHAR_DATABASE.find((c) => c.id === entry.charsId) : null;
      return {
        id: entry.id,
        folder: entry.folder,
        nameEng: entry.nameEng ?? meta?.nameEng ?? entry.id,
        nameChn: entry.nameChn ?? meta?.nameChn ?? entry.id,
        skill: CHARACTER_SKILLS[entry.id] ?? null,
      };
    });
    const canvas = document.getElementById('gameCanvas');
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const scoreElement = document.getElementById('score');
    const hudBestScoreElement = document.getElementById('hudBestScore');
    const hudSkillRow = document.getElementById('hudSkillRow');
    const speedBarFill = document.getElementById('speedBarFill');
    const finalScoreElement = document.getElementById('finalScore');
    const bestScoreElement = document.getElementById('bestScore');
    const bestScoreRow = document.getElementById('bestScoreRow');
    const jumpBtn = document.getElementById('jumpBtn');
    const dodgeBtn = document.getElementById('dodgeBtn');
    const startOverlay = document.getElementById('startOverlay');
    const gameOverOverlay = document.getElementById('gameOverOverlay');
    const rushPage = document.querySelector('.rush-page');
    const gameOverImg = document.getElementById('gameOverImg');
    const charBtn = document.getElementById('charBtn');
    const charBtnThumb = document.getElementById('charBtnThumb');
    const charModal = document.getElementById('charModal');
    const charClose = document.getElementById('charClose');
    const charGrid = document.getElementById('charGrid');
    const helpBtn = document.getElementById('helpBtn');
    const helpModal = document.getElementById('helpModal');
    const helpClose = document.getElementById('helpClose');
    const charUnlockModal = document.getElementById('charUnlockModal');
    const charUnlockClose = document.getElementById('charUnlockClose');
    const charUnlockPreview = document.getElementById('charUnlockPreview');
    const charUnlockNameEng = document.getElementById('charUnlockNameEng');
    const charUnlockNameChn = document.getElementById('charUnlockNameChn');
    const charUnlockSkillEng = document.getElementById('charUnlockSkillEng');
    const charUnlockSkillChn = document.getElementById('charUnlockSkillChn');

    const CHARACTER_KEY = 'bear-rush-new-character';
    const BEST_SCORE_KEY = 'bear-rush-new-best';
    const PROMO_UNLOCKS_KEY = 'bear-rush-new-promo-unlocks';
    const CELEBRATED_UNLOCKS_KEY = 'bear-rush-new-unlock-celebrated';
    const LEGACY_GODDESS_UNLOCK_KEY = 'bear-rush-new-goddess-unlocked';
    const DRB_UNLOCK_SCORE = 1000;
    const LITTLE_BEAR_UNLOCK_SCORE = 500;
    const PROMOTION_CODES = {
      '3223de1f5b316f0ebac74074774f7c4a72a959f9abdb17fb1958552899db14df': ['drb'],
      '3347a1cb8df54898da22781229f25ad221c4066c40f3fa42e4db7772b615fcca': ['little-bear'],
      'a34e2f8942e14764da6b734058745650453ba7c659f2f2c44d67c4a7fe9a72d5': ['goddess'],
      'f7c5298ee252f09e3b760c2980f02c81a3094ffc6c51020ab515eeef7cae3a7c': ['angel'],
      '0fafbecb6d1f204086023a7ef712e98ec473b66386dd49945a569f0e4ba8de7c': ['dark'],
    };

    function loadBestScore() {
      const stored = parseInt(localStorage.getItem(BEST_SCORE_KEY) || '0', 10);
      return Number.isFinite(stored) ? stored : 0;
    }

    function saveBestScore(value) {
      localStorage.setItem(BEST_SCORE_KEY, String(value));
    }

    function getPromoUnlocks() {
      try {
        const parsed = JSON.parse(localStorage.getItem(PROMO_UNLOCKS_KEY) || '[]');
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    function addPromoUnlock(charId) {
      const unlocks = getPromoUnlocks();
      if (!unlocks.includes(charId)) {
        unlocks.push(charId);
        localStorage.setItem(PROMO_UNLOCKS_KEY, JSON.stringify(unlocks));
      }
    }

    function migrateLegacyUnlocks() {
      if (localStorage.getItem(LEGACY_GODDESS_UNLOCK_KEY) === 'true') {
        addPromoUnlock('goddess');
        localStorage.removeItem(LEGACY_GODDESS_UNLOCK_KEY);
      }
    }

    migrateLegacyUnlocks();

    async function hashPromotionCode(input) {
      const data = new TextEncoder().encode(input);
      const digest = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    }

    function isPromoUnlocked(id) {
      return getPromoUnlocks().includes(id);
    }

    function isCharacterUnlocked(id) {
      if (id === 'beary') return true;
      if (id === 'little-bear') {
        return loadBestScore() >= LITTLE_BEAR_UNLOCK_SCORE || isPromoUnlocked(id);
      }
      if (id === 'drb') return loadBestScore() >= DRB_UNLOCK_SCORE || isPromoUnlocked(id);
      return isPromoUnlocked(id);
    }

    function getCharacterLockHint(id) {
      if (id === 'little-bear') {
        return {
          eng: `Reach ${LITTLE_BEAR_UNLOCK_SCORE.toLocaleString()} points to unlock`,
          chn: `达到 ${LITTLE_BEAR_UNLOCK_SCORE.toLocaleString()} 分解锁`,
        };
      }
      if (id === 'drb') {
        return {
          eng: `Reach ${DRB_UNLOCK_SCORE.toLocaleString()} points to unlock`,
          chn: `达到 ${DRB_UNLOCK_SCORE.toLocaleString()} 分解锁`,
        };
      }
      if (id === 'goddess' || id === 'angel' || id === 'dark') {
        return {
          eng: 'Unlock by promotion code',
          chn: '使用促销码解锁',
        };
      }
      return null;
    }

    const DARK_SPEED_FACTOR = 0.78;
    const CHARACTER_VISUAL_SCALE = {
      'little-bear': 0.92,
    };

    function characterSpeedFactor() {
      return selectedCharacterId === 'dark' ? DARK_SPEED_FACTOR : 1;
    }

    function characterVisualScale(charId = selectedCharacterId) {
      return CHARACTER_VISUAL_SCALE[charId] ?? 1;
    }

    const OBSTACLE_SCORE_BASE = 10;

    function awardObstacleScore(basePoints = OBSTACLE_SCORE_BASE) {
      const points =
        selectedCharacterId === 'angel' ? Math.floor(basePoints * 1.25) : basePoints;
      score += points;
      calculateGameSpeed();
      syncScoreDisplay();
    }

    function getPassiveSkillType(charId = selectedCharacterId) {
      return CHARACTER_PASSIVE_SKILLS[charId] ?? null;
    }

    function totalSkillCharges(skillType) {
      if (!skillType || getPassiveSkillType() !== skillType) return 0;
      return STARTING_SKILL_CHARGES + Math.floor(score / SKILL_CHARGE_INTERVAL);
    }

    function remainingSkillCharges(skillType) {
      if (!skillType) return 0;
      const used =
        skillType === 'shield'
          ? runSkillState.shieldsUsed
          : skillType === 'wing'
            ? runSkillState.wingsUsed
            : skillType === 'helmet'
              ? runSkillState.helmetsUsed
              : 0;
      return Math.max(0, totalSkillCharges(skillType) - used);
    }

    function consumeSkillCharge(skillType) {
      if (remainingSkillCharges(skillType) <= 0) return false;
      if (skillType === 'shield') runSkillState.shieldsUsed += 1;
      else if (skillType === 'wing') runSkillState.wingsUsed += 1;
      else if (skillType === 'helmet') runSkillState.helmetsUsed += 1;
      else return false;
      updateSkillHud();
      return true;
    }

    function tryUsePassiveSkill(skillType, onSuccess) {
      if (getPassiveSkillType() !== skillType) return false;
      if (!consumeSkillCharge(skillType)) return false;
      onSuccess();
      return true;
    }

    function updateSkillHud() {
      if (!hudSkillRow) return;
      const skillType = getPassiveSkillType();
      if (!skillType) {
        hudSkillRow.classList.add('hidden');
        hudSkillRow.innerHTML = '';
        return;
      }

      const remaining = remainingSkillCharges(skillType);
      hudSkillRow.classList.remove('hidden');
      hudSkillRow.innerHTML = '';

      const visibleCount = Math.min(remaining, 5);
      for (let i = 0; i < visibleCount; i++) {
        const icon = document.createElement('span');
        icon.className = `skill-icon ${SKILL_ICON_CLASS[skillType]}`;
        icon.setAttribute('aria-hidden', 'true');
        hudSkillRow.appendChild(icon);
      }

      if (remaining > 5) {
        const more = document.createElement('span');
        more.className = 'skill-icon-more';
        more.textContent = '...';
        hudSkillRow.appendChild(more);
      }
    }

    function syncScoreDisplay() {
      scoreElement.textContent = score;
      updateSkillHud();
    }

    function getCelebratedUnlocks() {
      try {
        const parsed = JSON.parse(localStorage.getItem(CELEBRATED_UNLOCKS_KEY) || '[]');
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }

    function markUnlockCelebrated(charId) {
      const celebrated = getCelebratedUnlocks();
      if (!celebrated.includes(charId)) {
        celebrated.push(charId);
        localStorage.setItem(CELEBRATED_UNLOCKS_KEY, JSON.stringify(celebrated));
      }
    }

    function showCharacterUnlockModal(charId) {
      const char = CHARACTERS.find((c) => c.id === charId);
      if (!char) return;
      const assets = characterAssets[charId];
      if (charUnlockPreview && assets?.run[0]) {
        drawCharPreview(charUnlockPreview, assets.run[0]);
      }
      if (charUnlockNameEng) charUnlockNameEng.textContent = char.nameEng;
      if (charUnlockNameChn) charUnlockNameChn.textContent = char.nameChn;
      if (charUnlockSkillEng) charUnlockSkillEng.textContent = char.skill?.eng ?? '';
      if (charUnlockSkillChn) charUnlockSkillChn.textContent = char.skill?.chn ?? '';
      charUnlockModal.classList.remove('hidden');
      syncLanguage();
    }

    function maybeCelebrateUnlock(charId) {
      if (!isCharacterUnlocked(charId)) return;
      if (getCelebratedUnlocks().includes(charId)) return;
      markUnlockCelebrated(charId);
      showCharacterUnlockModal(charId);
    }

    function celebratePendingUnlocks() {
      for (const char of CHARACTERS) {
        if (char.id === 'beary') continue;
        if (isCharacterUnlocked(char.id) && !getCelebratedUnlocks().includes(char.id)) {
          maybeCelebrateUnlock(char.id);
          break;
        }
      }
    }

    async function redeemPromotionCode(code) {
      const hash = await hashPromotionCode(code.trim());
      const unlockIds = PROMOTION_CODES[hash];
      if (!unlockIds?.length) {
        return { ok: false };
      }
      const newlyUnlocked = unlockIds.filter((id) => !isCharacterUnlocked(id));
      for (const id of unlockIds) {
        addPromoUnlock(id);
      }
      return { ok: true, unlocked: unlockIds, newlyUnlocked };
    }

    function ensureSelectableCharacter() {
      if (isCharacterUnlocked(selectedCharacterId)) return;
      selectedCharacterId = 'beary';
      localStorage.setItem(CHARACTER_KEY, selectedCharacterId);
    }

    let selectedCharacterId = localStorage.getItem(CHARACTER_KEY) || 'beary';
    if (!CHARACTERS.some((c) => c.id === selectedCharacterId)) {
      selectedCharacterId = CHARACTERS[0].id;
    }
    ensureSelectableCharacter();

    let runSkillState = {
      shieldsUsed: 0,
      wingsUsed: 0,
      helmetsUsed: 0,
    };

    const characterAssets = {};
    let previewAnimFrame = 0;
    let previewAnimId = null;
    let previewCharacterId = null;

    function isModalOpen() {
      return (
        !helpModal.classList.contains('hidden') ||
        !charModal.classList.contains('hidden') ||
        !charUnlockModal.classList.contains('hidden')
      );
    }

    function closeAllModals() {
      helpModal.classList.add('hidden');
      charModal.classList.add('hidden');
      charUnlockModal.classList.add('hidden');
      stopPreviewAnimation();
    }

    function syncNavInsets() {
      const topNav = document.querySelector('.topnav');
      const botNav = document.querySelector('.botnav');
      const top = topNav ? topNav.offsetHeight : 49;
      const bottom = botNav ? botNav.offsetHeight : 37;
      document.documentElement.style.setProperty('--rush-top', `${top}px`);
      document.documentElement.style.setProperty('--rush-bottom', `${bottom}px`);
    }

    syncNavInsets();
    window.addEventListener('resize', syncNavInsets);

    helpBtn.addEventListener('click', () => {
      closeAllModals();
      helpModal.classList.remove('hidden');
      syncLanguage();
    });
    helpClose.addEventListener('click', () => helpModal.classList.add('hidden'));
    helpModal.addEventListener('click', (e) => {
      if (e.target === helpModal) helpModal.classList.add('hidden');
    });

    charBtn.addEventListener('click', () => {
      closeAllModals();
      charModal.classList.remove('hidden');
      syncLanguage();
      updateCharCardLocks();
      updateCharCardSelection();
      if (isCharacterUnlocked(selectedCharacterId)) {
        startPreviewAnimation(selectedCharacterId);
      } else {
        stopPreviewAnimation();
      }
    });
    charClose.addEventListener('click', () => {
      charModal.classList.add('hidden');
      stopPreviewAnimation();
    });
    charModal.addEventListener('click', (e) => {
      if (e.target === charModal) {
        charModal.classList.add('hidden');
        stopPreviewAnimation();
      }
    });

    charUnlockClose.addEventListener('click', () => charUnlockModal.classList.add('hidden'));
    charUnlockModal.addEventListener('click', (e) => {
      if (e.target === charUnlockModal) charUnlockModal.classList.add('hidden');
    });

    document.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (!charUnlockModal.classList.contains('hidden')) {
          charUnlockModal.classList.add('hidden');
        } else if (!charModal.classList.contains('hidden')) {
          charModal.classList.add('hidden');
          stopPreviewAnimation();
        } else if (!helpModal.classList.contains('hidden')) {
          helpModal.classList.add('hidden');
        }
      }
    });

    const SPRITE_PATHS = {
      obstacles: [
        'img/obstacle-crate.png',
        'img/obstacle-barrel.png',
        'img/obstacle-rock.png',
        'img/obstacle-cone.png',
      ],
      gaps: ['img/gap-crack.png', 'img/gap-bridge.png', 'img/gap-hole.png'],
      knives: ['img/knife-classic.png', 'img/knife-cleaver.png', 'img/knife-shuriken.png'],
      clouds: ['img/bg-cloud-a.png', 'img/bg-cloud-b.png', 'img/bg-cloud-c.png'],
      hill: 'img/bg-hill.png',
      treeTall: 'img/bg-tree-tall.png',
      treeShort: 'img/bg-tree-short.png',
      bush: 'img/bg-bush.png',
      groundTile: 'img/bg-ground-tile.png',
    };

    const sprites = {
      run: [],
      jump: null,
      fall: null,
      slide: null,
      over: null,
      obstacles: [],
      gaps: [],
      knives: [],
      bg: {
        clouds: [],
        hill: null,
        treeTall: null,
        treeShort: null,
        bush: null,
        groundTile: null,
      },
    };

    function loadImage(src) {
      return new Promise((resolve) => {
        const img = new Image();
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
      });
    }

    async function loadCharacterSprites(char) {
      const [run1, run2, run3, jump, fall, slide, over] = await Promise.all([
        loadImage(`${char.folder}/run-1.png`),
        loadImage(`${char.folder}/run-2.png`),
        loadImage(`${char.folder}/run-3.png`),
        loadImage(`${char.folder}/jump.png`),
        loadImage(`${char.folder}/fall.png`),
        loadImage(`${char.folder}/slide.png`),
        loadImage(`${char.folder}/over.png`),
      ]);
      characterAssets[char.id] = {
        run: [run1, run2, run3].filter(Boolean),
        jump,
        fall,
        slide,
        over,
      };
    }

    function applyCharacter(id) {
      if (!isCharacterUnlocked(id)) return;
      const assets = characterAssets[id];
      if (!assets) return;
      selectedCharacterId = id;
      localStorage.setItem(CHARACTER_KEY, id);
      sprites.run = assets.run;
      sprites.jump = assets.jump;
      sprites.fall = assets.fall;
      sprites.slide = assets.slide;
      sprites.over = assets.over;
      const char = CHARACTERS.find((c) => c.id === id);
      if (char && assets.run[0]) {
        charBtnThumb.src = `${char.folder}/run-1.png`;
      }
      if (char && assets.over) {
        gameOverImg.src = `${char.folder}/over.png`;
      }
      updateCharCardSelection();
      if (!charModal.classList.contains('hidden')) {
        startPreviewAnimation(id);
      }
      if (!gameRunning || awaitingStart) {
        drawFrame();
      } else {
        calculateGameSpeed();
      }
      updateSkillHud();
    }

    function runFrameIndexForStep(step, count) {
      if (count <= 1) return 0;
      const cycle = (count - 1) * 2;
      const frame = Math.floor(step / 7) % cycle;
      return frame < count ? frame : cycle - frame;
    }

    function drawCharPreview(canvas, img) {
      if (!canvas || !img) return;
      const pctx = canvas.getContext('2d');
      pctx.imageSmoothingEnabled = false;
      pctx.clearRect(0, 0, canvas.width, canvas.height);
      const scale = Math.min(canvas.width / img.width, canvas.height / img.height) * 0.92;
      const w = img.width * scale;
      const h = img.height * scale;
      const x = (canvas.width - w) / 2;
      const y = canvas.height - h - 4;
      pctx.drawImage(img, x, y, w, h);
    }

    function drawStaticCharPreviews() {
      for (const char of CHARACTERS) {
        const canvas = charGrid.querySelector(`[data-preview="${char.id}"]`);
        const assets = characterAssets[char.id];
        if (canvas && assets?.run[0]) {
          drawCharPreview(canvas, assets.run[0]);
        }
      }
    }

    function stopPreviewAnimation() {
      if (previewAnimId) {
        cancelAnimationFrame(previewAnimId);
        previewAnimId = null;
      }
      previewCharacterId = null;
      drawStaticCharPreviews();
    }

    function previewLoop() {
      if (!previewCharacterId) return;
      const assets = characterAssets[previewCharacterId];
      const canvas = charGrid.querySelector(`[data-preview="${previewCharacterId}"]`);
      if (assets?.run.length && canvas) {
        const idx = runFrameIndexForStep(previewAnimFrame, assets.run.length);
        drawCharPreview(canvas, assets.run[idx]);
      }
      previewAnimFrame++;
      previewAnimId = requestAnimationFrame(previewLoop);
    }

    function startPreviewAnimation(charId) {
      previewCharacterId = charId;
      previewAnimFrame = 0;
      if (previewAnimId) cancelAnimationFrame(previewAnimId);
      previewAnimId = requestAnimationFrame(previewLoop);
    }

    function buildCharGrid() {
      charGrid.innerHTML = '';
      for (const char of CHARACTERS) {
        const lockHint = getCharacterLockHint(char.id);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'char-card';
        card.dataset.charId = char.id;
        card.innerHTML = `
          <div class="char-preview-wrap">
            <canvas class="char-preview" data-preview="${char.id}" width="120" height="120"></canvas>
            <div class="char-lock-overlay hidden" data-lock-overlay aria-hidden="true">
              <span class="pixel-lock"></span>
            </div>
          </div>
          <span class="char-name eng">${char.nameEng}</span>
          <span class="char-name chn">${char.nameChn}</span>
          ${
            lockHint
              ? `<span class="char-lock-hint eng">${lockHint.eng}</span><span class="char-lock-hint chn">${lockHint.chn}</span>`
              : ''
          }
          ${
            char.skill
              ? `<span class="char-skill eng hidden">${char.skill.eng}</span><span class="char-skill chn hidden">${char.skill.chn}</span>`
              : ''
          }
        `;

        card.addEventListener('click', () => {
          if (isCharacterUnlocked(char.id)) {
            applyCharacter(char.id);
          }
        });

        charGrid.appendChild(card);
      }

      const promoCard = document.createElement('div');
      promoCard.className = 'char-promo-card';
      promoCard.innerHTML = `
        <p class="char-promo-title eng">Enter promotion code to unlock characters</p>
        <p class="char-promo-title chn">输入促销码解锁角色</p>
        <input type="text" id="charPromoInput" autocomplete="off" placeholder="Promotion code / 促销码">
        <button type="button" id="charPromoSubmit">
          <span class="eng">Unlock</span><span class="chn">解锁</span>
        </button>
        <p class="char-promo-error hidden" id="charPromoError">
          <span class="eng">Invalid promotion code</span><span class="chn">促销码无效</span>
        </p>
        <p class="char-promo-success hidden" id="charPromoSuccess">
          <span class="eng">Character unlocked!</span><span class="chn">角色已解锁！</span>
        </p>
      `;
      charGrid.appendChild(promoCard);

      const promoInput = promoCard.querySelector('#charPromoInput');
      const promoSubmit = promoCard.querySelector('#charPromoSubmit');
      const promoError = promoCard.querySelector('#charPromoError');
      const promoSuccess = promoCard.querySelector('#charPromoSuccess');

      async function tryPromotionCode() {
        if (!promoInput) return;
        promoError?.classList.add('hidden');
        promoSuccess?.classList.add('hidden');
        const result = await redeemPromotionCode(promoInput.value);
        if (!result.ok) {
          promoError?.classList.remove('hidden');
          return;
        }
        promoInput.value = '';
        promoSuccess?.classList.remove('hidden');
        updateCharCardLocks();
        for (const id of result.newlyUnlocked) {
          maybeCelebrateUnlock(id);
        }
        const pick = result.unlocked.find((id) => CHARACTERS.some((c) => c.id === id));
        if (pick) {
          applyCharacter(pick);
          startPreviewAnimation(pick);
        }
      }

      promoSubmit?.addEventListener('click', tryPromotionCode);
      promoInput?.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          tryPromotionCode();
        }
      });

      updateCharCardLocks();
      applyLanguageVisibility(rushPage);
    }

    function updateCharCardLocks() {
      charGrid.querySelectorAll('.char-card').forEach((card) => {
        const unlocked = isCharacterUnlocked(card.dataset.charId);
        const overlay = card.querySelector('[data-lock-overlay]');
        card.classList.toggle('locked', !unlocked);
        card.disabled = false;
        overlay?.classList.toggle('hidden', unlocked);
        card.querySelectorAll('.char-lock-hint').forEach((hint) => {
          hint.classList.toggle('hidden', unlocked || !getCharacterLockHint(card.dataset.charId));
        });
        card.querySelectorAll('.char-skill').forEach((skill) => {
          skill.classList.toggle('hidden', !unlocked);
        });
        if (!unlocked) {
          card.classList.remove('selected');
        }
      });
      updateCharCardSelection();
    }

    function updateCharCardSelection() {
      charGrid.querySelectorAll('.char-card').forEach((card) => {
        const unlocked = isCharacterUnlocked(card.dataset.charId);
        card.classList.toggle('selected', unlocked && card.dataset.charId === selectedCharacterId);
      });
    }

    async function loadSprites() {
      await Promise.all(CHARACTERS.map(loadCharacterSprites));
      buildCharGrid();
      applyCharacter(selectedCharacterId);
      celebratePendingUnlocks();

      const bgPaths = [
        ...SPRITE_PATHS.clouds,
        SPRITE_PATHS.hill,
        SPRITE_PATHS.treeTall,
        SPRITE_PATHS.treeShort,
        SPRITE_PATHS.bush,
        SPRITE_PATHS.groundTile,
      ];
      const [...rest] = await Promise.all([
        ...SPRITE_PATHS.obstacles.map(loadImage),
        ...SPRITE_PATHS.gaps.map(loadImage),
        ...SPRITE_PATHS.knives.map(loadImage),
        ...bgPaths.map(loadImage),
      ]);

      const bgStart = rest.length - bgPaths.length;
      const bgLoaded = rest.slice(bgStart);

      sprites.obstacles = rest.slice(0, SPRITE_PATHS.obstacles.length).filter(Boolean);
      sprites.gaps = rest
        .slice(SPRITE_PATHS.obstacles.length, SPRITE_PATHS.obstacles.length + SPRITE_PATHS.gaps.length)
        .filter(Boolean);
      sprites.knives = rest.slice(
        SPRITE_PATHS.obstacles.length + SPRITE_PATHS.gaps.length,
        bgStart
      ).filter(Boolean);
      sprites.bg.clouds = bgLoaded.slice(0, SPRITE_PATHS.clouds.length).filter(Boolean);
      sprites.bg.hill = bgLoaded[SPRITE_PATHS.clouds.length] || null;
      sprites.bg.treeTall = bgLoaded[SPRITE_PATHS.clouds.length + 1] || null;
      sprites.bg.treeShort = bgLoaded[SPRITE_PATHS.clouds.length + 2] || null;
      sprites.bg.bush = bgLoaded[SPRITE_PATHS.clouds.length + 3] || null;
      sprites.bg.groundTile = bgLoaded[SPRITE_PATHS.clouds.length + 4] || null;
    }

    function pickVariant(list) {
      if (!list.length) return -1;
      return Math.floor(Math.random() * list.length);
    }

    function scaledSize(img, targetHeight) {
      const height = targetHeight;
      const width = height * (img.width / img.height);
      return { width, height };
    }

    function scaledSizeByWidth(img, targetWidth) {
      const width = targetWidth;
      const height = width * (img.height / img.width);
      return { width, height };
    }

    let baseGameSpeed = 5;
    let gameSpeed = 5;
    let score = 0;
    let gameRunning = false;
    let gameOver = false;
    let awaitingStart = true;
    let gameLoopId = null;
    let deathLoopId = null;
    let canRestart = false;
    let deathFalling = false;
    let runAnimFrame = 0;

    let backgroundOffset = 0;
    let cloudOffset = 0;
    let groundOffset = 0;
    let treeOffset = 0;

    const groundY = 340;
    const groundDepth = canvas.height - groundY;
    const GRASS_HEIGHT = 14;
    const TREE_CELL = 72;
    const GAME_ZOOM = 1.24;
    const CAMERA_Y = 62;

    function worldViewBottom() {
      return CAMERA_Y + canvas.height / GAME_ZOOM;
    }

    function withGameCamera(fn) {
      ctx.save();
      ctx.scale(GAME_ZOOM, GAME_ZOOM);
      ctx.translate(0, -CAMERA_Y);
      fn();
      ctx.restore();
    }

    const player = {
      x: 100,
      y: groundY - 86,
      width: 78,
      height: 86,
      normalHeight: 86,
      slideHeight: 38,
      velocityY: 0,
      jumping: false,
      dodging: false,
      grounded: true,
      baseJumpVelocity: -11.5,
      baseGravity: 0.6,
      wingHover: null,
    };

    let obstacles = [];
    let gaps = [];
    let knives = [];
    let breakEffects = [];
    let obstacleTimer = 0;

    function resetRunSkills() {
      runSkillState.shieldsUsed = 0;
      runSkillState.wingsUsed = 0;
      runSkillState.helmetsUsed = 0;
      updateSkillHud();
    }

    function syncLanguage() {
      applyLanguageVisibility(rushPage);
    }

    const SPEED_MIN_MULT = 1.25;
    const SPEED_MAX_MULT = 2.75;

    function speedMultiplier() {
      const tier = Math.floor(score / 100);
      return SPEED_MIN_MULT + tier * 0.15;
    }

    function updateSpeedHud() {
      const mult = speedMultiplier();
      const pct = Math.min(100, ((mult - SPEED_MIN_MULT) / (SPEED_MAX_MULT - SPEED_MIN_MULT)) * 100);
      const hue = 120 - (pct / 100) * 120;
      speedBarFill.style.width = `${pct}%`;
      speedBarFill.style.backgroundColor = `hsl(${hue}, 72%, 46%)`;
    }

    function renderBestScore(value) {
      hudBestScoreElement.textContent = value;
      bestScoreElement.textContent = value;
    }

    function updateBestScoreDisplay(current) {
      const previousBest = loadBestScore();
      const isNewBest = current > previousBest;
      const best = isNewBest ? current : previousBest;
      if (isNewBest) saveBestScore(current);
      renderBestScore(best);
      bestScoreRow.classList.toggle('is-new-best', isNewBest);
      if (charGrid.childElementCount) {
        updateCharCardLocks();
      }
      if (isNewBest && best >= LITTLE_BEAR_UNLOCK_SCORE) {
        maybeCelebrateUnlock('little-bear');
      }
      if (isNewBest && best >= DRB_UNLOCK_SCORE) {
        maybeCelebrateUnlock('drb');
      }
    }

    function setButtonActive(button, active) {
      button.classList.toggle('active', active);
    }

    function calculateGameSpeed() {
      gameSpeed = baseGameSpeed * speedMultiplier() * characterSpeedFactor();
      updateSpeedHud();
    }

    function getJumpPhysics() {
      const speedRatio = gameSpeed / baseGameSpeed;
      const gravity = player.baseGravity * (1 + (speedRatio - 1) * 0.8);
      const jumpVelocity = player.baseJumpVelocity * (1 + (speedRatio - 1) * 0.4);
      return { gravity, jumpVelocity };
    }

    function performJump() {
      if (!gameRunning || gameOver || deathFalling) return;
      if (player.grounded && !player.dodging) {
        const physics = getJumpPhysics();
        player.velocityY = physics.jumpVelocity;
        player.jumping = true;
        player.grounded = false;
        setButtonActive(jumpBtn, true);
        setTimeout(() => setButtonActive(jumpBtn, false), 150);
      }
    }

    function performDodge() {
      if (!gameRunning || gameOver || deathFalling) return;
      if (player.grounded) {
        player.dodging = true;
        player.height = player.slideHeight;
        player.y = groundY - player.height;
        setButtonActive(dodgeBtn, true);
      }
    }

    function stopDodge() {
      player.dodging = false;
      player.height = player.normalHeight;
      if (player.grounded) {
        player.y = groundY - player.height;
      }
      setButtonActive(dodgeBtn, false);
    }

    function resetWorld() {
      backgroundOffset = 0;
      cloudOffset = 0;
      groundOffset = 0;
      treeOffset = 0;
      obstacles = [];
      gaps = [];
      knives = [];
      breakEffects = [];
      obstacleTimer = 0;
      runAnimFrame = 0;
      resetRunSkills();
    }

    function cancelDeathLoop() {
      if (deathLoopId) {
        cancelAnimationFrame(deathLoopId);
        deathLoopId = null;
      }
      deathFalling = false;
    }

    function resetPlayer() {
      player.x = 100;
      player.height = player.normalHeight;
      player.y = groundY - player.height;
      player.velocityY = 0;
      player.jumping = false;
      player.dodging = false;
      player.grounded = true;
      player.wingHover = null;
    }

    function initGame() {
      baseGameSpeed = 5;
      gameSpeed = 5;
      score = 0;
      gameRunning = false;
      gameOver = false;
      awaitingStart = true;
      canRestart = false;

      if (gameLoopId) {
        cancelAnimationFrame(gameLoopId);
        gameLoopId = null;
      }
      cancelDeathLoop();

      resetWorld();
      resetPlayer();

      finalScoreElement.textContent = '0';
      renderBestScore(loadBestScore());
      bestScoreRow.classList.remove('is-new-best');
      updateSpeedHud();
      syncScoreDisplay();
      setButtonActive(jumpBtn, false);
      setButtonActive(dodgeBtn, false);

      startOverlay.classList.remove('hidden');
      gameOverOverlay.classList.add('hidden');
      drawFrame();
    }

    function startRun() {
      if (!awaitingStart && !gameOver) return;
      if (gameOver && !canRestart) return;

      awaitingStart = false;
      gameOver = false;
      gameRunning = true;
      canRestart = false;
      startOverlay.classList.add('hidden');
      gameOverOverlay.classList.add('hidden');
      calculateGameSpeed();
      startGameLoop();
    }

    function restartGame() {
      if (gameOver && !canRestart) return;
      cancelDeathLoop();
      resetWorld();
      resetPlayer();
      score = 0;
      gameSpeed = baseGameSpeed;
      gameOver = false;
      awaitingStart = false;
      gameRunning = true;
      canRestart = false;
      syncScoreDisplay();
      calculateGameSpeed();
      gameOverOverlay.classList.add('hidden');
      startGameLoop();
    }

    function startGameLoop() {
      if (gameLoopId) cancelAnimationFrame(gameLoopId);
      gameLoop();
    }

    function createObstacle() {
      const variant = pickVariant(sprites.obstacles);
      const img = variant >= 0 ? sprites.obstacles[variant] : null;
      const size = img ? scaledSize(img, 54) : { width: 25, height: 40 };
      obstacles.push({
        x: canvas.width,
        y: groundY - size.height,
        width: size.width,
        height: size.height,
        variant,
        type: 'obstacle',
      });
    }

    function createGap() {
      const variant = pickVariant(sprites.gaps);
      gaps.push({
        x: canvas.width,
        y: groundY,
        width: 92,
        height: groundDepth,
        variant,
      });
    }

    function estimateJumpPeakTop() {
      const physics = getJumpPhysics();
      const rise = (physics.jumpVelocity * physics.jumpVelocity) / (2 * physics.gravity);
      return groundY - player.normalHeight - rise + FORGIVENESS.playerTop;
    }

    function knifeLaneHitbox(knife) {
      const padX = knife.width * 0.08;
      const laneBottom = groundY - player.slideHeight + FORGIVENESS.playerSlideTop;
      const laneTop = estimateJumpPeakTop() - 6;
      return {
        x: knife.x + padX,
        y: laneTop,
        width: knife.width - padX * 2,
        height: laneBottom - laneTop,
      };
    }

    function knifeSpawnY(knifeHeight) {
      const slideHurtTop = groundY - player.slideHeight + FORGIVENESS.playerSlideTop;
      const laneBottom = slideHurtTop - 12;
      return laneBottom - knifeHeight;
    }

    const KNIFE_VISUAL_LIFT = 32;

    function knifeVisualY(knife) {
      return knife.y - KNIFE_VISUAL_LIFT;
    }

    function boxesOverlap(a, b) {
      return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
      );
    }

    const FORGIVENESS = {
      playerSide: 14,
      playerTop: 12,
      playerBottom: 8,
      playerSlideSide: 10,
      playerSlideTop: 8,
      obstaclePad: 6,
      minOverlap: 5,
      gapEdge: 22,
    };

    function playerHurtbox() {
      const side = player.dodging ? FORGIVENESS.playerSlideSide : FORGIVENESS.playerSide;
      const top = player.dodging ? FORGIVENESS.playerSlideTop : FORGIVENESS.playerTop;
      const bottom = FORGIVENESS.playerBottom;
      return {
        x: player.x + side,
        y: player.y + top,
        width: Math.max(8, player.width - side * 2),
        height: Math.max(8, player.height - top - bottom),
      };
    }

    function obstacleHurtbox(obstacle) {
      const pad = FORGIVENESS.obstaclePad;
      return {
        x: obstacle.x + pad,
        y: obstacle.y + pad,
        width: Math.max(6, obstacle.width - pad * 2),
        height: Math.max(6, obstacle.height - pad * 2),
      };
    }

    function meaningfulHit(a, b) {
      if (!boxesOverlap(a, b)) return false;
      const overlapW =
        Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
      const overlapH =
        Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
      return (
        overlapW >= FORGIVENESS.minOverlap &&
        overlapH >= FORGIVENESS.minOverlap
      );
    }

    function playerHitbox() {
      return playerHurtbox();
    }

    function createKnife() {
      const variant = pickVariant(sprites.knives);
      const img = variant >= 0 ? sprites.knives[variant] : null;
      const size = img ? scaledSizeByWidth(img, 76) : { width: 45, height: 20 };
      knives.push({
        x: canvas.width,
        y: knifeSpawnY(size.height),
        width: size.width,
        height: size.height,
        variant,
        speed: gameSpeed + 3,
        rotation: 0,
      });
    }

    function spawnObstacles() {
      obstacleTimer++;
      const speedRatio = gameSpeed / baseGameSpeed;
      const baseSpawnRate = 90;
      const spawnRate = Math.max(30, baseSpawnRate - (speedRatio - 1) * 20);

      if (obstacleTimer > spawnRate) {
        const rand = Math.random();
        const obstacleChance = Math.min(0.5, 0.35 + (speedRatio - 1) * 0.05);

        if (rand < obstacleChance) {
          createObstacle();
        } else if (rand < obstacleChance + 0.3) {
          createGap();
        } else {
          createKnife();
        }
        obstacleTimer = 0;
      }
    }

    function updateBackground() {
      backgroundOffset += gameSpeed * 0.3;
      cloudOffset += gameSpeed * 0.5;
      treeOffset += gameSpeed * 0.8;
      groundOffset += gameSpeed;
    }

    function startObstacleBreak(obstacle) {
      const cols = 3;
      const rows = 3;
      const pieceW = obstacle.width / cols;
      const pieceH = obstacle.height / rows;
      const pieces = [];

      for (let row = 0; row < rows; row++) {
        for (let col = 0; col < cols; col++) {
          pieces.push({
            x: obstacle.x + col * pieceW,
            y: obstacle.y + row * pieceH,
            w: pieceW,
            h: pieceH,
            col,
            row,
            vx: 1.2 + Math.random() * 3.5,
            vy: -2.8 - Math.random() * 3.5,
            vr: (Math.random() - 0.5) * 0.22,
            rotation: 0,
            life: 26 + Math.floor(Math.random() * 8),
          });
        }
      }

      breakEffects.push({
        variant: obstacle.variant,
        img: obstacle.variant >= 0 ? sprites.obstacles[obstacle.variant] : null,
        ox: obstacle.x,
        oy: obstacle.y,
        ow: obstacle.width,
        oh: obstacle.height,
        cols,
        rows,
        pieces,
        flash: 7,
      });
    }

    function updateBreakEffects() {
      for (let i = breakEffects.length - 1; i >= 0; i--) {
        const effect = breakEffects[i];
        if (effect.flash > 0) effect.flash -= 1;
        effect.ox -= gameSpeed;

        let alive = false;
        for (const piece of effect.pieces) {
          if (piece.life <= 0) continue;
          alive = true;
          piece.x -= gameSpeed;
          piece.x += piece.vx;
          piece.y += piece.vy;
          piece.vy += 0.42;
          piece.vx *= 0.985;
          piece.rotation += piece.vr;
          piece.life -= 1;
        }

        if (!alive && effect.flash <= 0) {
          breakEffects.splice(i, 1);
        }
      }
    }

    function drawBreakEffects() {
      for (const effect of breakEffects) {
        if (effect.flash > 0) {
          const flashAlpha = effect.flash / 7;
          ctx.fillStyle = `rgba(255, 244, 170, ${flashAlpha * 0.55})`;
          ctx.fillRect(effect.ox - 6, effect.oy - 6, effect.ow + 12, effect.oh + 12);
          ctx.fillStyle = `rgba(110, 176, 255, ${flashAlpha * 0.35})`;
          ctx.fillRect(effect.ox - 2, effect.oy - 2, effect.ow + 4, effect.oh + 4);
        }

        for (const piece of effect.pieces) {
          if (piece.life <= 0) continue;
          const alpha = Math.min(1, piece.life / 12);

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(piece.x + piece.w / 2, piece.y + piece.h / 2);
          ctx.rotate(piece.rotation);

          if (effect.img) {
            const sx = (piece.col / effect.cols) * effect.img.width;
            const sy = (piece.row / effect.rows) * effect.img.height;
            const sw = effect.img.width / effect.cols;
            const sh = effect.img.height / effect.rows;
            ctx.drawImage(effect.img, sx, sy, sw, sh, -piece.w / 2, -piece.h / 2, piece.w, piece.h);
          } else {
            ctx.fillStyle = '#d9480f';
            ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
            ctx.strokeStyle = '#8b1e00';
            ctx.lineWidth = 1;
            ctx.strokeRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
          }

          ctx.restore();
        }
      }
    }

    function updatePlayer() {
      player.x = 100;

      if (player.wingHover) {
        const bob = Math.sin(runAnimFrame * 0.22) * 2.5;
        player.y = player.wingHover.hoverY + bob;
        player.velocityY = 0;
        player.grounded = false;
        player.jumping = false;

        if (
          !player.wingHover.gap ||
          player.wingHover.gap.x + player.wingHover.gap.width < player.x + 8
        ) {
          player.wingHover = null;
          player.y = groundY - player.height;
          player.velocityY = 0;
          player.grounded = true;
        }

        if (gameRunning) runAnimFrame++;
        return;
      }

      if (!player.grounded) {
        const physics = getJumpPhysics();
        player.velocityY += physics.gravity;
        player.y += player.velocityY;
      }

      if (player.y >= groundY - player.height) {
        player.y = groundY - player.height;
        player.velocityY = 0;
        player.grounded = true;
        player.jumping = false;
      }

      if (gameRunning) runAnimFrame++;
    }

    function updateObstacles() {
      updateBreakEffects();

      for (let i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].x -= gameSpeed;
        if (obstacles[i].x + obstacles[i].width < 0) {
          obstacles.splice(i, 1);
          awardObstacleScore();
        }
      }

      for (let i = gaps.length - 1; i >= 0; i--) {
        gaps[i].x -= gameSpeed;
        if (gaps[i].x + gaps[i].width < 0) {
          gaps.splice(i, 1);
          score += 15;
          calculateGameSpeed();
          syncScoreDisplay();
        }
      }

      for (let i = knives.length - 1; i >= 0; i--) {
        const knife = knives[i];

        if (knife.deflected) {
          knife.y += knife.deflectVy;
          knife.deflectVy += 0.38;
          knife.rotation += 0.72;
          knife.x -= gameSpeed * 0.12;
          knife.deflectLife -= 1;
          if (knife.deflectLife <= 0 || knifeVisualY(knife) + knife.height < -48) {
            knives.splice(i, 1);
          }
          continue;
        }

        knives[i].x -= knives[i].speed;
        knives[i].rotation += 0.4;
        if (knives[i].x + knives[i].width < 0) {
          knives.splice(i, 1);
          score += 25;
          calculateGameSpeed();
          syncScoreDisplay();
        }
      }
    }

    function checkCollisions() {
      if (player.wingHover) return;

      const hurtbox = playerHurtbox();

      for (let i = obstacles.length - 1; i >= 0; i--) {
        const obstacle = obstacles[i];
        if (meaningfulHit(hurtbox, obstacleHurtbox(obstacle))) {
          if (
            tryUsePassiveSkill('shield', () => {
              startObstacleBreak(obstacle);
              obstacles.splice(i, 1);
              awardObstacleScore();
            })
          ) {
            continue;
          }
          endGame();
          return;
        }
      }

      const gapEdge = FORGIVENESS.gapEdge;
      for (const gap of gaps) {
        if (gap.cleared) continue;
        if (
          hurtbox.x + hurtbox.width > gap.x + gapEdge &&
          hurtbox.x < gap.x + gap.width - gapEdge &&
          player.y + player.height >= gap.y
        ) {
          if (
            tryUsePassiveSkill('wing', () => {
              gap.cleared = true;
              player.dodging = false;
              player.height = player.normalHeight;
              player.wingHover = {
                gap,
                hoverY: groundY - player.height - 10,
              };
            })
          ) {
            continue;
          }
          endGame();
          return;
        }
      }

      for (let i = knives.length - 1; i >= 0; i--) {
        const knife = knives[i];
        if (knife.deflected) continue;
        if (player.dodging && player.grounded) continue;

        if (meaningfulHit(hurtbox, knifeLaneHitbox(knife))) {
          if (
            tryUsePassiveSkill('helmet', () => {
              knife.deflected = true;
              knife.deflectVy = -11;
              knife.deflectLife = 42;
            })
          ) {
            continue;
          }
          endGame();
          return;
        }
      }
    }

    function getSceneColors() {
      const pageStyles = getComputedStyle(document.querySelector('.rush-page'));
      return {
        skyTop: pageStyles.getPropertyValue('--rush-sky-top').trim() || '#7ec8e8',
        skyMid: pageStyles.getPropertyValue('--rush-sky-mid').trim() || '#b8e4f5',
        skyLow: pageStyles.getPropertyValue('--rush-sky-low').trim() || '#d4f0c8',
        ground: pageStyles.getPropertyValue('--rush-ground').trim() || '#448c52',
        groundLight: pageStyles.getPropertyValue('--rush-ground-light').trim() || '#5cb868',
        grass: pageStyles.getPropertyValue('--rush-grass').trim() || '#5cb868',
        dirt: pageStyles.getPropertyValue('--rush-dirt').trim() || '#8b5a2b',
        dirtDark: pageStyles.getPropertyValue('--rush-dirt-dark').trim() || '#6d4520',
      };
    }

    function drawPixelSky() {
      const colors = getSceneColors();
      const grad = ctx.createLinearGradient(0, 0, 0, groundY);
      grad.addColorStop(0, colors.skyTop);
      grad.addColorStop(0.42, colors.skyMid);
      grad.addColorStop(1, colors.skyLow);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, groundY);
    }

    function drawPixelMountains(offset, crestBase, palette, amplitude, wavelength) {
      const colW = 8;
      const blockH = 8;

      function crestYAt(screenX) {
        const worldX = screenX + offset;
        const col = Math.floor(worldX / colW);
        const peakBoost = ((col * 1103515245 + 12345) >>> 0) % 5 === 0 ? blockH : 0;
        const wave =
          Math.sin((worldX / wavelength) * Math.PI * 2) * amplitude +
          Math.sin((worldX / (wavelength * 0.55)) * Math.PI * 2) * amplitude * 0.35;
        return Math.round((crestBase + wave - peakBoost) / blockH) * blockH;
      }

      for (let x = -colW; x < canvas.width + colW; x += colW) {
        const crest = crestYAt(x);
        for (let y = crest; y < groundY; y += blockH) {
          const row = Math.floor((y - crest) / blockH);
          ctx.fillStyle = row === 0 ? palette.highlight : row === 1 ? palette.fill : palette.shadow;
          ctx.fillRect(x, y, colW, blockH);
        }
      }

      ctx.fillStyle = palette.outline;
      for (let x = -colW; x < canvas.width + colW; x += colW) {
        const crest = crestYAt(x);
        ctx.fillRect(x, crest, colW, 4);
      }
    }

    function treeVariantForSlot(slot) {
      const hash = ((slot * 1103515245 + 12345) >>> 0) % 1000;
      return {
        useShort: hash % 4 === 0,
        scale: 0.82 + (hash % 360) / 900,
      };
    }

    function drawTrees() {
      const tall = sprites.bg.treeTall;
      const short = sprites.bg.treeShort;
      if (!tall && !short) return;

      const scroll = treeOffset;
      const firstSlot = Math.floor(scroll / TREE_CELL) - 2;
      const lastSlot = firstSlot + Math.ceil(canvas.width / TREE_CELL) + 5;

      for (let slot = firstSlot; slot <= lastSlot; slot++) {
        const baseX = slot * TREE_CELL - scroll;
        const variant = treeVariantForSlot(slot);
        const img = variant.useShort && short ? short : tall || short;
        if (!img) continue;

        const scale = 1.12 * variant.scale;
        const treeW = img.width * scale;
        const treeH = img.height * scale;
        ctx.drawImage(img, Math.round(baseX), groundY - treeH + 2, treeW, treeH);
      }
    }

    function drawScrollingSprite(img, offset, spacing, destY, scale) {
      if (!img) return;
      const w = img.width * scale;
      const h = img.height * scale;
      for (let i = -2; i < Math.ceil(canvas.width / spacing) + 3; i++) {
        const x = Math.round(i * spacing - (offset % spacing));
        ctx.drawImage(img, x, destY, w, h);
      }
    }

    function drawBackground() {
      drawPixelSky();

      const isNight = document.body.classList.contains('night-theme');
      const farMountains = isNight
        ? { fill: '#2a4558', highlight: '#345a72', shadow: '#1e3448', outline: '#0c141c' }
        : { fill: '#5a8cac', highlight: '#6aacc4', shadow: '#4a7898', outline: '#1a2838' };
      const nearMountains = isNight
        ? { fill: '#345a78', highlight: '#3e6888', shadow: '#243848', outline: '#080810' }
        : { fill: '#4a7898', highlight: '#5a8cac', shadow: '#3a6880', outline: '#101820' };
      drawPixelMountains(backgroundOffset * 0.35, groundY - 56, farMountains, 16, 440);
      drawPixelMountains(backgroundOffset * 0.55, groundY - 36, nearMountains, 12, 300);

      const cloudLayers = [
        { idx: 0, y: 36, spacing: 240, scale: 1.15, offset: cloudOffset * 0.55 },
        { idx: 1, y: 78, spacing: 200, scale: 0.98, offset: cloudOffset * 0.85 },
        { idx: 2, y: 118, spacing: 260, scale: 0.82, offset: cloudOffset * 0.4 },
      ];
      for (const layer of cloudLayers) {
        const img = sprites.bg.clouds[layer.idx];
        if (img) {
          drawScrollingSprite(img, layer.offset, layer.spacing, layer.y, layer.scale);
        }
      }

      drawTrees();
    }

    function getGroundColors() {
      const c = getSceneColors();
      return { ground: c.grass, groundLight: c.grass, grass: c.grass, dirt: c.dirt, dirtDark: c.dirtDark, skyLow: c.skyLow };
    }

    function groundSegments() {
      const segments = [];
      let cursor = 0;
      const sorted = [...gaps].sort((a, b) => a.x - b.x);

      for (const gap of sorted) {
        const gapStart = Math.max(0, gap.x);
        const gapEnd = Math.min(canvas.width, gap.x + gap.width);
        if (gapStart > cursor) {
          segments.push({ x: cursor, width: gapStart - cursor });
        }
        cursor = Math.max(cursor, gapEnd);
      }

      if (cursor < canvas.width) {
        segments.push({ x: cursor, width: canvas.width - cursor });
      }

      return segments;
    }

    function drawGroundStrip(x, width) {
      if (width <= 0) return;

      const colors = getGroundColors();
      ctx.fillStyle = colors.grass;
      ctx.fillRect(x, groundY, width, GRASS_HEIGHT);
      ctx.fillStyle = colors.dirt;
      ctx.fillRect(x, groundY + GRASS_HEIGHT, width, groundDepth - GRASS_HEIGHT);

      ctx.fillStyle = colors.dirtDark;
      const speckSpacing = 56;
      const scrollX = ((groundOffset % speckSpacing) + speckSpacing) % speckSpacing;
      let sx = -scrollX;
      while (sx + speckSpacing < x) sx += speckSpacing;
      while (sx < x + width) {
        const drawX = sx + 6;
        if (drawX >= x && drawX + 4 <= x + width) {
          ctx.fillRect(drawX, groundY + GRASS_HEIGHT + 10, 4, 2);
        }
        if (sx + 22 >= x && sx + 27 <= x + width) {
          ctx.fillRect(sx + 22, groundY + GRASS_HEIGHT + 24, 5, 2);
        }
        if (sx + 38 >= x && sx + 41 <= x + width) {
          ctx.fillRect(sx + 38, groundY + GRASS_HEIGHT + 38, 3, 2);
        }
        sx += speckSpacing;
      }
    }

    function drawGround() {
      for (const segment of groundSegments()) {
        drawGroundStrip(segment.x, segment.width);
      }
    }

    function drawGapEdge(gap, side) {
      const edgeW = 10;
      const colors = getGroundColors();
      const x = side === 'left' ? gap.x : gap.x + gap.width - edgeW;
      const outline = '#1a1208';

      if (side === 'left') {
        ctx.fillStyle = colors.grass;
        ctx.fillRect(gap.x - 3, groundY, 3, GRASS_HEIGHT);
      } else {
        ctx.fillStyle = colors.grass;
        ctx.fillRect(gap.x + gap.width, groundY, 3, GRASS_HEIGHT);
      }

      ctx.fillStyle = colors.grass;
      ctx.fillRect(x, groundY, edgeW, GRASS_HEIGHT);
      ctx.fillStyle = colors.dirt;
      ctx.fillRect(x, groundY + GRASS_HEIGHT, edgeW, groundDepth - GRASS_HEIGHT);

      ctx.fillStyle = outline;
      const edgeLineX = side === 'left' ? gap.x : gap.x + gap.width - 1;
      ctx.fillRect(edgeLineX, groundY, 2, groundDepth);
    }

    function drawGaps() {
      const colors = getGroundColors();

      for (const gap of gaps) {
        const x = gap.x;
        const w = gap.width;

        const voidGrad = ctx.createLinearGradient(0, groundY, 0, canvas.height);
        voidGrad.addColorStop(0, colors.skyLow);
        voidGrad.addColorStop(0.18, '#8fd4f0');
        voidGrad.addColorStop(0.55, '#4a9fd4');
        voidGrad.addColorStop(1, '#1e4d72');
        ctx.fillStyle = voidGrad;
        ctx.fillRect(x, groundY, w, canvas.height - groundY);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.fillRect(x + 4, groundY + 12, w - 8, canvas.height - groundY - 12);

        drawGapEdge(gap, 'left');
        drawGapEdge(gap, 'right');

        ctx.fillStyle = '#0f2238';
        ctx.fillRect(x + 8, canvas.height - 8, w - 16, 6);
      }
    }

    function runFrameIndex() {
      return runFrameIndexForStep(runAnimFrame, sprites.run.length);
    }

    function currentPlayerSprite() {
      if (deathFalling && sprites.over) return sprites.over;
      if (player.dodging && sprites.slide) return sprites.slide;
      if (!player.grounded) {
        if (player.velocityY < 0 && sprites.jump) return sprites.jump;
        if (sprites.fall) return sprites.fall;
      }
      if (sprites.run.length) {
        return sprites.run[runFrameIndex()];
      }
      return null;
    }

    function drawPlayer() {
      const sprite = currentPlayerSprite();
      if (!sprite) {
        ctx.fillStyle = '#8B4513';
        ctx.fillRect(player.x, player.y, player.width, player.height);
        return;
      }

      const feetY = player.y + player.height;
      let drawH;
      if (deathFalling) {
        drawH = 112;
      } else if (player.dodging) {
        drawH = Math.max(player.height, 58);
      } else if (!player.grounded) {
        drawH = 108;
      } else {
        drawH = 104;
      }

      drawH = Math.round(drawH * characterVisualScale());

      const drawW = drawH * (sprite.width / sprite.height);
      const drawX = player.x + (player.width - drawW) / 2;
      const drawY = feetY - drawH;

      ctx.save();
      if (player.wingHover) {
        ctx.shadowColor = 'rgba(180, 220, 255, 0.55)';
        ctx.shadowBlur = 18;
      } else if (player.jumping) {
        ctx.shadowColor = 'rgba(255, 215, 0, 0.35)';
        ctx.shadowBlur = 14;
      }
      if (player.dodging) {
        ctx.shadowColor = 'rgba(80, 180, 255, 0.45)';
        ctx.shadowBlur = 12;
      }
      ctx.drawImage(sprite, drawX, drawY, drawW, drawH);
      ctx.restore();
    }

    function drawObstacles() {
      for (const obstacle of obstacles) {
        const img =
          obstacle.variant >= 0 ? sprites.obstacles[obstacle.variant] : null;
        if (img) {
          ctx.drawImage(img, obstacle.x, obstacle.y, obstacle.width, obstacle.height);
          continue;
        }

        const { x, y, width: w, height: h } = obstacle;
        ctx.fillStyle = '#d9480f';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#8b1e00';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);
      }
    }

    function drawKnives() {
      for (const knife of knives) {
        const img = knife.variant >= 0 ? sprites.knives[knife.variant] : null;
        const visualY = knifeVisualY(knife);
        const centerX = knife.x + knife.width / 2;
        const centerY = visualY + knife.height / 2;

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(knife.rotation);

        if (knife.deflected) {
          ctx.globalAlpha = Math.min(1, (knife.deflectLife ?? 30) / 30);
        }

        if (img) {
          ctx.drawImage(img, -knife.width / 2, -knife.height / 2, knife.width, knife.height);
        } else {
          ctx.fillStyle = '#d7dde5';
          ctx.fillRect(-knife.width / 2, -knife.height / 2, knife.width * 0.7, knife.height);
          ctx.fillStyle = '#8B4513';
          ctx.fillRect(knife.width * 0.2, -knife.height / 2, knife.width * 0.3, knife.height);
        }

        ctx.restore();

        if (!knife.deflected && knife.x < 320) {
          ctx.strokeStyle = 'rgba(255, 210, 80, 0.45)';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(knife.x, centerY);
          ctx.lineTo(0, centerY);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
    }

    function drawGameWorld() {
      drawBackground();
      drawGround();
      drawGaps();
      drawObstacles();
      drawBreakEffects();
      drawKnives();
      drawPlayer();
    }

    function drawFrame() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      withGameCamera(drawGameWorld);
      syncScoreDisplay();
    }

    function updateDeathPlayer() {
      player.velocityY += 0.85;
      player.y += player.velocityY;
    }

    function isPlayerOffScreen() {
      const sprite = sprites.over;
      const drawH = Math.round(112 * characterVisualScale());
      const feetY = player.y + player.height;
      const drawY = feetY - drawH;
      return drawY > worldViewBottom() + 24;
    }

    function showGameOverOverlay() {
      gameOver = true;
      deathFalling = false;
      finalScoreElement.textContent = score;
      updateBestScoreDisplay(score);
      gameOverOverlay.classList.remove('hidden');

      setTimeout(() => {
        canRestart = true;
      }, 3000);
    }

    function deathLoop() {
      updateDeathPlayer();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      withGameCamera(drawGameWorld);
      syncScoreDisplay();

      if (isPlayerOffScreen()) {
        deathLoopId = null;
        showGameOverOverlay();
        return;
      }

      deathLoopId = requestAnimationFrame(deathLoop);
    }

    function startDeathSequence() {
      deathFalling = true;
      gameRunning = false;
      canRestart = false;
      gameOver = false;

      player.dodging = false;
      player.jumping = false;
      player.grounded = false;
      player.height = player.normalHeight;
      player.velocityY = 1.5;

      gameOverOverlay.classList.add('hidden');

      if (gameLoopId) {
        cancelAnimationFrame(gameLoopId);
        gameLoopId = null;
      }
      if (deathLoopId) cancelAnimationFrame(deathLoopId);

      deathLoopId = requestAnimationFrame(deathLoop);
    }

    function endGame() {
      startDeathSequence();
    }

    function gameLoop() {
      if (!gameRunning) return;

      updateBackground();
      updatePlayer();
      updateObstacles();
      spawnObstacles();
      checkCollisions();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      withGameCamera(drawGameWorld);
      syncScoreDisplay();

      if (gameRunning) {
        gameLoopId = requestAnimationFrame(gameLoop);
      }
    }

    function handleStartOrRestart() {
      if (deathFalling) return;
      if (awaitingStart) {
        startRun();
        return;
      }
      if (gameOver) {
        restartGame();
      }
    }

    document.addEventListener('keydown', (e) => {
      if (isModalOpen()) return;

      if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }

      if (awaitingStart || (gameOver && canRestart)) {
        handleStartOrRestart();
        return;
      }

      if (!gameRunning || deathFalling) return;

      if (e.code === 'ArrowUp') performJump();
      if (e.code === 'ArrowDown') performDodge();
      if (e.code === 'KeyR') restartGame();
    });

    document.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowDown') stopDodge();
    });

    jumpBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (awaitingStart || gameOver) handleStartOrRestart();
      else performJump();
    });
    jumpBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      if (awaitingStart || gameOver) handleStartOrRestart();
      else performJump();
    });

    dodgeBtn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (awaitingStart || gameOver) handleStartOrRestart();
      else performDodge();
    });
    dodgeBtn.addEventListener('mousedown', (e) => {
      e.preventDefault();
      if (awaitingStart || gameOver) handleStartOrRestart();
      else performDodge();
    });
    dodgeBtn.addEventListener('touchend', (e) => {
      e.preventDefault();
      if (!gameOver && !awaitingStart && !deathFalling) stopDodge();
    });
    dodgeBtn.addEventListener('mouseup', (e) => {
      e.preventDefault();
      if (!gameOver && !awaitingStart && !deathFalling) stopDodge();
    });

    jumpBtn.addEventListener('contextmenu', (e) => e.preventDefault());
    dodgeBtn.addEventListener('contextmenu', (e) => e.preventDefault());

    canvas.addEventListener('click', handleStartOrRestart);
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      handleStartOrRestart();
    });

    loadSprites().then(() => {
      initGame();
      syncLanguage();
    });

    document.getElementById('lang')?.addEventListener('click', () => {
      setTimeout(syncLanguage, 0);
    });
  </script>
