const Room = require('./Room');

class GameManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map(); // code -> Room

    // Cleanup empty rooms every 60s
    setInterval(() => {
      for (const [code, room] of this.rooms) {
        if (room.isEmpty()) {
          this.rooms.delete(code);
        }
      }
    }, 60000);
  }

  generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // avoid ambiguous chars
    let code;
    do {
      code = '';
      for (let i = 0; i < 4; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
      }
    } while (this.rooms.has(code));
    return code;
  }

  handleConnection(socket) {
    let currentRoom = null;

    socket.on('createRoom', (callback) => {
      const code = this.generateCode();
      const room = new Room(code, this.io);
      this.rooms.set(code, room);
      currentRoom = room;
      callback({ code });
    });

    socket.on('joinRoom', ({ code, name, avatar }, callback) => {
      const room = this.rooms.get(code?.toUpperCase());
      if (!room) {
        callback({ error: 'Room not found' });
        return;
      }
      if (room.state !== 'LOBBY') {
        callback({ error: 'Game already in progress' });
        return;
      }
      if (room.players.size >= 20) {
        callback({ error: 'Room is full' });
        return;
      }

      const success = room.addPlayer(socket, name || 'Player', avatar || null);
      if (success) {
        currentRoom = room;
        callback({
          success: true,
          code: room.code,
          players: room.getPlayerList(),
          creatorId: room.creatorId,
        });
      } else {
        callback({ error: 'Could not join room' });
      }
    });

    socket.on('updateProfile', ({ name, avatar }) => {
      if (currentRoom) {
        currentRoom.updateProfile(socket.id, name, avatar);
      }
    });

    socket.on('startGame', () => {
      if (currentRoom) {
        currentRoom.startGame(socket.id);
      }
    });

    socket.on('input', (data) => {
      if (currentRoom) {
        currentRoom.handleInput(socket.id, data);
      }
    });

    socket.on('disconnect', () => {
      if (currentRoom) {
        currentRoom.removePlayer(socket.id);
        currentRoom = null;
      }
    });
  }
}

module.exports = GameManager;
