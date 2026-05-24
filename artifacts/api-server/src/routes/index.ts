import { Router, type IRouter } from "express";
import healthRouter from "./health";
import comicsRouter from "./comics";
import genresRouter from "./genres";
import websitesRouter from "./websites";
import statsRouter from "./stats";
import imagesRouter from "./images";

const router: IRouter = Router();

router.use(healthRouter);
router.use(comicsRouter);
router.use(genresRouter);
router.use(websitesRouter);
router.use(statsRouter);
router.use(imagesRouter);

export default router;
