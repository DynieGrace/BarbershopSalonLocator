import express from "express";
import { getMapTile } from "../controllers/mapController.js";

const router = express.Router();

router.get("/map/tiles/:z/:x/:y.png", getMapTile);

export default router;
