const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const GameManager = require('./GameManager');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  maxHttpBufferSize: 1e6, // 1MB max for avatar uploads
});

// Serve static files
app.use(express.static(path.join(__dirname, '..', 'public')));

// Game manager
const gameManager = new GameManager(io);

io.on('connection', (socket) => {
  gameManager.handleConnection(socket);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Battle Royale server running on port ${PORT}`);
});
