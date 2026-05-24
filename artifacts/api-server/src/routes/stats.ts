import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { db, comicsTable, websitesTable, genresTable, comicGenresTable } from "@workspace/db";
import { GetStatsResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/stats", async (_req, res): Promise<void> => {
  const [[comicStats], [websiteStats], genreBreakdown] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        readCount: sql<number>`sum(case when is_read then 1 else 0 end)::int`,
        completedCount: sql<number>`sum(case when is_completed then 1 else 0 end)::int`,
      })
      .from(comicsTable),
    db.select({ total: sql<number>`count(*)::int` }).from(websitesTable),
    db
      .select({
        id: genresTable.id,
        name: genresTable.name,
        comicCount: sql<number>`count(${comicGenresTable.comicId})::int`,
      })
      .from(genresTable)
      .leftJoin(comicGenresTable, sql`${comicGenresTable.genreId} = ${genresTable.id}`)
      .groupBy(genresTable.id, genresTable.name)
      .orderBy(genresTable.name),
  ]);

  const totalComics = comicStats?.total ?? 0;
  const readCount = comicStats?.readCount ?? 0;
  const completedCount = comicStats?.completedCount ?? 0;

  res.json(
    GetStatsResponse.parse({
      totalComics,
      totalWebsites: websiteStats?.total ?? 0,
      readCount,
      unreadCount: totalComics - readCount,
      completedCount,
      ongoingCount: totalComics - completedCount,
      genreBreakdown,
    }),
  );
});

export default router;
