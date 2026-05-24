import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, genresTable, comicGenresTable } from "@workspace/db";
import {
  CreateGenreBody,
  UpdateGenreBody,
  UpdateGenreParams,
  UpdateGenreResponse,
  DeleteGenreParams,
  DeleteGenreResponse,
  GetGenreUsageParams,
  GetGenreUsageResponse,
  ListGenresResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/genres", async (_req, res): Promise<void> => {
  const genres = await db.select().from(genresTable).orderBy(genresTable.name);
  res.json(ListGenresResponse.parse(genres));
});

router.post("/genres", async (req, res): Promise<void> => {
  const parsed = CreateGenreBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [genre] = await db.insert(genresTable).values({ name: parsed.data.name }).returning();
  res.status(201).json(genre);
});

router.get("/genres/:id/usage", async (req, res): Promise<void> => {
  const params = GetGenreUsageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [genre] = await db.select().from(genresTable).where(eq(genresTable.id, params.data.id));
  if (!genre) {
    res.status(404).json({ error: "Genre not found" });
    return;
  }
  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(comicGenresTable)
    .where(eq(comicGenresTable.genreId, params.data.id));
  res.json(GetGenreUsageResponse.parse({ id: genre.id, name: genre.name, comicCount: countRow?.count ?? 0 }));
});

router.patch("/genres/:id", async (req, res): Promise<void> => {
  const params = UpdateGenreParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateGenreBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [genre] = await db
    .update(genresTable)
    .set({ name: parsed.data.name })
    .where(eq(genresTable.id, params.data.id))
    .returning();
  if (!genre) {
    res.status(404).json({ error: "Genre not found" });
    return;
  }
  res.json(UpdateGenreResponse.parse(genre));
});

router.delete("/genres/:id", async (req, res): Promise<void> => {
  const params = DeleteGenreParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(comicGenresTable)
    .where(eq(comicGenresTable.genreId, params.data.id));
  const affectedComics = countRow?.count ?? 0;
  const [genre] = await db.delete(genresTable).where(eq(genresTable.id, params.data.id)).returning();
  if (!genre) {
    res.status(404).json({ error: "Genre not found" });
    return;
  }
  res.json(DeleteGenreResponse.parse({ affectedComics }));
});

export default router;
