<<<<<<< HEAD
/**
 * 数独小游戏 - 主逻辑
 * 功能：生成谜题、难度选择、自动检查错误、重置游戏
 */

// ========== 全局状态 ==========
let board = [];           // 当前棋盘数字（9x9 二维数组）
let solution = [];        // 完整答案，用于生成题目
let initialBoard = [];    // 游戏开始时的题目（用于重置）
let fixedCells = [];      // 记录哪些格子是题目给定的（不可修改）
let selectedCell = null;  // 当前选中的格子 { row, col }
let autoCheckEnabled = true;  // 是否开启自动检查错误

// DOM 元素引用
let boardEl, statusEl, numberPadEl, difficultySelect, autoCheckBox, newGameBtn, resetBtn;

// 难度对应的“挖空”数量（挖掉的数字越多，题目越难）
const DIFFICULTY_HOLES = {
  easy: 40,    // 简单：保留约 41 个数字
  medium: 50,  // 中等：保留约 31 个数字
  hard: 55     // 困难：保留约 26 个数字
};

// ========== 初始化 ==========
document.addEventListener('DOMContentLoaded', () => {
  boardEl = document.getElementById('sudokuBoard');
  statusEl = document.getElementById('status');
  numberPadEl = document.getElementById('numberPad');
  difficultySelect = document.getElementById('difficulty');
  autoCheckBox = document.getElementById('autoCheck');
  newGameBtn = document.getElementById('newGame');
  resetBtn = document.getElementById('resetGame');

  // 绑定事件
  difficultySelect.addEventListener('change', onDifficultyChange);
  autoCheckBox.addEventListener('change', (e) => {
    autoCheckEnabled = e.target.checked;
    if (autoCheckEnabled) checkAllErrors();
    else clearErrorHighlights();
  });
  newGameBtn.addEventListener('click', startNewGame);
  resetBtn.addEventListener('click', resetGame);
  numberPadEl.addEventListener('click', onNumberPadClick);

  // 键盘输入
  document.addEventListener('keydown', onKeyDown);

  // 首次加载：生成题目并渲染
  startNewGame();
});

// ========== 数独核心算法 ==========

/**
 * 检查在 (row, col) 位置放置 num 是否合法
 * 规则：同行、同列、同 3x3 宫格内不能重复
 */
function isValidPlacement(grid, row, col, num) {
  // 检查同一行
  for (let c = 0; c < 9; c++) {
    if (grid[row][c] === num) return false;
  }
  // 检查同一列
  for (let r = 0; r < 9; r++) {
    if (grid[r][col] === num) return false;
  }
  // 检查所在 3x3 宫格（左上角坐标）
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if (grid[r][c] === num) return false;
    }
  }
  return true;
}

/**
 * 使用回溯法生成一个完整的有效数独解
 */
function generateSolution() {
  const grid = Array(9).fill(null).map(() => Array(9).fill(0));
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function solve(r, c) {
    if (r === 9) return true;
    if (c === 9) return solve(r + 1, 0);
    if (grid[r][c] !== 0) return solve(r, c + 1);

    const shuffled = shuffle([...numbers]);
    for (const num of shuffled) {
      if (isValidPlacement(grid, r, c, num)) {
        grid[r][c] = num;
        if (solve(r, c + 1)) return true;
        grid[r][c] = 0;
      }
    }
    return false;
  }

  solve(0, 0);
  return grid;
}

/**
 * 根据难度从完整解中“挖空”，得到题目
 * holes: 要挖掉的格子数量
 */
function createPuzzle(fullSolution, holes) {
  const puzzle = fullSolution.map(row => row.map(v => v));
  const positions = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) positions.push({ r, c });
  }
  // 随机打乱顺序后挖掉前 holes 个
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  for (let i = 0; i < holes && i < positions.length; i++) {
    const { r, c } = positions[i];
    puzzle[r][c] = 0;
  }
  return puzzle;
}

/**
 * 获取当前难度对应的挖空数
 */
function getHolesForCurrentDifficulty() {
  const key = difficultySelect.value;
  return DIFFICULTY_HOLES[key] ?? DIFFICULTY_HOLES.medium;
}

// ========== 游戏流程 ==========

/**
 * 开始新游戏：重新生成题目并渲染
 */
