const fs = require('fs');
const path = require('path');
 
const DB_FILE = path.join(__dirname, 'shopping.db');
// Закрываем и удаляем старую БД
const dbModule = require('./db');
dbModule.db.close();
if (fs.existsSync(DB_FILE)) fs.unlinkSync(DB_FILE);
 
// Перетягиваем модуль заново (require кэширует)
delete require.cache[require.resolve('./db')];
const db = require('./db');
 
const sample = [
  { item_name: 'Молоко 2л', priority: 'HIGH', purchased: 0 },
  { item_name: 'Хлеб', priority: 'HIGH', purchased: 1 },
  { item_name: 'Яйца C0', priority: 'MEDIUM', purchased: 0 },
  { item_name: 'Кофе', priority: 'MEDIUM', purchased: 0 },
  { item_name: 'Сахар', priority: 'LOW', purchased: 1 },
];
 
const insert = db.db.prepare(`
  INSERT INTO shopping_items (item_name, priority, purchased)
  VALUES (?, ?, ?)
`);
const tx = db.db.transaction((rows) => {
  for (const r of rows) insert.run(r.item_name, r.priority, r.purchased);
});
tx(sample);
console.log(`Seeded ${sample.length} items`);
