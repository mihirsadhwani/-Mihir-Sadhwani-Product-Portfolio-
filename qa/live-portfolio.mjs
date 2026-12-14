import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const BASE=(process.env.PORTFOLIO_URL||'https://mihirsadhwani.com').replace(/\/$/,'');
const pages=[['home','/'],['case-study','/revenue-funnel-intelligence.html'],['walkthrough','/revenue-intelligence-demo.html'],['claude-skills','/claude-skills-decision-intelligence.html'],['mf-facts','/mutual-fund-ai-reliability.html'],['app-review','/app-review-weekly-pulse.html'],['category-intelligence','/ecommerce-category-intelligence.html'],['cricbuzz','/cricbuzz-engagement-retention.html'],['voice-input','/chatgpt-voice-input-india.html'],['n8n','/n8n-product-teardown.html'],['eazydiner','/eazydiner-product-teardown.html']];
const widths=[320,375,390,768,1440],heights={320:640,375:667,390:844,768:1024,1440:900};
const report={site:BASE,checkedAt:new Date().toISOString(),results:[]};
await mkdir('qa-output',{recursive:true});
function check(name,ok,detail={}){report.results.push({name,status:ok?'PASS':'FAIL',...detail});console.log((ok?'PASS ':'FAIL ')+name+' '+JSON.stringify(detail));}
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 const probe=await browser.newPage();
 // Avoid measuring the previous deployment while the new one is propagating.
 let ready=false;
 for(let i=0;i<15;i++){try{const r=await probe.goto(BASE+'/?qa='+Date.now(),{waitUntil:'domcontentloaded',timeout:20000});ready=r.ok()&&await probe.locator('.editorial-home .vp-featured').count()===1;if(ready)break;}catch{}await probe.waitForTimeout(5000);}
 check('editorial-deployment',ready);await probe.close();
 for(const [name,path] of pages)for(const width of widths){
  const ctx=await browser.newContext({viewport:{width,height:heights[width]},deviceScaleFactor:1});const pg=await ctx.newPage();const errors=[];pg.on('pageerror',e=>errors.push(e.message));
  try{
   const r=await pg.goto(BASE+path,{waitUntil:'domcontentloaded',timeout:30000});
   await pg.evaluate(async()=>{for(const img of document.images)img.loading='eager';await Promise.race([Promise.allSettled([...document.images].map(i=>i.decode())),new Promise(r=>setTimeout(r,5000))]);await document.fonts.ready;});
   const m=await pg.evaluate(()=>{const visible=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).display!=='none'};return {width:innerWidth,scrollWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,words:document.body.innerText.trim().split(/\s+/).length,broken:[...document.images].filter(i=>visible(i)&&(!i.complete||!i.naturalWidth)).map(i=>i.src),outside:[...document.querySelectorAll('.vp-shell,.vp-project,.vp-mini,.vp-visual,.vp-actions,.vp-btn,.vp-textlink,.vp-metric,.vp-insight,.vp-step,.vp-career,.vp-evidence-block,.vp-portrait,main,nav,.panel,.kpi')].filter(visible).filter(e=>!e.closest('.table-scroll')).map(e=>({cls:e.className,rect:e.getBoundingClientRect()})).filter(x=>x.rect.left< -2||x.rect.right>innerWidth+2).map(x=>({cls:x.cls,left:x.rect.left,right:x.rect.right}))}});
   const shot=await pg.screenshot({path:'qa-output/'+name+'-'+width+'.png',fullPage:true,animations:'disabled'});
   const actualWidth=shot.readUInt32BE(16);
   check(name+'@'+width,r.ok()&&m.scrollWidth<=width+2&&actualWidth<=width+1&&!m.broken.length&&!m.outside.length&&!errors.length,{http:r.status(),actualWidth,...m,errors});
   if(name==='home'){
    const home=await pg.evaluate(()=>({order:[...document.querySelectorAll('main>section[id]')].map(e=>e.id).join(','),featured:document.querySelectorAll('.vp-featured article').length,more:document.querySelectorAll('.vp-more article').length,visuals:document.querySelectorAll('.vp-project .vp-visual,.vp-mini .vp-visual').length,career:document.querySelectorAll('.vp-career').length,portrait:getComputedStyle(document.querySelector('.vp-portrait img')).objectFit,cta:[...document.querySelectorAll('.vp-hero-actions a')].map(e=>({bottom:e.getBoundingClientRect().bottom,height:e.getBoundingClientRect().height})),powerbi:[...document.querySelectorAll('.vp-featured a')].some(a=>a.getAttribute('href')==='assets/revenue-powerbi-report.pdf'),phone:document.querySelectorAll('a[href^="tel:"]').length}));
    check('home-story@'+width,home.order==='projects,experience,about,connect'&&home.featured===3&&home.more===6&&home.visuals===9&&home.career===4&&home.portrait==='contain'&&home.powerbi&&home.phone===0&&m.words<=650&&home.cta.every(x=>x.height>=43)&&(width>580||home.cta.every(x=>x.bottom<=heights[width]+2)),home);
    if(width===390){
      const menu=pg.locator('.vp-menu');await menu.locator('summary').click();await menu.locator('a[href="#projects"]').click();check('iphone-navigation',await menu.getAttribute('open')===null&&new URL(pg.url()).hash==='#projects');
      const about=pg.locator('.vp-about details');await about.nth(0).locator('summary').click();check('skills-visible',await pg.locator('.vp-skill-list span:visible').count()===10);await about.nth(1).locator('summary').click();await pg.waitForTimeout(100);check('exclusive-about-accordion',await about.nth(0).getAttribute('open')===null&&await about.nth(1).getAttribute('open')!==null);
      const resources=pg.locator('.vp-resources');await resources.locator('summary').click();check('original-resource-links',await resources.locator('a:visible').count()>=18);await resources.locator('summary').click();
    }
    if(width===1440)for(const [key,route] of pages.filter(x=>x[0]!=='home'))check('homepage-link-'+key,await pg.locator('a[href="'+route.slice(1)+'"]').count()>0);
   }else if(name!=='walkthrough'){
    const story=await pg.evaluate(()=>({visual:document.querySelectorAll('.vp-case-hero .vp-visual').length,steps:document.querySelectorAll('.vp-step').length,metrics:document.querySelectorAll('.vp-metric').length,blocks:document.querySelectorAll('.vp-evidence-block').length,open:document.querySelectorAll('.vp-evidence-block[open]').length,anchors:[...document.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href')).filter(h=>h.length>1&&!document.getElementById(h.slice(1))),back:document.querySelectorAll('a[href="index.html#projects"]').length}));
    check(name+'-story@'+width,story.visual===1&&story.steps===4&&story.metrics===3&&story.blocks>=8&&story.open===0&&!story.anchors.length&&story.back>0&&m.words<=620,story);
    if(width===390){const first=pg.locator('.vp-evidence-block').nth(1);await first.locator('summary').click();check(name+'-evidence-expand',await first.locator('section').isVisible());await first.locator('summary').click();}
    if(name==='case-study'&&width===390){await pg.goto(BASE+path+'#business-analysis',{waitUntil:'domcontentloaded'});check('revenue-deep-link',await pg.locator('#business-analysis').isVisible()&&await pg.locator('#business-analysis').evaluate(e=>e.closest('details').open));}
    if(width===1440){const expected={'case-study':'business-analysis','claude-skills':'decision-learning','mf-facts':'targeted-regression','app-review':'latest-verification','category-intelligence':'governance','cricbuzz':'decision-learning','voice-input':'decision-learning','n8n':'business-impact','eazydiner':'business-impact'}[name];check(name+'-original-evidence',await pg.locator('#'+expected).count()===1);}
   }else if(width===375){const tabs=pg.locator('[data-tab]');check('walkthrough-five-tabs',await tabs.count()===5);for(let i=0;i<5;i++){await tabs.nth(i).click();const active=await tabs.nth(i).getAttribute('aria-selected');check('walkthrough-tab-'+i,active==='true'&&await pg.locator('[data-view].active').count()===1&&await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));}}
  }catch(e){check(name+'@'+width,false,{error:String(e).slice(0,450)});}finally{await ctx.close();}
 }
 const pg=await browser.newPage();
 for(const [asset,size] of [['mihir-sadhwani-resume.pdf',371523],['revenue-powerbi-report.pdf',212617],['n8n-product-teardown-revised.pdf',232885],['eazydiner-product-teardown-revised.pdf',230966],['portfolio-project-visuals.webp',294898]]){
  try{const r=await pg.request.get(BASE+'/assets/'+asset,{timeout:15000});const b=await r.body();check('asset-'+asset,r.ok()&&b.length===size&&(asset.endsWith('.pdf')?b.subarray(0,5).toString()==='%PDF-':b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP'),{http:r.status(),bytes:b.length});}catch(e){check('asset-'+asset,false,{error:String(e)});}
 }
 await pg.close();
}finally{await browser.close();report.summary={passed:report.results.filter(x=>x.status==='PASS').length,failed:report.results.filter(x=>x.status==='FAIL').length};await writeFile('qa-output/results.json',JSON.stringify(report,null,2));console.log('SUMMARY '+JSON.stringify(report.summary));}
if(report.summary.failed)process.exitCode=1;
