import { expect, test } from '@playwright/test'
import { ACCOUNTS, signIn } from './helpers'

test('Cookie login survives reload and logout clears the session', async ({
  page,
}) => {
  await signIn(page, ACCOUNTS.owner.email)
  await expect(page).toHaveURL(/\/pets$/)
  await expect(page.getByRole('heading', { name: '我的宠物' })).toBeVisible()
  await expect(page.getByText('Max', { exact: true })).toBeVisible()

  const storage = await page.evaluate(() => ({
    token: localStorage.getItem('token'),
    refreshToken: localStorage.getItem('refreshToken'),
    sessionId: localStorage.getItem('sessionId'),
  }))
  expect(storage).toEqual({ token: null, refreshToken: null, sessionId: null })

  await page.reload()
  await expect(page).toHaveURL(/\/pets$/)
  await expect(page.locator('.user')).toHaveText(ACCOUNTS.owner.name)
  await expect(page.getByText('Max', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: '退出', exact: true }).click()
  await expect(page.getByText('退出后需要重新登录，确定退出吗？')).toBeVisible()
  await page.getByRole('button', { name: '退出登录' }).click()
  await expect(page).toHaveURL(/\/login$/)

  await page.reload()
  await expect(page).toHaveURL(/\/login$/)
})
