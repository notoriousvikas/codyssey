import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function checkViewport(page: Page) {
  const viewport = page.getByRole('region', { name: 'Campus viewport' })
  await expect(viewport.locator('[data-render-status="ready"]')).toBeVisible()
  const canvas = viewport.locator('canvas')
  await expect(canvas).toBeVisible()
  const metrics = await canvas.evaluate((element: HTMLCanvasElement) => {
    const context = element.getContext('webgl2')
    const rect = element.getBoundingClientRect()
    return { webgl: context !== null && !context.isContextLost(), width: rect.width, height: rect.height }
  })
  expect(metrics.webgl).toBe(true)
  expect(metrics.width).toBeGreaterThan(240)
  expect(metrics.height).toBeGreaterThan(240)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  return metrics
}

test('renders the desktop preview and responds to resize and camera selection', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Knowledge Campus' })).toBeVisible()
  await page.getByRole('button', { name: 'Inspect campus' }).click()
  await expect(page.getByLabel('Camera target')).toHaveValue('spawn')
  const wide = await checkViewport(page)
  await page.screenshot({ path: testInfo.outputPath('stage-2-spawn.png') })

  const canvas = page.locator('canvas')
  const overview = await canvas.screenshot()
  const camera = page.getByLabel('Camera target')
  await camera.focus()
  await page.keyboard.press('End')
  await expect(camera).toHaveValue('compete')
  await expect(page.locator('.map-point[data-selected="true"]')).toHaveCount(1)
  await expect.poll(async () => (await canvas.screenshot()).equals(overview)).toBe(false)
  await camera.selectOption('overview')
  await page.screenshot({ path: testInfo.outputPath('stage-2-overview.png') })

  await page.setViewportSize({ width: 820, height: 700 })
  await expect.poll(() => canvas.evaluate((element) => element.getBoundingClientRect().width)).toBeLessThan(820)
  expect((await checkViewport(page)).width).toBeLessThan(wide.width)
  expect(errors).toEqual([])
})

test('renders at mobile portrait size and applies the low graphics preset', async ({ browser }, testInfo) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  try {
    const page = await context.newPage()
    await page.goto('/')
    await checkViewport(page)
    await page.getByRole('button', { name: 'Inspect campus' }).click()
    await expect(page.locator('[data-reduced-motion="true"]')).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('stage-2-mobile.png'), scale: 'css' })
    await page.getByLabel('Camera target').selectOption('overview')
    await page.screenshot({ path: testInfo.outputPath('stage-2-mobile-map.png'), scale: 'css' })
    await page.getByLabel('Graphics').selectOption('low')
    await checkViewport(page)
    expect(await page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => (
      canvas.getContext('webgl2')?.getContextAttributes()?.antialias
    ))).toBe(false)
  } finally {
    await context.close()
  }
})

test('renders each district and both bridge inspection views', async ({ page }, testInfo) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await checkViewport(page)
  await page.getByRole('button', { name: 'Inspect campus' }).click()
  const camera = page.getByLabel('Camera target')
  const canvas = page.locator('canvas')
  for (const target of ['plaza', 'west-bridge', 'east-bridge', 'learn', 'practice', 'teach', 'compete']) {
    const previous = await canvas.screenshot()
    await camera.selectOption(target)
    await expect.poll(async () => (await canvas.screenshot()).equals(previous)).toBe(false)
    await page.screenshot({ path: testInfo.outputPath(`stage-2-${target}.png`) })
  }
  expect(errors).toEqual([])
})

test('shows an accessible recovery control when WebGL is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    let allowWebGL = false
    window.addEventListener('enable-test-webgl', () => { allowWebGL = true }, { once: true })
    HTMLCanvasElement.prototype.getContext = new Proxy(getContext, {
      apply(target, canvas, args) {
        if (!allowWebGL && String(args[0]).startsWith('webgl')) return null
        return Reflect.apply(target, canvas, args)
      },
    })
  })
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('WebGL 2')
  const retry = page.getByRole('button', { name: 'Retry 3D view' })
  await page.evaluate(() => window.dispatchEvent(new Event('enable-test-webgl')))
  await retry.focus()
  await page.keyboard.press('Enter')
  await checkViewport(page)
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('walks from the spawn, resolves district entrances and resets', async ({ page }, testInfo) => {
  await page.goto('/')
  await checkViewport(page)
  await expect(page.getByRole('button', { name: 'Inspect campus' })).toBeVisible()
  const canvas = page.locator('canvas')
  const before = await canvas.screenshot()
  await page.keyboard.down('w')
  try {
    await expect.poll(async () => (await canvas.screenshot()).equals(before)).toBe(false)
  } finally {
    await page.keyboard.up('w')
  }
  await page.screenshot({ path: testInfo.outputPath('stage-3-walk.png') })
  for (const name of ['Knowledge Temple', 'Innovation Workshop', 'Mentor Dojo', 'Battle Arena']) {
    await page.getByLabel('Go to district').selectOption({ label: name })
    await expect(page.getByRole('button', { name: `Enter ${name}` })).toBeVisible()
  }
  await page.getByRole('button', { name: 'Reset to spawn' }).click()
  await expect(page.getByRole('status')).toHaveCount(0)
  await page.getByRole('button', { name: 'Inspect campus' }).click()
  await expect(page.getByRole('button', { name: 'Walk campus' })).toBeVisible()
})

