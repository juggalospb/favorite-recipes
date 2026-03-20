import {
  IMAGE_HARD_MAX_BYTES,
  IMAGE_INITIAL_QUALITY,
  IMAGE_MAX_DIMENSION,
  IMAGE_MIN_QUALITY,
  IMAGE_OUTPUT_MIME_TYPE,
  IMAGE_SECOND_QUALITY,
  IMAGE_TARGET_MAX_BYTES,
} from "../constants/config";
import { APP_NAME } from "../constants/app";
import type {
  CompressedImageResult,
  ExportPayload,
  ImportValidationResult,
  Photo,
  Recipe,
  RecipeMatchResult,
} from "../types/types";
import { getAllRecipes, getPhotoById } from "../db/storage";

/* =========================
   Shared helpers
========================= */

export function generateId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function formatCookTime(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) {
    return "";
  }

  return `${minutes} мин`;
}

export function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

export function createObjectUrl(blob: Blob): string {
  return URL.createObjectURL(blob);
}

export function revokeObjectUrl(url?: string | null): void {
  if (!url) {
    return;
  }

  URL.revokeObjectURL(url);
}

/* =========================
   Recipe matching
========================= */

export function matchRecipes(
  selectedIngredients: string[],
  recipes: Recipe[]
): {
  exact: RecipeMatchResult[];
  partial: RecipeMatchResult[];
} {
  const normalizedSelected = selectedIngredients
    .map(normalizeText)
    .filter(Boolean);

  const exact: RecipeMatchResult[] = [];
  const partial: RecipeMatchResult[] = [];

  for (const recipe of recipes) {
    const recipeIngredientNames = recipe.ingredients
      .map((ingredient) => normalizeText(ingredient.name))
      .filter(Boolean);

    if (recipeIngredientNames.length === 0) {
      continue;
    }

    const matchedIngredients = recipeIngredientNames.filter((name) =>
      normalizedSelected.includes(name)
    );

    const missingIngredients = recipeIngredientNames.filter(
      (name) => !normalizedSelected.includes(name)
    );

    const matchedCount = matchedIngredients.length;
    const totalCount = recipeIngredientNames.length;
    const matchPercent = Math.round((matchedCount / totalCount) * 100);

    const result: RecipeMatchResult = {
      recipe,
      matchedCount,
      totalCount,
      missingIngredients,
      matchPercent,
    };

    if (missingIngredients.length === 0) {
      exact.push(result);
      continue;
    }

    if (missingIngredients.length <= 2 && matchedCount > 0) {
      partial.push(result);
    }
  }

  exact.sort((a, b) => {
    if (b.matchPercent !== a.matchPercent) {
      return b.matchPercent - a.matchPercent;
    }

    return (
      new Date(b.recipe.updatedAt).getTime() -
      new Date(a.recipe.updatedAt).getTime()
    );
  });

  partial.sort((a, b) => {
    if (b.matchPercent !== a.matchPercent) {
      return b.matchPercent - a.matchPercent;
    }

    return (
      new Date(b.recipe.updatedAt).getTime() -
      new Date(a.recipe.updatedAt).getTime()
    );
  });

  return { exact, partial };
}

/* =========================
   Image helpers
========================= */

async function loadImageFromBlob(file: File | Blob): Promise<HTMLImageElement> {
  const dataUrl = await blobToDataUrl(file);

  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Не удалось загрузить изображение"));
    image.src = dataUrl;
  });
}

function calculateDimensions(width: number, height: number, maxDimension: number) {
  if (width <= maxDimension && height <= maxDimension) {
    return { width, height };
  }

  if (width >= height) {
    const ratio = maxDimension / width;
    return {
      width: Math.round(width * ratio),
      height: Math.round(height * ratio),
    };
  }

  const ratio = maxDimension / height;
  return {
    width: Math.round(width * ratio),
    height: Math.round(height * ratio),
  };
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Не удалось создать blob изображения"));
          return;
        }

        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

