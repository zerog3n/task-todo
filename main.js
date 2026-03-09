// State management
const STORAGE_KEY = 'kanban-todos';

let tasks = [];
let editingTaskId = null;

// DOM Elements
const addTaskBtn = document.getElementById('add-task-btn');
const importBtn = document.getElementById('import-btn');
const exportBtn = document.getElementById('export-btn');
const clearBtn = document.getElementById('clear-btn');
const importFile = document.getElementById('import-file');
const taskModal = document.getElementById('task-modal');
const modalTitle = document.getElementById('modal-title');
const taskForm = document.getElementById('task-form');
const cancelBtn = document.getElementById('cancel-btn');
const taskIdInput = document.getElementById('task-id');
const taskTitleInput = document.getElementById('task-title');
const taskDescriptionInput = document.getElementById('task-description');
const taskPriorityInput = document.getElementById('task-priority');
const taskDueDateInput = document.getElementById('task-due-date');
const taskLists = document.querySelectorAll('.task-list');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadTasks();
    renderAllTasks();
    setupEventListeners();
    setupDragAndDrop();
});

// Event Listeners
function setupEventListeners() {
    addTaskBtn.addEventListener('click', () => openModal());
    importBtn.addEventListener('click', () => importFile.click());
    exportBtn.addEventListener('click', exportTasks);
    clearBtn.addEventListener('click', clearAllTasks);
    importFile.addEventListener('change', importTasks);
    taskForm.addEventListener('submit', handleFormSubmit);
    cancelBtn.addEventListener('click', closeModal);
    taskModal.addEventListener('click', (e) => {
        if (e.target === taskModal) closeModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
    });
}

// Local Storage
function loadTasks() {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        tasks = stored ? JSON.parse(stored) : [];
    } catch (e) {
        console.error('Failed to load tasks:', e);
        tasks = [];
    }
}

function saveTasks() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    } catch (e) {
        console.error('Failed to save tasks:', e);
    }
}

// Task CRUD
function createTask(data) {
    const task = {
        id: Date.now().toString(36) + Math.random().toString(36).substr(2),
        title: data.title,
        description: data.description || '',
        priority: data.priority || 'medium',
        dueDate: data.dueDate || null,
        status: data.status || 'todo',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    tasks.push(task);
    saveTasks();
    return task;
}

function updateTask(id, data) {
    const index = tasks.findIndex(t => t.id === id);
    if (index !== -1) {
        tasks[index] = {
            ...tasks[index],
            ...data,
            updatedAt: new Date().toISOString()
        };
        saveTasks();
        return tasks[index];
    }
    return null;
}

function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    saveTasks();
}

function getTasksByStatus(status) {
    return tasks.filter(t => t.status === status);
}

// Rendering
function renderAllTasks() {
    ['todo', 'in-progress', 'done'].forEach(status => {
        const list = document.querySelector(`.task-list[data-status="${status}"]`);
        const statusTasks = getTasksByStatus(status);
        list.innerHTML = statusTasks.map(task => createTaskCard(task)).join('');
        updateTaskCount(status, statusTasks.length);
    });
    attachTaskEventListeners();
}

function createTaskCard(task) {
    const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';
    const formattedDate = task.dueDate ? formatDate(task.dueDate) : '';

    return `
        <div class="task-card priority-${task.priority}" data-id="${task.id}" draggable="true">
            <div class="task-card-header">
                <span class="task-title">${escapeHtml(task.title)}</span>
                <div class="task-actions">
                    <button class="edit-btn" title="Edit" data-id="${task.id}">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                            <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
                        </svg>
                    </button>
                    <button class="delete-btn" title="Delete" data-id="${task.id}">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                            <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
                        </svg>
                    </button>
                </div>
            </div>
            ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
            <div class="task-meta">
                <span class="task-priority ${task.priority}">${task.priority}</span>
                ${formattedDate ? `<span class="task-due-date ${isOverdue ? 'overdue' : ''}">
                    <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
                        <path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM9 10H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2z"/>
                    </svg>
                    ${formattedDate}
                </span>` : ''}
            </div>
        </div>
    `;
}

function updateTaskCount(status, count) {
    const countEl = document.querySelector(`.task-count[data-count="${status}"]`);
    if (countEl) countEl.textContent = count;
}

