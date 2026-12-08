// Run with playwright-core and its matching Chromium against a preview or public site.
const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')

async function check(browser, width) {
  const mobile = width < 768
  const page = await browser.newPage({ viewport: { width, height: 844 }, isMobile: mobile, hasTouch: mobile })
  try {
    await page.goto(process.argv[2] || 'http://localhost:4173/', { waitUntil: 'load' })
    await page.evaluate(() => document.fonts.ready)
    const title = await page.locator('.VPHomeHero h1').boundingBox()
    const nav = await page.locator('header.VPNav').boundingBox()
    const trigger = page.getByRole('button', { name: '搜索全站内容' })
    await trigger.click()
    const input = page.locator('dialog input[type=search]')
    await input.fill('睡眠')
    const first = page.locator('#search-result-0')
    await first.waitFor()
    const overflow = await page.locator('dialog.reader-search, .search-results :is(h3,p)').evaluateAll(
      nodes => Math.max(...nodes.map(n => n.scrollWidth - n.clientWidth)))
    console.log({ width, clearance: title.y - nav.y - nav.height, overflow })
    assert.ok(title.y >= nav.y + nav.height, 'title hidden under navigation')
    assert.ok(overflow <= 1, 'results overflow the dialog')
    await page.getByRole('button', { name: '关闭', exact: true }).click()
    await page.locator('dialog').first().waitFor({ state: 'hidden' })
    await trigger.click()
    await input.fill('睡眠')
    const href = await first.getAttribute('href')
    if (mobile) await first.tap()
    else await input.press('Enter')
    await page.waitForURL(url => decodeURI(url.pathname) === decodeURI(new URL(href, url).pathname))
    await page.goBack()
    await page.locator('.VPHomeHero h1').waitFor()
  } finally { await page.close() }
}

;(async () => {
  const browser = await chromium.launch({ channel: 'chromium', args: ['--no-proxy-server'] })
  try {
    for (const width of [320, 390, 768, 1280]) await check(browser, width)
  } finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
