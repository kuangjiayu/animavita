import { expect, test } from '@playwright/test'
import {
  ACCOUNTS,
  openPet,
  signedInPage,
} from './helpers'

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
)

test('adopter applies, owner accepts and denies, then follow-up upload succeeds', async ({
  browser,
}) => {
  const adopter = await signedInPage(browser, ACCOUNTS.adopter.email)

  for (const petName of ['Max', 'Mittens']) {
    await openPet(adopter.page, petName)
    await adopter.page.getByRole('button', { name: '申请领养' }).click()
    const dialog = adopter.page.locator('.el-dialog').filter({ hasText: '申请领养' })
    await dialog.getByPlaceholder(/比如住房是否允许/).fill('E2E 申请：' + petName)
    await dialog.getByRole('button', { name: '提交申请' }).click()
    await expect(dialog).toBeHidden()
    await expect(
      adopter.page.getByRole('button', { name: '已申请' }),
    ).toBeDisabled()
  }

  const owner = await signedInPage(browser, ACCOUNTS.owner.email)
  await owner.page.goto('/requests')

  const maxRow = owner.page.locator('.el-table__body tr').filter({ hasText: 'Max' })
  await expect(maxRow).toBeVisible()
  await maxRow.getByRole('button', { name: '同意', exact: true }).click()
  await expect(maxRow.getByText('已同意')).toBeVisible()

  const mittensRow = owner.page
    .locator('.el-table__body tr')
    .filter({ hasText: 'Mittens' })
  await mittensRow.getByRole('button', { name: '拒绝', exact: true }).click()
  await expect(mittensRow.getByText('已拒绝')).toBeVisible()

  await adopter.page.goto('/requests')
  await expect(
    adopter.page.locator('.el-table__body tr').filter({ hasText: 'Max' }),
  ).toContainText('已同意')
  await expect(
    adopter.page.locator('.el-table__body tr').filter({ hasText: 'Mittens' }),
  ).toContainText('已拒绝')

  await adopter.page.goto('/follow-ups')
  const buddyRow = adopter.page.locator('.row').filter({ hasText: 'Buddy' }).first()
  await expect(buddyRow).toContainText('今天可提交')
  await buddyRow.getByRole('button', { name: '填写近况' }).click()

  const followUpDialog = adopter.page
    .locator('.el-dialog')
    .filter({ hasText: '填写回访近况' })
  const note = 'E2E 回访：Buddy 适应得很好'
  await followUpDialog.getByPlaceholder(/它最近怎么样/).fill(note)
  await followUpDialog.locator('input[type="file"]').setInputFiles({
    name: 'follow-up.png',
    mimeType: 'image/png',
    buffer: png,
  })
  await expect(followUpDialog.getByAltText('回访照片')).toBeVisible()
  await followUpDialog.getByRole('button', { name: '提交', exact: true }).click()
  await expect(followUpDialog).toBeHidden()
  await expect(adopter.page.getByText(note)).toBeVisible()

  await adopter.context.close()
  await owner.context.close()
})