function startNewGame() {
  solution = generateSolution();
  const holes = getHolesForCurrentDifficulty();
  initialBoard = createPuzzle(solution, holes);
  board = initialBoard.map(row => row.map(v => v));

  // 记录题目给定的格子
  fixedCells = board.map((row, r) =>
    row.map((val, c) => val !== 0)
  );

  selectedCell = null;
  statusEl.textContent = '';
  statusEl.className = 'status';
  renderBoard();
  if (autoCheckEnabled) checkAllErrors();
}

/**
 * 重置游戏：恢复为当前题目的初始状态（保留题目，清空用户填写）
 */
function resetGame() {
  board = initialBoard.map(row => row.map(v => v));
  selectedCell = null;
  statusEl.textContent = '已重置，请继续填写。';
  statusEl.className = 'status';
  renderBoard();
  if (autoCheckEnabled) checkAllErrors();
}

/**
 * 难度切换：重新开始一局新游戏
 */
function onDifficultyChange() {
  startNewGame();
}

// ========== 渲染棋盘 ==========

/**
 * 根据当前 board 和 fixedCells 渲染 9x9 格子
 */
function renderBoard() {
  boardEl.innerHTML = '';
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.row = r;
      cell.dataset.col = c;
      const value = board[r][c];
      cell.textContent = value === 0 ? '' : value;
      if (fixedCells[r][c]) cell.classList.add('fixed');
      else cell.classList.add('user');
      cell.addEventListener('click', () => selectCell(r, c));
      boardEl.appendChild(cell);
    }
  }
  updateHighlightAndSelection();
}

/**
 * 选中某一格，并更新高亮与错误样式
 */
function selectCell(row, col) {
  if (fixedCells[row][col]) return; // 题目格不可选
  selectedCell = { row, col };
  updateHighlightAndSelection();
  if (autoCheckEnabled) checkAllErrors();
}

/**
 * 更新选中状态、同行列宫高亮、错误样式
 */
function updateHighlightAndSelection() {
  const cells = boardEl.querySelectorAll('.cell');
  cells.forEach((el, index) => {
    const r = Math.floor(index / 9);
    const c = index % 9;
    el.classList.remove('selected', 'highlight', 'error');
    if (selectedCell && r === selectedCell.row && c === selectedCell.col) {
      el.classList.add('selected');
    } else if (selectedCell) {
      const sameRow = r === selectedCell.row;
      const sameCol = c === selectedCell.col;
      const sameBox =
        Math.floor(r / 3) === Math.floor(selectedCell.row / 3) &&
        Math.floor(c / 3) === Math.floor(selectedCell.col / 3);
      if (sameRow || sameCol || sameBox) el.classList.add('highlight');
    }
  });
  // 错误样式由 checkAllErrors 单独标记
  if (autoCheckEnabled) checkAllErrors();
}

/**
 * 清除所有格子的错误高亮
 */
function clearErrorHighlights() {
  boardEl.querySelectorAll('.cell').forEach(el => el.classList.remove('error'));
}

/**
 * 自动检查错误：找出所有与规则冲突的格子并标红
 */
function checkAllErrors() {
  clearErrorHighlights();
  const errorSet = new Set(); // 存储 "r,c" 格式的错误格子

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const num = board[r][c];
      if (num === 0) continue;
      // 检查行
      for (let col = 0; col < 9; col++) {
        if (col !== c && board[r][col] === num) {
          errorSet.add(`${r},${c}`);
          errorSet.add(`${r},${col}`);
        }
      }
      // 检查列
      for (let row = 0; row < 9; row++) {
        if (row !== r && board[row][c] === num) {
          errorSet.add(`${r},${c}`);
          errorSet.add(`${row},${c}`);
        }
      }
      // 检查宫格
      const br = Math.floor(r / 3) * 3;
      const bc = Math.floor(c / 3) * 3;
      for (let rr = br; rr < br + 3; rr++) {
        for (let cc = bc; cc < bc + 3; cc++) {
          if ((rr !== r || cc !== c) && board[rr][cc] === num) {
            errorSet.add(`${r},${c}`);
            errorSet.add(`${rr},${cc}`);
          }
        }
      }
    }
  }

  boardEl.querySelectorAll('.cell').forEach((el, index) => {
    const r = Math.floor(index / 9);
    const c = index % 9;
    if (errorSet.has(`${r},${c}`)) el.classList.add('error');
  });

  // 若没有任何空格且没有错误，则判赢
  const hasEmpty = board.some(row => row.some(v => v === 0));
  if (!hasEmpty && errorSet.size === 0) {
    statusEl.textContent = '恭喜！数独已完成。';
    statusEl.className = 'status success';
  }
}

