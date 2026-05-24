import { pgTable, primaryKey, integer } from "drizzle-orm/pg-core";
import { comicsTable } from "./comics";
import { genresTable } from "./genres";

export const comicGenresTable = pgTable("comic_genres", {
  comicId: integer("comic_id").notNull().references(() => comicsTable.id, { onDelete: "cascade" }),
  genreId: integer("genre_id").notNull().references(() => genresTable.id, { onDelete: "cascade" }),
}, (t) => [
  primaryKey({ columns: [t.comicId, t.genreId] }),
]);
