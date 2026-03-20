import { useMemo, useState, type ReactNode } from "react";
import {
  CATEGORIES,
  CATEGORY_FILTER_OPTIONS,
  CUSTOM_UNIT_LABEL,
  CUSTOM_UNIT_VALUE,
  UNIT_OPTIONS,
} from "../constants/config";
import type {
  Ingredient,
  Recipe,
  RecipeCategory,
  RecipeMatchResult,
  VersionNote,
} from "../types/types";
import {
  Chip,
  GhostButton,
  IconButton,
  PrimaryButton,
  SecondaryButton,
  SectionTitle,
  Select,
  TextInput,
  Textarea,
} from "./common";
import { formatCookTime } from "../utils/utils";

/* =========================
   Home / search / list
========================= */

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
}

export function SearchBar({ value, onChange }: SearchBarProps) {
  return (
    <div className="search-bar card">
      <span className="search-bar__icon" aria-hidden="true">
        🔍
      </span>
      <input
        className="search-bar__input"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Найти рецепт..."
        type="text"
      />
    </div>
  );
}

interface CategoryChipsProps {
  selected: RecipeCategory | "Все";
  onSelect: (category: RecipeCategory | "Все") => void;
}

export function CategoryChips({
  selected,
  onSelect,
}: CategoryChipsProps) {
  return (
    <div className="chips-row">
      {CATEGORY_FILTER_OPTIONS.map((category) => (
        <Chip
          key={category}
          active={selected === category}
          onClick={() => onSelect(category)}
        >
          {category}
        </Chip>
      ))}
    </div>
  );
}

interface FavoriteFilterProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function FavoriteFilter({
  checked,
  onChange,
}: FavoriteFilterProps) {
  return (
    <button
      type="button"
      className={`favorite-filter ${checked ? "favorite-filter--active" : ""}`}
      onClick={() => onChange(!checked)}
    >
      <span aria-hidden="true">♥</span>
      <span>Только любимые</span>
    </button>
  );
}

interface QuickMatchCardProps {
  onClick: () => void;
}

export function QuickMatchCard({ onClick }: QuickMatchCardProps) {
  return (
    <button type="button" className="quick-match card" onClick={onClick}>
      <div className="quick-match__content">
        <div>
          <h3 className="quick-match__title">Что приготовить?</h3>
          <p className="quick-match__text">
            Подберем рецепт из того, что есть дома
          </p>
        </div>
        <span className="quick-match__arrow" aria-hidden="true">
          →
        </span>
      </div>
    </button>
  );
}

interface RecipeCardProps {
  recipe: Recipe;
  onOpen: () => void;
  onToggleFavorite: () => void;
  photoUrl?: string | null;
}

export function RecipeCard({
  recipe,
  onOpen,
  onToggleFavorite,
  photoUrl,
}: RecipeCardProps) {
  return (
    <article className="recipe-card card">
      <button type="button" className="recipe-card__main" onClick={onOpen}>
        {photoUrl ? (
          <img className="recipe-card__image" src={photoUrl} alt={recipe.title} />
        ) : (
          <div className="recipe-card__placeholder" aria-hidden="true">
            <span className="recipe-card__placeholder-icon">🍽️</span>
          </div>
        )}

        <div className="recipe-card__body">
          <div className="recipe-card__row">
            <h3 className="recipe-card__title">{recipe.title}</h3>
          </div>

          <p className="recipe-card__meta">
            {recipe.category}
            {recipe.cookTimeMinutes ? ` · ${formatCookTime(recipe.cookTimeMinutes)}` : ""}
          </p>
        </div>
      </button>

      <button
        type="button"
        className={`recipe-card__favorite ${
          recipe.favorite ? "recipe-card__favorite--active" : ""
        }`}
        onClick={onToggleFavorite}
        aria-label={recipe.favorite ? "Убрать из любимых" : "Добавить в любимые"}
      >
        ♥
      </button>
    </article>
  );
}

/* =========================
   Recipe form
========================= */

interface PhotoPickerProps {
  photoUrl?: string | null;
  loading?: boolean;
  onOpenActions: () => void;
  onRemove?: () => void;
}

