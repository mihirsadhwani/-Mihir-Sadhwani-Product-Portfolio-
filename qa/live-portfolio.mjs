import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const BASE=(process.env.PORTFOLIO_URL||'https://mihirsadhwani.com').replace(/\/$/,'');
const REPORT='https://app.powerbi.com/groups/bd6993b7-7fd4-477c-8eaf-295591d24dc1/reports/e624de42-0fa8-4b7b-8ede-8aa86fd3cc13';
const pages=[['home','/','Projects & Case Studies'],['case-study','/revenue-funnel-intelligence.html','B2B Revenue Funnel'],['walkthrough','/revenue-intelligence-demo.html','Revenue Intelligence'],['claude-skills','/claude-skills-decision-intelligence.html','Decision Intelligence'],['mf-facts','/mutual-fund-ai-reliability.html','Reliability Lab'],['app-review','/app-review-weekly-pulse.html','Weekly Pulse'],['category-intelligence','/ecommerce-category-intelligence.html','Category Intelligence'],['cricbuzz','/cricbuzz-engagement-retention.html','a Daily Habit'],['voice-input','/chatgpt-voice-input-india.html','Voice Input'],['n8n','/n8n-product-teardown.html','n8n'],['eazydiner','/eazydiner-product-teardown.html','EazyDiner']];
const widths=[320,375,390,768,1440];const heights={320:640,375:667,390:844,768:1024,1440:900};const report={checkedAt:new Date().toISOString(),site:BASE,results:[],anonymousPowerBI:null};let fails=0;
await mkdir('qa-output',{recursive:true});
function check(name,ok,info={}){const row={name,status:ok?'PASS':'FAIL',...info};report.results.push(row);console.log((ok?'PASS ':'FAIL ')+name+' '+JSON.stringify(info));if(!ok)fails++;}
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
for(const [name,urlPath,heading] of pages){
for(const width of widths){
const context=await browser.newContext({viewport:{width,height:heights[width]},deviceScaleFactor:1});const page=await context.newPage();const errors=[];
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
const shot=await page.screenshot({path:'qa-output/'+name+'-'+width+'.png',fullPage:true,animations:'disabled'});
if(name==='walkthrough'){const actualWidth=shot.readUInt32BE(16);const layout=await page.evaluate(()=>{const rects=[...document.querySelectorAll('main,aside,nav,.top,.disclosure,#view-overview .hero,#view-overview .kpi,#view-overview .panel,#view-overview .month')].map(el=>({name:el.className||el.tagName,left:el.getBoundingClientRect().left,right:el.getBoundingClientRect().right}));return {overflow:rects.filter(r=>r.left< -1||r.right>innerWidth+1),kpis:document.querySelectorAll('#view-overview .kpi').length,months:document.querySelectorAll('#view-overview .month').length};});check('dashboard-actual-layout@'+width,actualWidth<=width+1&&layout.overflow.length===0&&layout.kpis===6&&layout.months===8,{actualWidth,viewport:width,...layout});}
if(name==='home'&&width<=390){check('home-powerbi-direct@'+width,await page.locator('.flagship-list .mobile-card-actions a.powerbi-original-link').isVisible());
const layout=await page.evaluate(()=>{const row=document.querySelector('[aria-labelledby="featured-revenue-title"] .mobile-card-actions'),primary=row.querySelector('.featured-revenue-primary'),details=row.querySelector('.mobile-disclose'),pdf=row.querySelector('.powerbi-original-link'),p=primary.getBoundingClientRect(),d=details.getBoundingClientRect(),f=pdf.getBoundingClientRect(),s=getComputedStyle(primary);return {primaryTop:p.top,detailsTop:d.top,primaryHeight:p.height,detailsHeight:d.height,pdfTop:f.top,pdfHeight:f.height,primaryBottom:p.bottom,primaryWidth:p.width,pdfWidth:f.width,whiteSpace:s.whiteSpace,inside:f.right<=innerWidth&&p.left>=0&&d.right<=innerWidth};});check('revenue-mobile-button-alignment@'+width,Math.abs(layout.primaryTop-layout.detailsTop)<2&&Math.abs(layout.primaryHeight-layout.detailsHeight)<2&&layout.pdfTop>=layout.primaryBottom+4&&layout.whiteSpace==='nowrap'&&layout.primaryHeight>=44&&layout.pdfHeight>=44&&layout.inside,layout);}
if(name==='case-study'&&width===390){check('case-study-powerbi-first-screen-link',await page.locator('.hero a[href="assets/revenue-powerbi-report.pdf"]').isVisible());}
if(name==='walkthrough'&&width===390){check('walkthrough-original-report-links',await page.locator('.report-actions .original-report').isVisible()&&await page.locator('.report-actions a[href^="https://app.powerbi.com/"]').isVisible());}
check(name+'@'+width,ok,{http:response?.status(),url:page.url(),viewport:info.viewport,scrollWidth:info.scrollWidth,brokenImages:info.images,errors,title:info.title});
if(name==='home'&&width<=390){
  const m=await page.evaluate(()=>{
    const rect=s=>document.querySelector(s).getBoundingClientRect();
    const links=[...document.querySelectorAll('.hero-contacts a,.hero-copy>.btn-primary')];
    const a=rect('.hero-copy>.btn-primary'),r=rect('.hero-avatar'),first=rect('.flagship-list article');
    return {viewportHeight:innerHeight,heroHeight:Math.round(rect('.hero-wrap').height),ctaBottom:Math.round(a.bottom),resumeBottom:Math.round(rect('.hero-contacts a[href$=".pdf"]').bottom),portraitWidth:Math.round(r.width),experienceTop:Math.round(rect('#experience').top),projectTop:Math.round(rect('#projects').top),firstCardHeight:Math.round(first.height),pageHeight:document.documentElement.scrollHeight,touchHeights:links.map(el=>Math.round(el.getBoundingClientRect().height)),sectionOrder:[...document.querySelectorAll('main>section[id]')].map(el=>el.id),heroFont:getComputedStyle(document.querySelector('.hero-name')).fontSize,bodyFont:getComputedStyle(document.querySelector('.hero-sub')).fontSize,collapsedCards:document.querySelectorAll('.mobile-card-details[hidden]').length,collapsedGroups:document.querySelectorAll('details.mobile-group:not([open])').length};
  });
  check('mobile-first-screen@'+width,m.ctaBottom<=m.viewportHeight+2&&m.resumeBottom<=m.viewportHeight+2&&m.portraitWidth<=110&&m.touchHeights.length===4&&m.touchHeights.every(h=>h>=44)&&m.sectionOrder.join(',')==='experience,projects,about,connect'&&m.experienceTop<=560&&m.firstCardHeight<=230&&m.pageHeight<=(width===320?4000:3650)&&m.collapsedCards===13&&m.collapsedGroups===4,m);
  const portrait=await page.evaluate(()=>{const img=document.querySelector('.hero-portrait'),stage=document.querySelector('.portrait-stage'),i=img.getBoundingClientRect(),s=stage.getBoundingClientRect(),css=getComputedStyle(img);return {fit:css.objectFit,position:css.objectPosition,loaded:img.complete&&img.naturalWidth>0,inside:i.top>=s.top-1&&i.bottom<=s.bottom+1&&i.left>=s.left-1&&i.right<=s.right+1,imgWidth:i.width,imgHeight:i.height,frameWidth:s.width,frameHeight:s.height};});
  check('mobile-portrait-contained@'+width,portrait.loaded&&portrait.fit==='contain'&&portrait.inside,portrait);
  await page.screenshot({path:'qa-output/home-'+width+'-first-screen.png',animations:'disabled'});
  if(width===390){
    const firstExperience=page.locator('#experience .experience-card').first();
    const expToggle=firstExperience.locator('.mobile-disclose');
    await expToggle.click();
    check('iphone-experience-disclosure',await expToggle.getAttribute('aria-expanded')==='true'&&await firstExperience.locator('.mobile-card-details .project-tagline').isVisible());
    await expToggle.click();
    const flagship=page.locator('.flagship-list article').first();
    const projToggle=flagship.locator('.mobile-disclose');
    const originalHeight=await flagship.evaluate(el=>el.getBoundingClientRect().height);
    await projToggle.click();
    const expandedHeight=await flagship.evaluate(el=>el.getBoundingClientRect().height);
    check('iphone-project-disclosure',expandedHeight>originalHeight&&await flagship.locator('.featured-revenue-stats').isVisible()&&await flagship.locator('a[href="claude-skills-decision-intelligence.html"]').isVisible(),{originalHeight,expandedHeight});
    await projToggle.click();
    const more=page.locator('#projects details.mobile-group');
    await more.locator('summary').click();
    const allProjectsVisible=await more.locator('.mobile-overview-card').count()===6&&await more.locator('a[href="eazydiner-product-teardown.html"]').isVisible();
    check('iphone-more-projects',allProjectsVisible);
    await more.locator('summary').click();
    const about=page.locator('#about .mobile-about-group');
    const skills=about.nth(0),education=about.nth(1),interests=about.nth(2);
    await skills.locator('summary').click();
    const skillHeight=await skills.boundingBox();
    check('iphone-about-skills',await skills.locator('.skill-card:visible').count()===10&&await about.locator('summary').count()===3&&skillHeight.height<=370,{height:skillHeight.height});
    await education.locator('summary').click();
    const eduHeight=await education.boundingBox();
    check('iphone-about-education',await education.locator('.cred-item:visible').count()===3&&!(await skills.getAttribute('open')!==null)&&eduHeight.height<=300,{height:eduHeight.height});
    await interests.locator('summary').click();
    check('iphone-about-interests',await interests.locator('.interest-item:visible').count()===4&&await interests.locator('.quote-card').isVisible()&&await education.getAttribute('open')===null);
    await interests.locator('summary').click();
    check('iphone-about-all-collapsed',await page.locator('#about details[open]').count()===0);
    await page.setViewportSize({width:1440,height:900});
    await page.waitForTimeout(300);
    const restored=await page.evaluate(()=>({order:[...document.querySelectorAll('main>section[id]')].map(el=>el.id).join(','),wrappers:document.querySelectorAll('.mobile-overview-card,.mobile-group').length,originalLinks:document.querySelectorAll('.flagship-list .project-footer .featured-revenue-primary').length,visibleStats:!!document.querySelector('.flagship-list .featured-revenue-stats').getBoundingClientRect().height}));
    check('mobile-to-desktop-restoration',restored.order==='about,experience,projects,connect'&&restored.wrappers===0&&restored.originalLinks===3&&restored.visibleStats,restored);
    await page.setViewportSize({width,height:heights[width]});
    await page.waitForTimeout(300);
    check('desktop-to-mobile-restoration',await page.locator('.mobile-overview-card').count()===13&&await page.locator('details.mobile-group:not([open])').count()===4);
  }
  if(width===375){
    const burger=page.locator('#burger');
    await burger.click();
    const menu=page.locator('#mobileMenu');
    const open=await burger.getAttribute('aria-expanded');
    const first=await menu.locator('a').first().getAttribute('href');
    await menu.locator('a[href="#projects"]').click();
    const closed=await burger.getAttribute('aria-expanded');
    check('mobile-menu-project-navigation',open==='true'&&first==='#experience'&&closed==='false'&&new URL(page.url()).hash==='#projects',{open,first,closed,url:page.url()});
  }
}
if(!['home','walkthrough'].includes(name)&&width===375){
  const m=await page.evaluate(()=>({heroPadding:parseFloat(getComputedStyle(document.querySelector('.hero')).paddingTop),sectionPadding:parseFloat(getComputedStyle(document.querySelector('main section')).paddingTop),leadFont:parseFloat(getComputedStyle(document.querySelector('.lead')).fontSize),buttons:[...document.querySelectorAll('.hero .btn')].map(el=>Math.round(el.getBoundingClientRect().height)),pageHeight:document.documentElement.scrollHeight}));
  check(name+'-compact-mobile',m.heroPadding<=30&&m.sectionPadding<=36&&m.leadFont>=14&&m.buttons.every(h=>h>=44),m);
}
if(name==='home'&&width===1440){
const desktopOrder=await page.locator('main>section[id]').evaluateAll(els=>els.map(el=>el.id));check('desktop-original-section-order',desktopOrder.join(',')==='about,experience,projects,connect',{desktopOrder});
const layout=await page.evaluate(()=>({featured:[...document.querySelectorAll('.flagship-list article h3')].map(x=>x.textContent),compact:document.querySelectorAll('.compact-grid article').length,experience:document.querySelectorAll('#experience .experience-card').length,phone:document.querySelectorAll('a[href^="tel:"]').length,resume:document.querySelectorAll('a[href="assets/mihir-sadhwani-resume.pdf"]').length,headline:document.querySelector('.hero-headline')?.textContent}));check('homepage-pm-hierarchy',layout.featured.length===3&&layout.featured[0].includes('Claude')&&layout.featured[1].includes('MF Facts')&&layout.featured[2].includes('Revenue')&&layout.compact===4,{layout});check('homepage-experience',layout.experience===4,{count:layout.experience});check('homepage-public-contact',layout.phone===0&&layout.resume===4,{phone:layout.phone,resume:layout.resume});check('homepage-pm-headline',layout.headline.includes('evidence-driven product decisions'),{headline:layout.headline});const resume=await page.request.get(BASE+'/assets/mihir-sadhwani-resume.pdf',{timeout:15000});const resumeBytes=await resume.body();check('public-resume-pdf',resume.ok()&&resumeBytes.subarray(0,5).toString()==='%PDF-'&&resumeBytes.length===371523,{http:resume.status(),bytes:resumeBytes.length});for(const [key,path] of pages.filter(x=>x[0]!=='home')){const count=await page.locator('a[href="'+path.slice(1)+'"]').count();check('homepage-link-'+key,count>0,{count});}for(const title of ['EazyDiner','n8n']){const count=await page.locator('h3').filter({hasText:title}).count();check('homepage-project-'+title,count===1,{count});}}
if(!['home','walkthrough'].includes(name)&&width===1440){const back=await page.locator('a[href="index.html#projects"]').count();check(name+'-back-link',back>0,{count:back});const missing=await page.evaluate(()=>[...document.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href')).filter(h=>h.length>1&&!document.getElementById(h.slice(1))));check(name+'-local-anchors',missing.length===0,{missing});}
if(name==='case-study'&&width===1440){const ba=await page.locator('#business-analysis').innerText();check('revenue-ba-deliverables',/As-is \/ to-be process map/i.test(ba)&&/Stakeholder matrix/i.test(ba)&&/Requirements traceability matrix/i.test(ba)&&/not a documented or approved/i.test(ba));const count=await page.locator('a[href="revenue-intelligence-demo.html"]').count();check('case-study-demo-link',count>0,{count});check('case-study-synthetic-disclosure',info.bodyText.toLowerCase().includes('synthetic'));const pdf=await page.request.get(BASE+'/assets/revenue-powerbi-report.pdf',{timeout:15000});const bytes=await pdf.body();check('powerbi-original-pdf',pdf.ok()&&bytes.subarray(0,5).toString()==='%PDF-'&&bytes.length===212617,{http:pdf.status(),contentType:pdf.headers()['content-type'],bytes:bytes.length});}
if(width===1440&&['claude-skills','mf-facts','app-review','category-intelligence','cricbuzz','voice-input','n8n','eazydiner'].includes(name)){const expected={'claude-skills':'decision-learning','mf-facts':'targeted-regression','app-review':'latest-verification','category-intelligence':'governance','cricbuzz':'decision-learning','voice-input':'decision-learning','n8n':'business-impact','eazydiner':'business-impact'}[name];check(name+'-updated-content',await page.locator('#'+expected).count()===1,{expected});}
if((name==='n8n'||name==='eazydiner')&&width===1440){const asset='assets/'+name+'-product-teardown-revised.pdf';const pdf=await page.request.get(BASE+'/'+asset,{timeout:15000});const bytes=await pdf.body();const expected=name==='n8n'?232885:230966;const links=await page.locator('a[href="'+asset+'"]').count();check(name+'-revised-pdf',pdf.ok()&&bytes.subarray(0,5).toString()==='%PDF-'&&bytes.length===expected&&links>0,{http:pdf.status(),bytes:bytes.length,links});}
if(name==='walkthrough'&&width===375){const tabs=page.locator('[data-tab]');const count=await tabs.count();check('walkthrough-five-tabs',count===5,{count});for(let i=0;i<Math.min(count,5);i++){await tabs.nth(i).click();const selected=await tabs.nth(i).getAttribute('aria-selected');const visible=await page.locator('[data-view].active').count();const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2||[...document.querySelectorAll('[data-view].active,.active .panel,.active .kpi')].some(el=>{const r=el.getBoundingClientRect();return r.right>innerWidth+1||r.left< -1}));check('walkthrough-tab-'+(i+1),selected==='true'&&visible===1&&!overflow,{selected,visible,overflow});}}
}catch(e){check(name+'@'+width,false,{error:String(e).slice(0,400)});}await context.close();}}
const ctx=await browser.newContext({viewport:{width:1366,height:768}});const p=await ctx.newPage();
try{const res=await p.goto(REPORT,{waitUntil:'domcontentloaded',timeout:25000});await p.waitForTimeout(2500);const body=await p.locator('body').innerText({timeout:5000}).catch(()=>'');report.anonymousPowerBI={httpStatus:res?.status(),url:p.url(),title:await p.title(),loginOrPermissionText:/sign in|log in|microsoft account|need permission|request access/i.test(body),note:'Anonymous probe only; eligibility controlled by Microsoft tenant'};
console.log('POWERBI ANONYMOUS PROBE '+JSON.stringify(report.anonymousPowerBI));await p.screenshot({path:'qa-output/powerbi-anonymous.png'}).catch(()=>{});}catch(e){report.anonymousPowerBI={error:String(e).slice(0,350),note:'Anonymous access not verified'};}await ctx.close();
}finally{await browser.close();report.summary={passed:report.results.filter(x=>x.status==='PASS').length,failed:fails};await writeFile('qa-output/results.json',JSON.stringify(report,null,2));}
if(fails)process.exitCode=1;