// ========== 用户输入 ==========

/**
 * 在选中格填入数字（0 表示清除）
 */
function setCellValue(row, col, num) {
  if (fixedCells[row][col]) return;
  board[row][col] = num === 0 ? 0 : num;
  const index = row * 9 + col;
  const cellEl = boardEl.children[index];
  cellEl.textContent = board[row][col] === 0 ? '' : board[row][col];
  if (autoCheckEnabled) checkAllErrors();
}

/**
 * 数字键盘点击
 */
function onNumberPadClick(e) {
  const btn = e.target.closest('.num-btn');
  if (!btn || !selectedCell) return;
  const num = parseInt(btn.dataset.num, 10);
  setCellValue(selectedCell.row, selectedCell.col, num);
}

/**
 * 键盘按键：1-9 填入，0/Backspace 清除，方向键移动选中
 */
function onKeyDown(e) {
  if (!selectedCell) return;
  const { row, col } = selectedCell;

  if (e.key >= '1' && e.key <= '9') {
    e.preventDefault();
    setCellValue(row, col, parseInt(e.key, 10));
    return;
  }
  if (e.key === '0' || e.key === 'Backspace') {
    e.preventDefault();
    setCellValue(row, col, 0);
    return;
  }

  // 方向键移动选中格（仅移动到非题目格）
  let newR = row, newC = col;
  if (e.key === 'ArrowLeft') newC = col - 1;
  else if (e.key === 'ArrowRight') newC = col + 1;
  else if (e.key === 'ArrowUp') newR = row - 1;
  else if (e.key === 'ArrowDown') newR = row + 1;
  else return;

  if (newR >= 0 && newR < 9 && newC >= 0 && newC < 9) {
    e.preventDefault();
    selectCell(newR, newC);
  }
}
=======
/**
 * 数独小游戏 - 主逻辑
 * 功能：生成谜题、难度选择、自动检查错误、重置游戏
 */

// ========== 全局状态 ==========
let board = [];           // 当前棋盘数字（9x9 二维数组）
let solution = [];        // 完整答案，用于生成题目
let initialBoard = [];    // 游戏开始时的题目（用于重置）
let fixedCells = [];      // 记录哪些格子是题目给定的（不可修改）
let selectedCell = null;  // 当前选中的格子 { row, col }
let autoCheckEnabled = true;  // 是否开启自动检查错误

// DOM 元素引用
let boardEl, statusEl, numberPadEl, difficultySelect, autoCheckBox, newGameBtn, resetBtn;

// 难度对应的“挖空”数量（挖掉的数字越多，题目越难）
const DIFFICULTY_HOLES = {
  easy: 40,    // 简单：保留约 41 个数字
  medium: 50,  // 中等：保留约 31 个数字
  hard: 55     // 困难：保留约 26 个数字
};

// ========== 初始化 ==========
document.addEventListener('DOMContentLoaded', () => {
  boardEl = document.getElementById('sudokuBoard');
  statusEl = document.getElementById('status');
  numberPadEl = document.getElementById('numberPad');
  difficultySelect = document.getElementById('difficulty');
  autoCheckBox = document.getElementById('autoCheck');
  newGameBtn = document.getElementById('newGame');
  resetBtn = document.getElementById('resetGame');

  // 绑定事件
  difficultySelect.addEventListener('change', onDifficultyChange);
  autoCheckBox.addEventListener('change', (e) => {
    autoCheckEnabled = e.target.checked;
    if (autoCheckEnabled) checkAllErrors();
    else clearErrorHighlights();
  });
  newGameBtn.addEventListener('click', startNewGame);
  resetBtn.addEventListener('click', resetGame);
  numberPadEl.addEventListener('click', onNumberPadClick);

  // 键盘输入
  document.addEventListener('keydown', onKeyDown);

  // 首次加载：生成题目并渲染
  startNewGame();
});

// ========== 数独核心算法 ==========

/**
 * 检查在 (row, col) 位置放置 num 是否合法
 * 规则：同行、同列、同 3x3 宫格内不能重复
 */
