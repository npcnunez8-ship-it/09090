const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');

const {
  listSnacks,
  getSnack,
  addSnack,
  addRating,
  getRatings,
  addComment,
  getComments,
  getLeaderboard
} = require('./snackService');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Health
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// Snacks
app.get('/api/snacks', (_req, res) => {
  res.json(listSnacks());
});

app.get('/api/snacks/:id', (req, res) => {
  const id = Number(req.params.id);
  const result = getSnack(id);
  if (!result) {
    return res.status(404).json({ error: 'Snack not found' });
  }
  res.json(result);
});

app.post('/api/snacks', (req, res) => {
  const created = addSnack(req.body || {});
  if (created.error) {
    return res.status(400).json({ error: created.error });
  }
  res.status(201).json(created);
});

// Ratings
app.get('/api/snacks/:id/ratings', (req, res) => {
  const id = Number(req.params.id);
  const result = getRatings(id);
  if (result.error) {
    return res.status(404).json({ error: result.error });
  }
  res.json(result);
});

app.post('/api/snacks/:id/ratings', (req, res) => {
  const id = Number(req.params.id);
  const result = addRating(id, req.body || {});
  if (result.error) {
    const status = result.error === 'Snack not found' ? 404 : 400;
    return res.status(status).json({ error: result.error });
  }
  res.status(201).json(result);
});

// Comments
app.get('/api/snacks/:id/comments', (req, res) => {
  const id = Number(req.params.id);
  const result = getComments(id);
  if (result.error) {
    return res.status(404).json({ error: result.error });
  }
  res.json(result);
});

app.post('/api/snacks/:id/comments', (req, res) => {
  const id = Number(req.params.id);
  const result = addComment(id, req.body || {});
  if (result.error) {
    const status = result.error === 'Snack not found' ? 404 : 400;
    return res.status(status).json({ error: result.error });
  }
  res.status(201).json(result);
});

// Leaderboard
app.get('/api/leaderboard', (_req, res) => {
  res.json(getLeaderboard());
});

// Optional: serve built frontend if ever needed
app.use(express.static(path.join(__dirname, '..', '..')));

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Snackify backend running on http://localhost:${PORT}`);
});

