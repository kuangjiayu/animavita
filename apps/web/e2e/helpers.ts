import { expect } from '@playwright/test'
import type { Browser, BrowserContext, Page } from '@playwright/test'

export const WEB_URL = 'http://127.0.0.1:4173'
export const PASSWORD = 'Password123'
export const ACCOUNTS = {
  owner: { email: 'owner@email.com', name: 'John Owner' },
  adopter: { email: 'adopter@email.com', name: 'Jane Adopter' },
  admin: { email: 'admin@email.com', name: 'Ada Admin' },
} as const

export async function signIn(page: Page, email: string) {
  await page.goto('/login')
  await page.getByPlaceholder('owner@email.com').fill(email)
  await page.getByPlaceholder('Password123').fill(PASSWORD)
  await page.getByRole('button', { name: /登\s*录/ }).click()
  await expect(page).not.toHaveURL(/\/login$/)
  await expect(page.locator('.user')).not.toHaveText('同学')
}

export async function signedInPage(
  browser: Browser,
  email: string,
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({ baseURL: WEB_URL })
  const page = await context.newPage()
  await signIn(page, email)
  return { context, page }
}

export async function openPet(page: Page, name: string) {
  await page.goto('/pets')
  const card = page.getByRole('button', {
    name: new RegExp(`查看 ${name} 的详情`),
  })
  await expect(card).toBeVisible()
  await card.getByRole('button', { name: '查看详情' }).click()
  await expect(page).toHaveURL(/\/pets\/[^/]+$/)
}

export async function createPost(page: Page, content: string) {
  await page.goto('/community/new')
  await page
    .getByPlaceholder(/分享你的宠物故事/)
    .fill(content)
  await page.getByRole('button', { name: '发布', exact: true }).click()
  await expect(page).toHaveURL(/\/community$/)
  await expect(page.getByText(content)).toBeVisible()
}

export async function openPost(page: Page, content: string) {
  await page.goto('/community')
  const card = page.locator('.post-card').filter({ hasText: content }).first()
  await expect(card).toBeVisible()
  await card.click()
  await expect(page).toHaveURL(/\/community\/[^/]+$/)
  await expect(page.getByText(content)).toBeVisible()
}