export function PhotoPicker({
  photoUrl,
  loading,
  onOpenActions,
  onRemove,
}: PhotoPickerProps) {
  return (
    <div className="photo-picker">
      <button type="button" className="photo-picker__preview card" onClick={onOpenActions}>
        {photoUrl ? (
          <img className="photo-picker__image" src={photoUrl} alt="Фото блюда" />
        ) : (
          <div className="photo-picker__placeholder" aria-hidden="true">
            <span className="photo-picker__placeholder-icon">🍽️</span>
            <span className="photo-picker__placeholder-text">Добавить фото</span>
          </div>
        )}
      </button>

      {loading ? (
        <div className="photo-picker__loading">
          <span className="photo-picker__loader" aria-hidden="true" />
          <span>Обрабатываем фото...</span>
        </div>
      ) : null}

      <div className="photo-picker__actions">
        <SecondaryButton onClick={onOpenActions}>Добавить фото</SecondaryButton>
        {photoUrl && onRemove ? (
          <GhostButton onClick={onRemove}>Убрать фото</GhostButton>
        ) : null}
      </div>
    </div>
  );
}

interface IngredientInputRowProps {
  ingredient: Ingredient;
  onChange: (ingredient: Ingredient) => void;
  onDelete: () => void;
}

export function IngredientInputRow({
  ingredient,
  onChange,
  onDelete,
}: IngredientInputRowProps) {
  const initialUnitValue =
    ingredient.unit && !UNIT_OPTIONS.includes(ingredient.unit as (typeof UNIT_OPTIONS)[number])
      ? CUSTOM_UNIT_VALUE
      : ingredient.unit;

  const [unitMode, setUnitMode] = useState<string>(initialUnitValue || "");
  const [customUnit, setCustomUnit] = useState(
    ingredient.unit && initialUnitValue === CUSTOM_UNIT_VALUE ? ingredient.unit : ""
  );

  const unitOptions = useMemo(
    () =>
      UNIT_OPTIONS.map((unit) => ({
        value: unit,
        label: unit === CUSTOM_UNIT_VALUE ? CUSTOM_UNIT_LABEL : unit,
      })),
    []
  );

  function updateField<K extends keyof Ingredient>(key: K, value: Ingredient[K]) {
    onChange({
      ...ingredient,
      [key]: value,
    });
  }

  function handleUnitChange(value: string) {
    setUnitMode(value);

    if (value === CUSTOM_UNIT_VALUE) {
      updateField("unit", customUnit);
      return;
    }

    updateField("unit", value);
  }

  function handleCustomUnitChange(value: string) {
    setCustomUnit(value);

    if (unitMode === CUSTOM_UNIT_VALUE) {
      updateField("unit", value);
    }
  }

  return (
    <div className="ingredient-row card">
      <div className="ingredient-row__grid">
        <TextInput
          label="Ингредиент"
          value={ingredient.name}
          onChange={(value) => updateField("name", value)}
          placeholder="Например, мука"
        />

        <TextInput
          label="Количество"
          value={ingredient.amount}
          onChange={(value) => updateField("amount", value)}
          placeholder="Например, 200"
        />

        <Select
          label="Единица"
          value={unitMode}
          onChange={handleUnitChange}
          options={unitOptions}
          placeholder="Выбрать"
        />
      </div>

      {unitMode === CUSTOM_UNIT_VALUE ? (
        <div className="ingredient-row__custom-unit">
          <TextInput
            label="Свой вариант"
            value={customUnit}
            onChange={handleCustomUnitChange}
            placeholder="Например, пучок"
          />
        </div>
      ) : null}

      <div className="ingredient-row__footer">
        <GhostButton onClick={onDelete}>Удалить</GhostButton>
      </div>
    </div>
  );
}

interface IngredientListEditorProps {
  ingredients: Ingredient[];
  onChange: (ingredients: Ingredient[]) => void;
  createIngredient: () => Ingredient;
}

export function IngredientListEditor({
  ingredients,
  onChange,
  createIngredient,
}: IngredientListEditorProps) {
  function updateIngredient(index: number, nextIngredient: Ingredient) {
    const next = [...ingredients];
    next[index] = nextIngredient;
    onChange(next);
  }

  function removeIngredient(index: number) {
    const next = ingredients.filter((_, currentIndex) => currentIndex !== index);
    onChange(next);
  }

  function addIngredient() {
    onChange([...ingredients, createIngredient()]);
  }

  return (
    <div className="editor-block">
      <SectionTitle>Ингредиенты</SectionTitle>

      <div className="editor-block__stack">
        {ingredients.map((ingredient, index) => (
          <IngredientInputRow
            key={ingredient.id}
            ingredient={ingredient}
            onChange={(nextIngredient) => updateIngredient(index, nextIngredient)}
            onDelete={() => removeIngredient(index)}
          />
        ))}
      </div>

      <div className="editor-block__action">
        <SecondaryButton onClick={addIngredient}>+ Добавить ингредиент</SecondaryButton>
      </div>
    </div>
  );
}

