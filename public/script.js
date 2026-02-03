const socket = io();

let balance = 1000;
let bet = 50;
let cashedOut = true;
let currentWin = 0;
let winInterval;
let betPlaced = false;

const balanceEl = document.getElementById("balance");
const currentWinEl = document.getElementById("currentWin");
const multiplierEl = document.getElementById("multiplier");
const planeEl = document.getElementById("plane");
const explosionEl = document.getElementById("explosion");
const betBtn = document.getElementById("betBtn");
const cashoutBtn = document.getElementById("cashoutBtn");
const betInput = document.getElementById("betAmount");
const historyList = document.getElementById("historyList");
const countdownEl = document.getElementById("countdownDisplay");

// Sounds
const flySound = new Audio("https://www.soundjay.com/transportation/airplane-fly-by-01.mp3");
const crashSound = new Audio("https://www.soundjay.com/explosion/sounds/explosion-01.mp3");

function updateBalance() {
  balanceEl.textContent = "Balance: " + balance.toFixed(2);
}

// 5-second bet window
function startBetCountdown() {
  let timeLeft = 5;
  betPlaced = false;
  betBtn.disabled = false;
  cashoutBtn.disabled = true;
  countdownEl.style.display = "block";
  countdownEl.textContent = timeLeft;

  const countdownInterval = setInterval(() => {
    timeLeft -= 1;
    countdownEl.textContent = timeLeft;

    if (timeLeft <= 0 || betPlaced) {
      clearInterval(countdownInterval);
      countdownEl.style.display = "none";
      betBtn.disabled = true;

      if (!betPlaced) {
        cashedOut = true;
        currentWin = 0;
        currentWinEl.textContent = "Current Winnings: 0";
      }

      socket.emit("beginRound");
    }
  }, 1000);
}

// Start bet countdown when server triggers
socket.on("startCountdown", startBetCountdown);

// BET
betBtn.onclick = () => {
  if (betPlaced) return;
  const betValue = betInput.value.trim();
  if (!betValue) return alert("Enter bet!");
  bet = parseFloat(betValue);
  if (isNaN(bet) || bet <= 0) return alert("Invalid bet!");
  if (bet > balance) return alert("Not enough balance!");

  balance -= bet;
  betPlaced = true;
  cashedOut = false;
  updateBalance();

  currentWinEl.textContent = "Current Winnings: 0";
  currentWin = 0;
  cashoutBtn.disabled = false;

  flySound.play().catch(() => {});
};

// CASHOUT
cashoutBtn.onclick = () => {
  if (!cashedOut) {
    const mult = parseFloat(multiplierEl.textContent);
    const win = bet * mult;
    balance += win;
    cashedOut = true;
    cashoutBtn.disabled = true;

    const popup = document.createElement("div");
    popup.textContent = `Cashed out: ${win.toFixed(2)}`;
    popup.style.position = "fixed";
    popup.style.top = "50%";
    popup.style.left = "50%";
    popup.style.transform = "translate(-50%, -50%)";
    popup.style.background = "#1aff00";
    popup.style.color = "#000";
    popup.style.padding = "20px 30px";
    popup.style.fontSize = "24px";
    popup.style.fontWeight = "bold";
    popup.style.borderRadius = "12px";
    popup.style.zIndex = "1000";
    popup.style.opacity = "0";
    popup.style.transition = "opacity 0.3s ease-in-out";
    document.body.appendChild(popup);

    setTimeout(() => popup.style.opacity = "1", 50);
    setTimeout(() => {
      popup.style.opacity = "0";
      setTimeout(() => popup.remove(), 300);
    }, 1500);

    clearInterval(winInterval);
    currentWin = 0;
    currentWinEl.textContent = "Current Winnings: 0";
    updateBalance();
  }
};

// Multiplier updates
socket.on("multiplier", (mult) => {
  multiplierEl.textContent = mult.toFixed(2) + "x";

  const gameWidth = document.getElementById("game").offsetWidth;
  let newLeft = Math.min(mult * 50, gameWidth - planeEl.offsetWidth);
  planeEl.style.left = newLeft + "px";
  planeEl.style.transform = `scale(${1 + mult/10})`;

  if (!cashedOut && betPlaced) {
    const targetWin = bet * mult;
    clearInterval(winInterval);
    let displayedWin = currentWin || 0;
    winInterval = setInterval(() => {
      displayedWin += (targetWin - displayedWin) / 5;
      currentWinEl.textContent = "Current Winnings: " + displayedWin.toFixed(2);
      currentWin = displayedWin;
      if (Math.abs(displayedWin - targetWin) < 0.01) {
        clearInterval(winInterval);
        currentWin = targetWin;
      }
    }, 50);
  }
});

// Crash
socket.on("crash", (crashMult) => {
  crashSound.play().catch(() => {});

  explosionEl.style.left = planeEl.offsetLeft - 20 + "px";
  explosionEl.style.top = planeEl.offsetTop - 20 + "px";
  explosionEl.style.display = "block";
  planeEl.classList.add("shake");

  setTimeout(() => {
    explosionEl.style.display = "none";
    planeEl.classList.remove("shake");
  }, 1000);

  const span = document.createElement("span");
  span.textContent = crashMult.toFixed(2) + "x";
  historyList.prepend(span);

  cashoutBtn.disabled = true;
  planeEl.style.left = "0px";
  planeEl.style.transform = "scale(1)";
  currentWinEl.textContent = "Current Winnings: 0";
  currentWin = 0;
  betPlaced = false;
});
