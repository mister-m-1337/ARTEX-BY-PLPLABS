// Regression and adversarial UI checks. All API calls are mocked; no real writes.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_PATH});
  try {
    const page = await browser.newPage();
    await page.addInitScript(() => localStorage.setItem('artex_token', 'qa-only'));
    let readFails = true;
    const writes = [];
    let releaseSave;
    let saveStarted;
    const started = new Promise(resolve => { saveStarted = resolve; });
    const skill = {name:'editor-qa',files:['a.txt','b.txt'],calls:0,tasks:0,usage_agents:[]};
    await page.route('**/api/**', async route => {
      const req=route.request(), path=new URL(req.url()).pathname;
      if (req.method() !== 'GET') {
        assert.equal(req.method(),'PUT');
        assert.equal(path,'/api/skills/editor-qa/files/a.txt');
        writes.push(req.postDataJSON());
        saveStarted();
        await new Promise(resolve => { releaseSave = resolve; });
        return route.fulfill({json:{ok:true}});
      }
      if (path.endsWith('/files/a.txt')) return route.fulfill({json:{content:'Original A'}});
      if (path.endsWith('/files/b.txt')) return route.fulfill(readFails ? {status:500,json:{error:'simulated read failure'}} : {json:{content:'Original B'}});
      const data=path==='/api/skills'?{skills:[skill]}:path==='/api/agents'?{agents:[]}:path==='/api/skills/missing'?{missing:[]}:path.includes('/visibility/')?{agents:[]}:path.endsWith('/usage')?{calls:[]}:{};
      return route.fulfill({json:data});
    });
    await page.goto(`${process.env.ARTEX_UI_BASE || 'http://127.0.0.1:8878'}/system/skills/`);
    await page.getByRole('treeitem').filter({hasText:'editor-qa'}).click();
    await page.getByText('b.txt',{exact:true}).click();
    await page.waitForTimeout(300);
    assert.equal(await page.locator('textarea').isDisabled(),true,'read failure must disable editing');
    assert.equal(await page.getByRole('button',{name:'Save',exact:true}).isDisabled(),true);
    readFails=false;
    await page.getByRole('button',{name:'Retry',exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('textarea')?.value==='Original B');
    await page.getByText('a.txt',{exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('textarea')?.value==='Original A');
    await page.locator('textarea').fill('Draft A');
    page.once('dialog',dialog=>dialog.dismiss());
    await page.getByText('b.txt',{exact:true}).click();
    assert.equal(await page.locator('textarea').inputValue(),'Draft A','cancel navigation retains unsaved edits');
    await page.getByRole('button',{name:'Save',exact:true}).click();
    await started;
    await page.locator('textarea').fill('Newer draft A');
    releaseSave();
    await page.waitForTimeout(300);
    assert.equal(await page.getByRole('button',{name:'Save',exact:true}).isEnabled(),true,'save completion cannot mark newer edits as saved');
    assert.deepEqual(writes,[{content:'Draft A'}]);
    page.once('dialog',dialog=>dialog.accept());
    await page.getByText('b.txt',{exact:true}).click();
    await page.waitForFunction(()=>document.querySelector('textarea')?.value==='Original B');
    assert.equal(writes.length,1,'navigation must not write implicitly');
    console.log('PASS: failed-read lockout, retry, cancel/confirm unsaved navigation, edits during save, exact write destination/payload. Mock APIs only.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