function attachTaskEventListeners() {
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const task = tasks.find(t => t.id === btn.dataset.id);
            if (task) openModal(task);
        });
    });

    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (confirm('Delete this task?')) {
                deleteTask(btn.dataset.id);
                renderAllTasks();
            }
        });
    });
}

// Modal
function openModal(task = null) {
    editingTaskId = task ? task.id : null;
    modalTitle.textContent = task ? 'Edit Task' : 'Add Task';

    taskTitleInput.value = task ? task.title : '';
    taskDescriptionInput.value = task ? task.description : '';
    taskPriorityInput.value = task ? task.priority : 'medium';
    taskDueDateInput.value = task ? task.dueDate || '' : '';

    taskModal.classList.remove('hidden');
    taskTitleInput.focus();
}

function closeModal() {
    taskModal.classList.add('hidden');
    taskForm.reset();
    editingTaskId = null;
}

function handleFormSubmit(e) {
    e.preventDefault();

    const data = {
        title: taskTitleInput.value.trim(),
        description: taskDescriptionInput.value.trim(),
        priority: taskPriorityInput.value,
        dueDate: taskDueDateInput.value || null
    };

    if (!data.title) return;

    if (editingTaskId) {
        updateTask(editingTaskId, data);
    } else {
        createTask(data);
    }

    closeModal();
    renderAllTasks();
}

// Drag and Drop
function setupDragAndDrop() {
    taskLists.forEach(list => {
        list.addEventListener('dragover', handleDragOver);
        list.addEventListener('dragenter', handleDragEnter);
        list.addEventListener('dragleave', handleDragLeave);
        list.addEventListener('drop', handleDrop);
    });

    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('dragend', handleDragEnd);
}

function handleDragStart(e) {
    if (!e.target.classList.contains('task-card')) return;
    e.target.classList.add('dragging');
    e.dataTransfer.setData('text/plain', e.target.dataset.id);
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragEnd(e) {
    if (!e.target.classList.contains('task-card')) return;
    e.target.classList.remove('dragging');
    document.querySelectorAll('.task-list').forEach(list => {
        list.classList.remove('drag-over');
    });
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

function handleDragEnter(e) {
    e.preventDefault();
    if (e.currentTarget.classList.contains('task-list')) {
        e.currentTarget.classList.add('drag-over');
    }
}

function handleDragLeave(e) {
    if (e.currentTarget.classList.contains('task-list') &&
        !e.currentTarget.contains(e.relatedTarget)) {
        e.currentTarget.classList.remove('drag-over');
    }
}

function handleDrop(e) {
    e.preventDefault();
    const taskList = e.currentTarget;
    taskList.classList.remove('drag-over');

    const taskId = e.dataTransfer.getData('text/plain');
    const newStatus = taskList.dataset.status;

    if (taskId && newStatus) {
        updateTask(taskId, { status: newStatus });
        renderAllTasks();
    }
}

// Import/Export
function exportTasks() {
    const data = {
        version: 1,
        exportedAt: new Date().toISOString(),
        tasks: tasks
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kanban-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function importTasks(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const data = JSON.parse(event.target.result);

            if (data.tasks && Array.isArray(data.tasks)) {
                const confirmMsg = tasks.length > 0
                    ? 'This will replace all existing tasks. Continue?'
                    : 'Import tasks from this file?';

                if (confirm(confirmMsg)) {
                    tasks = data.tasks;
                    saveTasks();
                    renderAllTasks();
                }
            } else {
                alert('Invalid file format');
            }
        } catch (err) {
            console.error('Import error:', err);
            alert('Failed to import file. Please check the file format.');
        }
    };
    reader.readAsText(file);
    e.target.value = '';
}

function clearAllTasks() {
    if (tasks.length === 0) {
        alert('No tasks to clear');
        return;
    }

    if (confirm('Are you sure you want to delete all tasks? This cannot be undone.')) {
        tasks = [];
        saveTasks();
        renderAllTasks();
    }
}

// Utility Functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
        return 'Today';
    } else if (date.toDateString() === tomorrow.toDateString()) {
        return 'Tomorrow';
    } else {
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
}
