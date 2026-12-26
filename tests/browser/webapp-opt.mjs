import { chromium } from 'playwright'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const [origin, dir, axe] = process.argv.slice(2)
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/)
const routes = JSON.parse(await readFile('.SYSTEMX/REPORTS/WEBAPP-OPTIMIZATION/route-list.json','utf8'))
const kit = await readFile('.SYSTEMX/KIT/WebApp-OPT/MASTER-PROMPT.md','utf8')
const sizes = [...kit.split('## 12.01')[0].matchAll(/^\| [^|]+ \| (\d+) × (\d+) \|$/gm)].map(m => [+m[1],+m[2]])
assert.equal(sizes.length,31)
for (const w of [360,380,640,768,1024,1280,1536]) for (const d of [-1,0,1]) sizes.push([w+d,800])
sizes.push([844,390],[932,430],[320,256])
const data = {sizes, routes:[], layout:[], errors:[], external:[]}
await mkdir(dir,{recursive:true})
const browser = await chromium.launch({channel:'chrome'})
try {
  const page = await browser.newPage()
  data.browser = browser.version()
  page.on('request',r=>{ if (/^https?:/.test(r.url()) && new URL(r.url()).origin !== origin) data.external.push(new URL(r.url()).hostname) })
  page.on('pageerror',e=>data.errors.push(e.name+' '+new URL(page.url()).pathname))
  for (const {path,indexable} of routes) {
    await page.setViewportSize({width:1366,height:768})
    const response = await page.goto(origin+path)
    await page.locator('main').waitFor({timeout:5000}).catch(()=>{})
    await page.waitForTimeout(70)
    const entry = await page.evaluate(()=>({
      path:location.pathname,title:document.title,description:document.querySelector('meta[name="description"]')?.content,
      robots:document.querySelector('meta[name="robots"]')?.content,
      h1:document.querySelectorAll('main h1').length, main:document.querySelector('main')?.innerText.trim().length>10,
      anchors:[...document.links].filter(a=>a.origin===location.origin).map(a=>a.pathname+a.hash),
      scriptBytes:performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.js')).reduce((n,r)=>n+r.decodedBodySize,0),
    }))
    entry.status=response.status()
    entry.requested=path
    data.routes.push(entry)
    const primary = indexable || ['/login','/portals','/hr/demo','/cms/demo','/crm/demo','/admin'].includes(path)
    if(primary && axe){
      await page.addScriptTag({path:axe})
      entry.axe = await page.evaluate(async()=>{
        const result = await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}})
        return {passed:result.passes.length,review:result.incomplete.map(v=>v.id),issues:result.violations.map(v=>({rule:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target.join(' ')).slice(0,5),count:v.nodes.length}))}
      })
    }
    if(['/','/contact','/social','/portals'].includes(path)) await page.screenshot({path:dir+'/'+(path.slice(1)||'home')+'-desktop.png'})
    for(const [width,height] of primary?sizes:[[320,568],[1366,768]]){
      await page.setViewportSize({width,height})
      const overflow = await page.evaluate(()=>Math.max(0,document.documentElement.scrollWidth-window.innerWidth))
      data.layout.push({path,width,height,overflow})
      if (path==='/hr/demo/admin/reports' && width===320) {
        const table = page.getByRole('region',{name:'Workforce report table'})
        const heading = table.getByRole('columnheader',{name:'Department'})
        assert.equal(await heading.evaluate(el=>{
          const range=document.createRange()
          range.selectNodeContents(el)
          return range.getClientRects().length
        }),1,'Department heading must stay on one line inside the scrollable report')
        await table.focus()
        await page.keyboard.press('ArrowRight')
        await page.waitForFunction(()=>document.activeElement.scrollLeft>0,undefined,{timeout:2000})
      }
      if (['/','/contact','/portals'].includes(path) && width===390) await page.screenshot({path:dir+'/'+(path.slice(1)||'home')+'-mobile.png'})
    }
    if (data.routes.length%20===0) console.log('Routes checked',data.routes.length)
  }
  data.unknown=(await page.goto(origin+'/missing-webapp-opt-page')).status()
  data.notFound=await page.locator('main').innerText()
  await writeFile(dir+'/chrome.json',JSON.stringify(data,null,2)+'\n')
  console.log({version:data.browser,routes:data.routes.length,errors:data.errors,layouts:data.layout.length,overflow:data.layout.filter(x=>x.overflow).length,unknown:data.unknown})
  assert.equal(data.unknown,404)
  assert.deepEqual(data.errors,[])
  assert.deepEqual(data.external,[])
  assert.deepEqual(data.routes.filter(r=>!r.main || r.status!==200).map(r=>r.path),[])
  assert.deepEqual(data.routes.filter(r=>r.path!==r.requested).map(r=>r.requested),[])
  if (axe) {
    const scanned=data.routes.filter(r=>r.axe)
    assert.equal(scanned.length,20)
    assert.deepEqual(scanned.filter(r=>r.axe.issues.length).map(r=>r.path),[])
  }
  assert.deepEqual(data.layout.filter(r=>r.overflow),[])
  const pages=data.routes.filter(r=>routes.find(t=>t.path===r.requested).indexable)
  for(const key of ['title','description']) assert.equal(new Set(pages.map(p=>p[key])).size,pages.length)
  assert.deepEqual(pages.filter(p=>p.h1!==1 || p.axe?.issues.length).map(p=>p.path),[])
} finally { await browser.close() }
