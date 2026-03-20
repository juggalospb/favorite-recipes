import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { EmptyState, IconButton, PageLayout } from "../components/common";
import {
  CategoryChips,
  FavoriteFilter,
  QuickMatchCard,
  RecipeCard,
  SearchBar,
} from "../components/recipe-ui";
import { APP_DESCRIPTION, APP_NAME } from "../constants/app";
import { ROUTES } from "../constants/config";
import { getAllRecipes, getPhotoById, toggleRecipeFavorite } from "../db/storage";
import type { Recipe, RecipeCategory } from "../types/types";
import { createObjectUrl, normalizeText, revokeObjectUrl } from "../utils/utils";

export default function HomePage() {
  const navigate = useNavigate();

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [photoUrls, setPhotoUrls] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<RecipeCategory | "Все">("Все");
  const [favoriteOnly, setFavoriteOnly] = useState(false);

  async function loadRecipes() {
    const data = await getAllRecipes();
    setRecipes(data);

    const nextUrls: Record<string, string> = {};

    for (const recipe of data) {
      if (!recipe.photoId) {
        continue;
      }

      const photo = await getPhotoById(recipe.photoId);

      if (photo) {
        nextUrls[recipe.id] = createObjectUrl(photo.blob);
      }
    }

    setPhotoUrls((prev) => {
      Object.values(prev).forEach((url) => revokeObjectUrl(url));
      return nextUrls;
    });
  }

  useEffect(() => {
    loadRecipes();

    return () => {
      Object.values(photoUrls).forEach((url) => revokeObjectUrl(url));
    };
  }, []);

  const filteredRecipes = useMemo(() => {
    return recipes.filter((recipe) => {
      const matchesSearch = normalizeText(recipe.title).includes(
        normalizeText(searchQuery)
      );

      const matchesCategory =
        selectedCategory === "Все" || recipe.category === selectedCategory;

      const matchesFavorite = !favoriteOnly || recipe.favorite;

      return matchesSearch && matchesCategory && matchesFavorite;
    });
  }, [recipes, searchQuery, selectedCategory, favoriteOnly]);

  async function handleToggleFavorite(id: string) {
    await toggleRecipeFavorite(id);
    await loadRecipes();
  }

  return (
    <PageLayout>
      <div className="page-stack">
        <header className="page-header">
          <div className="row-between">
            <div className="stack-2">
              <h1 className="page-title">{APP_NAME}</h1>
              <p className="page-subtitle">{APP_DESCRIPTION}</p>
            </div>

            <IconButton
              label="Настройки"
              icon="⚙"
              onClick={() => navigate(ROUTES.settings)}
            />
          </div>
        </header>

        <SearchBar value={searchQuery} onChange={setSearchQuery} />

        <CategoryChips
          selected={selectedCategory}
          onSelect={setSelectedCategory}
        />

        <FavoriteFilter checked={favoriteOnly} onChange={setFavoriteOnly} />

        <QuickMatchCard onClick={() => navigate(ROUTES.match)} />

        {filteredRecipes.length === 0 ? (
          <EmptyState
            title="Пока здесь пусто"
            description="Добавь первый любимый рецепт"
            actionLabel="Добавить рецепт"
            onAction={() => navigate(ROUTES.recipeNew)}
          />
        ) : (
          <div className="recipe-list-grid">
            {filteredRecipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                photoUrl={photoUrls[recipe.id] || null}
                onOpen={() => navigate(ROUTES.recipeDetails(recipe.id))}
                onToggleFavorite={() => handleToggleFavorite(recipe.id)}
              />
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        className="fab"
        aria-label="Добавить рецепт"
        onClick={() => navigate(ROUTES.recipeNew)}
      >
        +
      </button>
    </PageLayout>
  );
}