interface StepInputRowProps {
  index: number;
  value: string;
  onChange: (value: string) => void;
  onDelete: () => void;
}

export function StepInputRow({
  index,
  value,
  onChange,
  onDelete,
}: StepInputRowProps) {
  return (
    <div className="step-row card">
      <div className="step-row__header">
        <span className="step-row__number">Шаг {index + 1}</span>
        <GhostButton onClick={onDelete}>Удалить</GhostButton>
      </div>

      <Textarea
        value={value}
        onChange={onChange}
        placeholder="Опиши этот шаг..."
        rows={3}
      />
    </div>
  );
}

interface StepListEditorProps {
  steps: string[];
  onChange: (steps: string[]) => void;
}

export function StepListEditor({ steps, onChange }: StepListEditorProps) {
  function updateStep(index: number, value: string) {
    const next = [...steps];
    next[index] = value;
    onChange(next);
  }

  function removeStep(index: number) {
    const next = steps.filter((_, currentIndex) => currentIndex !== index);
    onChange(next);
  }

  function addStep() {
    onChange([...steps, ""]);
  }

  return (
    <div className="editor-block">
      <SectionTitle>Приготовление</SectionTitle>

      <div className="editor-block__stack">
        {steps.map((step, index) => (
          <StepInputRow
            key={`${index}-${step}`}
            index={index}
            value={step}
            onChange={(value) => updateStep(index, value)}
            onDelete={() => removeStep(index)}
          />
        ))}
      </div>

      <div className="editor-block__action">
        <SecondaryButton onClick={addStep}>+ Добавить шаг</SecondaryButton>
      </div>
    </div>
  );
}

interface RecipeFormActionsProps {
  onCancel?: () => void;
  saveLabel?: string;
}

export function RecipeFormActions({
  onCancel,
  saveLabel = "Сохранить рецепт",
}: RecipeFormActionsProps) {
  return (
    <div className="form-actions">
      <PrimaryButton type="submit" fullWidth>
        {saveLabel}
      </PrimaryButton>
      {onCancel ? (
        <SecondaryButton onClick={onCancel} fullWidth>
          Отмена
        </SecondaryButton>
      ) : null}
    </div>
  );
}

/* =========================
   Recipe details
========================= */

interface PhotoPreviewProps {
  title: string;
  photoUrl?: string | null;
}

export function PhotoPreview({ title, photoUrl }: PhotoPreviewProps) {
  if (photoUrl) {
    return <img className="recipe-photo" src={photoUrl} alt={title} />;
  }

  return (
    <div className="recipe-photo recipe-photo--placeholder" aria-hidden="true">
      <span className="recipe-photo__icon">🍽️</span>
    </div>
  );
}

interface RecipeMetaProps {
  title: string;
  category: RecipeCategory;
  cookTimeMinutes: number | null;
  favorite: boolean;
  onToggleFavorite: () => void;
  onEdit: () => void;
}

export function RecipeMeta({
  title,
  category,
  cookTimeMinutes,
  favorite,
  onToggleFavorite,
  onEdit,
}: RecipeMetaProps) {
  return (
    <div className="recipe-meta">
      <div className="recipe-meta__top">
        <div>
          <h2 className="recipe-meta__title">{title}</h2>
          <p className="recipe-meta__subtitle">
            {category}
            {cookTimeMinutes ? ` · ${formatCookTime(cookTimeMinutes)}` : ""}
          </p>
        </div>

        <div className="recipe-meta__actions">
          <IconButton
            label={favorite ? "Убрать из любимых" : "Добавить в любимые"}
            icon="♥"
            onClick={onToggleFavorite}
          />
          <IconButton label="Редактировать" icon="✎" onClick={onEdit} />
        </div>
      </div>
    </div>
  );
}

interface RecipeIngredientsProps {
  ingredients: Ingredient[];
}