function isValidPlacement(grid, row, col, num) {
  // 检查同一行
  for (let c = 0; c < 9; c++) {
    if (grid[row][c] === num) return false;
  }
  // 检查同一列
  for (let r = 0; r < 9; r++) {
    if (grid[r][col] === num) return false;
  }
  // 检查所在 3x3 宫格（左上角坐标）
  const boxRow = Math.floor(row / 3) * 3;
  const boxCol = Math.floor(col / 3) * 3;
  for (let r = boxRow; r < boxRow + 3; r++) {
    for (let c = boxCol; c < boxCol + 3; c++) {
      if (grid[r][c] === num) return false;
    }
  }
  return true;
}

/**
 * 使用回溯法生成一个完整的有效数独解
 */
function generateSolution() {
  const grid = Array(9).fill(null).map(() => Array(9).fill(0));
  const numbers = [1, 2, 3, 4, 5, 6, 7, 8, 9];

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function solve(r, c) {
    if (r === 9) return true;
    if (c === 9) return solve(r + 1, 0);
    if (grid[r][c] !== 0) return solve(r, c + 1);

    const shuffled = shuffle([...numbers]);
    for (const num of shuffled) {
      if (isValidPlacement(grid, r, c, num)) {
        grid[r][c] = num;
        if (solve(r, c + 1)) return true;
        grid[r][c] = 0;
      }
    }
    return false;
  }

  solve(0, 0);
  return grid;
}

/**
 * 根据难度从完整解中“挖空”，得到题目
 * holes: 要挖掉的格子数量
 */
function createPuzzle(fullSolution, holes) {
  const puzzle = fullSolution.map(row => row.map(v => v));
  const positions = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) positions.push({ r, c });
  }
  // 随机打乱顺序后挖掉前 holes 个
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  for (let i = 0; i < holes && i < positions.length; i++) {
    const { r, c } = positions[i];
    puzzle[r][c] = 0;
  }
  return puzzle;
}

/**
 * 获取当前难度对应的挖空数
 */
function getHolesForCurrentDifficulty() {
  const key = difficultySelect.value;
  return DIFFICULTY_HOLES[key] ?? DIFFICULTY_HOLES.medium;
}

// ========== 游戏流程 ==========

/**
 * 开始新游戏：重新生成题目并渲染
 */
function startNewGame() {
  solution = generateSolution();
  const holes = getHolesForCurrentDifficulty();
  initialBoard = createPuzzle(solution, holes);
  board = initialBoard.map(row => row.map(v => v));

  // 记录题目给定的格子
  fixedCells = board.map((row, r) =>
    row.map((val, c) => val !== 0)
  );

  selectedCell = null;
  statusEl.textContent = '';
  statusEl.className = 'status';
  renderBoard();
  if (autoCheckEnabled) checkAllErrors();
}

/**
 * 重置游戏：恢复为当前题目的初始状态（保留题目，清空用户填写）
 */
function resetGame() {
  board = initialBoard.map(row => row.map(v => v));
  selectedCell = null;
  statusEl.textContent = '已重置，请继续填写。';
  statusEl.className = 'status';
  renderBoard();
  if (autoCheckEnabled) checkAllErrors();
}

/**
 * 难度切换：重新开始一局新游戏
 */
function onDifficultyChange() {
  startNewGame();
}

// ========== 渲染棋盘 ==========

/**
 * 根据当前 board 和 fixedCells 渲染 9x9 格子
 */
function renderBoard() {
  boardEl.innerHTML = '';
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.row = r;
      cell.dataset.col = c;
      const value = board[r][c];
      cell.textContent = value === 0 ? '' : value;
      if (fixedCells[r][c]) cell.classList.add('fixed');
      else cell.classList.add('user');
      cell.addEventListener('click', () => selectCell(r, c));
      boardEl.appendChild(cell);
    }
  }
  updateHighlightAndSelection();
}

/**
 * 选中某一格，并更新高亮与错误样式
 */
function selectCell(row, col) {
  if (fixedCells[row][col]) return; // 题目格不可选
  selectedCell = { row, col };
  updateHighlightAndSelection();
  if (autoCheckEnabled) checkAllErrors();
}

/**
 * 更新选中状态、同行列宫高亮、错误样式
 */
