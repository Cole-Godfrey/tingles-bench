const TILE_SIZE = 32;
const W = 40;
const H = 30;

function generateMap() {
  const tiles = Array.from({ length: H }, () => Array(W).fill(0));

  // Border walls
  for (let x = 0; x < W; x++) {
    tiles[0][x] = 1;
    tiles[H - 1][x] = 1;
  }
  for (let y = 0; y < H; y++) {
    tiles[y][0] = 1;
    tiles[y][W - 1] = 1;
  }

  // Buildings
  function rect(ty, tx, h, w) {
    for (let y = ty; y < ty + h && y < H - 1; y++)
      for (let x = tx; x < tx + w && x < W - 1; x++)
        tiles[y][x] = 1;
  }

  rect(3, 3, 5, 6);    // Town hall
  rect(3, 20, 4, 5);   // Shop
  rect(12, 8, 4, 4);   // House
  rect(12, 25, 4, 4);  // House
  rect(20, 3, 4, 5);   // Tavern
  rect(20, 28, 5, 6);  // Castle

  // Trees (scattered)
  const treePositions = [
    [2, 12], [2, 14], [2, 16], [2, 18],
    [7, 12], [7, 14], [8, 16],
    [14, 2], [14, 3], [15, 4],
    [14, 18], [14, 19], [15, 17],
    [22, 12], [22, 13], [23, 14],
    [27, 8], [27, 9], [27, 10],
    [10, 30], [11, 30], [12, 30],
    [20, 20], [21, 20], [22, 21],
    [5, 34], [6, 34], [7, 35],
    [26, 24], [26, 25], [27, 24],
  ];
  for (const [y, x] of treePositions) {
    if (y > 0 && y < H - 1 && x > 0 && x < W - 1) {
      tiles[y][x] = 1;
    }
  }

  // Water
  for (let y = 9; y <= 11; y++)
    for (let x = 14; x <= 17; x++)
      tiles[y][x] = 2;

  // Paths (ground type 3)
  for (let x = 7; x <= 14; x++) tiles[8][x] = 3;
  for (let y = 5; y <= 8; y++) tiles[y][10] = 3;
  for (let x = 10; x <= 14; x++) tiles[8][x] = 3;
  for (let y = 10; y <= 13; y++) tiles[y][10] = 3;

  return tiles;
}

const tiles = generateMap();

// Tile colors
const tileColors = {
  0: '#3a5',  // grass
  1: '#666',  // wall
  2: '#26c',  // water
  3: '#c9a',  // path
};

export const MapData = {
  width: W,
  height: H,
  tileSize: TILE_SIZE,
  tiles,
  colors: tileColors,
};
