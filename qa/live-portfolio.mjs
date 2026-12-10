import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const BASE=(process.env.PORTFOLIO_URL||'https://mihirsadhwani.com').replace(/\/$/,'');
const REPORT='https://app.powerbi.com/groups/bd6993b7-7fd4-477c-8eaf-295591d24dc1/reports/e624de42-0fa8-4b7b-8ede-8aa86fd3cc13';
const pages=[['home','/','Projects & Case Studies'],['case-study','/revenue-funnel-intelligence.html','B2B Revenue Funnel'],['walkthrough','/revenue-intelligence-demo.html','Revenue Intelligence'],['claude-skills','/claude-skills-decision-intelligence.html','Decision Intelligence'],['mf-facts','/mutual-fund-ai-reliability.html','Reliability Lab'],['app-review','/app-review-weekly-pulse.html','Weekly Pulse'],['category-intelligence','/ecommerce-category-intelligence.html','Category Intelligence'],['cricbuzz','/cricbuzz-engagement-retention.html','a Daily Habit'],['voice-input','/chatgpt-voice-input-india.html','Voice Input'],['n8n','/n8n-product-teardown.html','n8n'],['eazydiner','/eazydiner-product-teardown.html','EazyDiner']];
const widths=[320,375,768,1440];const report={checkedAt:new Date().toISOString(),site:BASE,results:[],anonymousPowerBI:null};let fails=0;
await mkdir('qa-output',{recursive:true});
function check(name,ok,info={}){const row={name,status:ok?'PASS':'FAIL',...info};report.results.push(row);console.log((ok?'PASS ':'FAIL ')+name+' '+JSON.stringify(info));if(!ok)fails++;}
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
for(const [name,urlPath,heading] of pages){
for(const width of widths){
const context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:1});const page=await context.newPage();const errors=[];
page.on('pageerror',e=>errors.push(e.message.slice(0,250)));
try{
const response=await page.goto(BASE+urlPath,{waitUntil:'networkidle',timeout:30000});
// Trigger native lazy images before checking naturalWidth; below-the-fold images are not broken.
// Eager-load every image in the browser itself: unlike Playwright's scrolling action,
 // this does not require a continuously animated portrait to become stationary.
await page.evaluate(async () => {
  const images = [...document.images].filter(img => img.hasAttribute('src') || img.hasAttribute('srcset'));
  for (const img of images) img.loading = 'eager';
  await Promise.race([
    Promise.allSettled(images.map(img => img.decode())),
    new Promise(resolve => setTimeout(resolve, 8000))
  ]);
});
await page.waitForTimeout(200);
const info=await page.evaluate(()=>({bodyText:document.body?.innerText||'',viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,images:[...document.images].filter(i=>(i.hasAttribute('src')||i.hasAttribute('srcset'))&&(!i.complete||!i.naturalWidth)).map(i=>i.getAttribute('src')),title:document.title}));
const ok=response?.status()===200&&info.scrollWidth<=info.viewport+2&&info.bodyText.toLowerCase().includes(heading.toLowerCase())&&!info.images.length&&!errors.length;
await page.screenshot({path:'qa-output/'+name+'-'+width+'.png',fullPage:true,animations:'disabled'});
check(name+'@'+width,ok,{http:response?.status(),url:page.url(),viewport:info.viewport,scrollWidth:info.scrollWidth,brokenImages:info.images,errors,title:info.title});
if(name==='home'&&width===1440){const layout=await page.evaluate(()=>({featured:[...document.querySelectorAll('.flagship-list article h3')].map(x=>x.textContent),compact:document.querySelectorAll('.compact-grid article').length,experience:document.querySelectorAll('#experience .experience-card').length,phone:document.querySelectorAll('a[href^="tel:"]').length,resume:document.querySelectorAll('a[href="assets/mihir-sadhwani-resume.pdf"]').length,headline:document.querySelector('.hero-headline')?.textContent}));check('homepage-pm-hierarchy',layout.featured.length===3&&layout.featured[0].includes('Claude')&&layout.featured[1].includes('MF Facts')&&layout.featured[2].includes('Revenue')&&layout.compact===4,{layout});check('homepage-experience',layout.experience===4,{count:layout.experience});check('homepage-public-contact',layout.phone===0&&layout.resume===4,{phone:layout.phone,resume:layout.resume});check('homepage-pm-headline',layout.headline.includes('evidence-driven product decisions'),{headline:layout.headline});const resume=await page.request.get(BASE+'/assets/mihir-sadhwani-resume.pdf',{timeout:15000});const resumeBytes=await resume.body();check('public-resume-pdf',resume.ok()&&resumeBytes.subarray(0,5).toString()==='%PDF-'&&resumeBytes.length===25190,{http:resume.status(),bytes:resumeBytes.length});for(const [key,path] of pages.filter(x=>x[0]!=='home')){const count=await page.locator('a[href="'+path.slice(1)+'"]').count();check('homepage-link-'+key,count>0,{count});}for(const title of ['EazyDiner','n8n']){const count=await page.locator('h3').filter({hasText:title}).count();check('homepage-project-'+title,count===1,{count});}}
if(!['home','walkthrough'].includes(name)&&width===1440){const back=await page.locator('a[href="index.html#projects"]').count();check(name+'-back-link',back>0,{count:back});const missing=await page.evaluate(()=>[...document.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href')).filter(h=>h.length>1&&!document.getElementById(h.slice(1))));check(name+'-local-anchors',missing.length===0,{missing});}
if(name==='case-study'&&width===1440){const ba=await page.locator('#business-analysis').innerText();check('revenue-ba-deliverables',/As-is \/ to-be process map/i.test(ba)&&/Stakeholder matrix/i.test(ba)&&/Requirements traceability matrix/i.test(ba)&&/not a documented or approved/i.test(ba));const count=await page.locator('a[href="revenue-intelligence-demo.html"]').count();check('case-study-demo-link',count>0,{count});check('case-study-synthetic-disclosure',info.bodyText.toLowerCase().includes('synthetic'));const pdf=await page.request.get(BASE+'/assets/revenue-powerbi-report.pdf',{timeout:15000});const bytes=await pdf.body();check('powerbi-original-pdf',pdf.ok()&&bytes.subarray(0,5).toString()==='%PDF-'&&bytes.length===212617,{http:pdf.status(),contentType:pdf.headers()['content-type'],bytes:bytes.length});}
if(width===1440&&['claude-skills','mf-facts','app-review','category-intelligence','cricbuzz','voice-input','n8n','eazydiner'].includes(name)){const expected={'claude-skills':'decision-learning','mf-facts':'targeted-regression','app-review':'latest-verification','category-intelligence':'governance','cricbuzz':'decision-learning','voice-input':'decision-learning','n8n':'business-impact','eazydiner':'business-impact'}[name];check(name+'-updated-content',await page.locator('#'+expected).count()===1,{expected});}
if((name==='n8n'||name==='eazydiner')&&width===1440){const asset='assets/'+name+'-product-teardown-revised.pdf';const pdf=await page.request.get(BASE+'/'+asset,{timeout:15000});const bytes=await pdf.body();const expected=name==='n8n'?232885:230966;const links=await page.locator('a[href="'+asset+'"]').count();check(name+'-revised-pdf',pdf.ok()&&bytes.subarray(0,5).toString()==='%PDF-'&&bytes.length===expected&&links>0,{http:pdf.status(),bytes:bytes.length,links});}
if(name==='walkthrough'&&width===375){const tabs=page.locator('[data-tab]');const count=await tabs.count();check('walkthrough-five-tabs',count===5,{count});for(let i=0;i<Math.min(count,5);i++){await tabs.nth(i).click();const selected=await tabs.nth(i).getAttribute('aria-selected');const visible=await page.locator('[data-view].active').count();const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);check('walkthrough-tab-'+(i+1),selected==='true'&&visible===1&&!overflow,{selected,visible,overflow});}}
}catch(e){check(name+'@'+width,false,{error:String(e).slice(0,400)});}await context.close();}}
const ctx=await browser.newContext({viewport:{width:1366,height:768}});const p=await ctx.newPage();
try{const res=await p.goto(REPORT,{waitUntil:'domcontentloaded',timeout:25000});await p.waitForTimeout(2500);const body=await p.locator('body').innerText({timeout:5000}).catch(()=>'');report.anonymousPowerBI={httpStatus:res?.status(),url:p.url(),title:await p.title(),loginOrPermissionText:/sign in|log in|microsoft account|need permission|request access/i.test(body),note:'Anonymous probe only; eligibility controlled by Microsoft tenant'};
console.log('POWERBI ANONYMOUS PROBE '+JSON.stringify(report.anonymousPowerBI));await p.screenshot({path:'qa-output/powerbi-anonymous.png'}).catch(()=>{});}catch(e){report.anonymousPowerBI={error:String(e).slice(0,350),note:'Anonymous access not verified'};}await ctx.close();
}finally{await browser.close();report.summary={passed:report.results.filter(x=>x.status==='PASS').length,failed:fails};await writeFile('qa-output/results.json',JSON.stringify(report,null,2));}
if(fails)process.exitCode=1;