function updateHighlightAndSelection() {
  const cells = boardEl.querySelectorAll('.cell');
  cells.forEach((el, index) => {
    const r = Math.floor(index / 9);
    const c = index % 9;
    el.classList.remove('selected', 'highlight', 'error');
    if (selectedCell && r === selectedCell.row && c === selectedCell.col) {
      el.classList.add('selected');
    } else if (selectedCell) {
      const sameRow = r === selectedCell.row;
      const sameCol = c === selectedCell.col;
      const sameBox =
        Math.floor(r / 3) === Math.floor(selectedCell.row / 3) &&
        Math.floor(c / 3) === Math.floor(selectedCell.col / 3);
      if (sameRow || sameCol || sameBox) el.classList.add('highlight');
    }
  });
  // 错误样式由 checkAllErrors 单独标记
  if (autoCheckEnabled) checkAllErrors();
}

/**
 * 清除所有格子的错误高亮
 */
function clearErrorHighlights() {
  boardEl.querySelectorAll('.cell').forEach(el => el.classList.remove('error'));
}

/**
 * 自动检查错误：找出所有与规则冲突的格子并标红
 */
function checkAllErrors() {
  clearErrorHighlights();
  const errorSet = new Set(); // 存储 "r,c" 格式的错误格子

  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const num = board[r][c];
      if (num === 0) continue;
      // 检查行
      for (let col = 0; col < 9; col++) {
        if (col !== c && board[r][col] === num) {
          errorSet.add(`${r},${c}`);
          errorSet.add(`${r},${col}`);
        }
      }
      // 检查列
      for (let row = 0; row < 9; row++) {
        if (row !== r && board[row][c] === num) {
          errorSet.add(`${r},${c}`);
          errorSet.add(`${row},${c}`);
        }
      }
      // 检查宫格
      const br = Math.floor(r / 3) * 3;
      const bc = Math.floor(c / 3) * 3;
      for (let rr = br; rr < br + 3; rr++) {
        for (let cc = bc; cc < bc + 3; cc++) {
          if ((rr !== r || cc !== c) && board[rr][cc] === num) {
            errorSet.add(`${r},${c}`);
            errorSet.add(`${rr},${cc}`);
          }
        }
      }
    }
  }

  boardEl.querySelectorAll('.cell').forEach((el, index) => {
    const r = Math.floor(index / 9);
    const c = index % 9;
    if (errorSet.has(`${r},${c}`)) el.classList.add('error');
  });

  // 若没有任何空格且没有错误，则判赢
  const hasEmpty = board.some(row => row.some(v => v === 0));
  if (!hasEmpty && errorSet.size === 0) {
    statusEl.textContent = '恭喜！数独已完成。';
    statusEl.className = 'status success';
  }
}

// ========== 用户输入 ==========

/**
 * 在选中格填入数字（0 表示清除）
 */
function setCellValue(row, col, num) {
  if (fixedCells[row][col]) return;
  board[row][col] = num === 0 ? 0 : num;
  const index = row * 9 + col;
  const cellEl = boardEl.children[index];
  cellEl.textContent = board[row][col] === 0 ? '' : board[row][col];
  if (autoCheckEnabled) checkAllErrors();
}

/**
 * 数字键盘点击
 */
function onNumberPadClick(e) {
  const btn = e.target.closest('.num-btn');
  if (!btn || !selectedCell) return;
  const num = parseInt(btn.dataset.num, 10);
  setCellValue(selectedCell.row, selectedCell.col, num);
}

/**
 * 键盘按键：1-9 填入，0/Backspace 清除，方向键移动选中
 */
function onKeyDown(e) {
  if (!selectedCell) return;
  const { row, col } = selectedCell;

  if (e.key >= '1' && e.key <= '9') {
    e.preventDefault();
    setCellValue(row, col, parseInt(e.key, 10));
    return;
  }
  if (e.key === '0' || e.key === 'Backspace') {
    e.preventDefault();
    setCellValue(row, col, 0);
    return;
  }

  // 方向键移动选中格（仅移动到非题目格）
  let newR = row, newC = col;
  if (e.key === 'ArrowLeft') newC = col - 1;
  else if (e.key === 'ArrowRight') newC = col + 1;
  else if (e.key === 'ArrowUp') newR = row - 1;
  else if (e.key === 'ArrowDown') newR = row + 1;
  else return;

  if (newR >= 0 && newR < 9 && newC >= 0 && newC < 9) {
    e.preventDefault();
    selectCell(newR, newC);
  }
}
>>>>>>> cc94d0aad1d8afc35bd9b33f6eecc086eed594c2
