// db.js
const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, 'shopping.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// --- Создание таблицы ---
db.exec(`
  CREATE TABLE IF NOT EXISTS shopping_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    item_name TEXT NOT NULL,
    priority TEXT NOT NULL CHECK (priority IN ('LOW','MEDIUM','HIGH')),
    purchased INTEGER NOT NULL DEFAULT 0 CHECK (purchased IN (0,1)),
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// --- Prepared statements ---
const stmts = {
  selectAll: db.prepare(`
    SELECT id, item_name, priority, purchased, created_at, updated_at
    FROM shopping_items
    ORDER BY
      CASE priority WHEN 'HIGH' THEN 1 WHEN 'MEDIUM' THEN 2 WHEN 'LOW' THEN 3
    ELSE 4 END,
    purchased ASC,
    created_at DESC
  `),
  selectByPriority: db.prepare(`
    SELECT id, item_name, priority, purchased, created_at, updated_at
    FROM shopping_items WHERE priority = ?
    ORDER BY purchased ASC, created_at DESC
  `),
  selectById: db.prepare(`
    SELECT id, item_name, priority, purchased, created_at, updated_at
    FROM shopping_items WHERE id = ?
  `),
  insert: db.prepare(`
    INSERT INTO shopping_items (item_name, priority, purchased)
    VALUES (@item_name, @priority, @purchased)
  `),
  togglePurchased: db.prepare(`
    UPDATE shopping_items
    SET purchased = 1 - purchased, updated_at = datetime('now')
    WHERE id = ?
  `),
  deleteById: db.prepare('DELETE FROM shopping_items WHERE id = ?'),
  count: db.prepare('SELECT COUNT(*) AS n FROM shopping_items'),
};
function getAllItems(priority) {
  if (priority) return stmts.selectByPriority.all(priority.toUpperCase());
  return stmts.selectAll.all();
}

function getItemById(id) { 
  return stmts.selectById.get(id); 
}

function createItem(data) {
  const priority = (data.priority || 'MEDIUM').toUpperCase();
  const purchased = data.purchased ? 1 : 0;
  // Возвращаем объект с id созданной записи
  const info = stmts.insert.run({ 
    item_name: data.item_name, 
    priority: priority, 
    purchased: purchased 
  });
  return { id: info.lastInsertRowid };
}
function togglePurchased(id) {
  stmts.togglePurchased.run(id);
  return getItemById(id); // Возвращаем обновленную запись
}
function deleteItem(id) {
  return stmts.deleteById.run(id);
}
function count() {
  return stmts.count.get().n;
}

// Экспорт всех функций
module.exports = {
  getAllItems,
  getItemById,
  createItem,
  togglePurchased,
  deleteItem,
  count,
};