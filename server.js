const express = require('express');
const {
  getAllItems, getItemById, createItem,
  togglePurchased, deleteItem, count,
} = require('./db');
 
const app = express();
const PORT = process.env.PORT || 3000;
 
// Логирование каждого запроса
app.use((req, res, next) => {
  const time = new Date().toISOString();
  console.log(`[${time}] ${req.method} ${req.originalUrl}`);
  next();
});
 
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
 
const VALID_PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];
function isValidPriority(p) {
  return typeof p === 'string' &&
    VALID_PRIORITIES.includes(p.toUpperCase());
}
function isValidId(id) {
  const n = Number(id);
  return Number.isInteger(n) && n > 0;
}
 
// GET /health
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'shopping-list',
    variant: 17, total: count() });
});
 
// GET /api/shopping?priority=HIGH
app.get('/api/shopping', (req, res) => {
  const { priority } = req.query;
  if (priority !== undefined && !isValidPriority(priority)) {
    return res.status(400).json({
      error: 'Invalid priority',
      message: `priority must be one of: ${VALID_PRIORITIES.join(', ')}`,
    });
  }
  const items = getAllItems(priority).map((it) => ({
    ...it, purchased: !!it.purchased,
  }));
  res.json({ count: items.length, items });
});
 
// POST /api/shopping
app.post('/api/shopping', (req, res) => {
  const { item_name, priority, purchased } = req.body || {};
  if (typeof item_name !== 'string' || item_name.trim() === '') {
    return res.status(400).json({
      error: 'Invalid item_name',
      message: 'item_name is required and must be a non-empty string',
    });
  }
  if (priority !== undefined && !isValidPriority(priority)) {
    return res.status(400).json({
      error: 'Invalid priority',
      message: `priority must be one of: ${VALID_PRIORITIES.join(', ')}`,
    });
  }
  if (purchased !== undefined && typeof purchased !== 'boolean') {
    return res.status(400).json({
      error: 'Invalid purchased',
      message: 'purchased must be a boolean',
    });
  }
  const created = createItem({
    item_name: item_name.trim(),
    priority, purchased: purchased ? 1 : 0,
  });
  const row = getItemById(created.id);
  res.status(201).json({ ...row, purchased: !!row.purchased });
});
 
// PATCH /api/shopping/:id — переключить purchased
app.patch('/api/shopping/:id', (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(400).json({
      error: 'Invalid id',
      message: 'id must be a positive integer',
    });
  }
  const before = getItemById(Number(id));
  if (!before) {
    return res.status(404).json({
      error: 'Not found',
      message: `Item ${id} does not exist`,
    });
  }
  const updated = togglePurchased(Number(id));
  res.json({ ...updated, purchased: !!updated.purchased });
});
 
// DELETE /api/shopping/:id
app.delete('/api/shopping/:id', (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(400).json({
      error: 'Invalid id',
      message: 'id must be a positive integer',
    });
  }
  if (!getItemById(Number(id))) {
    return res.status(404).json({
      error: 'Not found',
      message: `Item ${id} does not exist`,
    });
  }
  deleteItem(Number(id));
  res.status(204).end();
});
 
// 404
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});
 
// Обработка ошибок (например, кривой JSON)
app.use((err, req, res, next) => {
  console.error('[ERROR]', err);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Invalid JSON', message: err.message,
    });
  }
  res.status(500).json({ error: 'Internal server error' });
});
 
app.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
  console.log(`Items in DB: ${count()}`);
});
