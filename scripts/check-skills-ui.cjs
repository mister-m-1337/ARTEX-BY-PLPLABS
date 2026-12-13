const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH});
const page=await browser.newPage();
await page.addInitScript(()=>{localStorage.setItem('artex_token','qa');localStorage.setItem('artex_locale','en');});
let fail=false, writes=0;
const skills=[{name:'alpha',description:'Database review',files:['a.txt','b.txt'],calls:0,tasks:0,usage_agents:[]},{name:'beta',description:'<img src=x onerror=window.pwned=1>',files:[],calls:0,tasks:0,usage_agents:[]}];
await page.route('**/api/**',async r=>{
 const u=new URL(r.request().url()),p=u.pathname;
 if(r.request().method()!=='GET'){writes++; return r.fulfill({json:{}});}
 if(p==='/api/skills'&&fail)return r.fulfill({status:500,json:{error:'unavailable'}});
 if(p.endsWith('/files/a.txt')){await new Promise(x=>setTimeout(x,600));return r.fulfill({json:{content:'OLDER'}});}
 if(p.endsWith('/files/b.txt'))return r.fulfill({json:{content:'CURRENT'}});
 const data=p==='/api/skills'?{skills}:p==='/api/agents'?{agents:[]}:p==='/api/skills/missing'?{missing:[]}:p.includes('/visibility/')?{agents:[]}:p.endsWith('/usage')?{calls:[]}:{};
 await r.fulfill({json:data});
});
await page.goto(`${process.env.ARTEX_UI_BASE || 'http://127.0.0.1:8878'}/system/skills/`);
await page.getByRole('treeitem').filter({hasText:'alpha'}).waitFor();
const search=page.getByRole('textbox',{name:'Search skills'});
await search.fill('DATABASE'); assert.equal(await page.getByRole('treeitem').count(),1);
await search.fill('[.*');assert.equal(await page.getByRole('treeitem').count(),0);
await search.fill('');
await page.getByRole('treeitem').filter({hasText:'alpha'}).click();
await page.getByText('a.txt',{exact:true}).click();
await page.waitForTimeout(100);
await page.getByText('b.txt',{exact:true}).click();
await page.waitForTimeout(900);
assert.equal(await page.locator('textarea').inputValue(),'CURRENT');
assert.equal(await page.evaluate(()=>window.pwned),undefined);
for(const width of [390,1440]){await page.setViewportSize({width,height:900});await page.waitForTimeout(100);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);}
fail=true;await page.reload();await page.getByRole('alert').filter({hasText:'Failed to load skills'}).waitFor();
fail=false;await page.getByRole('button',{name:'Retry',exact:true}).click();await page.getByRole('treeitem').filter({hasText:'alpha'}).waitFor();
assert.equal(writes,0);
console.log('PASS: search/name/description/case/literal input; stale file response; XSS inert; mobile/desktop overflow; failure+retry; zero writes. APIs mocked.');
await browser.close();
})().catch(e=>{console.error(e);process.exitCode=1;});
