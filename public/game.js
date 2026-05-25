class TwentyFourGame {
  constructor() {
    this.playerName = '';
    this.score = 0;
    this.round = 0;
    this.timeLeft = 60;
    this.totalTimeUsed = 0;
    this.correctCount = 0;
    this.currentCards = [];
    this.currentFormula = [];
    this.usedNumbers = [];
    this.timerInterval = null;
    this.gameStartTime = null;
    this.roundStartTime = null;
    this.lastKnownTimeLeft = 60;
    this.isGameActive = false;
    
    this.difficulty = 'normal';
    this.gameMode = 'normal';
    this.dailyChallengeDate = null;
    
    this.leaderboardType = 'total';
    this.leaderboardDifficulty = 'normal';
    
    this.init();
    this.bindVisibilityChange();
  }

  init() {
    this.bindElements();
    this.bindEvents();
    this.createNumpad();
  }

  bindVisibilityChange() {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.lastKnownTimeLeft = this.timeLeft;
      } else {
        if (this.isGameActive && this.roundStartTime) {
          const elapsedMs = Date.now() - this.roundStartTime;
          const elapsedSeconds = Math.floor(elapsedMs / 1000);
          this.timeLeft = Math.max(0, 60 - elapsedSeconds);
          this.updateDisplay();
          
          if (this.timeLeft <= 10) {
            this.elements.timerDisplay.classList.add('timer-warning');
          }
          
          if (this.timeLeft <= 0) {
            this.handleTimeUp();
          }
        }
      }
    });
  }

  bindElements() {
    this.elements = {
      startScreen: document.getElementById('start-screen'),
      gameScreen: document.getElementById('game-screen'),
      resultScreen: document.getElementById('result-screen'),
      leaderboardScreen: document.getElementById('leaderboard-screen'),
      dailyChallengeScreen: document.getElementById('daily-challenge-screen'),
      dailyLeaderboardScreen: document.getElementById('daily-leaderboard-screen'),
      shareModal: document.getElementById('share-modal'),
      
      scoreDisplay: document.getElementById('score'),
      timerDisplay: document.getElementById('timer'),
      roundDisplay: document.getElementById('round'),
      
      playerNameInput: document.getElementById('player-name'),
      dailyPlayerNameInput: document.getElementById('daily-player-name'),
      startBtn: document.getElementById('start-btn'),
      dailyChallengeBtn: document.getElementById('daily-challenge-btn'),
      showLeaderboardBtn: document.getElementById('show-leaderboard-btn'),
      
      dailyDate: document.getElementById('daily-date'),
      dailyBestInfo: document.getElementById('daily-best-info'),
      startDailyBtn: document.getElementById('start-daily-btn'),
      backToStartFromDaily: document.getElementById('back-to-start-from-daily'),
      showDailyLeaderboardBtn: document.getElementById('show-daily-leaderboard-btn'),
      
      gameModeBadge: document.getElementById('game-mode-badge'),
      modeLabel: document.getElementById('mode-label'),
      
      cardsContainer: document.getElementById('cards-container'),
      formulaDisplay: document.getElementById('formula-display'),
      numpadNumbers: document.getElementById('numpad-numbers'),
      numpadOps: document.getElementById('numpad-ops'),
      numpadAdvanced: document.getElementById('numpad-advanced'),
      numpadControls: document.getElementById('numpad-controls'),
      
      submitBtn: document.getElementById('submit-btn'),
      hintBtn: document.getElementById('hint-btn'),
      skipBtn: document.getElementById('skip-btn'),
      
      message: document.getElementById('message'),
      
      finalScore: document.getElementById('final-score'),
      correctCount: document.getElementById('correct-count'),
      totalTime: document.getElementById('total-time'),
      
      playAgainBtn: document.getElementById('play-again-btn'),
      shareBtn: document.getElementById('share-btn'),
      backToStartBtn: document.getElementById('back-to-start-btn'),
      
      leaderboardTabs: document.querySelectorAll('.leaderboard-tab'),
      leaderboardDifficultySelect: document.getElementById('leaderboard-difficulty-select'),
      leaderboardBody: document.getElementById('leaderboard-body'),
      closeLeaderboardBtn: document.getElementById('close-leaderboard-btn'),
      
      dailyLeaderboardDate: document.getElementById('daily-leaderboard-date'),
      dailyLeaderboardBody: document.getElementById('daily-leaderboard-body'),
      closeDailyLeaderboardBtn: document.getElementById('close-daily-leaderboard-btn'),
      
      shareCanvas: document.getElementById('share-canvas'),
      downloadShareBtn: document.getElementById('download-share-btn'),
      closeShareModalBtn: document.getElementById('close-share-modal-btn')
    };
  }

  bindEvents() {
    this.elements.startBtn.addEventListener('click', () => this.startGame());
    this.elements.dailyChallengeBtn.addEventListener('click', () => this.showDailyChallenge());
    this.elements.showLeaderboardBtn.addEventListener('click', () => this.showLeaderboard());
    
    document.querySelectorAll('.difficulty-btn').forEach(btn => {
      btn.addEventListener('click', () => this.selectDifficulty(btn.dataset.difficulty));
    });
    
    this.elements.startDailyBtn.addEventListener('click', () => this.startDailyChallenge());
    this.elements.backToStartFromDaily.addEventListener('click', () => this.showScreen('start'));
    this.elements.showDailyLeaderboardBtn.addEventListener('click', () => this.showDailyLeaderboard());
    
    this.elements.submitBtn.addEventListener('click', () => this.submitAnswer());
    this.elements.hintBtn.addEventListener('click', () => this.showHint());
    this.elements.skipBtn.addEventListener('click', () => this.skipRound());
    
    this.elements.playAgainBtn.addEventListener('click', () => this.startGame());
    this.elements.shareBtn.addEventListener('click', () => this.showShareModal());
    this.elements.backToStartBtn.addEventListener('click', () => this.showScreen('start'));
    
    this.elements.leaderboardTabs.forEach(tab => {
      tab.addEventListener('click', () => this.selectLeaderboardType(tab.dataset.type));
    });
    
    this.elements.leaderboardDifficultySelect.addEventListener('change', () => {
      this.leaderboardDifficulty = this.elements.leaderboardDifficultySelect.value;
      this.refreshLeaderboard();
    });
    
    this.elements.closeLeaderboardBtn.addEventListener('click', () => this.showScreen('start'));
    this.elements.closeDailyLeaderboardBtn.addEventListener('click', () => this.showScreen('daily-challenge'));
    
    this.elements.downloadShareBtn.addEventListener('click', () => this.downloadShareImage());
    this.elements.closeShareModalBtn.addEventListener('click', () => this.hideShareModal());
    
    this.elements.playerNameInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.startGame();
    });
    
    this.elements.dailyPlayerNameInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.startDailyChallenge();
    });
    
    this.elements.shareModal.addEventListener('click', (e) => {
      if (e.target === this.elements.shareModal) {
        this.hideShareModal();
      }
    });
  }

  selectDifficulty(difficulty) {
    this.difficulty = difficulty;
    
    document.querySelectorAll('.difficulty-btn').forEach(btn => {
      btn.classList.remove('active');
      if (btn.dataset.difficulty === difficulty) {
        btn.classList.add('active');
      }
    });
  }

  createNumpad() {
    this.updateNumpadOps();
    this.updateNumpadAdvanced();
    this.updateNumpadControls();
  }

  updateNumpadOps() {
    const ops = ['+', '-', '×', '÷'];
    
    this.elements.numpadOps.innerHTML = ops.map(op => 
      `<button class="numpad-btn operator" data-op="${op}">${op}</button>`
    ).join('');
    
    this.elements.numpadOps.querySelectorAll('.numpad-btn').forEach(btn => {
      btn.addEventListener('click', () => this.addOperator(btn.dataset.op));
    });
  }

  updateNumpadAdvanced() {
    if (this.difficulty === 'hard') {
      this.elements.numpadAdvanced.style.display = 'flex';
      const advancedOps = ['^', '√'];
      
      this.elements.numpadAdvanced.innerHTML = advancedOps.map(op => 
        `<button class="numpad-btn advanced" data-advanced="${op}">${op}</button>`
      ).join('');
      
      this.elements.numpadAdvanced.querySelectorAll('.numpad-btn').forEach(btn => {
        btn.addEventListener('click', () => this.addAdvancedOp(btn.dataset.advanced));
      });
    } else {
      this.elements.numpadAdvanced.style.display = 'none';
    }
  }

  updateNumpadControls() {
    this.elements.numpadControls.innerHTML = `
      <button class="numpad-btn control" data-action="(">(</button>
      <button class="numpad-btn control" data-action=")">)</button>
      <button class="numpad-btn control" data-action="clear">清空</button>
      <button class="numpad-btn control" data-action="undo">撤销</button>
    `;
    
    this.elements.numpadControls.querySelectorAll('.numpad-btn').forEach(btn => {
      btn.addEventListener('click', () => this.handleControl(btn.dataset.action));
    });
  }

  getTodayDateString() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  async showDailyChallenge() {
    this.showScreen('daily-challenge');
    
    const today = this.getTodayDateString();
    this.dailyChallengeDate = today;
    this.elements.dailyDate.textContent = today;
    
    try {
      const response = await fetch(`/api/daily-challenge?date=${today}`);
      const data = await response.json();
      
      if (data.bestTime && data.bestPlayer) {
        this.elements.dailyBestInfo.textContent = `当前最佳: ${data.bestPlayer} - ${data.bestTime}秒`;
      } else {
        this.elements.dailyBestInfo.textContent = '暂无挑战记录，快来成为第一个！';
      }
    } catch (error) {
      console.error('获取每日挑战信息失败:', error);
    }
  }

  async showDailyLeaderboard() {
    this.showScreen('daily-leaderboard');
    this.elements.dailyLeaderboardDate.textContent = this.dailyChallengeDate || this.getTodayDateString();
    
    try {
      const response = await fetch(`/api/daily-leaderboard?date=${this.dailyChallengeDate || this.getTodayDateString()}`);
      const data = await response.json();
      this.renderDailyLeaderboard(data);
    } catch (error) {
      console.error('获取每日挑战排行榜失败:', error);
    }
  }

  renderDailyLeaderboard(data) {
    if (data.length === 0) {
      this.elements.dailyLeaderboardBody.innerHTML = `
        <tr>
          <td colspan="4" style="text-align: center; color: #666;">暂无记录</td>
        </tr>
      `;
      return;
    }
    
    this.elements.dailyLeaderboardBody.innerHTML = data.map((item, index) => {
      const rankEmoji = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : (index + 1);
      const date = new Date(item.createdAt);
      const formattedDate = date.toLocaleString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit'
      });
      
      return `
        <tr>
          <td><strong>${rankEmoji}</strong></td>
          <td>${item.playerName}</td>
          <td>${item.timeUsed}秒</td>
          <td>${formattedDate}</td>
        </tr>
      `;
    }).join('');
  }

  startDailyChallenge() {
    const name = this.elements.dailyPlayerNameInput.value.trim();
    if (!name) {
      this.showMessage('请输入你的名字！', 'error');
      return;
    }
    
    this.playerName = name;
    this.gameMode = 'daily';
    this.difficulty = 'normal';
    this.score = 0;
    this.round = 1;
    this.correctCount = 0;
    this.totalTimeUsed = 0;
    
    this.showScreen('game');
    this.loadDailyChallengeCards();
  }

  async loadDailyChallengeCards() {
    try {
      const response = await fetch(`/api/daily-challenge?date=${this.dailyChallengeDate}`);
      const data = await response.json();
      
      this.currentCards = data.cards;
      this.timeLeft = 60;
      this.currentFormula = [];
      this.usedNumbers = [];
      this.isGameActive = true;
      this.roundStartTime = Date.now();
      
      const difficultyLabel = this.getDifficultyLabel();
      this.elements.modeLabel.textContent = `每日挑战 - ${difficultyLabel}`;
      
      this.updateNumpadAdvanced();
      this.renderCards();
      this.updateNumpadNumbers();
      this.updateFormulaDisplay();
      this.updateDisplay();
      this.hideMessage();
      this.elements.submitBtn.disabled = true;
      
      this.elements.skipBtn.style.display = 'none';
      
      this.startTimer();
    } catch (error) {
      console.error('加载每日挑战题目失败:', error);
      this.showMessage('加载题目失败，请重试', 'error');
    }
  }

  getDifficultyLabel() {
    const labels = {
      'easy': '初级',
      'normal': '中级',
      'hard': '高级'
    };
    return labels[this.difficulty] || '中级';
  }

  showScreen(screen) {
    const screens = ['start', 'game', 'result', 'leaderboard', 'daily-challenge', 'daily-leaderboard'];
    screens.forEach(s => {
      this.elements[`${s}Screen`].classList.remove('active');
    });
    this.elements[`${screen}Screen`].classList.add('active');
  }

  startGame() {
    const name = this.elements.playerNameInput.value.trim();
    if (!name) {
      this.showMessage('请输入你的名字！', 'error');
      return;
    }
    
    this.playerName = name;
    this.gameMode = 'normal';
    this.score = 0;
    this.round = 0;
    this.correctCount = 0;
    this.totalTimeUsed = 0;
    this.gameStartTime = Date.now();
    
    const difficultyLabel = this.getDifficultyLabel();
    this.elements.modeLabel.textContent = `${difficultyLabel}模式`;
    
    this.updateNumpadAdvanced();
    this.updateDisplay();
    this.showScreen('game');
    this.elements.skipBtn.style.display = 'inline-block';
    this.startNewRound();
  }

  startNewRound() {
    this.round++;
    this.timeLeft = 60;
    this.currentFormula = [];
    this.usedNumbers = [];
    this.isGameActive = true;
    this.roundStartTime = Date.now();
    
    this.currentCards = this.generateSolvableCards();
    
    this.renderCards();
    this.updateNumpadNumbers();
    this.updateFormulaDisplay();
    this.updateDisplay();
    this.hideMessage();
    this.elements.submitBtn.disabled = true;
    
    this.startTimer();
  }

  generateSolvableCards() {
    let cards;
    let attempts = 0;
    const maxAttempts = 1000;
    
    do {
      cards = this.generateRandomCards();
      attempts++;
    } while (!this.hasSolution(cards) && attempts < maxAttempts);
    
    if (attempts >= maxAttempts) {
      return [3, 3, 8, 8];
    }
    
    return cards;
  }

  generateRandomCards() {
    const cards = [];
    for (let i = 0; i < 4; i++) {
      cards.push(Math.floor(Math.random() * 13) + 1);
    }
    return cards;
  }

  hasSolution(cards) {
    const nums = cards.map(c => parseFloat(c));
    return this.solveRecursive(nums);
  }

  solveRecursive(nums) {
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
        
        if (this.solveRecursive([...remaining, a + b])) return true;
        if (this.solveRecursive([...remaining, a - b])) return true;
        if (this.solveRecursive([...remaining, b - a])) return true;
        if (this.solveRecursive([...remaining, a * b])) return true;
        
        if (Math.abs(b) > 0.0001) {
          if (this.solveRecursive([...remaining, a / b])) return true;
        }
        
        if (Math.abs(a) > 0.0001) {
          if (this.solveRecursive([...remaining, b / a])) return true;
        }
        
        if (this.difficulty === 'hard') {
          if (a >= 0 && b >= 1) {
            try {
              if (this.solveRecursive([...remaining, Math.pow(a, b)])) return true;
            } catch (e) {}
          }
          
          if (a > 0) {
            try {
              if (this.solveRecursive([...remaining, Math.sqrt(a)])) return true;
            } catch (e) {}
          }
          if (b > 0) {
            try {
              if (this.solveRecursive([...remaining, Math.sqrt(b)])) return true;
            } catch (e) {}
          }
        }
      }
    }
    
    return false;
  }

  renderCards() {
    const suits = ['♠', '♥', '♦', '♣'];
    const valueMap = {1: 'A', 11: 'J', 12: 'Q', 13: 'K'};
    
    this.elements.cardsContainer.innerHTML = this.currentCards.map((card, index) => {
      const suit = suits[Math.floor(Math.random() * suits.length)];
      const isRed = suit === '♥' || suit === '♦';
      const displayValue = valueMap[card] || card;
      
      return `
        <div class="card animate-deal" data-value="${card}" data-index="${index}" style="animation-delay: ${index * 0.1}s">
          <div class="card-face card-back"></div>
          <div class="card-face card-front">
            <span class="card-value ${isRed ? 'red' : 'black'}">${displayValue}</span>
            <span class="card-suit ${isRed ? 'red' : 'black'}">${suit}</span>
          </div>
        </div>
      `;
    }).join('');
    
    setTimeout(() => {
      this.elements.cardsContainer.querySelectorAll('.card').forEach(card => {
        card.classList.add('flipped');
      });
    }, 500);
    
    this.elements.cardsContainer.querySelectorAll('.card').forEach(card => {
      card.addEventListener('click', () => {
        const value = parseInt(card.dataset.value);
        const index = parseInt(card.dataset.index);
        this.addNumber(value, index, card);
      });
    });
  }

  updateNumpadNumbers() {
    const valueMap = {1: 'A', 11: 'J', 12: 'Q', 13: 'K'};
    
    this.elements.numpadNumbers.innerHTML = this.currentCards.map((card, index) => {
      const displayValue = valueMap[card] || card;
      const isUsed = this.usedNumbers.includes(index);
      return `
        <button class="numpad-btn number ${isUsed ? 'used' : ''}" 
                data-value="${card}" 
                data-index="${index}"
                ${isUsed ? 'disabled' : ''}>
          ${displayValue}
        </button>
      `;
    }).join('');
    
    this.elements.numpadNumbers.querySelectorAll('.numpad-btn.number').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!btn.disabled) {
          const value = parseInt(btn.dataset.value);
          const index = parseInt(btn.dataset.index);
          const cardEl = this.elements.cardsContainer.querySelector(`[data-index="${index}"]`);
          this.addNumber(value, index, cardEl);
        }
      });
    });
  }

  addNumber(value, index, cardEl) {
    if (this.usedNumbers.includes(index)) return;
    
    this.usedNumbers.push(index);
    this.currentFormula.push({ type: 'number', value, index });
    
    if (cardEl) {
      cardEl.classList.add('animate-correct');
      setTimeout(() => cardEl.classList.remove('animate-correct'), 500);
    }
    
    this.updateNumpadNumbers();
    this.updateFormulaDisplay();
    this.checkSubmitButton();
  }

  addOperator(op) {
    if (this.currentFormula.length === 0) return;
    
    const lastItem = this.currentFormula[this.currentFormula.length - 1];
    if (lastItem && (lastItem.type === 'operator' || lastItem.type === 'advanced' || lastItem.value === '(')) {
      return;
    }
    
    const mathOp = op === '×' ? '*' : op === '÷' ? '/' : op;
    this.currentFormula.push({ type: 'operator', value: mathOp, display: op });
    this.updateFormulaDisplay();
    this.checkSubmitButton();
  }

  addAdvancedOp(op) {
    if (op === '√') {
      this.currentFormula.push({ type: 'advanced', value: 'sqrt', display: '√' });
      this.currentFormula.push({ type: 'paren', value: '(' });
    } else if (op === '^') {
      const lastItem = this.currentFormula[this.currentFormula.length - 1];
      if (!lastItem || lastItem.type === 'operator' || lastItem.type === 'advanced' || lastItem.value === '(') {
        this.showMessage('乘方需要先选择底数！', 'error');
        return;
      }
      this.currentFormula.push({ type: 'advanced', value: 'pow', display: '^' });
    }
    this.updateFormulaDisplay();
    this.checkSubmitButton();
  }

  handleControl(action) {
    switch (action) {
      case '(':
        this.currentFormula.push({ type: 'paren', value: '(' });
        break;
      case ')':
        const openParens = this.currentFormula.filter(item => item.value === '(').length;
        const closeParens = this.currentFormula.filter(item => item.value === ')').length;
        if (closeParens < openParens) {
          this.currentFormula.push({ type: 'paren', value: ')' });
        }
        break;
      case 'clear':
        this.currentFormula = [];
        this.usedNumbers = [];
        this.updateNumpadNumbers();
        break;
      case 'undo':
        if (this.currentFormula.length > 0) {
          const lastItem = this.currentFormula.pop();
          if (lastItem.type === 'number') {
            this.usedNumbers = this.usedNumbers.filter(idx => idx !== lastItem.index);
            this.updateNumpadNumbers();
          }
        }
        break;
    }
    this.updateFormulaDisplay();
    this.checkSubmitButton();
  }

  updateFormulaDisplay() {
    if (this.currentFormula.length === 0) {
      this.elements.formulaDisplay.innerHTML = '<span style="opacity: 0.5">请点击牌面或数字按钮输入算式</span>';
      return;
    }
    
    const valueMap = {1: 'A', 11: 'J', 12: 'Q', 13: 'K'};
    
    this.elements.formulaDisplay.innerHTML = this.currentFormula.map(item => {
      if (item.type === 'number') {
        const display = valueMap[item.value] || item.value;
        return `<span class="formula-number">${display}</span>`;
      } else if (item.type === 'operator' || item.type === 'advanced') {
        return `<span class="formula-op">${item.display || item.value}</span>`;
      } else {
        return `<span class="formula-paren">${item.value}</span>`;
      }
    }).join(' ');
  }

  checkSubmitButton() {
    const allUsed = this.usedNumbers.length === 4;
    const hasContent = this.currentFormula.length > 0;
    
    this.elements.submitBtn.disabled = !(allUsed && hasContent);
  }

  buildFormulaString() {
    return this.currentFormula.map(item => {
      if (item.type === 'number') {
        return item.value;
      }
      if (item.type === 'advanced') {
        return item.value === 'sqrt' ? 'Math.sqrt' : 'Math.pow';
      }
      return item.value;
    }).join('');
  }

  submitAnswer() {
    const formula = this.buildFormulaString();
    
    try {
      const result = this.evaluateFormula(formula);
      
      if (Math.abs(result - 24) < 0.0001) {
        this.handleCorrectAnswer();
      } else {
        this.handleWrongAnswer(`计算结果为 ${result.toFixed(2)}，不是24！`);
      }
    } catch (error) {
      this.handleWrongAnswer('算式无效，请检查语法！');
    }
  }

  evaluateFormula(formula) {
    if (!formula || typeof formula !== 'string') {
      throw new Error('Invalid formula');
    }
    
    const tokens = this.tokenize(formula);
    const rpn = this.shuntingYard(tokens);
    const result = this.evaluateRPN(rpn);
    
    return result;
  }

  tokenize(formula) {
    const tokens = [];
    let currentNumber = '';
    let i = 0;
    
    while (i < formula.length) {
      const char = formula[i];
      
      if (/\d/.test(char)) {
        currentNumber += char;
        i++;
      } else if (['+', '-', '*', '/', '(', ')', '^'].includes(char)) {
        if (currentNumber) {
          tokens.push({ type: 'number', value: parseFloat(currentNumber) });
          currentNumber = '';
        }
        
        if (char === '^') {
          tokens.push({ type: 'function', value: 'Math.pow', argCount: 2 });
        } else {
          tokens.push({ type: 'operator', value: char });
        }
        i++;
      } else if (formula.substring(i, i + 9) === 'Math.sqrt') {
        if (currentNumber) {
          tokens.push({ type: 'number', value: parseFloat(currentNumber) });
          currentNumber = '';
        }
        tokens.push({ type: 'function', value: 'Math.sqrt', argCount: 1 });
        i += 9;
      } else if (formula.substring(i, i + 8) === 'Math.pow') {
        if (currentNumber) {
          tokens.push({ type: 'number', value: parseFloat(currentNumber) });
          currentNumber = '';
        }
        tokens.push({ type: 'function', value: 'Math.pow', argCount: 2 });
        i += 8;
      } else if (/\s/.test(char)) {
        i++;
      } else {
        throw new Error('Invalid character: ' + char);
      }
    }
    
    if (currentNumber) {
      tokens.push({ type: 'number', value: parseFloat(currentNumber) });
    }
    
    return tokens;
  }

  shuntingYard(tokens) {
    const output = [];
    const operatorStack = [];
    const precedence = { '+': 1, '-': 1, '*': 2, '/': 2 };
    
    for (const token of tokens) {
      if (token.type === 'number') {
        output.push(token);
      } else if (token.type === 'function') {
        operatorStack.push(token);
      } else if (token.type === 'operator') {
        if (token.value === '(') {
          operatorStack.push(token);
        } else if (token.value === ')') {
          while (operatorStack.length > 0 && 
                 operatorStack[operatorStack.length - 1].value !== '(') {
            output.push(operatorStack.pop());
          }
          if (operatorStack.length === 0) {
            throw new Error('Mismatched parentheses');
          }
          operatorStack.pop();
          
          if (operatorStack.length > 0 && operatorStack[operatorStack.length - 1].type === 'function') {
            output.push(operatorStack.pop());
          }
        } else {
          while (operatorStack.length > 0 && 
                 operatorStack[operatorStack.length - 1].value !== '(' &&
                 operatorStack[operatorStack.length - 1].type !== 'function' &&
                 precedence[operatorStack[operatorStack.length - 1].value] >= precedence[token.value]) {
            output.push(operatorStack.pop());
          }
          operatorStack.push(token);
        }
      }
    }
    
    while (operatorStack.length > 0) {
      const op = operatorStack.pop();
      if (op.value === '(' || op.value === ')') {
        throw new Error('Mismatched parentheses');
      }
      output.push(op);
    }
    
    return output;
  }

  evaluateRPN(tokens) {
    const stack = [];
    
    for (const token of tokens) {
      if (token.type === 'number') {
        stack.push(token.value);
      } else if (token.type === 'operator') {
        if (stack.length < 2) {
          throw new Error('Invalid expression');
        }
        
        const b = stack.pop();
        const a = stack.pop();
        let result;
        
        switch (token.value) {
          case '+':
            result = a + b;
            break;
          case '-':
            result = a - b;
            break;
          case '*':
            result = a * b;
            break;
          case '/':
            if (Math.abs(b) < 0.0001) {
              throw new Error('Division by zero');
            }
            result = a / b;
            break;
          default:
            throw new Error('Unknown operator');
        }
        
        stack.push(result);
      } else if (token.type === 'function') {
        if (token.value === 'Math.sqrt') {
          if (stack.length < 1) {
            throw new Error('Invalid expression');
          }
          const a = stack.pop();
          if (a < 0) {
            throw new Error('Square root of negative number');
          }
          stack.push(Math.sqrt(a));
        } else if (token.value === 'Math.pow') {
          if (stack.length < 2) {
            throw new Error('Invalid expression');
          }
          const b = stack.pop();
          const a = stack.pop();
          stack.push(Math.pow(a, b));
        }
      }
    }
    
    if (stack.length !== 1) {
      throw new Error('Invalid expression');
    }
    
    return stack[0];
  }

  handleCorrectAnswer() {
    this.stopTimer();
    
    const timeBonus = this.timeLeft * 10;
    this.score += timeBonus;
    this.correctCount++;
    this.totalTimeUsed += (60 - this.timeLeft);
    
    this.elements.cardsContainer.querySelectorAll('.card').forEach(card => {
      card.classList.add('animate-correct');
    });
    
    this.showMessage(`🎉 正确！获得 ${timeBonus} 分！`, 'success');
    this.updateDisplay();
    
    if (this.gameMode === 'daily') {
      this.saveDailyScore();
      setTimeout(() => {
        this.endGame();
      }, 2000);
    } else {
      setTimeout(() => {
        this.startNewRound();
      }, 2000);
    }
  }

  async saveDailyScore() {
    try {
      const response = await fetch('/api/scores', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          playerName: this.playerName,
          score: this.score,
          timeUsed: (60 - this.timeLeft),
          cards: this.currentCards,
          difficulty: this.difficulty,
          gameMode: 'daily',
          dailyChallengeDate: this.dailyChallengeDate
        })
      });
      
      if (!response.ok) {
        console.error('保存每日挑战分数失败');
      }
    } catch (error) {
      console.error('保存分数时出错:', error);
    }
  }

  handleWrongAnswer(message) {
    this.elements.cardsContainer.querySelectorAll('.card').forEach(card => {
      card.classList.add('animate-wrong');
    });
    
    setTimeout(() => {
      this.elements.cardsContainer.querySelectorAll('.card').forEach(card => {
        card.classList.remove('animate-wrong');
      });
    }, 500);
    
    this.showMessage(`❌ ${message}`, 'error');
  }

  showHint() {
    const hints = [
      '提示：尝试使用括号改变运算顺序',
      '提示：别忘了可以使用除法',
      '提示：有时候需要先加减再乘除',
      '提示：A=1, J=11, Q=12, K=13'
    ];
    
    if (this.difficulty === 'hard') {
      hints.push('提示：高级模式可以使用乘方(^)和开根号(√)');
    }
    
    const hint = hints[Math.floor(Math.random() * hints.length)];
    this.showMessage(hint, 'info');
  }

  skipRound() {
    this.stopTimer();
    this.totalTimeUsed += (60 - this.timeLeft);
    this.showMessage('已跳过当前回合', 'info');
    
    setTimeout(() => {
      this.startNewRound();
    }, 1500);
  }

  startTimer() {
    this.stopTimer();
    this.elements.timerDisplay.classList.remove('timer-warning');
    this.roundStartTime = Date.now();
    
    const updateTimer = () => {
      if (!this.isGameActive) return;
      
      const elapsedMs = Date.now() - this.roundStartTime;
      const elapsedSeconds = Math.floor(elapsedMs / 1000);
      this.timeLeft = Math.max(0, 60 - elapsedSeconds);
      
      this.updateDisplay();
      
      if (this.timeLeft <= 10) {
        this.elements.timerDisplay.classList.add('timer-warning');
      }
      
      if (this.timeLeft <= 0) {
        this.handleTimeUp();
        return;
      }
      
      this.timerInterval = setTimeout(updateTimer, 100);
    };
    
    this.timerInterval = setTimeout(updateTimer, 100);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearTimeout(this.timerInterval);
      this.timerInterval = null;
    }
    this.isGameActive = false;
  }

  handleTimeUp() {
    this.stopTimer();
    this.totalTimeUsed += 60;
    this.showMessage('⏰ 时间到！', 'error');
    
    setTimeout(() => {
      this.endGame();
    }, 2000);
  }

  endGame() {
    this.stopTimer();
    
    this.elements.finalScore.textContent = this.score;
    this.elements.correctCount.textContent = this.correctCount;
    this.elements.totalTime.textContent = this.totalTimeUsed + '秒';
    
    if (this.gameMode === 'normal') {
      this.saveScore();
    }
    
    this.showScreen('result');
  }

  async saveScore() {
    try {
      const response = await fetch('/api/scores', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          playerName: this.playerName,
          score: this.score,
          timeUsed: this.totalTimeUsed,
          cards: this.currentCards,
          difficulty: this.difficulty,
          gameMode: 'normal'
        })
      });
      
      if (!response.ok) {
        console.error('保存分数失败');
      }
    } catch (error) {
      console.error('保存分数时出错:', error);
    }
  }

  async showLeaderboard() {
    this.showScreen('leaderboard');
    this.leaderboardType = 'total';
    this.leaderboardDifficulty = 'normal';
    this.elements.leaderboardDifficultySelect.value = 'normal';
    
    this.elements.leaderboardTabs.forEach(tab => {
      tab.classList.remove('active');
      if (tab.dataset.type === 'total') {
        tab.classList.add('active');
      }
    });
    
    await this.refreshLeaderboard();
  }

  selectLeaderboardType(type) {
    this.leaderboardType = type;
    
    this.elements.leaderboardTabs.forEach(tab => {
      tab.classList.remove('active');
      if (tab.dataset.type === type) {
        tab.classList.add('active');
      }
    });
    
    this.refreshLeaderboard();
  }

  async refreshLeaderboard() {
    try {
      const response = await fetch(`/api/leaderboard?limit=20&difficulty=${this.leaderboardDifficulty}&type=${this.leaderboardType}`);
      const data = await response.json();
      this.renderLeaderboard(data);
    } catch (error) {
      console.error('获取排行榜失败:', error);
      this.showMessage('获取排行榜失败', 'error');
    }
  }

  renderLeaderboard(data) {
    if (data.length === 0) {
      this.elements.leaderboardBody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; color: #666;">暂无记录</td>
        </tr>
      `;
      return;
    }
    
    const difficultyLabels = {
      'easy': '初级',
      'normal': '中级',
      'hard': '高级'
    };
    
    this.elements.leaderboardBody.innerHTML = data.map((item, index) => {
      const rankEmoji = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : (index + 1);
      const date = new Date(item.createdAt);
      const formattedDate = date.toLocaleString('zh-CN', {
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
      
      const difficultyLabel = difficultyLabels[item.difficulty] || '中级';
      const difficultyClass = item.difficulty;
      
      return `
        <tr>
          <td><strong>${rankEmoji}</strong></td>
          <td>${item.playerName}</td>
          <td><strong>${item.score}</strong></td>
          <td>${item.timeUsed}秒</td>
          <td><span class="difficulty-badge ${difficultyClass}">${difficultyLabel}</span></td>
          <td>${formattedDate}</td>
        </tr>
      `;
    }).join('');
  }

  showShareModal() {
    this.generateShareImage();
    this.elements.shareModal.classList.add('active');
  }

  hideShareModal() {
    this.elements.shareModal.classList.remove('active');
  }

  generateShareImage() {
    const canvas = this.elements.shareCanvas;
    const ctx = canvas.getContext('2d');
    
    const gradient = ctx.createLinearGradient(0, 0, 400, 500);
    gradient.addColorStop(0, '#667eea');
    gradient.addColorStop(1, '#764ba2');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 400, 500);
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.fillRect(20, 20, 360, 460);
    
    ctx.fillStyle = '#333';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('🎴 二十四点速算', 200, 60);
    
    ctx.fillStyle = '#666';
    ctx.font = '16px Arial';
    ctx.fillText(`${this.playerName} 的战绩`, 200, 90);
    
    ctx.fillStyle = '#667eea';
    ctx.fillRect(30, 120, 340, 140);
    
    ctx.fillStyle = 'white';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('最终得分', 100, 160);
    ctx.fillText('答对题数', 200, 160);
    ctx.fillText('总用时', 300, 160);
    
    ctx.font = 'bold 32px Arial';
    ctx.fillText(this.score, 100, 200);
    ctx.fillText(this.correctCount, 200, 200);
    ctx.fillText(this.totalTimeUsed + '秒', 300, 200);
    
    ctx.font = '14px Arial';
    ctx.fillText('分', 100, 230);
    ctx.fillText('题', 200, 230);
    ctx.fillText('', 300, 230);
    
    ctx.fillStyle = '#333';
    ctx.font = 'bold 16px Arial';
    ctx.fillText(`难度: ${this.getDifficultyLabel()}`, 200, 300);
    ctx.fillText(`模式: ${this.gameMode === 'daily' ? '每日挑战' : '普通模式'}`, 200, 330);
    
    ctx.fillStyle = '#999';
    ctx.font = '12px Arial';
    ctx.fillText(new Date().toLocaleString('zh-CN'), 200, 420);
    
    ctx.fillStyle = '#667eea';
    ctx.font = '14px Arial';
    ctx.fillText('快来挑战我吧！', 200, 450);
  }

  downloadShareImage() {
    const canvas = this.elements.shareCanvas;
    const link = document.createElement('a');
    link.download = `二十四点-${this.playerName}-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }

  updateDisplay() {
    this.elements.scoreDisplay.textContent = this.score;
    this.elements.timerDisplay.textContent = this.timeLeft;
    this.elements.roundDisplay.textContent = this.round;
  }

  showMessage(text, type) {
    this.elements.message.textContent = text;
    this.elements.message.className = `message show ${type}`;
  }

  hideMessage() {
    this.elements.message.classList.remove('show');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new TwentyFourGame();
});
