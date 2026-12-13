import { test, expect } from '@playwright/test'

test('signup, login, welcome, saved profile and logout', async ({page}) => {
  const email = 'casey@example.com'
  const password = 'Testing a long passphrase'
  let signedIn = false
  await page.route('**/api/auth/*', route => {
    const action = route.request().url().split('/').pop()
    if (action === 'logout') signedIn = false
    if (action === 'me' && !signedIn) return route.fulfill({status:401,json:{error:'Sign in'}})
    if (action === 'login' || action === 'signup') {
      expect(route.request().postDataJSON()).toEqual({email, password})
      signedIn = action === 'login'
    }
    return route.fulfill({json:{user:{email}}})
  })
  await page.goto('/')
  await page.getByRole('button', {name:'Sign up'}).click()
  await page.getByLabel('Email address').fill(email)
  const field = page.getByLabel('Password', {exact:true})
  await field.fill(password)
  await page.getByLabel('Confirm password').fill('wrong')
  const create = page.getByRole('button', {name:'Create account'})
  await create.click()
  await expect(page.getByRole('alert')).toContainText('do not match')
  await page.getByLabel('Confirm password').fill(password)
  await create.click()
  await expect(page.getByRole('status')).toContainText('Account created')
  await expect(field).toHaveValue('')
  await page.evaluate(() => localStorage.setItem('healthtrack.profile.v1:other@example.com',
    JSON.stringify({name:'Other', age:30, weight:70, height:170, gender:'Male'})))
  await field.fill(password)
  await page.getByRole('button', {name:'Log in'}).click()
  await expect(page.locator('h1')).toContainText('Your Health')
  await page.getByText('Get Started').click()
  await expect(page.locator('[name=name]')).toHaveValue('')
  await page.reload()
  const menu = page.getByRole('button', {name:'Profile menu'})
  await menu.press('Enter')
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await page.keyboard.press('Escape')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await menu.click()
  await page.getByRole('button', {name:'Log out'}).click()
  await expect(page.locator('h1')).toHaveText('Log in')
  await page.reload()
  await expect(page.locator('h1')).toHaveText('Log in')
})
