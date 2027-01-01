import os
from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1366,'height':875})
 p.set_default_timeout(2400)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(Path('../RoleOrbit.html').resolve().as_uri())
 p.screenshot(path='/tmp/log.png')
 p.click('#guest')
 p.wait_for_timeout(600)
 print(p.locator('body').inner_text()[:440])
 p.screenshot(path='/tmp/dash.png')
 for x in p.locator('nav button').all():
  pass
 for i in range(p.locator('nav button').count()):
  x=p.locator('nav button').nth(i)
  print(x.inner_text()[:22],end=' ')
  x.click()
 p.click('nav [data-tab=home]')
 p.locator('[data-action=applied]').first.click()
 p.wait_for_selector('#toast:visible')
 print('saved',p.locator('#toast').inner_text())
 p.reload()
 p.wait_for_selector('#orbitBar')
 assert p.locator('.latest-job button.recorded').count()==1
 p.click('#resetDemo')
 p.wait_for_selector('.latest-job')
 assert p.locator('.latest-job button.recorded').count()==0
 p.click('nav [data-tab=quick]')
 p.fill('#search','Python')
 print('Quick JD',p.locator('#jobs article').count())
 p.click('nav [data-tab=platforms]')
 p.fill('#rtQuery','LinkedIn')
 print(p.inner_text('#rtMatches'))
 p.click('#lighter')
 p.set_viewport_size({'width':390,'height':844})
 p.click('nav [data-tab=home]')
 print('width',p.evaluate('document.documentElement.scrollWidth'))
 p.wait_for_timeout(1300)
 p.screenshot(path='/tmp/mobi.png')
 p.click('#exitDesk')
 p.wait_for_selector('#guest')
 assert not errors,errors
 print('Exit OK')
