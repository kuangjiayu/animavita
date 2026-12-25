import { expect, test } from '@playwright/test'
import {
  ACCOUNTS,
  createPost,
  openPost,
  signedInPage,
} from './helpers'

test('post interactions notify the author; report reaches Admin and removal updates caches', async ({
  browser,
}) => {
  const adopter = await signedInPage(browser, ACCOUNTS.adopter.email)
  const postContent = 'E2E 社区：Luna 今天第一次主动跳上膝盖'
  await createPost(adopter.page, postContent)

  const owner = await signedInPage(browser, ACCOUNTS.owner.email)
  await openPost(owner.page, postContent)

  await owner.page.getByRole('button', { name: '点赞', exact: true }).click()
  await expect(
    owner.page.getByRole('button', { name: '取消点赞', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')
  await owner.page.getByRole('button', { name: '收藏', exact: true }).click()
  await expect(
    owner.page.getByRole('button', { name: '取消收藏', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true')

  const comment = 'Luna 看起来很开心！'
  await owner.page.getByRole('button', { name: '评论', exact: true }).click()
  await owner.page.getByPlaceholder('说点什么…').fill(comment)
  await owner.page.getByRole('button', { name: '发送', exact: true }).click()
  await expect(owner.page.getByText(comment)).toBeVisible()

  await adopter.page.goto('/notifications')
  await expect(adopter.page.getByText('赞了你的帖子')).toBeVisible()
  await expect(adopter.page.getByText('收藏了你的帖子')).toBeVisible()
  await expect(adopter.page.getByText('评论了你的帖子')).toBeVisible()
  const markAll = adopter.page.getByRole('button', { name: '全部已读' })
  await expect(markAll).toBeEnabled()
  await markAll.click()
  await expect(markAll).toBeDisabled()
  await adopter.page.reload()
  await expect(adopter.page.getByRole('button', { name: '全部已读' })).toBeDisabled()
  await expect(adopter.page.locator('.row.unread')).toHaveCount(0)

  // Report the adopter's post as the owner.
  await openPost(owner.page, postContent)
  await owner.page.getByRole('button', { name: '举报', exact: true }).click()
  const reportDialog = owner.page
    .locator('.el-dialog')
    .filter({ hasText: '举报内容' })
  await reportDialog.getByPlaceholder('补充说明（选填）').fill('E2E 举报：请管理员核实')
  await reportDialog.getByRole('button', { name: '提交举报' }).click()
  await expect(reportDialog).toBeHidden()

  const admin = await signedInPage(browser, ACCOUNTS.admin.email)
  await admin.page.goto('/admin')
  const adminDot = admin.page.locator('.admin-dot')
  await expect(adminDot).toBeVisible()

  const reportRow = admin.page
    .locator('.list .row')
    .filter({ hasText: postContent.slice(0, 20) })
  await expect(reportRow).toBeVisible()
  await reportRow.getByRole('button', { name: '删除内容' }).click()
  await admin.page.getByRole('button', { name: '确定', exact: true }).click()
  await expect(reportRow).toContainText('已删除内容')
  await expect(adminDot).toBeHidden()

  await admin.page.getByText('帖子管理', { exact: true }).click()
  await expect(admin.page.getByText(postContent)).toHaveCount(0)

  await adopter.context.close()
  await owner.context.close()
  await admin.context.close()
})
