const config = {
  rowCount: 20,
  columnCount: 20,
  cellSize: 0, // dinamically calculated
  xOffset: 0, // dinamically calculated
  yOffset: 0, // dinamically calculated
  gridColor: '#000',
  snakeColor1: '#7e0',
  snakeColor2: '#160',
  foodColor1: '#f00',
  foodColor2: '#f70',
  snakeSpeed: 5, // cells per second
  updateInterval: 0, // ms, dynamically calculated
}
const gameBoard = prepareGameBoard(config.rowCount, config.columnCount);
const ctx = gameBoard.getContext('2d');
const startBtn = addStartBtn();
const gameState = {
  snake: [
    [4, 5],
    [5, 5],
    [6, 5],
    [6, 6],
    // [6, 7],
    // [5, 7],
    // [4, 7],
    // [4, 6],
    // [4, 5],
    // [5, 5],
  ],
  direction: 'down',
  canRotate: true,
  deferredDirection: null, // dynamically changed
  food: [10, 10],
  lastUpdate: 0, // dynamically calculated
}
let timerId;

enableControls();

function prepareGameBoard(rowCount, columnCount) {
  const gameBoard = document.createElement('canvas');

  setFullScreen(gameBoard);

  setTimeout(() => drawGrid(rowCount, columnCount), 0);

  onresize = () => {
    setFullScreen(gameBoard);
    drawGrid(rowCount, columnCount);
  }

  document.body.append(gameBoard);

  return gameBoard;
}

function setFullScreen(canvas) {
  canvas.width = innerWidth - 1;
  canvas.height = innerHeight - 1;
}

function drawGrid(rowCount, columnCount) {
  const { width, height } = gameBoard;
  const cellSize = Math.min(width / rowCount, height / columnCount);
  const xOffset = (width - rowCount * cellSize) / 2;
  const yOffset = (height - columnCount * cellSize) / 2;

  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = config.gridColor;
  ctx.save();
  ctx.translate(xOffset, yOffset);

  for (let i = 0; i < rowCount; i++) {
    for (let j = 0; j < columnCount; j++) {
      ctx.strokeRect(i * cellSize, j * cellSize, cellSize, cellSize);
    }
  }

  ctx.restore();

  config.cellSize = cellSize;
  config.xOffset = xOffset;
  config.yOffset = yOffset;
}

function addStartBtn() {
  const startBtn = document.createElement('button');

  startBtn.append('Start');
  startBtn.onclick = startGame;
  document.body.append(startBtn);

  return startBtn;
}

function startGame() {
  startBtn.remove();

  config.updateInterval = 1000 / config.snakeSpeed;

  timerId = requestAnimationFrame(now => {
    gameState.lastUpdate = now;
    animate(now);
  });
}

function animate(now) {
  timerId = requestAnimationFrame(animate);

  if (!updateState(now)) return;

  ctx.clearRect(0, 0, gameBoard.width, gameBoard.height);
  drawGrid(config.rowCount, config.columnCount);
  drawSnake();
  drawFood();
}

function drawSnake() {
  const { cellSize, snakeColor1, snakeColor2, xOffset, yOffset } = config;
  const { snake } = gameState;

  ctx.fillStyle = snakeColor1;
  ctx.strokeStyle = snakeColor2;
  ctx.lineWidth = cellSize / 10;
  ctx.save();
  ctx.translate(xOffset, yOffset);

  let first = true;

  for (let i = 0; i < snake.length; i++) {
    const [x, y] = snake[i];

    ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
    ctx.strokeRect(x * cellSize, y * cellSize, cellSize, cellSize);

    if (first) {
      first = false;
      continue;
    }

    const [px, py] = snake[i - 1];
    const minX = Math.min(x, px);
    const minY = Math.min(y, py);
    const width = (Math.abs(x - px) + 1) * cellSize;
    const height = (Math.abs(y - py) + 1) * cellSize;

    ctx.fillRect(
      minX * cellSize + ctx.lineWidth,
      minY * cellSize + ctx.lineWidth,
      width - ctx.lineWidth * 2,
      height - ctx.lineWidth * 2
    );
  }

  ctx.restore();
}

