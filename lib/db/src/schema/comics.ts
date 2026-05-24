import { pgTable, serial, text, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const comicsTable = pgTable("comics", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  index: integer("index").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  isCompleted: boolean("is_completed").notNull().default(false),
  image1Path: text("image1_path"),
  image2Path: text("image2_path"),
  image3Path: text("image3_path"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertComicSchema = createInsertSchema(comicsTable).omit({ id: true, index: true, createdAt: true });
export type InsertComic = z.infer<typeof insertComicSchema>;
export type Comic = typeof comicsTable.$inferSelect;
