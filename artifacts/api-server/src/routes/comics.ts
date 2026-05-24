import { Router, type IRouter } from "express";
import { eq, sql, asc, desc, inArray } from "drizzle-orm";
import { db, comicsTable, genresTable, comicGenresTable } from "@workspace/db";
import {
  ListComicsQueryParams,
  CreateComicBody,
  GetComicParams,
  GetComicResponse,
  UpdateComicParams,
  UpdateComicBody,
  UpdateComicResponse,
  DeleteComicParams,
  ListComicsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getComicWithGenres(comicId: number) {
  const [comic] = await db.select().from(comicsTable).where(eq(comicsTable.id, comicId));
  if (!comic) return null;

  const genreRows = await db
    .select({ id: genresTable.id, name: genresTable.name, createdAt: genresTable.createdAt })
    .from(genresTable)
    .innerJoin(comicGenresTable, eq(comicGenresTable.genreId, genresTable.id))
    .where(eq(comicGenresTable.comicId, comicId))
    .orderBy(genresTable.name);

  const images: string[] = [];
  if (comic.image1Path) images.push(comic.image1Path);
  if (comic.image2Path) images.push(comic.image2Path);
  if (comic.image3Path) images.push(comic.image3Path);

  return {
    ...comic,
    coverImagePath: comic.image1Path ?? null,
    genres: genreRows,
    images,
  };
}

router.get("/comics", async (req, res): Promise<void> => {
  const query = ListComicsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { search, sortBy, genreIds, readStatus, completedStatus } = query.data;

  let comicRows = await db.select().from(comicsTable);

  if (search) {
    const s = search.toLowerCase();
    comicRows = comicRows.filter((c) => c.name.toLowerCase().includes(s));
  }

  if (readStatus === "read") comicRows = comicRows.filter((c) => c.isRead);
  else if (readStatus === "unread") comicRows = comicRows.filter((c) => !c.isRead);

  if (completedStatus === "completed") comicRows = comicRows.filter((c) => c.isCompleted);
  else if (completedStatus === "ongoing") comicRows = comicRows.filter((c) => !c.isCompleted);

  const comicIds = comicRows.map((c) => c.id);
  if (comicIds.length === 0) {
    res.json([]);
    return;
  }

  const allGenreRows = await db
    .select({
      comicId: comicGenresTable.comicId,
      id: genresTable.id,
      name: genresTable.name,
      createdAt: genresTable.createdAt,
    })
    .from(genresTable)
    .innerJoin(comicGenresTable, eq(comicGenresTable.genreId, genresTable.id))
    .where(inArray(comicGenresTable.comicId, comicIds));

  const genresByComic: Record<number, { id: number; name: string; createdAt: Date }[]> = {};
  for (const row of allGenreRows) {
    if (!genresByComic[row.comicId]) genresByComic[row.comicId] = [];
    genresByComic[row.comicId].push({ id: row.id, name: row.name, createdAt: row.createdAt });
  }

  if (genreIds) {
    const filterIds = genreIds
      .split(",")
      .map((id) => parseInt(id.trim(), 10))
      .filter((n) => !isNaN(n));
    if (filterIds.length > 0) {
      comicRows = comicRows.filter((c) => {
        const genres = genresByComic[c.id] ?? [];
        return filterIds.some((fid) => genres.some((g) => g.id === fid));
      });
    }
  }

  let sorted = [...comicRows];
  if (sortBy === "alphabetical") {
    sorted.sort((a, b) => a.name.localeCompare(b.name));
  } else if (sortBy === "recentlyAdded") {
    sorted.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  } else if (sortBy === "readStatus") {
    sorted.sort((a, b) => (a.isRead === b.isRead ? 0 : a.isRead ? -1 : 1));
  } else if (sortBy === "completedStatus") {
    sorted.sort((a, b) => (a.isCompleted === b.isCompleted ? 0 : a.isCompleted ? -1 : 1));
  } else if (sortBy === "genre") {
    sorted.sort((a, b) => {
      const aGenre = genresByComic[a.id]?.[0]?.name ?? "";
      const bGenre = genresByComic[b.id]?.[0]?.name ?? "";
      return aGenre.localeCompare(bGenre);
    });
  } else {
    sorted.sort((a, b) => a.index - b.index);
  }

  const result = sorted.map((c) => {
    const genres = genresByComic[c.id] ?? [];
    const images: string[] = [];
    if (c.image1Path) images.push(c.image1Path);
    if (c.image2Path) images.push(c.image2Path);
    if (c.image3Path) images.push(c.image3Path);
    return {
      ...c,
      coverImagePath: c.image1Path ?? null,
      genres,
      images,
    };
  });

  res.json(ListComicsResponse.parse(result));
});

router.post("/comics", async (req, res): Promise<void> => {
  const parsed = CreateComicBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [maxIndexRow] = await db
    .select({ maxIndex: sql<number>`coalesce(max(index), 0)::int` })
    .from(comicsTable);
  const nextIndex = (maxIndexRow?.maxIndex ?? 0) + 1;

  const { genreIds, ...comicData } = parsed.data;
  const [comic] = await db
    .insert(comicsTable)
    .values({ ...comicData, index: nextIndex })
    .returning();

  if (genreIds && genreIds.length > 0) {
    await db.insert(comicGenresTable).values(genreIds.map((gid) => ({ comicId: comic.id, genreId: gid })));
  }

  const result = await getComicWithGenres(comic.id);
  res.status(201).json(GetComicResponse.parse(result));
});

router.get("/comics/:id", async (req, res): Promise<void> => {
  const params = GetComicParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const result = await getComicWithGenres(params.data.id);
  if (!result) {
    res.status(404).json({ error: "Comic not found" });
    return;
  }
  res.json(GetComicResponse.parse(result));
});

router.patch("/comics/:id", async (req, res): Promise<void> => {
  const params = UpdateComicParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateComicBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { genreIds, ...updateData } = parsed.data;
  const [comic] = await db
    .update(comicsTable)
    .set(updateData)
    .where(eq(comicsTable.id, params.data.id))
    .returning();

  if (!comic) {
    res.status(404).json({ error: "Comic not found" });
    return;
  }

  if (genreIds !== undefined) {
    await db.delete(comicGenresTable).where(eq(comicGenresTable.comicId, comic.id));
    if (genreIds.length > 0) {
      await db.insert(comicGenresTable).values(genreIds.map((gid) => ({ comicId: comic.id, genreId: gid })));
    }
  }

  const result = await getComicWithGenres(comic.id);
  res.json(UpdateComicResponse.parse(result));
});

router.delete("/comics/:id", async (req, res): Promise<void> => {
  const params = DeleteComicParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [comic] = await db.delete(comicsTable).where(eq(comicsTable.id, params.data.id)).returning();
  if (!comic) {
    res.status(404).json({ error: "Comic not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
