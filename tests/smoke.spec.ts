import { test, expect } from '@playwright/test'

const pages = [
  ['/', 'ZERO'],
  ['/about', 'الفكرة وراء الاسم.'],
  ['/zero-ai', 'مرحباً، أنا ZERO AI'],
  ['/tools', 'أدوات تصنع الفرق.'],
  ['/projects', 'مشاريع قيد البناء.'],
  ['/team', 'العقول تصنع الفريق.'],
  ['/join', 'مكانك بين صُنّاع المستقبل.'],
  ['/contact', 'لنبدأ محادثة.'],
  ['/admin/login', 'دخول الإدارة.']
] as const

test('public and admin entry routes render', async ({ page }) => {
  for (const [path, heading] of pages) {
    const response = await page.goto(path)
    expect(response?.status(), path).toBeLessThan(400)
    await expect(page.getByRole('heading', { name: heading }).first()).toBeVisible()
  }
})

test('unknown route displays branded 404', async ({ page }) => {
  await page.goto('/route-that-does-not-exist')
  await expect(page.getByText('هذه الصفحة خارج النطاق.')).toBeVisible()
})

for (const width of [360, 375, 390, 430]) {
  test('home and join have no horizontal overflow at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    for (const path of ['/', '/about', '/zero-ai', '/tools', '/projects', '/team', '/join', '/contact']) {
      await page.goto(path)
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth
      }))
      expect(dimensions.content, path + ' overflow').toBeLessThanOrEqual(dimensions.viewport)
    }
  })
}

test('navigation opens the about page', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'من نحن' }).first().click()
  await expect(page).toHaveURL(/\/about$/)
  await expect(page.getByRole('heading', { name: 'الفكرة وراء الاسم.' })).toBeVisible()
})

test('admin deep links remain protected without an assigned role', async ({ page }) => {
  for (const path of ['/admin', '/admin/members', '/admin/tools', '/admin/projects', '/admin/applications', '/admin/settings', '/admin/logs']) {
    await page.goto(path)
    await expect(page.getByText('منطقة الإدارة محمية')).toBeVisible()
  }
})

test('ZERO AI readiness endpoint does not claim an untrained model is ready', async ({ request }) => {
  const response = await request.get('/api/zero-ai/status')
  expect(response.status()).toBe(200)
  const body = await response.json()
  expect(body.product).toBe('ZERO AI')
  expect(body.model_ready).toBe(false)
  expect(body.external_model).toBe(false)
})
