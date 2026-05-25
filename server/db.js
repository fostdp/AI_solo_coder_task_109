const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, '..', 'game.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('数据库连接失败:', err.message);
  } else {
    console.log('成功连接到SQLite数据库');
  }
});

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS scores (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      player_name TEXT NOT NULL,
      score INTEGER NOT NULL,
      time_used INTEGER NOT NULL,
      cards TEXT NOT NULL,
      difficulty TEXT DEFAULT 'normal',
      game_mode TEXT DEFAULT 'normal',
      daily_challenge_date DATE,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('创建表失败:', err.message);
    } else {
      console.log('scores表已就绪');
      
      db.all("PRAGMA table_info(scores)", (err, columns) => {
        if (err) {
          console.error('获取表结构失败:', err.message);
          return;
        }
        
        const columnNames = columns.map(col => col.name);
        
        if (!columnNames.includes('difficulty')) {
          db.run(`ALTER TABLE scores ADD COLUMN difficulty TEXT DEFAULT 'normal'`, (err) => {
            if (!err) console.log('已添加 difficulty 列');
          });
        }
        
        if (!columnNames.includes('game_mode')) {
          db.run(`ALTER TABLE scores ADD COLUMN game_mode TEXT DEFAULT 'normal'`, (err) => {
            if (!err) console.log('已添加 game_mode 列');
          });
        }
        
        if (!columnNames.includes('daily_challenge_date')) {
          db.run(`ALTER TABLE scores ADD COLUMN daily_challenge_date DATE`, (err) => {
            if (!err) console.log('已添加 daily_challenge_date 列');
          });
        }
      });
    }
  });

  db.run(`CREATE INDEX IF NOT EXISTS idx_scores_score ON scores(score DESC)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_scores_difficulty ON scores(difficulty)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_scores_game_mode ON scores(game_mode)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_scores_created_at ON scores(created_at DESC)`);
  db.run(`CREATE INDEX IF NOT EXISTS idx_scores_daily_date ON scores(daily_challenge_date, time_used ASC)`);
});

module.exports = db;
