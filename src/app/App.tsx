import { Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { HomePage } from '@/pages/HomePage';
import { RecipesPage } from '@/pages/RecipesPage';
import { RecipeDetailPage } from '@/pages/RecipeDetailPage';
import { RecipeFormPage } from '@/pages/RecipeFormPage';
import { CookingModePage } from '@/pages/CookingModePage';
import { KitchenSosPage } from '@/pages/KitchenSosPage';
import { PantryPage } from '@/pages/PantryPage';
import { CalculatorPage } from '@/pages/CalculatorPage';
import { JournalPage } from '@/pages/JournalPage';
import { ShoppingPage } from '@/pages/ShoppingPage';
import { PlannerPage } from '@/pages/PlannerPage';
import { CookbookPage } from '@/pages/CookbookPage';
import { FavoritesPage } from '@/pages/FavoritesPage';
import { SearchPage } from '@/pages/SearchPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

export function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="recipes" element={<RecipesPage />} />
        <Route path="recipes/new" element={<RecipeFormPage />} />
        <Route path="recipes/:id" element={<RecipeDetailPage />} />
        <Route path="recipes/:id/edit" element={<RecipeFormPage />} />
        <Route path="cook/:id" element={<CookingModePage />} />
        <Route path="kitchen-sos" element={<KitchenSosPage />} />
        <Route path="pantry" element={<PantryPage />} />
        <Route path="calculator" element={<CalculatorPage />} />
        <Route path="journal" element={<JournalPage />} />
        <Route path="shopping" element={<ShoppingPage />} />
        <Route path="planner" element={<PlannerPage />} />
        <Route path="cookbook" element={<CookbookPage />} />
        <Route path="favorites" element={<FavoritesPage />} />
        <Route path="search" element={<SearchPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