function drawFood() {
  const { cellSize, foodColor1, foodColor2, xOffset, yOffset } = config;
  const [x, y] = gameState.food;

  ctx.fillStyle = foodColor1;
  ctx.strokeStyle = foodColor2;
  ctx.save();
  ctx.translate(xOffset, yOffset);
  ctx.beginPath();
  ctx.arc(
    x * cellSize + cellSize / 2, 
    y * cellSize + cellSize / 2, 
    cellSize / 3, 
    0, 2 * Math.PI
  );
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function updateState(now) {
  if (!gameState.lastUpdate) return gameState.lastUpdate = now;

  const elapsed = now - gameState.lastUpdate;

  if (elapsed > config.updateInterval) {
    gameState.lastUpdate = now - (elapsed % config.updateInterval);
    
    return moveSnake();
  } else {
    return false;
  }
}

function moveSnake() {
  const { snake, direction, food } = gameState;
  const head = snake.at(-1);
  const [x, y] = head;
  let newX, newY;

  switch (direction) {
    case 'left':
      [newX, newY] = [x - 1, y];
      break;
    case 'right':
      [newX, newY] = [x + 1, y];
      break;
    case 'up':
      [newX, newY] = [x, y - 1];
      break;
    case 'down':
      [newX, newY] = [x, y + 1];
      break;
  }

  if (checkForCollision(newX, newY)) {
    endGame();
    return false;
  }

  snake.push([newX, newY]);

  if (newX !== food[0] || newY !== food[1]) snake.shift();
  else placeFood();

  gameState.canRotate = true;

  if (gameState.deferredDirection) {
    gameState.direction = gameState.deferredDirection;
    gameState.deferredDirection = null;
  }

  return true;
}

function enableControls() {
  onkeydown = ({ code }) => {
    switch (code) {
      case 'ArrowLeft':
      case 'KeyA':
        if (gameState.direction === 'right') return;
        if (gameState.canRotate) gameState.direction = 'left';
        else gameState.deferredDirection = 'left';
        break;

      case 'ArrowRight':
      case 'KeyD':
        if (gameState.direction === 'left') return;
        if (gameState.canRotate) gameState.direction = 'right';
        else gameState.deferredDirection = 'right';
        break;

      case 'ArrowUp':
      case 'KeyW':
        if (gameState.direction === 'down') return;
        if (gameState.canRotate) gameState.direction = 'up';
        else gameState.deferredDirection = 'up';
        break;

      case 'ArrowDown':
      case 'KeyS':
        if (gameState.direction === 'up') return;
        if (gameState.canRotate) gameState.direction = 'down';
        else gameState.deferredDirection = 'down';
        break;

      default:
        return;
    }

    gameState.canRotate = false;
  }
}

function placeFood() {
  const { rowCount, columnCount } = config;
  const { food, snake } = gameState;

  do {
    food[0] = Math.floor(Math.random() * rowCount);
    food[1] = Math.floor(Math.random() * columnCount);
  } while (
    snake.some(([x, y]) => x === food[0] && y === food[1])
  );
}

function checkForCollision(x, y) {
  if (x < 0 || x >= config.rowCount) return true;
  if (y < 0 || y >= config.columnCount) return true;

  for (const [sx, sy] of gameState.snake) {
    if (sx === x && sy === y) return true;
  }

  return false;
}

function endGame() {
  document.body.append(startBtn);

  gameState.snake = [
    [4, 5],
    [5, 5],
    [6, 5],
    [6, 6],
  ];
  gameState.direction = 'down';
  gameState.lastUpdate = null;
  gameState.canRotate = true;
  gameState.deferredDirection = null;

  cancelAnimationFrame(timerId);
}
