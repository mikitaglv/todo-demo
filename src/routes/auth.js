const express = require('express');
const bcrypt = require('bcrypt');
const { get, run } = require('../db/database');

const router = express.Router();

router.get('/', (req, res) => {
  if (req.session.userId) return res.redirect('/todos');
  res.redirect('/login');
});

router.get('/login', (req, res) => {
  if (req.session.userId) return res.redirect('/todos');
  res.render('login', { error: null });
});

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.render('login', { error: 'Username and password are required' });
    }
    const user = await get('SELECT * FROM users WHERE username = ?', [username]);
    if (!user) {
      return res.render('login', { error: 'Invalid username or password' });
    }
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.render('login', { error: 'Invalid username or password' });
    }
    req.session.userId = user.id;
    req.session.username = user.username;
    res.redirect('/todos');
  } catch (err) {
    console.error('Login error:', err);
    res.render('login', { error: 'An error occurred. Please try again.' });
  }
});

router.get('/register', (req, res) => {
  if (req.session.userId) return res.redirect('/todos');
  res.render('register', { error: null });
});

router.post('/register', async (req, res) => {
  try {
    const { username, email, password, confirmPassword } = req.body;
    if (!username || !email || !password || !confirmPassword) {
      return res.render('register', { error: 'All fields are required' });
    }
    if (password !== confirmPassword) {
      return res.render('register', { error: 'Passwords do not match' });
    }
    if (password.length < 6) {
      return res.render('register', { error: 'Password must be at least 6 characters' });
    }
    const existingUser = await get('SELECT id FROM users WHERE username = ? OR email = ?', [username, email]);
    if (existingUser) {
      return res.render('register', { error: 'Username or email already exists' });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    await run('INSERT INTO users (username, email, password) VALUES (?, ?, ?)', [username, email, hashedPassword]);
    res.redirect('/login');
  } catch (err) {
    console.error('Register error:', err);
    res.render('register', { error: 'An error occurred. Please try again.' });
  }
});

router.get('/logout', (req, res) => {
  req.session.destroy(() => {
    res.redirect('/login');
  });
});

module.exports = router;
