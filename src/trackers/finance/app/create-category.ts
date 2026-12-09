// Creating a category from the entry sheet (CAP-6; AD-10, AD-16; UX-DR24). One command,
// one transaction, committed at once: the category stays even if the entry is discarded.
import { fail, ok, type Result } from '../../../core/domain/result';
import { runInTransaction } from '../../../platform/db';
import { LANGUAGES, translate } from '../../../platform/i18n';
import {
  isCategoryActive,
  normalizeCategoryName,
  validateNewCategory,
  type Category,
  type CategoryIcon,
  type CategoryKind,
} from '../domain/category';
import { FINANCE_ERRORS } from '../domain/error-codes';
import { insertCategory, listCategories } from '../infra/category-repository';

export type CreateCategoryInput = {
  label: string;
  kind: CategoryKind;
  icon: CategoryIcon;
};

export type CreatedCategory = { id: string; label: string; kind: CategoryKind; icon: string };

/** Every name an active category answers to: its own label, or its seeded label in each language. */
function namesOf(category: Pick<Category, 'key' | 'label'>): string[] {
  if (category.label !== null) return [category.label];
  if (category.key === null) return [];
  const key = `finance.category.${category.key}`;
  return LANGUAGES.map((language) => translate(language, key));
}

/**
 * Validates (name, kind, icon, then uniqueness among the active categories of the same
 * kind in every language) and inserts the category with no key. Its kind is fixed from
 * then on (AD-10). Expected failures return their code; an unexpected database error
 * returns `finance.saveFailed`. Never throws.
 */
export function createCategory(input: CreateCategoryInput): Result<CreatedCategory> {
  try {
    return runInTransaction((tx) => {
      const taken = listCategories(tx)
        .filter((category) => category.kind === input.kind && isCategoryActive(category))
        .flatMap(namesOf);
      const invalid = validateNewCategory(input, taken);
      if (invalid) return fail<CreatedCategory>(invalid);
      const label = normalizeCategoryName(input.label) as string;
      const row = insertCategory(tx, { key: null, label, kind: input.kind, icon: input.icon });
      return ok<CreatedCategory>({ id: row.id, label, kind: row.kind, icon: row.icon });
    });
  } catch (error) {
    if (__DEV__) console.error('createCategory failed', error);
    return fail<CreatedCategory>(FINANCE_ERRORS.saveFailed);
  }
}

// The editor's choices, for the UI (which reads the domain only through app/).
export { CATEGORY_ICONS, CATEGORY_NAME_MAX_CHARS, DEFAULT_NEW_CATEGORY_ICON } from '../domain/category';
export type { CategoryIcon, CategoryKind } from '../domain/category';
