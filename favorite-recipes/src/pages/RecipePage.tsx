import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ConfirmDialog,
  GhostButton,
  PageLayout,
  SecondaryButton,
  TopBar,
  Toast,
} from "../components/common";
import {
  PhotoPreview,
  RecipeIngredients,
  RecipeMeta,
  RecipeNotes,
  RecipeSteps,
} from "../components/recipe-ui";
import { ROUTES } from "../constants/config";
import {
  deletePhoto,
  deleteRecipe,
  getPhotoById,
  getRecipeById,
  toggleRecipeFavorite,
} from "../db/storage";
import type { Recipe } from "../types/types";
import { createObjectUrl, revokeObjectUrl } from "../utils/utils";

export default function RecipePage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  function showMessage(message: string) {
    setToastMessage(message);
    setShowToast(true);

    window.setTimeout(() => {
      setShowToast(false);
    }, 2200);
  }

  async function loadRecipe() {
    if (!id) {
      navigate(ROUTES.home);
      return;
    }

    const data = await getRecipeById(id);

    if (!data) {
      navigate(ROUTES.home);
      return;
    }

    setRecipe(data);

    if (photoUrl) {
      revokeObjectUrl(photoUrl);
      setPhotoUrl(null);
    }

    if (data.photoId) {
      const photo = await getPhotoById(data.photoId);

      if (photo) {
        setPhotoUrl(createObjectUrl(photo.blob));
      }
    }
  }

  useEffect(() => {
    loadRecipe();

    return () => {
      if (photoUrl) {
        revokeObjectUrl(photoUrl);
      }
    };
  }, [id]);

  async function handleToggleFavorite() {
    if (!recipe) {
      return;
    }

    await toggleRecipeFavorite(recipe.id);
    await loadRecipe();
    showMessage(recipe.favorite ? "Убрано из любимых" : "Добавлено в любимые");
  }

  async function handleDeleteRecipe() {
    if (!recipe) {
      return;
    }

    if (recipe.photoId) {
      await deletePhoto(recipe.photoId);
    }

    await deleteRecipe(recipe.id);
    navigate(ROUTES.home);
  }

  if (!recipe) {
    return (
      <PageLayout>
        <div className="page-stack">
          <TopBar
            title="Рецепт"
            leftSlot={<BackButton onClick={() => navigate(ROUTES.home)} />}
          />
          <p className="page-subtitle">Загрузка...</p>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <div className="page-stack">
        <TopBar
          title="Рецепт"
          leftSlot={<BackButton onClick={() => navigate(ROUTES.home)} />}
        />

        <PhotoPreview title={recipe.title} photoUrl={photoUrl} />

        <RecipeMeta
          title={recipe.title}
          category={recipe.category}
          cookTimeMinutes={recipe.cookTimeMinutes}
          favorite={recipe.favorite}
          onToggleFavorite={handleToggleFavorite}
          onEdit={() => navigate(ROUTES.recipeEdit(recipe.id))}
        />

        <RecipeIngredients ingredients={recipe.ingredients} />
        <RecipeSteps steps={recipe.steps} />
        <RecipeNotes notes={recipe.notes} />

        <div className="recipe-footer-actions">
          <SecondaryButton onClick={() => navigate(ROUTES.recipeEdit(recipe.id))} fullWidth>
            Редактировать
          </SecondaryButton>

          <GhostButton onClick={() => setDeleteOpen(true)} fullWidth>
            Удалить
          </GhostButton>
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Удалить рецепт?"
        description="Это действие нельзя отменить"
        confirmLabel="Удалить"
        cancelLabel="Отмена"
        onConfirm={handleDeleteRecipe}
        onCancel={() => setDeleteOpen(false)}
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