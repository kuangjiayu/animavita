import { expect, test } from '@playwright/test'
import {
  ACCOUNTS,
  openPet,
  signedInPage,
} from './helpers'

test('conversation creation, unread badge, send and five-second polling', async ({
  browser,
}) => {
  const adopter = await signedInPage(browser, ACCOUNTS.adopter.email)
  await openPet(adopter.page, 'Luna')
  await adopter.page.getByRole('button', { name: '立即沟通' }).click()
  await expect(adopter.page).toHaveURL(/\/chat\/[^/]+$/)

  const firstMessage = '你好，我想了解 Luna'
  const composer = adopter.page.getByPlaceholder('输入消息，Ctrl+Enter 发送')
  await composer.fill(firstMessage)
  await adopter.page.getByRole('button', { name: '发送', exact: true }).click()
  await expect(
    adopter.page.locator('.bubble').filter({ hasText: firstMessage }),
  ).toBeVisible()

  const owner = await signedInPage(browser, ACCOUNTS.owner.email)
  await owner.page.goto('/chat')
  const chatButton = owner.page.getByRole('button', { name: '聊天' })
  await expect(chatButton.locator('.badge')).toHaveText('1')

  const conversation = owner.page
    .locator('.conv')
    .filter({ hasText: ACCOUNTS.adopter.name })
  await expect(conversation).toBeVisible()
  await conversation.click()
  await expect(
    owner.page.locator('.bubble').filter({ hasText: firstMessage }),
  ).toBeVisible()
  await expect(chatButton.locator('.badge')).toBeHidden()

  const reply = 'Luna 很亲人，欢迎继续了解'
  await owner.page.getByPlaceholder('输入消息，Ctrl+Enter 发送').fill(reply)
  await owner.page.getByRole('button', { name: '发送', exact: true }).click()
  await expect(owner.page.locator('.bubble').filter({ hasText: reply })).toBeVisible()

  const polledMessage = '主人你好，我周末可以来看看吗？'
  await composer.fill(polledMessage)
  await adopter.page.getByRole('button', { name: '发送', exact: true }).click()
  await expect(
    owner.page.locator('.bubble').filter({ hasText: polledMessage }),
  ).toBeVisible({
    timeout: 8_000,
  })

  await adopter.context.close()
  await owner.context.close()
})
