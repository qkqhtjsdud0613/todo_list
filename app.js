/**
 * 오늘의 하루 - 할 일 & 영양제 관리 앱
 * Main Application Logic
 */

(function () {
  'use strict';

  // ==========================================
  // 1. STORAGE & CONSTANTS
  // ==========================================
  const STORAGE_KEYS = {
    TODOS: 'today_app_todos_v1',
    SUPPLEMENTS: 'today_app_supplements_v1',
    ACTIVE_TAB: 'today_app_active_tab_v1'
  };

  const DAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

  // Default sample data for first-time visitors
  const DEFAULT_TODOS = [
    {
      id: 'todo_sample_1',
      title: '아침 스트레칭 및 물 한 잔 마시기',
      date: getTodayDateString(),
      priority: 'high',
      category: '건강',
      memo: '기상 직후 미온수 300ml',
      completed: true,
      createdAt: Date.now() - 3600000
    },
    {
      id: 'todo_sample_2',
      title: '프로젝트 회의 자료 준비',
      date: getTodayDateString(),
      priority: 'high',
      category: '업무',
      memo: '오후 2시 주간 미팅 안건 정리',
      completed: false,
      createdAt: Date.now() - 1800000
    },
    {
      id: 'todo_sample_3',
      title: '책 30분 읽기',
      date: getTodayDateString(),
      priority: 'medium',
      category: '공부',
      memo: '자기계발서 3챕터',
      completed: false,
      createdAt: Date.now() - 900000
    }
  ];

  const DEFAULT_SUPPLEMENTS = [
    {
      id: 'supp_sample_1',
      name: '종합 비타민 & 미네랄',
      dosage: '1정',
      timeType: '아침 식후',
      customTime: '',
      days: [1, 2, 3, 4, 5, 6, 0], // Every day
      memo: '식사 직후 복용 (속쓰림 예방)',
      takenDates: [],
      createdAt: Date.now() - 3600000
    },
    {
      id: 'supp_sample_2',
      name: '오메가3 (EPA/DHA)',
      dosage: '1캡슐',
      timeType: '점심 식후',
      customTime: '',
      days: [1, 2, 3, 4, 5, 6, 0],
      memo: '충분한 물과 함께 섭취',
      takenDates: [],
      createdAt: Date.now() - 2400000
    },
    {
      id: 'supp_sample_3',
      name: '프로바이오틱스 유산균',
      dosage: '1포',
      timeType: '아침 식전',
      customTime: '',
      days: [1, 2, 3, 4, 5, 6, 0],
      memo: '공복 미온수와 함께 섭취 권장',
      takenDates: [getTodayDateString()], // Sample completed
      createdAt: Date.now() - 1200000
    },
    {
      id: 'supp_sample_4',
      name: '밀크씨슬 (실리마린)',
      dosage: '1캡슐',
      timeType: '저녁 식후',
      customTime: '',
      days: [1, 2, 3, 4, 5], // Weekdays only
      memo: '간 건강을 위한 섭취',
      takenDates: [],
      createdAt: Date.now()
    }
  ];

  // App State
  let todos = [];
  let supplements = [];
  let currentTodoFilter = 'all'; // 'all', 'active', 'completed'
  let currentCategoryFilter = 'all';
  let currentSuppSubTab = 'today'; // 'today', 'all'
  let pendingDeleteTarget = null; // { type: 'todo'|'supplement', id: string }

  // ==========================================
  // 2. HELPER FUNCTIONS
  // ==========================================
  function getTodayDateString(offsetDays = 0) {
    const d = new Date();
    if (offsetDays !== 0) {
      d.setDate(d.getDate() + offsetDays);
    }
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function formatDisplayDate(dateStr) {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const dateObj = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    const dayOfWeek = DAYS_KO[dateObj.getDay()];
    return `${parseInt(parts[1])}월 ${parseInt(parts[2])}일 (${dayOfWeek})`;
  }

  function escapeHTML(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function generateId() {
    return 'item_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  function triggerConfetti() {
    if (typeof confetti === 'function') {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 }
      });
    }
  }

  // ==========================================
  // 3. STORAGE FUNCTIONS
  // ==========================================
  function loadData() {
    try {
      const storedTodos = localStorage.getItem(STORAGE_KEYS.TODOS);
      if (storedTodos) {
        todos = JSON.parse(storedTodos);
      } else {
        todos = [...DEFAULT_TODOS];
        saveTodos();
      }

      const storedSupplements = localStorage.getItem(STORAGE_KEYS.SUPPLEMENTS);
      if (storedSupplements) {
        supplements = JSON.parse(storedSupplements);
      } else {
        supplements = [...DEFAULT_SUPPLEMENTS];
        saveSupplements();
      }
    } catch (e) {
      console.error('LocalStorage load failed:', e);
      todos = [...DEFAULT_TODOS];
      supplements = [...DEFAULT_SUPPLEMENTS];
    }
  }

  function saveTodos() {
    try {
      localStorage.setItem(STORAGE_KEYS.TODOS, JSON.stringify(todos));
    } catch (e) {
      console.error('Failed to save todos:', e);
    }
  }

  function saveSupplements() {
    try {
      localStorage.setItem(STORAGE_KEYS.SUPPLEMENTS, JSON.stringify(supplements));
    } catch (e) {
      console.error('Failed to save supplements:', e);
    }
  }

  // ==========================================
  // 4. DATE TIME CLOCK
  // ==========================================
  function initClock() {
    const dateTextEl = document.getElementById('date-text');
    const timeTextEl = document.getElementById('time-text');

    function updateClock() {
      const now = new Date();
      const yyyy = now.getFullYear();
      const month = now.getMonth() + 1;
      const date = now.getDate();
      const day = DAYS_KO[now.getDay()];

      const hours = String(now.getHours()).padStart(2, '0');
      const minutes = String(now.getMinutes()).padStart(2, '0');
      const seconds = String(now.getSeconds()).padStart(2, '0');

      if (dateTextEl) {
        dateTextEl.textContent = `${yyyy}년 ${month}월 ${date}일 (${day})`;
      }
      if (timeTextEl) {
        timeTextEl.textContent = `${hours}:${minutes}:${seconds}`;
      }
    }

    updateClock();
    setInterval(updateClock, 1000);
  }

  // ==========================================
  // 5. TOAST NOTIFICATIONS
  // ==========================================
  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconClass = 'fa-solid fa-circle-check';
    if (type === 'info') iconClass = 'fa-solid fa-circle-info';
    if (type === 'danger') iconClass = 'fa-solid fa-circle-exclamation';

    toast.innerHTML = `
      <i class="${iconClass}"></i>
      <span>${escapeHTML(message)}</span>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 2800);
  }

  // ==========================================
  // 6. TAB SWITCHING
  // ==========================================
  function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    // Restore saved tab
    const savedTab = localStorage.getItem(STORAGE_KEYS.ACTIVE_TAB) || 'todo-tab';

    function switchTab(targetId) {
      tabBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === targetId);
      });
      tabContents.forEach(content => {
        content.classList.toggle('active', content.id === targetId);
      });
      localStorage.setItem(STORAGE_KEYS.ACTIVE_TAB, targetId);
    }

    tabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        switchTab(btn.dataset.tab);
      });
    });

    switchTab(savedTab);

    // Supplement Sub-tabs
    const subTabBtns = document.querySelectorAll('.sub-tab-btn');
    const subTabViews = document.querySelectorAll('.subtab-view');

    subTabBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const subtab = btn.dataset.subtab;
        currentSuppSubTab = subtab;
        subTabBtns.forEach(b => b.classList.toggle('active', b === btn));
        subTabViews.forEach(v => {
          v.classList.toggle('active', v.id === `supplement-${subtab}-view`);
        });
        renderSupplements();
      });
    });
  }

  // ==========================================
  // 7. TODO MODULE
  // ==========================================
  function renderTodos() {
    const listContainer = document.getElementById('todo-list-container');
    const emptyState = document.getElementById('todo-empty-state');
    const todayStr = getTodayDateString();

    // 1. Calculate Today's Progress
    const todayTodos = todos.filter(t => t.date === todayStr);
    const todayTotal = todayTodos.length;
    const todayCompleted = todayTodos.filter(t => t.completed).length;
    const todayPercent = todayTotal > 0 ? Math.round((todayCompleted / todayTotal) * 100) : 0;

    const progressBar = document.getElementById('todo-progress-bar');
    const progressRatio = document.getElementById('todo-progress-ratio');
    const progressPercent = document.getElementById('todo-progress-percent');
    const progressEncouragement = document.getElementById('todo-encouragement');
    const todoBadge = document.getElementById('todo-badge');

    // Update Progress UI
    if (progressBar) progressBar.style.width = `${todayPercent}%`;
    if (progressRatio) progressRatio.textContent = `${todayCompleted} / ${todayTotal} 완료`;
    if (progressPercent) progressPercent.textContent = `${todayPercent}% 달성`;
    
    // Update Badge (Active tasks count)
    const totalActive = todos.filter(t => !t.completed).length;
    if (todoBadge) todoBadge.textContent = totalActive;

    // Encouragement message
    if (progressEncouragement) {
      if (todayTotal === 0) {
        progressEncouragement.textContent = '오늘 등록된 할 일이 없습니다. 계획을 세워보세요! ✨';
      } else if (todayPercent === 100) {
        progressEncouragement.textContent = '대단해요! 오늘 할 일을 모두 완료하셨습니다! 🎉👏';
      } else if (todayPercent >= 50) {
        progressEncouragement.textContent = '절반 이상 완료했어요! 조금만 더 힘내세요 💪';
      } else {
        progressEncouragement.textContent = '차근차근 하나씩 해결해 나가요! 🔥';
      }
    }

    // 2. Filter & Sort Todos
    let filtered = [...todos];

    if (currentTodoFilter === 'active') {
      filtered = filtered.filter(t => !t.completed);
    } else if (currentTodoFilter === 'completed') {
      filtered = filtered.filter(t => t.completed);
    }

    if (currentCategoryFilter !== 'all') {
      filtered = filtered.filter(t => t.category === currentCategoryFilter);
    }

    // Sort: uncompleted first, then by date (ascending), priority, createdAt (descending)
    const priorityWeight = { high: 3, medium: 2, low: 1 };
    filtered.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      const priDiff = (priorityWeight[b.priority] || 0) - (priorityWeight[a.priority] || 0);
      if (priDiff !== 0) return priDiff;
      return b.createdAt - a.createdAt;
    });

    // 3. Render List
    listContainer.innerHTML = '';
    if (filtered.length === 0) {
      emptyState.classList.remove('hidden');
    } else {
      emptyState.classList.add('hidden');
      filtered.forEach(todo => {
        const itemEl = createTodoElement(todo, todayStr);
        listContainer.appendChild(itemEl);
      });
    }
  }

  function createTodoElement(todo, todayStr) {
    const el = document.createElement('div');
    el.className = `todo-item ${todo.completed ? 'completed' : ''}`;
    el.dataset.id = todo.id;

    // Date badge status
    let dateBadgeClass = 'badge-date';
    let dateBadgeLabel = formatDisplayDate(todo.date);
    if (todo.date === todayStr) {
      dateBadgeClass += ' today';
      dateBadgeLabel = `오늘 (${formatDisplayDate(todo.date)})`;
    } else if (todo.date < todayStr && !todo.completed) {
      dateBadgeClass += ' overdue';
      dateBadgeLabel = `기한 지남 (${formatDisplayDate(todo.date)})`;
    }

    // Priority badge
    const priorityMap = {
      high: { class: 'badge-priority-high', label: '🔴 높음' },
      medium: { class: 'badge-priority-medium', label: '🟡 보통' },
      low: { class: 'badge-priority-low', label: '🟢 낮음' }
    };
    const priInfo = priorityMap[todo.priority] || priorityMap.medium;

    el.innerHTML = `
      <div class="todo-left">
        <div class="custom-checkbox ${todo.completed ? 'checked' : ''}" data-action="toggle-todo" title="${todo.completed ? '완료 취소' : '완료 체크'}">
          <i class="fa-solid fa-check"></i>
        </div>
        <div class="todo-content">
          <div class="todo-title">${escapeHTML(todo.title)}</div>
          <div class="todo-meta">
            <span class="badge ${priInfo.class}">${priInfo.label}</span>
            <span class="badge badge-category"><i class="fa-solid fa-tag"></i> ${escapeHTML(todo.category)}</span>
            <span class="badge ${dateBadgeClass}"><i class="fa-regular fa-calendar"></i> ${dateBadgeLabel}</span>
          </div>
          ${todo.memo ? `<div class="todo-memo-text"><i class="fa-regular fa-comment-dots"></i> ${escapeHTML(todo.memo)}</div>` : ''}
        </div>
      </div>
      <div class="item-actions">
        <button class="icon-btn edit-btn" data-action="edit-todo" title="할 일 수정">
          <i class="fa-solid fa-pen"></i>
        </button>
        <button class="icon-btn delete-btn" data-action="delete-todo" title="할 일 삭제">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    `;

    // Event listeners
    const checkbox = el.querySelector('[data-action="toggle-todo"]');
    checkbox.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleTodoCompleted(todo.id);
    });

    const editBtn = el.querySelector('[data-action="edit-todo"]');
    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openTodoModal(todo);
    });

    const deleteBtn = el.querySelector('[data-action="delete-todo"]');
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      openDeleteModal('todo', todo.id, `"${todo.title}" 할 일을 삭제하시겠습니까?`);
    });

    return el;
  }

  function toggleTodoCompleted(id) {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    todo.completed = !todo.completed;
    saveTodos();
    renderTodos();

    if (todo.completed) {
      showToast(`'${todo.title}' 완료 처리되었습니다! 👏`, 'success');
      
      // Check if all today's tasks are done
      const todayStr = getTodayDateString();
      const todayTodos = todos.filter(t => t.date === todayStr);
      if (todayTodos.length > 0 && todayTodos.every(t => t.completed)) {
        triggerConfetti();
      }
    } else {
      showToast(`'${todo.title}' 진행 중으로 변경되었습니다.`, 'info');
    }
  }

  function openTodoModal(todoToEdit = null) {
    const modal = document.getElementById('todo-modal');
    const form = document.getElementById('todo-form');
    const titleEl = document.getElementById('todo-modal-title');
    const idInput = document.getElementById('todo-id');
    const titleInput = document.getElementById('todo-title');
    const dateInput = document.getElementById('todo-date');
    const priSelect = document.getElementById('todo-priority');
    const catSelect = document.getElementById('todo-category');
    const memoInput = document.getElementById('todo-memo');

    form.reset();

    if (todoToEdit) {
      titleEl.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> 할 일 수정';
      idInput.value = todoToEdit.id;
      titleInput.value = todoToEdit.title;
      dateInput.value = todoToEdit.date;
      priSelect.value = todoToEdit.priority;
      catSelect.value = todoToEdit.category;
      memoInput.value = todoToEdit.memo || '';
    } else {
      titleEl.innerHTML = '<i class="fa-solid fa-plus"></i> 새 할 일 추가';
      idInput.value = '';
      dateInput.value = getTodayDateString();
      priSelect.value = 'medium';
      catSelect.value = '일상';
    }

    modal.classList.add('show');
    titleInput.focus();
  }

  function handleTodoFormSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('todo-id').value;
    const title = document.getElementById('todo-title').value.trim();
    const date = document.getElementById('todo-date').value;
    const priority = document.getElementById('todo-priority').value;
    const category = document.getElementById('todo-category').value;
    const memo = document.getElementById('todo-memo').value.trim();

    if (!title || !date) {
      showToast('제목과 날짜를 입력해주세요.', 'danger');
      return;
    }

    if (id) {
      // Edit existing
      const existing = todos.find(t => t.id === id);
      if (existing) {
        existing.title = title;
        existing.date = date;
        existing.priority = priority;
        existing.category = category;
        existing.memo = memo;
        showToast('할 일이 수정되었습니다.', 'success');
      }
    } else {
      // Add new
      const newTodo = {
        id: generateId(),
        title,
        date,
        priority,
        category,
        memo,
        completed: false,
        createdAt: Date.now()
      };
      todos.push(newTodo);
      showToast('새로운 할 일이 추가되었습니다!', 'success');
    }

    saveTodos();
    renderTodos();
    closeAllModals();
  }

  // ==========================================
  // 8. SUPPLEMENT MODULE
  // ==========================================
  function renderSupplements() {
    const todayStr = getTodayDateString();
    const currentDayOfWeek = new Date().getDay(); // 0(Sun) ~ 6(Sat)

    // Filter supplements scheduled for today
    const todaySupplements = supplements.filter(s => s.days && s.days.includes(currentDayOfWeek));
    const allCountEl = document.getElementById('all-supp-count');
    const suppBadge = document.getElementById('supplement-badge');

    if (allCountEl) allCountEl.textContent = supplements.length;

    // Split today's into pending & completed
    const pendingToday = todaySupplements.filter(s => !s.takenDates || !s.takenDates.includes(todayStr));
    const completedToday = todaySupplements.filter(s => s.takenDates && s.takenDates.includes(todayStr));

    // Update active badge (Pending supplements for today)
    if (suppBadge) suppBadge.textContent = pendingToday.length;

    // Progress Bar
    const totalTodayCount = todaySupplements.length;
    const completedTodayCount = completedToday.length;
    const suppPercent = totalTodayCount > 0 ? Math.round((completedTodayCount / totalTodayCount) * 100) : 0;

    const suppBar = document.getElementById('supplement-progress-bar');
    const suppRatio = document.getElementById('supplement-progress-ratio');
    const suppPercentText = document.getElementById('supplement-progress-percent');
    const suppEncouragement = document.getElementById('supplement-encouragement');

    if (suppBar) suppBar.style.width = `${suppPercent}%`;
    if (suppRatio) suppRatio.textContent = `${completedTodayCount} / ${totalTodayCount} 복용 완료`;
    if (suppPercentText) suppPercentText.textContent = `${suppPercent}% 복용`;

    if (suppEncouragement) {
      if (totalTodayCount === 0) {
        suppEncouragement.textContent = '오늘 복용 예정인 영양제가 없습니다. 편안한 하루 되세요! 🌿';
      } else if (suppPercent === 100) {
        suppEncouragement.textContent = '오늘 영양제를 모두 챙겨 드셨습니다! 훌륭해요! 👏💚';
      } else if (completedTodayCount > 0) {
        suppEncouragement.textContent = `남은 ${pendingToday.length}개도 잊지 말고 챙겨 드세요! 💪`;
      } else {
        suppEncouragement.textContent = '잊지 말고 건강을 챙겨주세요! 🌿';
      }
    }

    // Global empty state check
    const globalEmptyState = document.getElementById('supp-empty-state');
    const todayView = document.getElementById('supplement-today-view');
    const allView = document.getElementById('supplement-all-view');

    if (supplements.length === 0) {
      globalEmptyState.classList.remove('hidden');
      todayView.classList.add('hidden');
      allView.classList.add('hidden');
      return;
    } else {
      globalEmptyState.classList.add('hidden');
      if (currentSuppSubTab === 'today') {
        todayView.classList.remove('hidden');
        allView.classList.add('hidden');
      } else {
        todayView.classList.add('hidden');
        allView.classList.remove('hidden');
      }
    }

    // Render VIEW 1: Today's Supplements
    const pendingListEl = document.getElementById('pending-supp-list');
    const completedListEl = document.getElementById('completed-supp-list');
    const pendingEmptyEl = document.getElementById('pending-empty');
    const completedEmptyEl = document.getElementById('completed-empty');
    const pendingCountEl = document.getElementById('pending-count');
    const completedCountEl = document.getElementById('completed-count');

    if (pendingCountEl) pendingCountEl.textContent = pendingToday.length;
    if (completedCountEl) completedCountEl.textContent = completedToday.length;

    pendingListEl.innerHTML = '';
    if (pendingToday.length === 0) {
      pendingEmptyEl.classList.remove('hidden');
    } else {
      pendingEmptyEl.classList.add('hidden');
      pendingToday.forEach(supp => {
        pendingListEl.appendChild(createSupplementCard(supp, false, currentDayOfWeek));
      });
    }

    completedListEl.innerHTML = '';
    if (completedToday.length === 0) {
      completedEmptyEl.classList.remove('hidden');
    } else {
      completedEmptyEl.classList.add('hidden');
      completedToday.forEach(supp => {
        completedListEl.appendChild(createSupplementCard(supp, true, currentDayOfWeek));
      });
    }

    // Render VIEW 2: All Registered Supplements
    const allListEl = document.getElementById('all-supp-list');
    allListEl.innerHTML = '';
    supplements.forEach(supp => {
      const isTakenToday = supp.takenDates && supp.takenDates.includes(todayStr);
      allListEl.appendChild(createSupplementCard(supp, isTakenToday, currentDayOfWeek, true));
    });
  }

  function createSupplementCard(supp, isTakenToday, currentDayOfWeek, isAllView = false) {
    const card = document.createElement('div');
    card.className = `supplement-card ${isTakenToday ? 'is-taken' : ''}`;
    card.dataset.id = supp.id;

    // Time display format
    let timeLabel = supp.timeType;
    if (supp.timeType === '직접입력' && supp.customTime) {
      timeLabel = `⏰ ${supp.customTime}`;
    }

    // Days pill rendering
    const dayPillsHtml = [1, 2, 3, 4, 5, 6, 0].map(dayNum => {
      const isScheduled = supp.days && supp.days.includes(dayNum);
      const isToday = dayNum === currentDayOfWeek;
      let classes = 'day-pill';
      if (isScheduled) classes += ' active';
      if (isToday) classes += ' today';
      return `<span class="${classes}" title="${DAYS_KO[dayNum]}요일">${DAYS_KO[dayNum]}</span>`;
    }).join('');

    card.innerHTML = `
      <div class="supp-card-header">
        <div class="supp-info">
          <h4>${escapeHTML(supp.name)}</h4>
          <span class="supp-dosage"><i class="fa-solid fa-prescription-bottle"></i> ${escapeHTML(supp.dosage)}</span>
        </div>
        <div class="supp-actions-inline">
          <button class="icon-btn edit-btn" data-action="edit-supp" title="영양제 수정">
            <i class="fa-solid fa-pen"></i>
          </button>
          <button class="icon-btn delete-btn" data-action="delete-supp" title="영양제 삭제">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        </div>
      </div>

      <div class="supp-meta">
        <div class="supp-time">
          <i class="fa-regular fa-clock"></i> ${escapeHTML(timeLabel)}
        </div>
        <div class="supp-days-list">
          ${dayPillsHtml}
        </div>
        ${supp.memo ? `<div class="supp-memo-text"><i class="fa-regular fa-lightbulb"></i> ${escapeHTML(supp.memo)}</div>` : ''}
      </div>

      <div class="supp-card-footer">
        ${isTakenToday ? `
          <button class="btn-take-supp untake-action" data-action="toggle-take-supp" title="복용 취소">
            <i class="fa-solid fa-rotate-left"></i> 복용 완료 취소
          </button>
        ` : `
          <button class="btn-take-supp take-action" data-action="toggle-take-supp" title="오늘 복용 완료 체크">
            <i class="fa-solid fa-check"></i> 복용 완료
          </button>
        `}
      </div>
    `;

    // Event listeners
    const takeBtn = card.querySelector('[data-action="toggle-take-supp"]');
    takeBtn.addEventListener('click', () => {
      toggleSupplementTaken(supp.id);
    });

    const editBtn = card.querySelector('[data-action="edit-supp"]');
    editBtn.addEventListener('click', () => {
      openSupplementModal(supp);
    });

    const deleteBtn = card.querySelector('[data-action="delete-supp"]');
    deleteBtn.addEventListener('click', () => {
      openDeleteModal('supplement', supp.id, `"${supp.name}" 영양제를 삭제하시겠습니까?`);
    });

    return card;
  }

  function toggleSupplementTaken(id) {
    const supp = supplements.find(s => s.id === id);
    if (!supp) return;

    const todayStr = getTodayDateString();
    if (!supp.takenDates) {
      supp.takenDates = [];
    }

    const isAlreadyTaken = supp.takenDates.includes(todayStr);

    if (isAlreadyTaken) {
      // Untake
      supp.takenDates = supp.takenDates.filter(d => d !== todayStr);
      showToast(`'${supp.name}' 복용 체크가 취소되었습니다.`, 'info');
    } else {
      // Take (prevent duplicate by pushing unique today date)
      supp.takenDates.push(todayStr);
      showToast(`'${supp.name}' 복용 완료! 건강한 하루 되세요 ✨`, 'success');

      // Check if all today's supplements are taken
      const currentDayOfWeek = new Date().getDay();
      const todaySupps = supplements.filter(s => s.days && s.days.includes(currentDayOfWeek));
      if (todaySupps.length > 0 && todaySupps.every(s => s.takenDates && s.takenDates.includes(todayStr))) {
        triggerConfetti();
      }
    }

    saveSupplements();
    renderSupplements();
  }

  function openSupplementModal(suppToEdit = null) {
    const modal = document.getElementById('supplement-modal');
    const form = document.getElementById('supplement-form');
    const titleEl = document.getElementById('supp-modal-title');
    const idInput = document.getElementById('supp-id');
    const nameInput = document.getElementById('supp-name');
    const dosageInput = document.getElementById('supp-dosage');
    const timeTypeSelect = document.getElementById('supp-time-type');
    const customTimeWrap = document.getElementById('supp-custom-time-wrap');
    const customTimeInput = document.getElementById('supp-custom-time');
    const memoInput = document.getElementById('supp-memo');
    const dayCheckboxes = form.querySelectorAll('input[name="supp-day"]');

    form.reset();

    if (suppToEdit) {
      titleEl.innerHTML = '<i class="fa-solid fa-pen-to-square"></i> 영양제 정보 수정';
      idInput.value = suppToEdit.id;
      nameInput.value = suppToEdit.name;
      dosageInput.value = suppToEdit.dosage;
      timeTypeSelect.value = suppToEdit.timeType || '아침 식후';
      customTimeInput.value = suppToEdit.customTime || '';
      memoInput.value = suppToEdit.memo || '';

      // Check days
      const days = suppToEdit.days || [1, 2, 3, 4, 5, 6, 0];
      dayCheckboxes.forEach(cb => {
        cb.checked = days.includes(parseInt(cb.value));
      });
    } else {
      titleEl.innerHTML = '<i class="fa-solid fa-pills"></i> 새 영양제 등록';
      idInput.value = '';
      timeTypeSelect.value = '아침 식후';
      customTimeInput.value = '';
      dayCheckboxes.forEach(cb => cb.checked = true); // Default all days
    }

    // Toggle custom time input visibility
    if (timeTypeSelect.value === '직접입력') {
      customTimeWrap.classList.remove('hidden');
    } else {
      customTimeWrap.classList.add('hidden');
    }

    modal.classList.add('show');
    nameInput.focus();
  }

  function handleSupplementFormSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('supp-id').value;
    const name = document.getElementById('supp-name').value.trim();
    const dosage = document.getElementById('supp-dosage').value.trim();
    const timeType = document.getElementById('supp-time-type').value;
    const customTime = document.getElementById('supp-custom-time').value;
    const memo = document.getElementById('supp-memo').value.trim();

    // Collect selected days
    const form = document.getElementById('supplement-form');
    const checkedDays = Array.from(form.querySelectorAll('input[name="supp-day"]:checked')).map(cb => parseInt(cb.value));

    if (!name || !dosage) {
      showToast('영양제 이름과 복용량을 입력해주세요.', 'danger');
      return;
    }

    if (checkedDays.length === 0) {
      showToast('최소 하루 이상의 복용 요일을 선택해주세요.', 'danger');
      return;
    }

    if (id) {
      // Edit existing
      const existing = supplements.find(s => s.id === id);
      if (existing) {
        existing.name = name;
        existing.dosage = dosage;
        existing.timeType = timeType;
        existing.customTime = timeType === '직접입력' ? customTime : '';
        existing.days = checkedDays;
        existing.memo = memo;
        showToast('영양제 정보가 수정되었습니다.', 'success');
      }
    } else {
      // Add new
      const newSupp = {
        id: generateId(),
        name,
        dosage,
        timeType,
        customTime: timeType === '직접입력' ? customTime : '',
        days: checkedDays,
        memo,
        takenDates: [],
        createdAt: Date.now()
      };
      supplements.push(newSupp);
      showToast('새 영양제가 등록되었습니다!', 'success');
    }

    saveSupplements();
    renderSupplements();
    closeAllModals();
  }

  // ==========================================
  // 9. DELETE CONFIRMATION MODAL
  // ==========================================
  function openDeleteModal(type, id, message) {
    pendingDeleteTarget = { type, id };
    const modal = document.getElementById('delete-modal');
    const msgEl = document.getElementById('delete-message');
    if (msgEl) msgEl.textContent = message;
    if (modal) modal.classList.add('show');
  }

  function handleConfirmDelete() {
    if (!pendingDeleteTarget) return;

    const { type, id } = pendingDeleteTarget;

    if (type === 'todo') {
      todos = todos.filter(t => t.id !== id);
      saveTodos();
      renderTodos();
      showToast('할 일이 삭제되었습니다.', 'info');
    } else if (type === 'supplement') {
      supplements = supplements.filter(s => s.id !== id);
      saveSupplements();
      renderSupplements();
      showToast('영양제가 삭제되었습니다.', 'info');
    }

    pendingDeleteTarget = null;
    closeAllModals();
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach(modal => {
      modal.classList.remove('show');
    });
  }

  // ==========================================
  // 10. EVENT LISTENERS SETUP
  // ==========================================
  function setupEventListeners() {
    // 1. Todo Actions
    document.getElementById('open-add-todo-btn')?.addEventListener('click', () => openTodoModal());
    document.getElementById('empty-add-todo-btn')?.addEventListener('click', () => openTodoModal());
    document.getElementById('todo-form')?.addEventListener('submit', handleTodoFormSubmit);

    // Todo Filter Chips
    document.querySelectorAll('.filter-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        currentTodoFilter = chip.dataset.filter;
        renderTodos();
      });
    });

    // Todo Category Filter
    document.getElementById('todo-category-filter')?.addEventListener('change', (e) => {
      currentCategoryFilter = e.target.value;
      renderTodos();
    });

    // 2. Supplement Actions
    document.getElementById('open-add-supp-btn')?.addEventListener('click', () => openSupplementModal());
    document.getElementById('empty-add-supp-btn')?.addEventListener('click', () => openSupplementModal());
    document.getElementById('supplement-form')?.addEventListener('submit', handleSupplementFormSubmit);

    // Supplement Time Select Change
    const suppTimeTypeSelect = document.getElementById('supp-time-type');
    const customTimeWrap = document.getElementById('supp-custom-time-wrap');
    suppTimeTypeSelect?.addEventListener('change', (e) => {
      if (e.target.value === '직접입력') {
        customTimeWrap.classList.remove('hidden');
      } else {
        customTimeWrap.classList.add('hidden');
      }
    });

    // Quick Day Selectors
    document.getElementById('btn-select-all-days')?.addEventListener('click', () => {
      document.querySelectorAll('#supplement-form input[name="supp-day"]').forEach(cb => cb.checked = true);
    });

    document.getElementById('btn-select-weekdays')?.addEventListener('click', () => {
      document.querySelectorAll('#supplement-form input[name="supp-day"]').forEach(cb => {
        const val = parseInt(cb.value);
        cb.checked = (val >= 1 && val <= 5);
      });
    });

    document.getElementById('btn-select-weekends')?.addEventListener('click', () => {
      document.querySelectorAll('#supplement-form input[name="supp-day"]').forEach(cb => {
        const val = parseInt(cb.value);
        cb.checked = (val === 0 || val === 6);
      });
    });

    // 3. Modal Close Triggers
    document.querySelectorAll('[data-close-modal]').forEach(btn => {
      btn.addEventListener('click', closeAllModals);
    });

    document.querySelectorAll('.modal-overlay').forEach(overlay => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeAllModals();
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllModals();
    });

    // 4. Delete Confirmation
    document.getElementById('confirm-delete-btn')?.addEventListener('click', handleConfirmDelete);
  }

  // ==========================================
  // 11. INITIALIZATION
  // ==========================================
  function init() {
    loadData();
    initClock();
    initTabs();
    setupEventListeners();
    renderTodos();
    renderSupplements();
  }

  // Run on DOM Ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
