import Dexie, { Table } from "dexie";
import type { Photo, Recipe, RecipeDraft } from "../types/types";

export class RecipesDatabase extends Dexie {
  recipes!: Table<Recipe, string>;
  photos!: Table<Photo, string>;
  drafts!: Table<RecipeDraft, string>;

  constructor() {
    super("favorite-recipes-db");

    this.version(1).stores({
      recipes: "id, title, category, favorite, createdAt, updatedAt",
      photos: "id, createdAt",
      drafts: "id, updatedAt",
    });
  }
}

export const db = new RecipesDatabase();