const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

let roundMultiplier = 1;
let crashPoint = 0;
let roundActive = false;

function startRound() {
  roundMultiplier = 1;
  crashPoint = +(Math.random() * 10 + 1).toFixed(2);
  roundActive = true;

  const interval = setInterval(() => {
    roundMultiplier += 0.02;
    roundMultiplier = +roundMultiplier.toFixed(2);
    io.emit("multiplier", roundMultiplier);

    if (roundMultiplier >= crashPoint) {
      clearInterval(interval);
      roundActive = false;
      io.emit("crash", crashPoint);

      setTimeout(() => io.emit("startCountdown"), 5000);
    }
  }, 50);
}

io.on("connection", (socket) => {
  socket.emit("multiplier", 1);
  socket.emit("startCountdown");

  socket.on("beginRound", () => {
    if (!roundActive) startRound();
  });
});

const PORT = process.env.PORT || 3000;
const HOST = "0.0.0.0";

server.listen(PORT, HOST, () => {
  console.log(`Server running on port ${PORT}`);
});
