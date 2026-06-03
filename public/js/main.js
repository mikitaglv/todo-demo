document.addEventListener('DOMContentLoaded', () => {
  const todoForm = document.getElementById('todo-form');
  const todoList = document.getElementById('todo-list');
  const emptyState = document.getElementById('empty-state');
  const filterButtons = document.querySelectorAll('.filter-btn');
  const editModal = document.getElementById('edit-modal');
  const editForm = document.getElementById('edit-form');
  const modalClose = document.querySelector('.modal-close');

  let currentFilter = 'all';

  function updateEmptyState() {
    const items = todoList.querySelectorAll('.todo-item');
    emptyState.style.display = items.length === 0 ? '' : 'none';
  }

  function createTodoElement(todo) {
    const div = document.createElement('div');
    div.className = `todo-item${todo.status === 'completed' ? ' completed' : ''}`;
    div.dataset.id = todo.id;

    const dueDate = todo.due_date ? new Date(todo.due_date).toLocaleDateString() : null;
    const completedAt = todo.completed_at ? new Date(todo.completed_at).toLocaleDateString() : null;

    div.innerHTML = `
      <div class="todo-check">
        <input type="checkbox" class="todo-toggle" ${todo.status === 'completed' ? 'checked' : ''}>
      </div>
      <div class="todo-content">
        <div class="todo-title">${escapeHtml(todo.title)}</div>
        ${todo.description ? `<div class="todo-desc">${escapeHtml(todo.description)}</div>` : ''}
        <div class="todo-meta">
          <span>Created: ${new Date(todo.created_at).toLocaleDateString()}</span>
          ${dueDate ? `<span class="due-date">Due: ${dueDate}</span>` : ''}
          ${completedAt ? `<span>Completed: ${completedAt}</span>` : ''}
        </div>
      </div>
      <div class="todo-actions">
        <button class="btn-edit" title="Edit">&#9998;</button>
        <button class="btn-delete" title="Delete">&times;</button>
      </div>
    `;

    const toggle = div.querySelector('.todo-toggle');
    toggle.addEventListener('change', () => {
      const newStatus = toggle.checked ? 'completed' : 'pending';
      updateTodo(todo.id, { status: newStatus });
    });

    div.querySelector('.btn-delete').addEventListener('click', () => {
      deleteTodo(todo.id);
    });

    div.querySelector('.btn-edit').addEventListener('click', () => {
      openEditModal(todo);
    });

    return div;
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  async function fetchTodos(filter) {
    try {
      const url = filter === 'all' ? '/todos/filter/all' : `/todos/filter/${filter}`;
      const response = await fetch(url);
      const todos = await response.json();
      todoList.innerHTML = '';
      todos.forEach(todo => {
        todoList.appendChild(createTodoElement(todo));
      });
      updateEmptyState();
    } catch (err) {
      console.error('Error fetching todos:', err);
    }
  }

  async function addTodo(title, description, dueDate) {
    try {
      const response = await fetch('/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, description, due_date: dueDate || null })
      });
      if (!response.ok) {
        const err = await response.json();
        alert(err.error);
        return;
      }
      const todo = await response.json();
      if (currentFilter === 'all' || currentFilter === todo.status) {
        todoList.prepend(createTodoElement(todo));
      }
      updateEmptyState();
    } catch (err) {
      console.error('Error adding todo:', err);
    }
  }

  async function updateTodo(id, data) {
    try {
      const response = await fetch(`/todos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        const err = await response.json();
        alert(err.error);
        return;
      }
      const updated = await response.json();
      const item = todoList.querySelector(`[data-id="${id}"]`);
      if (item) {
        if (currentFilter === 'all' || currentFilter === updated.status) {
          item.replaceWith(createTodoElement(updated));
        } else {
          item.remove();
        }
      }
      updateEmptyState();
    } catch (err) {
      console.error('Error updating todo:', err);
    }
  }

  async function deleteTodo(id) {
    if (!confirm('Delete this task?')) return;
    try {
      const response = await fetch(`/todos/${id}`, { method: 'DELETE' });
      if (!response.ok) return;
      const item = todoList.querySelector(`[data-id="${id}"]`);
      if (item) item.remove();
      updateEmptyState();
    } catch (err) {
      console.error('Error deleting todo:', err);
    }
  }

  function openEditModal(todo) {
    document.getElementById('edit-id').value = todo.id;
    document.getElementById('edit-title').value = todo.title;
    document.getElementById('edit-description').value = todo.description || '';
    document.getElementById('edit-due-date').value = todo.due_date || '';
    document.getElementById('edit-status').checked = todo.status === 'completed';
    editModal.style.display = 'flex';
  }

  todoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('todo-title').value.trim();
    const description = document.getElementById('todo-description').value.trim();
    const dueDate = document.getElementById('todo-due-date').value;
    if (!title) return;
    addTodo(title, description, dueDate);
    todoForm.reset();
  });

  editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('edit-id').value;
    const title = document.getElementById('edit-title').value.trim();
    const description = document.getElementById('edit-description').value.trim();
    const dueDate = document.getElementById('edit-due-date').value;
    const status = document.getElementById('edit-status').checked ? 'completed' : 'pending';
    if (!title) return;
    await updateTodo(id, { title, description, due_date: dueDate || null, status });
    editModal.style.display = 'none';
  });

  modalClose.addEventListener('click', () => {
    editModal.style.display = 'none';
  });

  editModal.addEventListener('click', (e) => {
    if (e.target === editModal) editModal.style.display = 'none';
  });

  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      fetchTodos(currentFilter);
    });
  });
});
