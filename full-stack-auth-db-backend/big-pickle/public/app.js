// ---------- Auth ----------
const API = '/api';
let isLogin = true;

function getToken() { return localStorage.getItem('token'); }
function setToken(t) { localStorage.setItem('token', t); }
function clearToken() { localStorage.removeItem('token'); }

function showMsg(msg, type) {
  const el = document.getElementById('msg');
  if (!el) return;
  el.textContent = msg;
  el.className = 'msg ' + type;
}

function toggleAuth() {
  isLogin = !isLogin;
  document.getElementById('authTitle').textContent = isLogin ? 'Sign In' : 'Sign Up';
  document.getElementById('authSubtitle').textContent = isLogin
    ? 'Welcome back! Sign in to manage your tasks.'
    : 'Create an account to get started.';
  document.getElementById('nameGroup').style.display = isLogin ? 'none' : 'block';
  document.getElementById('submitBtn').textContent = isLogin ? 'Sign In' : 'Sign Up';
  document.getElementById('switchText').textContent = isLogin
    ? "Don't have an account?"
    : 'Already have an account?';
  document.getElementById('switchLink').textContent = isLogin ? 'Sign Up' : 'Sign In';
  document.getElementById('msg').className = 'msg';
}

async function handleAuth(e) {
  e.preventDefault();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const name = document.getElementById('name')?.value?.trim();

  if (!email || !password) return showMsg('Please fill in all fields', 'error');
  if (!isLogin && (!name || password.length < 6))
    return showMsg(isLogin ? '' : 'Name required and password must be at least 6 characters', 'error');

  const url = isLogin ? `${API}/login` : `${API}/register`;
  const body = isLogin ? { email, password } : { email, password, name };

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) return showMsg(data.error, 'error');
    setToken(data.token);
    window.location.href = '/dashboard.html';
  } catch {
    showMsg('Network error. Please try again.', 'error');
  }
}

// ---------- Dashboard ----------
async function api(path, options = {}) {
  const token = getToken();
  if (!token) { window.location.href = '/'; return; }
  const res = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...options.headers },
  });
  if (res.status === 401) { clearToken(); window.location.href = '/'; return; }
  return res.json();
}

function renderTask(task) {
  const li = document.createElement('li');
  li.className = 'task-item' + (task.completed ? ' completed' : '');
  li.dataset.id = task.id;
  li.innerHTML = `
    <input type="checkbox" class="task-check" ${task.completed ? 'checked' : ''}>
    <div class="task-content">
      <div class="task-title">${esc(task.title)}</div>
      ${task.description ? `<div class="task-desc">${esc(task.description)}</div>` : ''}
    </div>
    <div class="task-actions">
      <button class="edit-btn">Edit</button>
      <button class="delete-btn">Delete</button>
    </div>`;
  return li;
}

function esc(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function startEdit(li, taskId) {
  const content = li.querySelector('.task-content');
  const actions = li.querySelector('.task-actions');
  const title = content.querySelector('.task-title').textContent;
  const desc = content.querySelector('.task-desc')?.textContent || '';

  content.innerHTML = `
    <div class="edit-inline">
      <input type="text" class="edit-title" value="${esc(title)}">
      <textarea class="edit-desc" rows="2">${esc(desc)}</textarea>
      <div class="edit-actions">
        <button class="btn btn-primary btn-sm save-edit">Save</button>
        <button class="btn btn-outline btn-sm cancel-edit">Cancel</button>
      </div>
    </div>`;

  actions.style.display = 'none';

  content.querySelector('.save-edit').onclick = async () => {
    const newTitle = content.querySelector('.edit-title').value.trim();
    const newDesc = content.querySelector('.edit-desc').value.trim();
    if (!newTitle) return;
    const data = await api(`/tasks/${taskId}`, {
      method: 'PUT',
      body: JSON.stringify({ title: newTitle, description: newDesc }),
    });
    if (data.task) {
      const newLi = renderTask(data.task);
      li.replaceWith(newLi);
      attachTaskEvents(newLi);
    }
  };

  content.querySelector('.cancel-edit').onclick = () => {
    li.replaceWith(renderTask({ id: taskId, title, description: desc, completed: li.classList.contains('completed') }));
    attachTaskEvents(document.querySelector(`[data-id="${taskId}"]`));
  };
}

function attachTaskEvents(li) {
  const id = li.dataset.id;
  const check = li.querySelector('.task-check');
  const editBtn = li.querySelector('.edit-btn');
  const delBtn = li.querySelector('.delete-btn');

  check.onchange = async () => {
    const data = await api(`/tasks/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ completed: check.checked }),
    });
    if (data.task) {
      li.className = 'task-item' + (data.task.completed ? ' completed' : '');
    }
  };

  editBtn.onclick = () => startEdit(li, id);
  delBtn.onclick = async () => {
    await api(`/tasks/${id}`, { method: 'DELETE' });
    li.remove();
    toggleEmpty();
  };
}

function toggleEmpty() {
  const list = document.getElementById('taskList');
  const empty = document.getElementById('emptyState');
  empty.style.display = list.children.length === 0 ? 'block' : 'none';
}

async function loadTasks() {
  document.getElementById('loading').style.display = 'block';
  const data = await api('/tasks');
  document.getElementById('loading').style.display = 'none';
  const list = document.getElementById('taskList');
  list.innerHTML = '';
  if (data.tasks && data.tasks.length > 0) {
    data.tasks.forEach(t => {
      const li = renderTask(t);
      attachTaskEvents(li);
      list.appendChild(li);
    });
  }
  toggleEmpty();
}

// ---------- Init ----------
document.addEventListener('DOMContentLoaded', () => {
  // Auth page
  const authForm = document.getElementById('authForm');
  if (authForm) {
    const switchLink = document.getElementById('switchLink');
    switchLink.onclick = toggleAuth;
    authForm.onsubmit = handleAuth;
    if (getToken()) { window.location.href = '/dashboard.html'; return; }
  }

  // Dashboard page
  if (document.getElementById('dashboard')) {
    if (!getToken()) { window.location.href = '/'; return; }

    api('/me').then(data => {
      document.getElementById('userName').textContent = data.user?.name || '';
    });

    loadTasks();

    document.getElementById('addTaskBtn').onclick = async () => {
      const input = document.getElementById('taskInput');
      const title = input.value.trim();
      if (!title) return;
      const data = await api('/tasks', {
        method: 'POST',
        body: JSON.stringify({ title }),
      });
      if (data.task) {
        const li = renderTask(data.task);
        attachTaskEvents(li);
        document.getElementById('taskList').prepend(li);
        input.value = '';
        input.focus();
        toggleEmpty();
      }
    };

    document.getElementById('taskInput').onkeydown = e => {
      if (e.key === 'Enter') document.getElementById('addTaskBtn').click();
    };

    document.getElementById('logoutBtn').onclick = () => {
      clearToken();
      window.location.href = '/';
    };
  }
});
