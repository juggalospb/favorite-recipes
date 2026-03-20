import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  BottomSheet,
  GhostButton,
  PageLayout,
  PrimaryButton,
  SecondaryButton,
  TextInput,
  Textarea,
  TopBar,
  Toast,
} from "../components/common";
import {
  IngredientListEditor,
  PhotoPicker,
  RecipeFormActions,
  StepListEditor,
  categoryOptionsForSelect,
} from "../components/recipe-ui";
import { NEW_RECIPE_DRAFT_ID, ROUTES } from "../constants/config";
import {
  clearDraft,
  createRecipe,
  deletePhoto,
  getDraftById,
  getPhotoById,
  getRecipeById,
  saveDraft,
  savePhoto,
  updateRecipe,
} from "../db/storage";
import type { Ingredient, Recipe, RecipeCategory } from "../types/types";
import {
  compressImage,
  createObjectUrl,
  generateId,
  revokeObjectUrl,
} from "../utils/utils";

export default function RecipeFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();

  const isEditMode = Boolean(id);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<RecipeCategory | "">("");
  const [cookTimeMinutes, setCookTimeMinutes] = useState("");
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [steps, setSteps] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [photoId, setPhotoId] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);

  const [isPhotoSheetOpen, setIsPhotoSheetOpen] = useState(false);
  const [isPhotoLoading, setIsPhotoLoading] = useState(false);

  const [toastMessage, setToastMessage] = useState("");
  const [showToast, setShowToast] = useState(false);

  const [errors, setErrors] = useState<{
    title?: string;
    category?: string;
    ingredients?: string;
    steps?: string;
  }>({});

  const takePhotoInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const draftTimerRef = useRef<number | null>(null);
  const photoUrlRef = useRef<string | null>(null);
  const hydratedRef = useRef(false);

  const pageTitle = isEditMode ? "Редактировать рецепт" : "Новый рецепт";

  function createEmptyIngredient(): Ingredient {
    return {
      id: generateId(),
      name: "",
      amount: "",
      unit: "",
    };
  }

  function showMessage(message: string) {
    setToastMessage(message);
    setShowToast(true);

    window.setTimeout(() => {
      setShowToast(false);
    }, 2200);
  }

  async function loadPhotoPreview(currentPhotoId: string | null) {
    if (photoUrlRef.current) {
      revokeObjectUrl(photoUrlRef.current);
      photoUrlRef.current = null;
    }

    if (!currentPhotoId) {
      setPhotoUrl(null);
      return;
    }

    const photo = await getPhotoById(currentPhotoId);

    if (!photo) {
      setPhotoUrl(null);
      return;
    }

    const nextUrl = createObjectUrl(photo.blob);
    photoUrlRef.current = nextUrl;
    setPhotoUrl(nextUrl);
  }

  useEffect(() => {
    return () => {
      if (photoUrlRef.current) {
        revokeObjectUrl(photoUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    async function hydrate() {
      if (isEditMode && id) {
        const recipe = await getRecipeById(id);

        if (!recipe) {
          navigate(ROUTES.home);
          return;
        }

        setTitle(recipe.title);
        setCategory(recipe.category);
        setCookTimeMinutes(recipe.cookTimeMinutes ? String(recipe.cookTimeMinutes) : "");
        setIngredients(recipe.ingredients);
        setSteps(recipe.steps);
        setNotes(recipe.notes);
        setPhotoId(recipe.photoId);

        if (recipe.photoId) {
          await loadPhotoPreview(recipe.photoId);
        }

        hydratedRef.current = true;
        return;
      }

      const draft = await getDraftById(NEW_RECIPE_DRAFT_ID);

      if (draft) {
        const shouldRestore = window.confirm(
          "Продолжить незавершённый рецепт?"
        );

        if (shouldRestore) {
          setTitle(draft.title);
          setCategory(draft.category);
          setCookTimeMinutes(draft.cookTimeMinutes);
          setIngredients(draft.ingredients);
          setSteps(draft.steps);
          setNotes(draft.notes);
          setPhotoId(draft.photoId);

          if (draft.photoId) {
            await loadPhotoPreview(draft.photoId);
          }
        } else {
          await clearDraft(NEW_RECIPE_DRAFT_ID);
        }
      }

      hydratedRef.current = true;
    }

    hydrate();
  }, [id, isEditMode, navigate]);

  useEffect(() => {
    if (!hydratedRef.current || isEditMode) {
      return;
    }

    if (draftTimerRef.current) {
      window.clearTimeout(draftTimerRef.current);
    }

    draftTimerRef.current = window.setTimeout(async () => {
      await saveDraft({
        id: NEW_RECIPE_DRAFT_ID,
        title,
        category,
        cookTimeMinutes,
        ingredients,
        steps,
        notes,
        photoId,
        updatedAt: new Date().toISOString(),
      });
    }, 700);

    return () => {
      if (draftTimerRef.current) {
        window.clearTimeout(draftTimerRef.current);
      }
    };
  }, [title, category, cookTimeMinutes, ingredients, steps, notes, photoId, isEditMode]);

  const categoryOptions = useMemo(() => categoryOptionsForSelect(), []);

  function validate() {
    const nextErrors: {
      title?: string;
      category?: string;
      ingredients?: string;
      steps?: string;
    } = {};

    if (!title.trim()) {
      nextErrors.title = "Введите название блюда";
    }

    if (!category) {
      nextErrors.category = "Выберите категорию";
    }

    const validIngredients = ingredients.filter((item) => item.name.trim());
    if (validIngredients.length === 0) {
      nextErrors.ingredients = "Добавьте хотя бы один ингредиент";
    }

    const validSteps = steps.filter((item) => item.trim());
    if (validSteps.length === 0) {
      nextErrors.steps = "Добавьте хотя бы один шаг";
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  }

  async function handleImageFile(file: File) {
    setIsPhotoLoading(true);
    setIsPhotoSheetOpen(false);

    try {
      const compressed = await compressImage(file);
      const nextPhotoId = generateId();

      await savePhoto({
        id: nextPhotoId,
        blob: compressed.blob,
        mimeType: compressed.mimeType,
        width: compressed.width,
        height: compressed.height,
        createdAt: new Date().toISOString(),
      });

      if (photoId) {
        await deletePhoto(photoId);
      }

      setPhotoId(nextPhotoId);
      await loadPhotoPreview(nextPhotoId);
      showMessage("Фото добавлено");
    } catch (error) {
      console.error(error);
      showMessage("Не удалось обработать фото");
    } finally {
      setIsPhotoLoading(false);
    }
  }

  async function handleFileInputChange(fileList: FileList | null) {
    const file = fileList?.[0];

    if (!file) {
      return;
    }

    await handleImageFile(file);
  }

  async function handleRemovePhoto() {
    if (photoId) {
      await deletePhoto(photoId);
    }

    if (photoUrlRef.current) {
      revokeObjectUrl(photoUrlRef.current);
      photoUrlRef.current = null;
    }

    setPhotoId(null);
    setPhotoUrl(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!validate()) {
      showMessage("Проверь поля формы");
      return;
    }

    const now = new Date().toISOString();

    if (isEditMode && id) {
      const existing = await getRecipeById(id);

      if (!existing) {
        showMessage("Рецепт не найден");
        return;
      }

      const updatedRecipe: Recipe = {
        ...existing,
        title: title.trim(),
        category: category as RecipeCategory,
        cookTimeMinutes: cookTimeMinutes.trim() ? Number(cookTimeMinutes) : null,
        ingredients: ingredients.filter((item) => item.name.trim()),
        steps: steps.filter((item) => item.trim()),
        notes: notes.trim(),
        photoId,
        updatedAt: now,
      };

      await updateRecipe(updatedRecipe);

      showMessage("Изменения сохранены");
      navigate(ROUTES.recipeDetails(id));
      return;
    }

    const newRecipe: Recipe = {
      id: generateId(),
      title: title.trim(),
      category: category as RecipeCategory,
      cookTimeMinutes: cookTimeMinutes.trim() ? Number(cookTimeMinutes) : null,
      ingredients: ingredients.filter((item) => item.name.trim()),
      steps: steps.filter((item) => item.trim()),
      notes: notes.trim(),
      photoId,
      favorite: false,
      createdAt: now,
      updatedAt: now,
    };

    await createRecipe(newRecipe);
    await clearDraft(NEW_RECIPE_DRAFT_ID);

    showMessage("Рецепт сохранён");
    navigate(ROUTES.recipeDetails(newRecipe.id));
  }

  return (
    <PageLayout>
      <div className="page-stack">
        <TopBar
          title={pageTitle}
          leftSlot={<BackButton onClick={() => navigate(-1)} />}
        />

        <form className="form-stack" onSubmit={handleSubmit}>
          <PhotoPicker
            photoUrl={photoUrl}
            loading={isPhotoLoading}
            onOpenActions={() => setIsPhotoSheetOpen(true)}
            onRemove={photoUrl ? handleRemovePhoto : undefined}
          />

          <TextInput
            label="Название блюда"
            value={title}
            onChange={setTitle}
            placeholder="Например, сырники"
            error={errors.title}
          />

          <div className="field">
            <span className="field__label">Категория</span>
            <select
              className={`field__control ${errors.category ? "field__control--error" : ""}`}
              value={category}
              onChange={(event) => setCategory(event.target.value as RecipeCategory | "")}
            >
              <option value="">Выбрать категорию</option>
              {categoryOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            {errors.category ? <span className="field__error">{errors.category}</span> : null}
          </div>

          <TextInput
            label="Время приготовления"
            value={cookTimeMinutes}
            onChange={setCookTimeMinutes}
            placeholder="Например, 35"
            type="number"
            inputMode="numeric"
          />

          <IngredientListEditor
            ingredients={ingredients}
            onChange={setIngredients}
            createIngredient={createEmptyIngredient}
          />
          {errors.ingredients ? <span className="field__error">{errors.ingredients}</span> : null}

          <StepListEditor steps={steps} onChange={setSteps} />
          {errors.steps ? <span className="field__error">{errors.steps}</span> : null}

          <Textarea
            label="Заметки"
            value={notes}
            onChange={setNotes}
            placeholder="Например: лучше добавить чуть больше корицы"
            rows={4}
          />

          <RecipeFormActions onCancel={() => navigate(-1)} />
        </form>
      </div>

      <BottomSheet
        open={isPhotoSheetOpen}
        title="Добавить фото"
        onClose={() => setIsPhotoSheetOpen(false)}
      >
        <PrimaryButton onClick={() => takePhotoInputRef.current?.click()} fullWidth>
          Сделать фото
        </PrimaryButton>
        <SecondaryButton onClick={() => galleryInputRef.current?.click()} fullWidth>
          Выбрать из галереи
        </SecondaryButton>
        <GhostButton onClick={() => setIsPhotoSheetOpen(false)} fullWidth>
          Отмена
        </GhostButton>
      </BottomSheet>

      <input
        ref={takePhotoInputRef}
        className="visually-hidden"
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(event) => handleFileInputChange(event.target.files)}
      />

      <input
        ref={galleryInputRef}
        className="visually-hidden"
        type="file"
        accept="image/*"
        onChange={(event) => handleFileInputChange(event.target.files)}
      />

      <Toast open={showToast} message={toastMessage} />
    </PageLayout>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="icon-button"
      onClick={onClick}
      aria-label="Назад"
      title="Назад"
    >
      <span className="icon-button__icon">←</span>
    </button>
  );
}