export async function compressImage(file: File | Blob): Promise<CompressedImageResult> {
  const image = await loadImageFromBlob(file);
  const dimensions = calculateDimensions(
    image.width,
    image.height,
    IMAGE_MAX_DIMENSION
  );

  const canvas = document.createElement("canvas");
  canvas.width = dimensions.width;
  canvas.height = dimensions.height;

  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Не удалось получить canvas context");
  }

  context.drawImage(image, 0, 0, dimensions.width, dimensions.height);

  const qualitySteps = [
    IMAGE_INITIAL_QUALITY,
    IMAGE_SECOND_QUALITY,
    IMAGE_MIN_QUALITY,
  ];

  let bestBlob: Blob | null = null;

  for (const quality of qualitySteps) {
    const blob = await canvasToBlob(canvas, IMAGE_OUTPUT_MIME_TYPE, quality);

    bestBlob = blob;

    if (blob.size <= IMAGE_TARGET_MAX_BYTES) {
      return {
        blob,
        width: dimensions.width,
        height: dimensions.height,
        mimeType: IMAGE_OUTPUT_MIME_TYPE,
      };
    }
  }

  if (!bestBlob) {
    throw new Error("Не удалось сжать изображение");
  }

  if (bestBlob.size > IMAGE_HARD_MAX_BYTES) {
    const smallerDimensions = calculateDimensions(
      dimensions.width,
      dimensions.height,
      Math.round(IMAGE_MAX_DIMENSION * 0.82)
    );

    canvas.width = smallerDimensions.width;
    canvas.height = smallerDimensions.height;

    context.clearRect(0, 0, smallerDimensions.width, smallerDimensions.height);
    context.drawImage(image, 0, 0, smallerDimensions.width, smallerDimensions.height);

    const blob = await canvasToBlob(
      canvas,
      IMAGE_OUTPUT_MIME_TYPE,
      IMAGE_MIN_QUALITY
    );

    return {
      blob,
      width: smallerDimensions.width,
      height: smallerDimensions.height,
      mimeType: IMAGE_OUTPUT_MIME_TYPE,
    };
  }

  return {
    blob: bestBlob,
    width: dimensions.width,
    height: dimensions.height,
    mimeType: IMAGE_OUTPUT_MIME_TYPE,
  };
}

export async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Не удалось преобразовать blob в data URL"));
        return;
      }

      resolve(reader.result);
    };

    reader.onerror = () =>
      reject(new Error("Ошибка чтения blob для data URL"));

    reader.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl);
  return response.blob();
}

/* =========================
   Export / import helpers
========================= */

export function downloadJsonFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();

  URL.revokeObjectURL(url);
}

export function validateImportPayload(data: unknown): ImportValidationResult {
  if (!data || typeof data !== "object") {
    return {
      valid: false,
      error: "Файл имеет неверный формат",
    };
  }

  const payload = data as Partial<ExportPayload>;

  if (!Array.isArray(payload.recipes)) {
    return {
      valid: false,
      error: "В файле отсутствует список рецептов",
    };
  }

  if (!Array.isArray(payload.photos)) {
    return {
      valid: false,
      error: "В файле отсутствует список фотографий",
    };
  }

  return {
    valid: true,
    payload: payload as ExportPayload,
  };
}

export async function exportRecipesToJson(): Promise<string> {
  const recipes = await getAllRecipes();
  const usedPhotoIds = recipes.map((recipe) => recipe.photoId).filter(Boolean) as string[];

  const photos: Photo[] = [];

  for (const photoId of usedPhotoIds) {
    const photo = await getPhotoById(photoId);

    if (photo) {
      photos.push(photo);
    }
  }

  const exportedPhotos = await Promise.all(
    photos.map(async (photo) => ({
      id: photo.id,
      mimeType: photo.mimeType,
      dataUrl: await blobToDataUrl(photo.blob),
    }))
  );

  const payload: ExportPayload = {
    app: APP_NAME,
    version: 1,
    exportedAt: new Date().toISOString(),
    recipes,
    photos: exportedPhotos,
  };

  return JSON.stringify(payload, null, 2);
}

export async function importRecipesFromJson(file: File): Promise<ImportValidationResult> {
  const text = await file.text();
  const data = JSON.parse(text);
  return validateImportPayload(data);
}

export async function exportedPhotosToBlobs(
  payload: ExportPayload
): Promise<Photo[]> {
  const photos = await Promise.all(
    payload.photos.map(async (photo) => {
      const blob = await dataUrlToBlob(photo.dataUrl);

      return {
        id: photo.id,
        blob,
        mimeType: photo.mimeType,
        width: 0,
        height: 0,
        createdAt: new Date().toISOString(),
      };
    })
  );

  return photos;
}

/* =========================
   Convenience helpers
========================= */

export function createBackupFileName(date = new Date()): string {
  const formatted = date.toISOString().slice(0, 10);
  return `favorite-recipes-backup-${formatted}.json`;
}