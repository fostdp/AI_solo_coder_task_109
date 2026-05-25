const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');
const db = require('./db');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

function getTodayDateString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getWeekDateRange() {
  const today = new Date();
  const dayOfWeek = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
  monday.setHours(0, 0, 0, 0);
  
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  
  return { start: monday, end: sunday };
}

function seededRandom(seed) {
  let s = seed;
  return function() {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

function generateDailyCards(date) {
  const dateStr = date || getTodayDateString();
  const seed = crypto.createHash('md5').update(dateStr).digest('hex');
  const seedNum = parseInt(seed.substring(0, 8), 16);
  
  const random = seededRandom(seedNum);
  
  let cards;
  let attempts = 0;
  const maxAttempts = 1000;
  
  do {
    cards = [];
    for (let i = 0; i < 4; i++) {
      cards.push(Math.floor(random() * 13) + 1);
    }
    attempts++;
  } while (!hasSolution(cards) && attempts < maxAttempts);
  
  if (attempts >= maxAttempts) {
    return [3, 3, 8, 8];
  }
  
  return cards;
}

function hasSolution(cards) {
  const nums = cards.map(c => parseFloat(c));
  return solveRecursive(nums);
}

function solveRecursive(nums) {
  const n = nums.length;
  if (n === 1) {
    return Math.abs(nums[0] - 24) < 0.0001;
  }
  
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = nums[i];
      const b = nums[j];
      
      const remaining = [];
      for (let k = 0; k < n; k++) {
        if (k !== i && k !== j) {
          remaining.push(nums[k]);
        }
      }
      
      if (solveRecursive([...remaining, a + b])) return true;
      if (solveRecursive([...remaining, a - b])) return true;
      if (solveRecursive([...remaining, b - a])) return true;
      if (solveRecursive([...remaining, a * b])) return true;
      
      if (Math.abs(b) > 0.0001) {
        if (solveRecursive([...remaining, a / b])) return true;
      }
      
      if (Math.abs(a) > 0.0001) {
        if (solveRecursive([...remaining, b / a])) return true;
      }
    }
  }
  
  return false;
}

app.post('/api/scores', (req, res) => {
  const { playerName, score, timeUsed, cards, difficulty, gameMode, dailyChallengeDate } = req.body;
  
  if (!playerName || score === undefined || timeUsed === undefined || !cards) {
    return res.status(400).json({ error: '缺少必要字段' });
  }

  const finalDifficulty = difficulty || 'normal';
  const finalGameMode = gameMode || 'normal';

  const stmt = db.prepare(`
    INSERT INTO scores (player_name, score, time_used, cards, difficulty, game_mode, daily_challenge_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(playerName, score, timeUsed, JSON.stringify(cards), finalDifficulty, finalGameMode, dailyChallengeDate, function(err) {
    if (err) {
      console.error('保存分数失败:', err.message);
      return res.status(500).json({ error: '保存分数失败' });
    }
    res.status(201).json({ 
      id: this.lastID, 
      playerName, 
      score, 
      timeUsed, 
      cards,
      difficulty: finalDifficulty,
      gameMode: finalGameMode,
      dailyChallengeDate
    });
  });

  stmt.finalize();
});

app.get('/api/leaderboard', (req, res) => {
  const limit = parseInt(req.query.limit) || 20;
  const difficulty = req.query.difficulty || 'normal';
  const boardType = req.query.type || 'total';
  
  let query = `
    SELECT 
      id,
      player_name as playerName,
      score,
      time_used as timeUsed,
      cards,
      difficulty,
      game_mode as gameMode,
      daily_challenge_date as dailyChallengeDate,
      created_at as createdAt
    FROM scores
    WHERE 1=1
  `;
  const params = [];

  if (difficulty !== 'all') {
    query += ' AND difficulty = ?';
    params.push(difficulty);
  }

  query += ' AND game_mode = ?';
  params.push('normal');

  if (boardType === 'weekly') {
    const weekRange = getWeekDateRange();
    query += ' AND created_at >= ? AND created_at <= ?';
    params.push(weekRange.start.toISOString());
    params.push(weekRange.end.toISOString());
    query += ' ORDER BY score DESC, time_used ASC';
  } else {
    query += ' ORDER BY score DESC, time_used ASC';
  }

  query += ' LIMIT ?';
  params.push(limit);
  
  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('获取排行榜失败:', err.message);
      return res.status(500).json({ error: '获取排行榜失败' });
    }
    
    rows.forEach(row => {
      row.cards = JSON.parse(row.cards);
    });
    
    res.json(rows);
  });
});

app.get('/api/daily-challenge', (req, res) => {
  const date = req.query.date || getTodayDateString();
  const cards = generateDailyCards(date);
  
  const todayDate = getTodayDateString();
  const isToday = date === todayDate;
  
  let bestTime = null;
  let bestPlayer = null;
  
  db.get(`
    SELECT 
      player_name as playerName,
      time_used as timeUsed
    FROM scores 
    WHERE daily_challenge_date = ? AND game_mode = 'daily'
    ORDER BY time_used ASC
    LIMIT 1
  `, [date], (err, row) => {
    if (err) {
      console.error('查询每日挑战最佳成绩失败:', err.message);
    } else if (row) {
      bestTime = row.timeUsed;
      bestPlayer = row.playerName;
    }
    
    res.json({
      date,
      cards,
      isToday,
      bestTime,
      bestPlayer
    });
  });
});

app.get('/api/daily-leaderboard', (req, res) => {
  const date = req.query.date || getTodayDateString();
  const limit = parseInt(req.query.limit) || 20;
  
  db.all(`
    SELECT 
      id,
      player_name as playerName,
      time_used as timeUsed,
      created_at as createdAt
    FROM scores 
    WHERE daily_challenge_date = ? AND game_mode = 'daily'
    ORDER BY time_used ASC
    LIMIT ?
  `, [date, limit], (err, rows) => {
    if (err) {
      console.error('获取每日挑战排行榜失败:', err.message);
      return res.status(500).json({ error: '获取排行榜失败' });
    }
    
    res.json(rows);
  });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
  console.log(`前端页面: http://localhost:${PORT}/index.html`);
  console.log(`今日挑战题目: [${generateDailyCards().join(', ')}]`);
});
