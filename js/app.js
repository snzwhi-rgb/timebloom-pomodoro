/**
 * 蒔光番茄 — 主應用程式控制器
 */
(function (global) {
  'use strict';

  const { Storage, Plants, Audio, Timer, Charts } = global.TimeBloom;

  const RING_RADIUS = 146;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

  let state = Storage.createDefaultState();
  let timer = null;
  let currentView = 'focus';
  let currentGardenTab = 'shelf';
  let currentGardenFilter = 'today';
  let currentChartRange = 7;
  let newTaskEstimate = 1;
  let lastRenderedPlantKey = '';
  let isAmbientPreviewing = false;
  let deferredInstallPrompt = null;
  let pendingNextModeAfterHarvest = 'shortBreak';

  const els = {};

  function $(id) {
    return document.getElementById(id);
  }

  function cacheElements() {
    els.metaThemeColor = $('meta-theme-color');
    els.dynamicFavicon = $('dynamic-favicon');
    els.navGardenCount = $('nav-garden-count');
    els.btnInstallPwa = $('btn-install-pwa');
    els.btnThemeToggle = $('btn-theme-toggle');
    els.btnOpenSettings = $('btn-open-settings');

    // Timer
    els.timerCard = $('timer-card');
    els.cycleDots = $('cycle-dots');
    els.cycleLabel = $('cycle-label');
    els.activeTaskBanner = $('active-task-banner');
    els.activeTaskText = $('active-task-text');
    els.btnClearActiveTask = $('btn-clear-active-task');
    els.progressRingFill = $('progress-ring-fill');
    els.plantViewport = $('plant-viewport');
    els.timerDisplay = $('timer-display');
    els.stageWhisper = $('stage-whisper');
    els.btnStartPause = $('btn-start-pause');
    els.startPauseIcon = $('start-pause-icon');
    els.startPauseLabel = $('start-pause-label');
    els.btnReset = $('btn-reset');
    els.btnSkip = $('btn-skip');
    els.earlyFinishRow = $('early-finish-row');
    els.btnFinishEarly = $('btn-finish-early');

    // Ambient
    els.ambientStatus = $('ambient-status');
    els.ambientVolumeRow = $('ambient-volume-row');
    els.ambientVolume = $('ambient-volume');
    els.btnAmbientPreview = $('btn-ambient-preview');

    // Tasks
    els.tasksSummary = $('tasks-summary');
    els.btnClearCompleted = $('btn-clear-completed');
    els.taskForm = $('task-form');
    els.taskTitleInput = $('task-title-input');
    els.estMinus = $('est-minus');
    els.estPlus = $('est-plus');
    els.estValue = $('est-value');
    els.taskList = $('task-list');
    els.tasksEmpty = $('tasks-empty');
    els.stripTodayPomos = $('strip-today-pomos');
    els.stripTodayMins = $('strip-today-mins');
    els.stripStreak = $('strip-streak');

    // Garden
    els.gardenSummaryText = $('garden-summary-text');
    els.dexProgress = $('dex-progress');
    els.gardenShelves = $('garden-shelves');
    els.gardenEmpty = $('garden-empty');
    els.gardenEmptyTitle = $('garden-empty-title');
    els.dexGrid = $('dex-grid');
    els.btnGoFocusFromGarden = $('btn-go-focus-from-garden');

    // Stats
    els.statTodayPomos = $('stat-today-pomos');
    els.statTodayMins = $('stat-today-mins');
    els.statStreak = $('stat-streak');
    els.statBestStreak = $('stat-best-streak');
    els.statTotalPomos = $('stat-total-pomos');
    els.statTotalHours = $('stat-total-hours');
    els.chartSubtitle = $('chart-subtitle');
    els.trendChart = $('trend-chart');
    els.historyList = $('history-list');
    els.historyEmpty = $('history-empty');

    // Settings Modal
    els.modalSettings = $('modal-settings');
    els.setFocusMins = $('set-focus-mins');
    els.setShortMins = $('set-short-mins');
    els.setLongMins = $('set-long-mins');
    els.setLongInterval = $('set-long-interval');
    els.setAutoBreak = $('set-auto-break');
    els.setAutoFocus = $('set-auto-focus');
    els.setChimeId = $('set-chime-id');
    els.setChimeVol = $('set-chime-vol');
    els.setChimeVolLabel = $('set-chime-vol-label');
    els.btnTestChime = $('btn-test-chime');
    els.btnEnableNotif = $('btn-enable-notif');
    els.notifPermissionHint = $('notif-permission-hint');
    els.btnExportData = $('btn-export-data');
    els.inputImportData = $('input-import-data');
    els.btnResetAllData = $('btn-reset-all-data');

    // Harvest Modal
    els.modalHarvest = $('modal-harvest');
    els.harvestNewBadge = $('harvest-new-badge');
    els.harvestPlantSvg = $('harvest-plant-svg');
    els.harvestRarity = $('harvest-rarity');
    els.harvestTitle = $('harvest-title');
    els.harvestStory = $('harvest-story');
    els.harvestMeta = $('harvest-meta');
    els.btnHarvestContinue = $('btn-harvest-continue');

    // Detail Modal
    els.modalPlantDetail = $('modal-plant-detail');
    els.detailPlantSvg = $('detail-plant-svg');
    els.detailPlantRarity = $('detail-plant-rarity');
    els.detailPlantName = $('detail-plant-name');
    els.detailPlantStory = $('detail-plant-story');
    els.detailMetaBox = $('detail-meta-box');

    els.toastContainer = $('toast-container');
  }

  function uid() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function showToast(message) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    els.toastContainer.appendChild(el);
    global.setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.25s ease';
      global.setTimeout(() => el.remove(), 260);
    }, 2600);
  }

  async function persist() {
    await Storage.repository.saveState(state);
  }

  /* =========================================================
     Theme & Favicon & Title
     ========================================================= */

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    els.metaThemeColor.setAttribute(
      'content',
      theme === 'dark' ? '#181E1B' : '#C95A42'
    );
  }

  function updateTabIndicator(snapshot) {
    const timeStr = Timer.formatMMSS(snapshot.remainingSeconds);
    const modeText =
      snapshot.mode === 'focus'
        ? '專注中'
        : snapshot.mode === 'shortBreak'
        ? '短休息'
        : '長休息';

    if (snapshot.isRunning) {
      document.title = `${timeStr} · ${modeText} — 蒔光番茄`;
    } else if (snapshot.hasStartedCurrent) {
      document.title = `⏸ ${timeStr} · 已暫停 — 蒔光番茄`;
    } else {
      document.title = '蒔光番茄 — 溫暖植癒系番茄鐘';
    }

    const color =
      snapshot.mode === 'focus'
        ? '#C95A42'
        : snapshot.mode === 'shortBreak'
        ? '#5A7D65'
        : '#C9933B';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="36" r="22" fill="${color}"/><path d="M32 16 C25 10 16 11 13 15 C19 18 26 19 32 16 Z" fill="#5A7D65"/><path d="M32 16 C39 10 48 11 51 15 C45 18 38 19 32 16 Z" fill="#5A7D65"/></svg>`;
    els.dynamicFavicon.href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }

  /* =========================================================
     Timer Rendering & Lifecycle
     ========================================================= */

  function renderTimerTick(snap) {
    els.timerDisplay.textContent = Timer.formatMMSS(snap.remainingSeconds);

    const offset = RING_CIRCUMFERENCE * (1 - snap.progress);
    els.progressRingFill.style.strokeDashoffset = String(offset);

    if (snap.mode === 'focus') {
      const stage = Plants.getGrowthStage(snap.progress, snap.hasStartedCurrent);
      const plantId = snap.currentSeedPlant ? snap.currentSeedPlant.id : 'cherry-tomato';
      const renderKey = `focus:${plantId}:${stage}`;
      if (renderKey !== lastRenderedPlantKey) {
        lastRenderedPlantKey = renderKey;
        els.plantViewport.innerHTML = Plants.renderPlantSVG(plantId, stage);
      }
      els.stageWhisper.textContent = Plants.getStageWhisper(stage, 'focus');
    } else {
      const renderKey = `break:${snap.mode}`;
      if (renderKey !== lastRenderedPlantKey) {
        lastRenderedPlantKey = renderKey;
        els.plantViewport.innerHTML = Plants.renderBreakSVG(snap.mode === 'longBreak');
      }
      els.stageWhisper.textContent = Plants.getStageWhisper('idle', snap.mode);
    }

    updateTabIndicator(snap);
  }

  function renderTimerState(snap) {
    els.timerCard.setAttribute('data-mode', snap.mode);

    document.querySelectorAll('.mode-pill').forEach((btn) => {
      const active = btn.dataset.mode === snap.mode;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    if (snap.isRunning) {
      els.startPauseIcon.textContent = '⏸';
      els.startPauseLabel.textContent = '暫停';
    } else if (snap.hasStartedCurrent) {
      els.startPauseIcon.textContent = '▶';
      els.startPauseLabel.textContent = '繼續';
    } else {
      els.startPauseIcon.textContent = '▶';
      els.startPauseLabel.textContent =
        snap.mode === 'focus' ? '開始種植' : '開始休息';
    }

    els.earlyFinishRow.hidden = !(
      snap.mode === 'focus' && snap.hasStartedCurrent
    );

    renderCycleDots();
    syncAmbientPlayback(snap);
  }

  function renderCycleDots() {
    const interval = state.settings.longBreakInterval;
    const completedInCycle = state.cycleCount % interval;
    const isFocus = timer.mode === 'focus';

    let html = '';
    for (let i = 0; i < interval; i++) {
      let cls = 'cycle-dot';
      if (i < completedInCycle) cls += ' is-done';
      else if (i === completedInCycle && isFocus) cls += ' is-current';
      html += `<span class="${cls}"></span>`;
    }
    els.cycleDots.innerHTML = html;

    const currentRound = completedInCycle + 1;
    els.cycleLabel.textContent = `第 ${currentRound} / ${interval} 輪 · 每 ${interval} 輪長休息`;
  }

  function syncAmbientPlayback(snap) {
    const type = state.settings.ambientId;
    const vol = state.settings.ambientVolume;

    if (type === 'none') {
      Audio.stopAmbient();
      isAmbientPreviewing = false;
      els.ambientStatus.textContent = '已靜音';
      els.ambientVolumeRow.hidden = true;
      return;
    }

    els.ambientVolumeRow.hidden = false;

    const shouldPlay = (snap.isRunning && snap.mode === 'focus') || isAmbientPreviewing;
    if (shouldPlay) {
      if (!Audio.isAmbientPlaying || Audio.ambientType !== type) {
        Audio.startAmbient(type, vol);
      } else {
        Audio.setAmbientVolume(vol);
      }
      els.ambientStatus.textContent = isAmbientPreviewing ? '試聽中' : '播放中';
    } else {
      if (Audio.isAmbientPlaying) {
        Audio.stopAmbient();
      }
      els.ambientStatus.textContent = '專注開始時自動播放';
    }

    els.btnAmbientPreview.textContent = isAmbientPreviewing ? '停止試聽' : '試聽';
    els.btnAmbientPreview.classList.toggle('is-playing', isAmbientPreviewing);
  }

  function handleTimerComplete({ mode, plant, durationMinutes }) {
    isAmbientPreviewing = false;
    Audio.stopAmbient();
    Audio.playChime(state.settings.chimeId, state.settings.chimeVolume);

    if (mode === 'focus') {
      const harvestedPlant = plant || Plants.rollMysteryPlant();
      const nowIso = new Date().toISOString();
      const dateKey = Storage.getLocalDateKey();
      const activeTask = state.tasks.find((t) => t.id === state.activeTaskId);

      // Update task progress
      if (activeTask) {
        activeTask.completedPomodoros = (activeTask.completedPomodoros || 0) + 1;
      }

      // Record session
      state.sessions.unshift({
        id: uid(),
        completedAt: nowIso,
        dateKey,
        durationMinutes,
        taskId: activeTask ? activeTask.id : null,
        taskTitle: activeTask ? activeTask.title : '自由專注',
        plantId: harvestedPlant.id,
        completedFull: true
      });

      // Record garden plant
      state.garden.unshift({
        id: uid(),
        plantId: harvestedPlant.id,
        harvestedAt: nowIso,
        dateKey,
        durationMinutes,
        taskTitle: activeTask ? activeTask.title : '自由專注'
      });

      // Update encyclopedia discovery
      const isNewDiscovery = !state.discoveredPlants[harvestedPlant.id];
      if (isNewDiscovery) {
        state.discoveredPlants[harvestedPlant.id] = {
          count: 1,
          firstDiscoveredAt: nowIso
        };
      } else {
        state.discoveredPlants[harvestedPlant.id].count += 1;
      }

      state.cycleCount += 1;
      const isLongBreakNext =
        state.cycleCount % state.settings.longBreakInterval === 0;
      pendingNextModeAfterHarvest = isLongBreakNext ? 'longBreak' : 'shortBreak';

      persist();
      renderAllDataViews();

      sendBrowserNotification(
        `🌱 收成「${harvestedPlant.name}」！`,
        `已完成 ${durationMinutes} 分鐘專注${activeTask ? `（${activeTask.title}）` : ''}，休息一下吧。`
      );

      openHarvestModal(harvestedPlant, isNewDiscovery, durationMinutes, activeTask);

      timer.setMode(pendingNextModeAfterHarvest);
      if (state.settings.autoStartBreak) {
        timer.start();
      }
    } else {
      // Break completed
      sendBrowserNotification(
        '☀️ 休息結束囉！',
        '準備好回到溫室種下新的神秘盲盒種子了嗎？'
      );
      showToast('休息結束，準備好開始下一輪專注囉！');
      timer.setMode('focus');
      if (state.settings.autoStartFocus) {
        timer.start();
      }
    }
  }

  function handleFinishEarly() {
    if (timer.mode !== 'focus' || !timer.hasStartedCurrent) return;
    const elapsedSecs = timer.getElapsedSeconds();
    const elapsedMins = Math.floor(elapsedSecs / 60);

    if (elapsedMins >= 1) {
      const activeTask = state.tasks.find((t) => t.id === state.activeTaskId);
      state.sessions.unshift({
        id: uid(),
        completedAt: new Date().toISOString(),
        dateKey: Storage.getLocalDateKey(),
        durationMinutes: elapsedMins,
        taskId: activeTask ? activeTask.id : null,
        taskTitle: activeTask ? activeTask.title : '自由專注',
        plantId: null,
        completedFull: false
      });
      persist();
      renderAllDataViews();
      showToast(`已記錄 ${elapsedMins} 分鐘專注時間（完整專注才可收成盲盒植物）`);
    } else {
      showToast('已結束本輪專注，並取消這次種植');
    }

    timer.setMode('shortBreak');
  }

  /* =========================================================
     Browser Notifications
     ========================================================= */

  function sendBrowserNotification(title, body) {
    if (!state.settings.notificationsEnabled) return;
    if (!('Notification' in global)) return;
    if (Notification.permission !== 'granted') return;
    try {
      new Notification(title, {
        body,
        icon: './icons/icon.svg'
      });
    } catch (_) {}
  }

  function updateNotifUI() {
    if (!('Notification' in global)) {
      els.notifPermissionHint.textContent = '此瀏覽器不支援桌面通知';
      els.btnEnableNotif.disabled = true;
      els.btnEnableNotif.textContent = '不支援';
      return;
    }

    const perm = Notification.permission;
    if (perm === 'granted' && state.settings.notificationsEnabled) {
      els.notifPermissionHint.textContent = '已開啟桌面通知提醒';
      els.btnEnableNotif.textContent = '關閉通知';
    } else if (perm === 'denied') {
      els.notifPermissionHint.textContent = '瀏覽器已封鎖通知，請至網址列權限中手動允許';
      els.btnEnableNotif.textContent = '已封鎖';
    } else {
      els.notifPermissionHint.textContent = '階段結束時跳出系統通知提醒';
      els.btnEnableNotif.textContent = '開啟通知';
    }
  }

  async function toggleNotifications() {
    if (!('Notification' in global)) return;

    if (state.settings.notificationsEnabled && Notification.permission === 'granted') {
      state.settings.notificationsEnabled = false;
      await persist();
      updateNotifUI();
      showToast('已關閉桌面通知');
      return;
    }

    if (Notification.permission === 'denied') {
      showToast('請至瀏覽器網址列左側的網站權限中允許通知');
      return;
    }

    const result = await Notification.requestPermission();
    if (result === 'granted') {
      state.settings.notificationsEnabled = true;
      await persist();
      updateNotifUI();
      sendBrowserNotification('蒔光番茄通知已開啟', '當專注或休息結束時會溫柔提醒你。');
      showToast('已開啟瀏覽器桌面通知');
    } else {
      state.settings.notificationsEnabled = false;
      await persist();
      updateNotifUI();
    }
  }

  /* =========================================================
     Tasks Management
     ========================================================= */

  function renderActiveTaskBanner() {
    const activeTask = state.tasks.find((t) => t.id === state.activeTaskId);
    if (activeTask) {
      els.activeTaskBanner.classList.add('has-task');
      els.activeTaskText.textContent = `正在專注：${activeTask.title}（${activeTask.completedPomodoros || 0}/${activeTask.estimatedPomodoros} 🍅）`;
      els.btnClearActiveTask.hidden = false;
    } else {
      els.activeTaskBanner.classList.remove('has-task');
      els.activeTaskText.textContent = '尚未鎖定任務 — 點選待辦清單即可專注於該任務';
      els.btnClearActiveTask.hidden = true;
    }
  }

  function renderTasks() {
    const tasks = state.tasks;
    const completedCount = tasks.filter((t) => t.completed).length;

    els.btnClearCompleted.hidden = completedCount === 0;
    els.tasksEmpty.hidden = tasks.length > 0;
    els.tasksSummary.textContent =
      tasks.length === 0
        ? '點選任一任務鎖定為專注目標'
        : `已完成 ${completedCount} / ${tasks.length} 項待辦`;

    if (tasks.length === 0) {
      els.taskList.innerHTML = '';
      renderActiveTaskBanner();
      return;
    }

    // Incomplete first, completed at bottom
    const sorted = [...tasks].sort((a, b) => Number(a.completed) - Number(b.completed));

    els.taskList.innerHTML = sorted
      .map((t) => {
        const isActive = t.id === state.activeTaskId;
        const done = t.completedPomodoros || 0;
        const est = t.estimatedPomodoros || 1;
        return `
          <li class="task-item ${isActive ? 'is-active' : ''} ${t.completed ? 'is-completed' : ''}" data-task-id="${t.id}">
            <button type="button" class="task-check" data-action="toggle-complete" aria-label="切換完成狀態">
              ${t.completed ? '✓' : ''}
            </button>
            <div class="task-body">
              <div class="task-title">${escapeHtml(t.title)}</div>
              <div class="task-meta">
                <span class="task-pomo-pill">🍅 ${done} / ${est}</span>
                ${isActive ? '<span class="task-focus-tag">專注中</span>' : ''}
              </div>
            </div>
            <div class="task-actions">
              <button type="button" class="task-act-btn" data-action="edit" title="編輯">✎</button>
              <button type="button" class="task-act-btn delete" data-action="delete" title="刪除">✕</button>
            </div>
          </li>
        `;
      })
      .join('');

    renderActiveTaskBanner();
  }

  function addTask(title, estimate) {
    const trimmed = title.trim();
    if (!trimmed) return;

    const newTask = {
      id: uid(),
      title: trimmed,
      estimatedPomodoros: Math.max(1, Math.min(12, estimate)),
      completedPomodoros: 0,
      completed: false,
      createdAt: new Date().toISOString()
    };

    state.tasks.unshift(newTask);
    if (!state.activeTaskId) {
      state.activeTaskId = newTask.id;
    }

    persist();
    renderTasks();
  }

  function handleTaskListClick(event) {
    const item = event.target.closest('.task-item');
    if (!item) return;
    const taskId = item.dataset.taskId;
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;

    const actionBtn = event.target.closest('[data-action]');
    const action = actionBtn ? actionBtn.dataset.action : 'select';

    if (action === 'toggle-complete') {
      task.completed = !task.completed;
      if (task.completed && state.activeTaskId === task.id) {
        state.activeTaskId = null;
      }
      persist();
      renderTasks();
    } else if (action === 'delete') {
      state.tasks = state.tasks.filter((t) => t.id !== task.id);
      if (state.activeTaskId === task.id) {
        state.activeTaskId = null;
      }
      persist();
      renderTasks();
    } else if (action === 'edit') {
      const nextTitle = global.prompt('編輯任務名稱：', task.title);
      if (nextTitle !== null && nextTitle.trim()) {
        task.title = nextTitle.trim().slice(0, 80);
        const nextEst = global.prompt('預估需要幾顆番茄？（1-12）', String(task.estimatedPomodoros));
        if (nextEst !== null) {
          const parsed = parseInt(nextEst, 10);
          if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= 12) {
            task.estimatedPomodoros = parsed;
          }
        }
        persist();
        renderTasks();
      }
    } else {
      if (!task.completed) {
        state.activeTaskId = state.activeTaskId === task.id ? null : task.id;
        persist();
        renderTasks();
      }
    }
  }

  /* =========================================================
     Garden Shelf & Botanical Encyclopedia
     ========================================================= */

  function renderGarden() {
    const totalHarvested = state.garden.length;
    const discoveredCount = Object.keys(state.discoveredPlants).length;
    const totalSpecies = Plants.PLANT_CATALOG.length;

    els.navGardenCount.textContent = String(totalHarvested);
    els.dexProgress.textContent = `${discoveredCount}/${totalSpecies}`;
    els.gardenSummaryText.textContent = `已收成 ${totalHarvested} 株植物 · 圖鑑解鎖 ${discoveredCount} / ${totalSpecies} 種`;

    // Filter shelf items
    const todayKey = Storage.getLocalDateKey();
    const list =
      currentGardenFilter === 'today'
        ? state.garden.filter((item) => item.dateKey === todayKey)
        : state.garden;

    if (list.length === 0) {
      els.gardenShelves.innerHTML = '';
      els.gardenEmpty.hidden = false;
      els.gardenEmptyTitle.textContent =
        currentGardenFilter === 'today'
          ? '今天還沒種出新植物'
          : '你的溫室花架還空空的';
    } else {
      els.gardenEmpty.hidden = true;
      // Group into shelves of 6 pots each
      const chunkSize = 6;
      let shelvesHtml = '';
      for (let i = 0; i < list.length; i += chunkSize) {
        const chunk = list.slice(i, i + chunkSize);
        const potsHtml = chunk
          .map((entry) => {
            const plant = Plants.getPlantById(entry.plantId);
            const dt = formatDateTimeShort(entry.harvestedAt);
            return `
              <button type="button" class="pot-card" data-garden-id="${entry.id}">
                <div class="pot-svg-wrap">${Plants.renderPlantSVG(plant.id, 'ripe')}</div>
                <span class="pot-name">${escapeHtml(plant.name)}</span>
                <span class="pot-date">${dt}</span>
              </button>
            `;
          })
          .join('');
        shelvesHtml += `
          <div class="shelf-row">
            <div class="shelf-pots">${potsHtml}</div>
            <div class="shelf-plank" aria-hidden="true"></div>
          </div>
        `;
      }
      els.gardenShelves.innerHTML = shelvesHtml;
    }

    // Encyclopedia Grid
    els.dexGrid.innerHTML = Plants.PLANT_CATALOG.map((plant) => {
      const record = state.discoveredPlants[plant.id];
      const unlocked = Boolean(record);
      const rarity = Plants.RARITY_META[plant.rarity];

      return `
        <article class="dex-card ${unlocked ? '' : 'is-locked'}">
          <div class="dex-svg-wrap">${Plants.renderPlantSVG(plant.id, 'ripe')}</div>
          <span class="rarity-pill ${rarity.className}">${rarity.label}</span>
          <h3 class="dex-name">${unlocked ? escapeHtml(plant.name) : '？？？'}</h3>
          <p class="dex-story">${
            unlocked
              ? escapeHtml(plant.story)
              : '完成專注種下隨機盲盒種子，等待與這株植物相遇。'
          }</p>
          <span class="dex-count">${unlocked ? `已收成 ${record.count} 株` : '尚未發現'}</span>
        </article>
      `;
    }).join('');
  }

  /* =========================================================
     Stats & History
     ========================================================= */

  function renderStats() {
    const kpi = Charts.computeKPIs(state.sessions);

    // Focus view mini strip
    els.stripTodayPomos.textContent = `${kpi.todayPomos} 顆`;
    els.stripTodayMins.textContent = `${kpi.todayMins} 分鐘`;
    els.stripStreak.textContent = `${kpi.streak} 天`;

    // Stats view KPIs
    els.statTodayPomos.textContent = String(kpi.todayPomos);
    els.statTodayMins.textContent = String(kpi.todayMins);
    els.statStreak.textContent = String(kpi.streak);
    els.statBestStreak.textContent = String(kpi.bestStreak);
    els.statTotalPomos.textContent = String(kpi.totalPomos);
    els.statTotalHours.textContent = kpi.totalHours;

    els.chartSubtitle.textContent = `最近 ${currentChartRange} 天每日專注分鐘數`;
    Charts.renderTrendChart(els.trendChart, state.sessions, currentChartRange);

    const recent = state.sessions.slice(0, 30);
    els.historyEmpty.hidden = recent.length > 0;

    els.historyList.innerHTML = recent
      .map((s) => {
        const plant = s.plantId ? Plants.getPlantById(s.plantId) : null;
        const iconHtml = plant
          ? Plants.renderPlantSVG(plant.id, 'ripe')
          : '<span style="font-size:1.25rem">⏱</span>';
        const plantNote = plant ? `收成 ${plant.name}` : '提早結束紀錄';
        return `
          <li class="history-item">
            <div class="history-plant">${iconHtml}</div>
            <div class="history-main">
              <div class="history-title">${escapeHtml(s.taskTitle || '自由專注')}</div>
              <div class="history-sub">${formatDateTimeShort(s.completedAt)} · ${plantNote}</div>
            </div>
            <span class="history-duration">${s.durationMinutes} 分鐘</span>
          </li>
        `;
      })
      .join('');
  }

  function renderAllDataViews() {
    renderTasks();
    renderGarden();
    renderStats();
  }

  /* =========================================================
     Modals
     ========================================================= */

  function openModal(el) {
    el.hidden = false;
    el.setAttribute('aria-hidden', 'false');
  }

  function closeModal(el) {
    el.hidden = true;
    el.setAttribute('aria-hidden', 'true');
  }

  function openHarvestModal(plant, isNew, durationMinutes, activeTask) {
    const rarity = Plants.RARITY_META[plant.rarity];
    els.harvestNewBadge.hidden = !isNew;
    els.harvestPlantSvg.innerHTML = Plants.renderPlantSVG(plant.id, 'ripe');
    els.harvestRarity.className = `rarity-pill ${rarity.className}`;
    els.harvestRarity.textContent = rarity.label;
    els.harvestTitle.textContent = `收成「${plant.name}」！`;
    els.harvestStory.textContent = plant.story;
    els.harvestMeta.textContent = `專注 ${durationMinutes} 分鐘${activeTask ? ` · 任務：${activeTask.title}` : ''}`;
    els.btnHarvestContinue.textContent =
      pendingNextModeAfterHarvest === 'longBreak'
        ? '收進花園，享受長休息'
        : '收進花園，開始短休息';
    openModal(els.modalHarvest);
  }

  function openPlantDetail(gardenEntryId) {
    const entry = state.garden.find((g) => g.id === gardenEntryId);
    if (!entry) return;
    const plant = Plants.getPlantById(entry.plantId);
    const rarity = Plants.RARITY_META[plant.rarity];

    els.detailPlantSvg.innerHTML = Plants.renderPlantSVG(plant.id, 'ripe');
    els.detailPlantRarity.className = `rarity-pill ${rarity.className}`;
    els.detailPlantRarity.textContent = rarity.label;
    els.detailPlantName.textContent = plant.name;
    els.detailPlantStory.textContent = plant.story;
    els.detailMetaBox.innerHTML = `
      <div><strong>收成時間：</strong>${formatDateTimeFull(entry.harvestedAt)}</div>
      <div><strong>專注任務：</strong>${escapeHtml(entry.taskTitle || '自由專注')}</div>
      <div><strong>專注時長：</strong>${entry.durationMinutes} 分鐘</div>
    `;
    openModal(els.modalPlantDetail);
  }

  function populateSettingsModal() {
    const s = state.settings;
    els.setFocusMins.value = s.focusMinutes;
    els.setShortMins.value = s.shortBreakMinutes;
    els.setLongMins.value = s.longBreakMinutes;
    els.setLongInterval.value = s.longBreakInterval;
    els.setAutoBreak.checked = s.autoStartBreak;
    els.setAutoFocus.checked = s.autoStartFocus;
    els.setChimeId.value = s.chimeId;
    els.setChimeVol.value = Math.round(s.chimeVolume * 100);
    els.setChimeVolLabel.textContent = `${Math.round(s.chimeVolume * 100)}%`;
    updateNotifUI();
  }

  function syncSettingsFromInputs() {
    const s = state.settings;
    s.focusMinutes = clampInt(els.setFocusMins.value, 1, 120, 25);
    s.shortBreakMinutes = clampInt(els.setShortMins.value, 1, 30, 5);
    s.longBreakMinutes = clampInt(els.setLongMins.value, 1, 60, 15);
    s.longBreakInterval = clampInt(els.setLongInterval.value, 2, 8, 4);
    s.autoStartBreak = els.setAutoBreak.checked;
    s.autoStartFocus = els.setAutoFocus.checked;
    s.chimeId = els.setChimeId.value;
    s.chimeVolume = Number(els.setChimeVol.value) / 100;
    els.setChimeVolLabel.textContent = `${els.setChimeVol.value}%`;

    persist();
    timer.syncDurationsIfIdle();
    renderCycleDots();
  }

  /* =========================================================
     View Navigation & Ambient UI
     ========================================================= */

  function switchView(viewName) {
    currentView = viewName;
    document.querySelectorAll('.view-section').forEach((sec) => {
      sec.classList.toggle('is-active', sec.id === `view-${viewName}`);
    });
    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.view === viewName);
    });
    if (viewName === 'stats') {
      renderStats();
    } else if (viewName === 'garden') {
      renderGarden();
    }
  }

  function renderAmbientChips() {
    document.querySelectorAll('[data-ambient]').forEach((chip) => {
      chip.classList.toggle('is-active', chip.dataset.ambient === state.settings.ambientId);
    });
    els.ambientVolume.value = Math.round(state.settings.ambientVolume * 100);
  }

  /* =========================================================
     Helpers
     ========================================================= */

  function clampInt(val, min, max, fallback) {
    const n = parseInt(val, 10);
    if (Number.isNaN(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatDateTimeShort(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    const m = d.getMonth() + 1;
    const day = d.getDate();
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${m}/${day} ${hh}:${mm}`;
  }

  function formatDateTimeFull(iso) {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('zh-TW', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  /* =========================================================
     Event Binding
     ========================================================= */

  function bindEvents() {
    // Navigation tabs
    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });
    $('brand-home').addEventListener('click', (e) => {
      e.preventDefault();
      switchView('focus');
    });
    els.btnGoFocusFromGarden.addEventListener('click', () => switchView('focus'));

    // Theme toggle
    els.btnThemeToggle.addEventListener('click', () => {
      state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
      applyTheme(state.settings.theme);
      persist();
    });

    // Mode switcher
    document.querySelectorAll('.mode-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.dataset.mode;
        if (nextMode === timer.mode) return;
        const hadFocusSeed = timer.mode === 'focus' && timer.hasStartedCurrent;
        timer.setMode(nextMode);
        if (hadFocusSeed) {
          showToast('已切換階段並取消這次種植');
        }
      });
    });

    // Timer controls
    els.btnStartPause.addEventListener('click', () => {
      isAmbientPreviewing = false;
      timer.toggle();
    });

    els.btnReset.addEventListener('click', () => {
      const { cancelledPlanting } = timer.reset();
      if (cancelledPlanting) {
        showToast('已重設並取消本次種植（不留枯萎懲罰）');
      }
    });

    els.btnSkip.addEventListener('click', () => {
      const hadSeed = timer.mode === 'focus' && timer.hasStartedCurrent;
      const nextMode = timer.mode === 'focus' ? 'shortBreak' : 'focus';
      timer.setMode(nextMode);
      if (hadSeed) {
        showToast('已跳過本輪專注，種子安全收回口袋');
      }
    });

    els.btnFinishEarly.addEventListener('click', handleFinishEarly);

    els.btnClearActiveTask.addEventListener('click', () => {
      state.activeTaskId = null;
      persist();
      renderTasks();
    });

    // Ambient sound controls
    document.querySelectorAll('[data-ambient]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const nextId = chip.dataset.ambient;
        state.settings.ambientId = nextId;
        if (nextId === 'none') {
          isAmbientPreviewing = false;
        }
        persist();
        renderAmbientChips();
        syncAmbientPlayback(timer.getSnapshot());
      });
    });

    els.ambientVolume.addEventListener('input', () => {
      state.settings.ambientVolume = Number(els.ambientVolume.value) / 100;
      Audio.setAmbientVolume(state.settings.ambientVolume);
      persist();
    });

    els.btnAmbientPreview.addEventListener('click', () => {
      if (state.settings.ambientId === 'none') return;
      isAmbientPreviewing = !isAmbientPreviewing;
      syncAmbientPlayback(timer.getSnapshot());
    });

    // Tasks form
    els.estMinus.addEventListener('click', () => {
      newTaskEstimate = Math.max(1, newTaskEstimate - 1);
      els.estValue.textContent = String(newTaskEstimate);
    });
    els.estPlus.addEventListener('click', () => {
      newTaskEstimate = Math.min(12, newTaskEstimate + 1);
      els.estValue.textContent = String(newTaskEstimate);
    });
    els.taskForm.addEventListener('submit', (e) => {
      e.preventDefault();
      addTask(els.taskTitleInput.value, newTaskEstimate);
      els.taskTitleInput.value = '';
      newTaskEstimate = 1;
      els.estValue.textContent = '1';
      els.taskTitleInput.focus();
    });
    els.taskList.addEventListener('click', handleTaskListClick);
    els.btnClearCompleted.addEventListener('click', () => {
      state.tasks = state.tasks.filter((t) => !t.completed);
      persist();
      renderTasks();
      showToast('已清除完成的待辦項目');
    });

    // Garden tabs & filters
    document.querySelectorAll('[data-garden-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        currentGardenTab = tab.dataset.gardenTab;
        document.querySelectorAll('[data-garden-tab]').forEach((t) => {
          t.classList.toggle('is-active', t.dataset.gardenTab === currentGardenTab);
        });
        $('garden-subview-shelf').classList.toggle('is-active', currentGardenTab === 'shelf');
        $('garden-subview-dex').classList.toggle('is-active', currentGardenTab === 'dex');
      });
    });

    document.querySelectorAll('[data-garden-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentGardenFilter = btn.dataset.gardenFilter;
        document.querySelectorAll('[data-garden-filter]').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.gardenFilter === currentGardenFilter);
        });
        renderGarden();
      });
    });

    els.gardenShelves.addEventListener('click', (e) => {
      const card = e.target.closest('.pot-card');
      if (card) openPlantDetail(card.dataset.gardenId);
    });

    // Chart range switcher
    document.querySelectorAll('[data-chart-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        currentChartRange = Number(btn.dataset.chartRange);
        document.querySelectorAll('[data-chart-range]').forEach((b) => {
          b.classList.toggle('is-active', Number(b.dataset.chartRange) === currentChartRange);
        });
        renderStats();
      });
    });

    // Settings Modal
    els.btnOpenSettings.addEventListener('click', () => {
      populateSettingsModal();
      openModal(els.modalSettings);
    });

    [
      els.setFocusMins,
      els.setShortMins,
      els.setLongMins,
      els.setLongInterval,
      els.setAutoBreak,
      els.setAutoFocus,
      els.setChimeId,
      els.setChimeVol
    ].forEach((input) => {
      input.addEventListener('change', syncSettingsFromInputs);
      if (input.type === 'range') {
        input.addEventListener('input', syncSettingsFromInputs);
      }
    });

    els.btnTestChime.addEventListener('click', () => {
      Audio.playChime(els.setChimeId.value, Number(els.setChimeVol.value) / 100);
    });

    els.btnEnableNotif.addEventListener('click', toggleNotifications);

    // Export / Import / Reset Data
    els.btnExportData.addEventListener('click', () => {
      const json = Storage.repository.exportJSON(state);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `timebloom-backup-${Storage.getLocalDateKey()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('已匯出 JSON 備份檔案');
    });

    els.inputImportData.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const imported = Storage.repository.parseImportJSON(String(reader.result));
          state = imported;
          await persist();
          applyTheme(state.settings.theme);
          renderAmbientChips();
          timer.initFromSettings();
          renderAllDataViews();
          populateSettingsModal();
          showToast('已成功還原備份資料！');
        } catch (err) {
          showToast('匯入失敗：備份檔案格式不正確');
        } finally {
          els.inputImportData.value = '';
        }
      };
      reader.readAsText(file);
    });

    els.btnResetAllData.addEventListener('click', async () => {
      if (!global.confirm('確定要清除所有待辦、專注統計與花園收藏嗎？此動作無法復原。')) {
        return;
      }
      state = await Storage.repository.resetState();
      applyTheme(state.settings.theme);
      renderAmbientChips();
      timer.initFromSettings();
      renderAllDataViews();
      populateSettingsModal();
      closeModal(els.modalSettings);
      showToast('已重設所有本機資料');
    });

    // Harvest modal continue
    els.btnHarvestContinue.addEventListener('click', () => {
      closeModal(els.modalHarvest);
      if (!timer.isRunning) {
        timer.start();
      }
    });

    // Generic modal close
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        closeModal($(btn.dataset.closeModal));
      });
    });
    [els.modalSettings, els.modalHarvest, els.modalPlantDetail].forEach((backdrop) => {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal(backdrop);
      });
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal(els.modalSettings);
        closeModal(els.modalHarvest);
        closeModal(els.modalPlantDetail);
        return;
      }
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!els.modalSettings.hidden || !els.modalHarvest.hidden || !els.modalPlantDetail.hidden) {
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        isAmbientPreviewing = false;
        timer.toggle();
      } else if (e.key === 'r' || e.key === 'R') {
        const { cancelledPlanting } = timer.reset();
        if (cancelledPlanting) showToast('已重設並取消本次種植');
      } else if (e.key === 'd' || e.key === 'D') {
        state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
        applyTheme(state.settings.theme);
        persist();
      }
    });

    // Re-acquire Wake Lock when returning to tab
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && timer && timer.isRunning) {
        timer.requestWakeLock();
      }
    });

    // PWA Install Prompt
    global.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      els.btnInstallPwa.hidden = false;
    });

    els.btnInstallPwa.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      els.btnInstallPwa.hidden = true;
    });
  }

  /* =========================================================
     Bootstrap
     ========================================================= */

  async function init() {
    cacheElements();

    // Configure progress ring stroke
    els.progressRingFill.style.strokeDasharray = `${RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`;
    els.progressRingFill.style.strokeDashoffset = String(RING_CIRCUMFERENCE);

    state = await Storage.repository.loadState();
    applyTheme(state.settings.theme);

    timer = new Timer.PomodoroTimer({
      getSettings: () => state.settings,
      onTick: renderTimerTick,
      onStateChange: renderTimerState,
      onComplete: handleTimerComplete
    });

    bindEvents();
    renderAmbientChips();
    timer.initFromSettings();
    renderAllDataViews();

    // Register Service Worker only on http(s) origins (gracefully skip on file://)
    if (
      'serviceWorker' in navigator &&
      (global.location.protocol === 'https:' || global.location.protocol === 'http:')
    ) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})(window);
