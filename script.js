const statusOrder = ['todo', 'doing', 'done'];
const storageKey = 'focus-board-tasks';
const layoutKey = 'focus-board-layout';
let tasks = loadTasks();
let nextId = tasks.reduce((maxId, task) => Math.max(maxId, task.id), 0) + 1;
let draggedTaskId = null;

const boardEl = document.getElementById('board');
const layoutToggle = document.getElementById('layout-toggle');
const layoutToggleIcon = document.querySelector('.layout-toggle-icon');
const template = document.getElementById('task-template');

function loadLayoutPreference() {
  return localStorage.getItem(layoutKey) === 'stacked';
}

function saveLayoutPreference(isStacked) {
  localStorage.setItem(layoutKey, isStacked ? 'stacked' : 'row');
}

function updateLayoutButton(isStacked) {
  layoutToggle.classList.toggle('is-stacked', isStacked);
  layoutToggle.setAttribute('aria-pressed', String(isStacked));
  layoutToggle.setAttribute('aria-label', isStacked ? 'Switch to row layout' : 'Switch to stacked layout');
  layoutToggle.setAttribute('title', isStacked ? 'Switch to row layout' : 'Switch to stacked layout');
  if (layoutToggleIcon) {
    layoutToggleIcon.textContent = isStacked ? '☰' : '▦';
  }
}

function applyLayout(isStacked) {
  boardEl.classList.toggle('is-stacked', isStacked);
  updateLayoutButton(isStacked);
  saveLayoutPreference(isStacked);
}

function setupDropZones() {
  statusOrder.forEach(status => {
    const listEl = document.getElementById(`list-${status}`);

    listEl.addEventListener('dragover', event => {
      event.preventDefault();
      listEl.classList.add('is-drop-target');
    });

    listEl.addEventListener('dragleave', () => {
      listEl.classList.remove('is-drop-target');
    });

    listEl.addEventListener('drop', event => {
      event.preventDefault();
      listEl.classList.remove('is-drop-target');
      const taskId = Number(event.dataTransfer.getData('text/plain') || draggedTaskId);
      if (!taskId) return;
      setTaskStatus(taskId, status);
    });
  });
}

function loadTasks() {
  try {
    const stored = localStorage.getItem(storageKey);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(storageKey, JSON.stringify(tasks));
}

function addTask(text) {
  tasks.push({ id: nextId++, text, status: 'todo' });
  saveTasks();
  render();
}

function moveTask(id, direction) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  const currentIndex = statusOrder.indexOf(task.status);
  const nextIndex = currentIndex + direction;
  if (nextIndex >= 0 && nextIndex < statusOrder.length) {
    task.status = statusOrder[nextIndex];
    saveTasks();
    render();
  }
}

function setTaskStatus(id, status) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.status = status;
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  render();
}

function editTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  const nextText = window.prompt('Edit task', task.text);
  if (nextText === null) return;

  const trimmed = nextText.trim();
  if (!trimmed) return;

  task.text = trimmed;
  saveTasks();
  render();
}

function buildTaskCard(task) {
  const node = template.content.cloneNode(true);
  const article = node.querySelector('.task');
  const textEl = node.querySelector('.task-text');
  const backBtn = node.querySelector('.btn-back');
  const forwardBtn = node.querySelector('.btn-forward');
  const deleteBtn = node.querySelector('.btn-delete');
  const editBtn = node.querySelector('.btn-edit');

  textEl.textContent = task.text;
  article.draggable = true;
  article.dataset.taskId = task.id;
  article.setAttribute('tabindex', '0');
  article.setAttribute('role', 'button');
  article.setAttribute('aria-label', `Task: ${task.text}`);

  if (task.status === 'todo') backBtn.style.visibility = 'hidden';
  if (task.status === 'done') forwardBtn.style.visibility = 'hidden';

  [backBtn, forwardBtn, deleteBtn, editBtn].forEach(button => {
    button.addEventListener('pointerdown', event => event.stopPropagation());
    button.addEventListener('click', event => event.stopPropagation());
  });

  article.addEventListener('dblclick', () => editTask(task.id));
  article.addEventListener('keydown', event => {
    if (event.key === 'Enter') editTask(task.id);
    if (event.key === 'Delete' || event.key === 'Backspace') deleteTask(task.id);
    if (event.key === 'ArrowLeft') moveTask(task.id, -1);
    if (event.key === 'ArrowRight') moveTask(task.id, 1);
  });

  article.addEventListener('dragstart', event => {
    if (event.target.closest('.task-actions')) {
      event.preventDefault();
      return;
    }
    draggedTaskId = task.id;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(task.id));
    article.classList.add('is-dragging');
  });

  article.addEventListener('dragend', () => {
    draggedTaskId = null;
    article.classList.remove('is-dragging');
  });

  backBtn.addEventListener('click', () => moveTask(task.id, -1));
  forwardBtn.addEventListener('click', () => moveTask(task.id, 1));
  deleteBtn.addEventListener('click', () => deleteTask(task.id));
  editBtn.addEventListener('click', () => editTask(task.id));

  return node;
}

function render() {
  statusOrder.forEach(status => {
    const listEl = document.getElementById(`list-${status}`);
    const countEl = document.getElementById(`count-${status}`);
    const columnTasks = tasks.filter(t => t.status === status);

    listEl.innerHTML = '';
    countEl.textContent = columnTasks.length;

    if (columnTasks.length === 0) {
      const hint = document.createElement('p');
      hint.className = 'empty-hint';
      hint.textContent = 'Nothing here yet';
      listEl.appendChild(hint);
      return;
    }

    columnTasks.forEach(task => {
      listEl.appendChild(buildTaskCard(task));
    });
  });
}

document.getElementById('form-todo').addEventListener('submit', event => {
  event.preventDefault();
  const input = event.target.querySelector('input');
  const value = input.value.trim();
  if (value) {
    addTask(value);
    input.value = '';
  }
});
layoutToggle.addEventListener('click', () => {
  applyLayout(!boardEl.classList.contains('is-stacked'));
});
setupDropZones();
applyLayout(loadLayoutPreference());
render();
