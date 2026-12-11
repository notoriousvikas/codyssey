import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function station(page: Page, district: string, building: string, npc: string) {
  await page.getByLabel('Go to district').selectOption(district)
  await page.getByRole('button', { name: new RegExp(`Enter ${building}`) }).click()
  await page.getByRole('button', { name: 'Go to station' }).click()
  await page.getByRole('button', { name: new RegExp(`Talk to ${npc}`) }).click()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
}

test('teaches lists and persists a real lab result', async ({ page }, testInfo) => {
  test.skip(process.env.CODYSSEY_TEST_LEARNING !== '1', 'Requires the local learning API on port 8006.')
  await page.goto('/')
  await station(page, 'learn', 'Knowledge Temple', 'Sensei')
  await page.getByRole('spinbutton', { name: 'Index', exact: true }).fill('4')
  await expect(page.getByText('IndexError: 4 is outside the list.', { exact: false })).toBeVisible()
  for (const [question, answer] of [['Which index reads the first item?', '0'],
    ['What is the final non-negative index in a four-item list?', '3'],
    ['How many items does a loop over an empty list visit?', '0']]) {
    const group = page.getByRole('group', { name: question! })
    await group.getByRole('button', { name: answer!, exact: true }).click()
    await expect(group.getByRole('status')).toContainText('Correct.')
  }
  await page.screenshot({ path: testInfo.outputPath('stage-6-classroom.png') })
  await page.getByRole('button', { name: 'Return to world' }).click()
  await page.getByRole('button', { name: 'Go to exit' }).click()
  await page.getByRole('button', { name: /Return to campus/ }).click()
  await station(page, 'practice', 'Innovation Workshop', 'Kaito')
  await expect(page.locator('.monaco-editor')).toBeVisible()
  await page.getByRole('button', { name: 'Run code' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Result:' })).toContainText('index error')
  await page.getByRole('button', { name: 'Get a hint' }).click()
  await expect(page.getByText('Which index does the loop try immediately after 3?', { exact: false })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('stage-6-monaco.png') })
  await page.getByLabel('Use plain text editor').check()
  await page.getByRole('textbox', { name: 'Python source', exact: true }).fill('for value in nums:\n    print(value)')
  await page.getByRole('button', { name: 'Submit', exact: true }).click()
  await expect(page.getByText('Hidden tests: passed.')).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('stage-6-lab.png') })
  await page.getByRole('button', { name: 'Return to world' }).click()
  await page.getByRole('button', { name: /Talk to Kaito/ }).click()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await page.getByLabel('Use plain text editor').check()
  await expect(page.getByRole('textbox', { name: 'Python source', exact: true })).toHaveValue('for value in nums:\n    print(value)')
  await expect(page.getByText('Practice passed', { exact: false })).toBeVisible()
})

test('uses the mobile plain text lab and runs the starter', async ({ browser }, testInfo) => {
  test.skip(process.env.CODYSSEY_TEST_LEARNING !== '1', 'Requires the local learning API on port 8006.')
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  try {
    const page = await context.newPage()
    await page.goto('/')
    await station(page, 'practice', 'Innovation Workshop', 'Kaito')
    await expect(page.getByRole('textbox', { name: 'Python source', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Run code' }).tap()
    await expect(page.getByRole('status').filter({ hasText: 'Result:' })).toContainText('index error')
    await page.screenshot({ path: testInfo.outputPath('stage-6-mobile-lab.png') })
  } finally {
    await context.close()
  }
})
