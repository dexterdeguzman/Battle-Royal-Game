export class Camera {
  constructor(canvasWidth, canvasHeight, mapWidth, mapHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
    this.mapWidth = mapWidth;
    this.mapHeight = mapHeight;
    this.x = 0;
    this.y = 0;
  }

  follow(playerX, playerY) {
    this.x = playerX - this.canvasWidth / 2;
    this.y = playerY - this.canvasHeight / 2;

    // Clamp to map bounds
    this.x = Math.max(0, Math.min(this.mapWidth - this.canvasWidth, this.x));
    this.y = Math.max(0, Math.min(this.mapHeight - this.canvasHeight, this.y));
  }

  resize(canvasWidth, canvasHeight) {
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
  }
}
