export type RecipeCategory =
  | "Завтраки"
  | "Супы"
  | "Салаты"
  | "Ужины"
  | "Десерты";

export interface Ingredient {
  id: string;
  name: string;
  amount: string;
  unit: string;
}

export interface Recipe {
  id: string;
  title: string;
  category: RecipeCategory;
  cookTimeMinutes: number | null;
  ingredients: Ingredient[];
  steps: string[];
  notes: string;
  photoId: string | null;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Photo {
  id: string;
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  createdAt: string;
}

export interface RecipeDraft {
  id: string;
  title: string;
  category: RecipeCategory | "";
  cookTimeMinutes: string;
  ingredients: Ingredient[];
  steps: string[];
  notes: string;
  photoId: string | null;
  updatedAt: string;
}

export interface RecipeFormValues {
  title: string;
  category: RecipeCategory | "";
  cookTimeMinutes: string;
  ingredients: Ingredient[];
  steps: string[];
  notes: string;
  photoId: string | null;
}

export interface RecipeMatchResult {
  recipe: Recipe;
  matchedCount: number;
  totalCount: number;
  missingIngredients: string[];
  matchPercent: number;
}

export interface ExportedPhoto {
  id: string;
  mimeType: string;
  dataUrl: string;
}

export interface ExportPayload {
  app: string;
  version: number;
  exportedAt: string;
  recipes: Recipe[];
  photos: ExportedPhoto[];
}

export interface ImportValidationResult {
  valid: boolean;
  error?: string;
  payload?: ExportPayload;
}

export interface VersionNote {
  version: string;
  title: string;
  changes: string[];
}

export interface CompressedImageResult {
  blob: Blob;
  width: number;
  height: number;
  mimeType: string;
}

export interface ToastState {
  open: boolean;
  message: string;
}

export interface ConfirmState {
  open: boolean;
  title: string;
  description?: string;
}