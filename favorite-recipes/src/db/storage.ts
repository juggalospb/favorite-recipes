import { db } from "./db";
import type {
  ExportPayload,
  Photo,
  Recipe,
  RecipeDraft,
} from "../types/types";

export async function getAllRecipes(): Promise<Recipe[]> {
  return db.recipes.orderBy("updatedAt").reverse().toArray();
}

export async function getRecipeById(id: string): Promise<Recipe | undefined> {
  return db.recipes.get(id);
}

export async function createRecipe(recipe: Recipe): Promise<string> {
  await db.recipes.add(recipe);
  return recipe.id;
}

export async function updateRecipe(recipe: Recipe): Promise<string> {
  await db.recipes.put(recipe);
  return recipe.id;
}

export async function deleteRecipe(id: string): Promise<void> {
  await db.recipes.delete(id);
}

export async function toggleRecipeFavorite(id: string): Promise<void> {
  const recipe = await db.recipes.get(id);

  if (!recipe) {
    return;
  }

  await db.recipes.put({
    ...recipe,
    favorite: !recipe.favorite,
    updatedAt: new Date().toISOString(),
  });
}

export async function savePhoto(photo: Photo): Promise<string> {
  await db.photos.put(photo);
  return photo.id;
}

export async function getPhotoById(id: string): Promise<Photo | undefined> {
  return db.photos.get(id);
}

export async function deletePhoto(id: string): Promise<void> {
  await db.photos.delete(id);
}

export async function saveDraft(draft: RecipeDraft): Promise<string> {
  await db.drafts.put(draft);
  return draft.id;
}

export async function getDraftById(id: string): Promise<RecipeDraft | undefined> {
  return db.drafts.get(id);
}

export async function clearDraft(id: string): Promise<void> {
  await db.drafts.delete(id);
}

export async function clearAllData(): Promise<void> {
  await db.transaction("rw", db.recipes, db.photos, db.drafts, async () => {
    await db.recipes.clear();
    await db.photos.clear();
    await db.drafts.clear();
  });
}

export async function importAllData(payload: ExportPayload, photos: Photo[]): Promise<void> {
  await db.transaction("rw", db.recipes, db.photos, db.drafts, async () => {
    await db.recipes.clear();
    await db.photos.clear();
    await db.drafts.clear();

    if (photos.length > 0) {
      await db.photos.bulkPut(photos);
    }

    if (payload.recipes.length > 0) {
      await db.recipes.bulkPut(payload.recipes);
    }
  });
}