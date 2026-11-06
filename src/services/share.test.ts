import { describe, expect, it } from 'vitest';
import { buildRecipeShareText, buildWebsiteShareText, getAppUrl } from '@/services/share';
import { sampleRecipes } from '@/data/recipes';

describe('share messages', () => {
  it('addresses the whole family instead of only sisters', () => {
    const website = buildWebsiteShareText();
    expect(website).toContain('احبابي');
    expect(website).not.toContain('خواتي');
    expect(website).not.toContain('خوات');
    expect(website).toContain(getAppUrl());

    const recipe = sampleRecipes[0];
    const recipeText = buildRecipeShareText(recipe);
    expect(recipeText).toContain('احبابي');
    expect(recipeText).toContain(recipe.title);
    expect(recipeText).toContain(getAppUrl());
  });
});