test('moves with the joystick in a touch viewport', async ({ browser }, testInfo) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  try {
    const page = await context.newPage()
    await page.goto('/')
    await checkViewport(page)
    await expect(page.getByRole('button', { name: 'Inspect campus' })).toBeVisible()
    const pad = await page.locator('.walk-joystick').boundingBox()
    expect(pad).not.toBeNull()
    const canvas = page.locator('canvas')
    const before = await canvas.screenshot()
    const touch = await context.newCDPSession(page)
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: pad!.x + pad!.width / 2, y: pad!.y + 9 }],
    })
    try {
      await expect.poll(async () => (await canvas.screenshot()).equals(before)).toBe(false)
    } finally {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }
    await page.screenshot({ path: testInfo.outputPath('stage-3-touch.png') })
  } finally {
    await context.close()
  }
})

test('enters each district, opens its scripted activity and returns to campus', async ({ page }, testInfo) => {
  await page.goto('/')
  await checkViewport(page)
  await page.getByLabel('Go to district').selectOption('guide')
  await page.getByRole('button', { name: /Talk to Hikari/ }).click()
  await expect(page.getByRole('dialog')).toContainText('Hikari')
  await page.screenshot({ path: testInfo.outputPath('stage-5-guide.png') })
  await page.keyboard.press('Escape')
  await page.getByLabel('Go to district').selectOption('plaza')
  await expect(page.getByText('Journey of Knowledge · 2/7')).toBeVisible()
  for (const [id, name, npc] of [
    ['learn', 'Knowledge Temple', 'Sensei'], ['practice', 'Innovation Workshop', 'Kaito'],
    ['teach', 'Mentor Dojo', 'Sora'], ['compete', 'Battle Arena', 'Ren'],
  ]) {
    await page.getByLabel('Go to district').selectOption(id!)
    await expect(page.getByRole('button', { name: new RegExp(`Enter ${name}`) })).toBeVisible()
    await page.keyboard.press('e')
    await expect(page.locator(`[data-scene="${id}"]`)).toBeVisible()
    await page.locator('canvas').screenshot({ path: testInfo.outputPath(`stage-5-${id}.png`) })
    await page.getByRole('button', { name: 'Go to station' }).click()
    await page.getByRole('button', { name: new RegExp(`Talk to ${npc}`) }).click()
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await expect(page.getByRole('dialog')).toContainText(npc!)
    await page.screenshot({ path: testInfo.outputPath(`stage-5-${id}-activity.png`) })
    await page.getByRole('button', { name: 'Return to world' }).click()
    await page.getByRole('button', { name: 'Go to exit' }).click()
    await page.getByRole('button', { name: /Return to campus/ }).click()
    await expect(page.locator('[data-scene="campus"]')).toBeVisible()
    await expect(page.getByRole('button', { name: new RegExp(`Enter ${name}`) })).toBeVisible()
  }
  await expect(page.getByText('Exploration complete')).toBeVisible()
  await page.reload()
  await expect(page.getByText('Exploration complete')).toBeVisible()
})

test('keeps the campus active when a district module fails to load', async ({ page }) => {
  await page.route('**/assets/DistrictRoom-*.js', (route) => route.abort())
  await page.goto('/')
  await checkViewport(page)
  await page.getByLabel('Go to district').selectOption('learn')
  await page.getByRole('button', { name: /Enter Knowledge Temple/ }).click()
  await expect(page.getByRole('alert')).toHaveText('The district could not load. You are still on campus.')
  await expect(page.locator('[data-scene="campus"]')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Reset to spawn' })).toBeEnabled()
})

test('opens a mobile interior and leaves an activity after typing', async ({ browser }, testInfo) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  try {
    const page = await context.newPage()
    await page.goto('/')
    await page.getByLabel('Go to district').selectOption('teach')
    await page.getByRole('button', { name: /Enter Mentor Dojo/ }).tap()
    await expect(page.locator('[data-scene="teach"]')).toBeVisible()
    await page.screenshot({ path: testInfo.outputPath('stage-5-mobile-interior.png') })
    await page.getByRole('button', { name: 'Go to station' }).tap()
    await page.getByRole('button', { name: /Talk to Sora/ }).tap()
    await page.getByRole('button', { name: 'Continue', exact: true }).tap()
    await page.getByLabel('Explain the root cause').fill('WASD should stay in this text field.')
    await page.getByRole('button', { name: 'Show scripted follow-up' }).tap()
    await expect(page.getByLabel('Explain the root cause')).toHaveValue('WASD should stay in this text field.')
    await page.screenshot({ path: testInfo.outputPath('stage-5-mobile-activity.png') })
    await page.getByRole('button', { name: 'Return to world' }).tap()
    await expect(page.getByRole('button', { name: /Talk to Sora/ })).toBeVisible()
  } finally {
    await context.close()
  }
})
