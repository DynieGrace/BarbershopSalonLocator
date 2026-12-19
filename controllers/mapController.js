const MAX_TILE_CACHE = 200;
const MAX_TILE_BYTES = 500_000;
const TILE_TIMEOUT_MS = 3500;
const TILE_SOURCES = [
  (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`,
  (z, x, y) => `https://a.tile.openstreetmap.fr/hot/${z}/${x}/${y}.png`
];
const tileCache = new Map();
const pendingTiles = new Map();

function parseCoordinate(value, max) {
  if (!/^\d+$/.test(String(value))) return null;
  const coordinate = Number(value);
  if (!Number.isSafeInteger(coordinate) || coordinate < 0 || coordinate > max) return null;
  return coordinate;
}

function rememberTile(key, tile) {
  if (tileCache.size >= MAX_TILE_CACHE) {
    const oldestKey = tileCache.keys().next().value;
    tileCache.delete(oldestKey);
  }
  tileCache.set(key, tile);
}

async function downloadTile(z, x, y) {
  for (const buildUrl of TILE_SOURCES) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TILE_TIMEOUT_MS);
    try {
      const response = await fetch(buildUrl(z, x, y), {
        headers: {
          "User-Agent": "MatiGroomGlow/1.0 (local educational barbershop directory)",
          Accept: "image/png,image/*;q=0.8"
        },
        signal: controller.signal
      });
      if (!response.ok) continue;
      const contentType = response.headers.get("content-type") || "image/png";
      if (!contentType.startsWith("image/")) continue;
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length < 100 || buffer.length > MAX_TILE_BYTES) continue;
      return { buffer, contentType };
    } catch {
      // Try the next tile source when a source is unavailable or times out.
    } finally {
      clearTimeout(timeout);
    }
  }
  return null;
}

export async function getMapTile(req, res, next) {
  try {
    const z = parseCoordinate(req.params.z, 19);
    const x = parseCoordinate(req.params.x, z === null ? 0 : (2 ** z) - 1);
    const yValue = String(req.params.y || "").replace(/\.png$/i, "");
    const y = parseCoordinate(yValue, z === null ? 0 : (2 ** z) - 1);
    if (z === null || x === null || y === null) {
      return res.status(400).json({ error: "Invalid map tile coordinates." });
    }

    const key = `${z}/${x}/${y}`;
    let tile = tileCache.get(key);
    if (!tile) {
      let request = pendingTiles.get(key);
      if (!request) {
        request = downloadTile(z, x, y).finally(() => pendingTiles.delete(key));
        pendingTiles.set(key, request);
      }
      tile = await request;
      if (tile) rememberTile(key, tile);
    }

    if (!tile) {
      return res.status(502).json({ error: "Map tiles are temporarily unavailable." });
    }

    res.set({
      "Content-Type": tile.contentType,
      "Cache-Control": "public, max-age=86400"
    });
    return res.send(tile.buffer);
  } catch (error) {
    return next(error);
  }
}
