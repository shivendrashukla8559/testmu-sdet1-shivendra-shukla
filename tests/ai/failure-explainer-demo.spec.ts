import { expect, test } from '@playwright/test';
import { loginViaUi } from '../../src/helpers/authHelper';
import { explainFailureIfConfigured } from '../../src/ai/failureExplainerAgent';
import { users } from '../../src/fixtures/testData';

test.beforeEach(async ({ request }) => {
  await request.post('/api/test/reset');
});

test('AI demo should explain intentional dashboard widget mismatch', async ({ page }, testInfo) => {
  await loginViaUi(page, users.admin);
  await expect(page.getByTestId('total-widget')).toHaveText('12');
  const actual = await page.getByTestId('total-widget').textContent();
  const expected = '999';

  try {
    expect(actual).toBe(expected);
  } catch (error) {
    await explainFailureIfConfigured(page, testInfo, error, expected, actual || '', {
      widget: 'Total Test Cases',
      note: 'Intentional failure used only to demonstrate LLM-powered failure analysis.'
    });
    throw error;
  }
});
