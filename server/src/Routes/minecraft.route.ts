import { Router } from "express";
import { getServerStats } from "../controller/totalPlayers.controller.js";

const router = Router();

router.get("/players", getServerStats);

export default router;