const express = require('express');
const { query, run, get } = require('../db/database');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/', async (req, res) => {
  try {
    const todos = await query(
      'SELECT * FROM todos WHERE user_id = ? ORDER BY created_at DESC',
      [req.session.userId]
    );
    res.render('todos', {
      todos,
      username: req.session.username,
      currentFilter: 'all',
      error: null
    });
  } catch (err) {
    console.error('Error fetching todos:', err);
    res.render('todos', {
      todos: [],
      username: req.session.username,
      currentFilter: 'all',
      error: 'Failed to load todos'
    });
  }
});

router.post('/', async (req, res) => {
  try {
    const { title, description, due_date } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }
    const result = await run(
      'INSERT INTO todos (user_id, title, description, due_date) VALUES (?, ?, ?, ?)',
      [req.session.userId, title.trim(), description || null, due_date || null]
    );
    const todo = await get('SELECT * FROM todos WHERE id = ?', [result.id]);
    res.status(201).json(todo);
  } catch (err) {
    console.error('Error creating todo:', err);
    res.status(500).json({ error: 'Failed to create todo' });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, status } = req.body;
    const todo = await get('SELECT * FROM todos WHERE id = ? AND user_id = ?', [id, req.session.userId]);
    if (!todo) {
      return res.status(404).json({ error: 'Todo not found' });
    }
    const newTitle = title !== undefined ? title.trim() : todo.title;
    const newDescription = description !== undefined ? description : todo.description;
    let newStatus = status !== undefined ? status : todo.status;
    let completedAt = todo.completed_at;
    if (newStatus === 'completed' && todo.status !== 'completed') {
      completedAt = new Date().toISOString();
    } else if (newStatus === 'pending') {
      completedAt = null;
    }
    if (!newTitle) {
      return res.status(400).json({ error: 'Title is required' });
    }
    await run(
      'UPDATE todos SET title = ?, description = ?, status = ?, completed_at = ? WHERE id = ?',
      [newTitle, newDescription, newStatus, completedAt, id]
    );
    const updated = await get('SELECT * FROM todos WHERE id = ?', [id]);
    res.json(updated);
  } catch (err) {
    console.error('Error updating todo:', err);
    res.status(500).json({ error: 'Failed to update todo' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const todo = await get('SELECT * FROM todos WHERE id = ? AND user_id = ?', [id, req.session.userId]);
    if (!todo) {
      return res.status(404).json({ error: 'Todo not found' });
    }
    await run('DELETE FROM todos WHERE id = ?', [id]);
    res.json({ message: 'Todo deleted' });
  } catch (err) {
    console.error('Error deleting todo:', err);
    res.status(500).json({ error: 'Failed to delete todo' });
  }
});

router.get('/filter/:status', async (req, res) => {
  try {
    const { status } = req.params;
    let todos;
    if (status === 'all') {
      todos = await query(
        'SELECT * FROM todos WHERE user_id = ? ORDER BY created_at DESC',
        [req.session.userId]
      );
    } else if (status === 'pending' || status === 'completed') {
      todos = await query(
        'SELECT * FROM todos WHERE user_id = ? AND status = ? ORDER BY created_at DESC',
        [req.session.userId, status]
      );
    } else {
      return res.status(400).json({ error: 'Invalid status filter' });
    }
    res.json(todos);
  } catch (err) {
    console.error('Error filtering todos:', err);
    res.status(500).json({ error: 'Failed to filter todos' });
  }
});

module.exports = router;