export function RecipeIngredients({ ingredients }: RecipeIngredientsProps) {
  return (
    <section className="recipe-section card">
      <SectionTitle>Ингредиенты</SectionTitle>

      <ul className="recipe-list">
        {ingredients.map((ingredient) => (
          <li key={ingredient.id} className="recipe-list__item">
            <span className="recipe-list__name">{ingredient.name}</span>
            <span className="recipe-list__value">
              {[ingredient.amount, ingredient.unit].filter(Boolean).join(" ")}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

interface RecipeStepsProps {
  steps: string[];
}

export function RecipeSteps({ steps }: RecipeStepsProps) {
  return (
    <section className="recipe-section card">
      <SectionTitle>Приготовление</SectionTitle>

      <ol className="recipe-steps">
        {steps.map((step, index) => (
          <li key={`${index}-${step}`} className="recipe-steps__item">
            <span className="recipe-steps__number">{index + 1}</span>
            <span className="recipe-steps__text">{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

interface RecipeNotesProps {
  notes: string;
}

export function RecipeNotes({ notes }: RecipeNotesProps) {
  if (!notes.trim()) {
    return null;
  }

  return (
    <section className="recipe-section card">
      <SectionTitle>Мои заметки</SectionTitle>
      <p className="recipe-notes">{notes}</p>
    </section>
  );
}

/* =========================
   Match page
========================= */

interface MatchSelectedIngredientsProps {
  items: string[];
  onRemove: (item: string) => void;
}

export function MatchSelectedIngredients({
  items,
  onRemove,
}: MatchSelectedIngredientsProps) {
  return (
    <div className="chips-row">
      {items.map((item) => (
        <Chip key={item} onRemove={() => onRemove(item)}>
          {item}
        </Chip>
      ))}
    </div>
  );
}

interface MatchResultCardProps {
  result: RecipeMatchResult;
  onOpen: () => void;
}

export function MatchResultCard({
  result,
  onOpen,
}: MatchResultCardProps) {
  const { recipe, matchedCount, totalCount, missingIngredients } = result;

  return (
    <button type="button" className="match-card card" onClick={onOpen}>
      <div className="match-card__top">
        <div>
          <h3 className="match-card__title">{recipe.title}</h3>
          <p className="match-card__meta">
            {recipe.category}
            {recipe.cookTimeMinutes ? ` · ${formatCookTime(recipe.cookTimeMinutes)}` : ""}
          </p>
        </div>
      </div>

      <p className="match-card__score">
        Совпало: {matchedCount} из {totalCount}
      </p>

      {missingIngredients.length > 0 ? (
        <p className="match-card__missing">
          Не хватает: {missingIngredients.join(", ")}
        </p>
      ) : (
        <p className="match-card__missing match-card__missing--ok">Все есть дома ✨</p>
      )}
    </button>
  );
}

/* =========================
   Settings page
========================= */

interface AboutCardProps {
  title: string;
  text: string;
}

export function AboutCard({ title, text }: AboutCardProps) {
  return (
    <section className="settings-block card">
      <SectionTitle>{title}</SectionTitle>
      <p className="settings-text">{text}</p>
    </section>
  );
}

interface SettingsActionCardProps {
  title: string;
  description?: string;
  action: ReactNode;
}

export function SettingsActionCard({
  title,
  description,
  action,
}: SettingsActionCardProps) {
  return (
    <section className="settings-block card">
      <SectionTitle>{title}</SectionTitle>
      {description ? <p className="settings-text">{description}</p> : null}
      <div className="settings-block__action">{action}</div>
    </section>
  );
}

interface VersionHistoryProps {
  versions: VersionNote[];
}

export function VersionHistory({ versions }: VersionHistoryProps) {
  return (
    <section className="settings-block card">
      <SectionTitle>История версий</SectionTitle>

      <div className="version-history">
        {versions.map((version) => (
          <div key={version.version} className="version-history__item">
            <div className="version-history__header">
              <strong>{version.version}</strong>
              <span>{version.title}</span>
            </div>

            <ul className="version-history__list">
              {version.changes.map((change) => (
                <li key={change}>{change}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

interface ImportConfirmDialogContentProps {
  onConfirm: () => void;
  onCancel: () => void;
}

export function ImportConfirmDialogContent({
  onConfirm,
  onCancel,
}: ImportConfirmDialogContentProps) {
  return (
    <div className="import-confirm">
      <p className="import-confirm__text">
        Текущая книга рецептов будет заменена импортированными данными.
      </p>

      <div className="import-confirm__actions">
        <SecondaryButton onClick={onCancel} fullWidth>
          Отмена
        </SecondaryButton>
        <PrimaryButton onClick={onConfirm} fullWidth>
          Импортировать
        </PrimaryButton>
      </div>
    </div>
  );
}

/* =========================
   Small helpers
========================= */

export function categoryOptionsForSelect() {
  return CATEGORIES.map((category) => ({
    value: category,
    label: category,
  }));
}