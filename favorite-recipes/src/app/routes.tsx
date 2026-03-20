import { createBrowserRouter } from "react-router-dom";
import HomePage from "../pages/HomePage";
import MatchPage from "../pages/MatchPage";
import RecipeFormPage from "../pages/RecipeFormPage";
import RecipePage from "../pages/RecipePage";
import SettingsPage from "../pages/SettingsPage";
import { ROUTES } from "../constants/config";

export const router = createBrowserRouter([
  {
    path: ROUTES.home,
    element: <HomePage />,
  },
  {
    path: ROUTES.recipeNew,
    element: <RecipeFormPage />,
  },
  {
    path: "/recipe/:id",
    element: <RecipePage />,
  },
  {
    path: "/recipe/:id/edit",
    element: <RecipeFormPage />,
  },
  {
    path: ROUTES.match,
    element: <MatchPage />,
  },
  {
    path: ROUTES.settings,
    element: <SettingsPage />,
  },
]);