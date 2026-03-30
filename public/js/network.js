// Socket.io client wrapper
class Network {
  constructor() {
    this.socket = null;
    this.handlers = {};
  }

  connect() {
    this.socket = io();

    this.socket.on('connect', () => {
      console.log('Connected to server');
      this.trigger('connected');
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
      this.trigger('disconnected');
    });

    // Forward all game events
    const events = [
      'playerJoined', 'playerLeft', 'profileUpdated',
      'countdown', 'roundStart', 'gameState',
      'playerKilled', 'playerDied', 'roundEnd', 'gameOver',
      'returnToLobby',
    ];

    events.forEach(event => {
      this.socket.on(event, (data) => this.trigger(event, data));
    });
  }

  on(event, callback) {
    if (!this.handlers[event]) this.handlers[event] = [];
    this.handlers[event].push(callback);
  }

  off(event, callback) {
    if (!this.handlers[event]) return;
    this.handlers[event] = this.handlers[event].filter(h => h !== callback);
  }

  trigger(event, data) {
    if (this.handlers[event]) {
      this.handlers[event].forEach(h => h(data));
    }
  }

  createRoom(callback) {
    this.socket.emit('createRoom', callback);
  }

  joinRoom(code, name, avatar, callback) {
    this.socket.emit('joinRoom', { code, name, avatar }, callback);
  }

  updateProfile(name, avatar) {
    this.socket.emit('updateProfile', { name, avatar });
  }

  startGame() {
    this.socket.emit('startGame');
  }

  sendInput(input) {
    this.socket.emit('input', input);
  }

  get id() {
    return this.socket?.id;
  }
}

export const network = new Network();
