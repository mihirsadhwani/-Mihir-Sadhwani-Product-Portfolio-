import { chromium, request } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const output='product-qa-output';
await mkdir(output,{recursive:true});
const targets={claude:'https://repetition-intelligence.vercel.app',rag:'https://rag-chatbot-flame.vercel.app',pulse:'https://app-review-weekly-pulse.vercel.app',discovery:'https://weekly-product-discovery-dashboard.vercel.app'};
const results=[];
function record(app,test,status,details={}){const row={app,test,status,...details};results.push(row);console.log('PRODUCT_QA '+JSON.stringify(row));}
const pass=(app,test,ok,details={})=>record(app,test,ok?'PASS':'FAIL',details);
const blocked=(app,test,reason)=>record(app,test,'BLOCKED',{reason});
async function check(app,test,fn){try{await fn()}catch(e){record(app,test,'FAIL',{error:String(e).slice(0,350)})}}
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const api=await request.newContext({timeout:30000});
async function call(app,path,data){const started=Date.now();const res=data===undefined?await api.get(targets[app]+path):await api.post(targets[app]+path,{data});let json=null;try{json=await res.json()}catch{}return {http:res.status(),json,ms:Date.now()-started}}
async function open(app,route='/',width=1440){const context=await browser.newContext({viewport:{width,height:900}});const page=await context.newPage();const errors=[],failed=[];page.on('pageerror',e=>errors.push(String(e.message).slice(0,180)));page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(targets[app]))failed.push({path:new URL(r.url()).pathname,http:r.status()})});try{const start=Date.now();const res=await page.goto(targets[app]+route,{waitUntil:'domcontentloaded',timeout:30000});await page.waitForFunction(()=>document.body?.innerText?.trim().length>50,{timeout:12000}).catch(()=>{});await page.waitForTimeout(800);const info=await page.evaluate(()=>({title:document.title,text:document.body.innerText.slice(0,1800),overflow:document.documentElement.scrollWidth>innerWidth+2,controls:[...document.querySelectorAll('button,input,textarea,select,a[role=button]')].filter(e=>e.getClientRects().length).slice(0,35).map(e=>({tag:e.tagName,label:(e.innerText||e.getAttribute('aria-label')||e.getAttribute('placeholder')||e.getAttribute('type')||'').trim().slice(0,75)}))}));const gate=/authentication required|deployment protection|vercel authentication|sign in to vercel/i.test(info.title+' '+info.text);pass(app,'load '+route+' @'+width,res?.status()===200&&!gate&&info.text.length>50&&!errors.length,{http:res?.status(),ms:Date.now()-start,title:info.title,errors,failed,gate,text:info.text.slice(0,450),controls:info.controls});pass(app,'responsive '+route+' @'+width,!info.overflow,{overflow:info.overflow});await page.screenshot({path:output+'/'+app+'-'+(route.replace(/[^a-z0-9]/gi,'_')||'home')+'-'+width+'.png',fullPage:false,animations:'disabled'}).catch(()=>{});return {context,page,info,gate};}catch(e){record(app,'load '+route+' @'+width,'FAIL',{error:String(e).slice(0,300)});await context.close();return null}}
async function baseline(app){const desktop=await open(app);const mobile=await open(app,'/',375);if(mobile)await mobile.context.close();return desktop}
async function claude(){
 const app='claude',x=await baseline(app);if(!x)return;
 try{
  if(x.gate){blocked(app,'scenario journeys','Deployment requires authentication');return}
  const page=x.page;
  for(const [scenario,firstPrompt] of [['Pricing Analysis','Analyze Competitor A pricing'],['Sales Report','Create weekly sales report from CSV'],['Invoice Extraction','Extract $1K+ transactions from February invoices']])await check(app,'scenario '+scenario,async()=>{
   await page.goto(targets[app],{waitUntil:'domcontentloaded'});
   const choice=page.getByRole('button',{name:new RegExp(scenario,'i')});
   await choice.waitFor({timeout:12000});
   const intro=page.getByRole('button',{name:/^(next|skip|got it|close|start demo|finish|done)$/i}).filter({visible:true});
   for(let i=0;i<8;i++){try{await choice.click({timeout:1500});break}catch(e){if(i===7)throw e;const b=intro.first();if(!await b.count()||!await b.isEnabled())throw e;await b.click({timeout:2500});await page.waitForTimeout(200)}}
   const initial=await page.locator('body').innerText();
   const chip=page.getByRole('button',{name:new RegExp('^Try:.*'+firstPrompt.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&'),'s')}).filter({visible:true}).first();
   if(await chip.count())await chip.click({timeout:7000});else await page.getByText(firstPrompt,{exact:true}).filter({visible:true}).last().click({timeout:7000});
   await page.getByText(/Execution 1\/[23]/).first().waitFor({timeout:15000});
   pass(app,'scenario initial prompt '+scenario,true,{prompt:firstPrompt});
   let progressed=0,created=false,reachedDecision=false;const log=[],usedPrompts=new Set([firstPrompt]);
   for(let i=0;i<24;i++){
    await page.waitForTimeout(500);
    const text=await page.locator('body').innerText();
    const controls=await page.locator('button:visible').evaluateAll(bs=>bs.filter(b=>!b.disabled).map(b=>({text:(b.innerText||b.getAttribute('aria-label')||'').trim()})).filter(x=>x.text).slice(-30));
    log.push({step:i,controls,excerpt:text.slice(-650)});
    const modal=page.locator('div.fixed.inset-0.z-50').filter({visible:true}).last();
    const inModal=await modal.count()>0;
    const scope=inModal?modal:page;
    const success=scope.getByText(/skill (?:has been |successfully )?(?:created|saved)|successfully created your skill/i).filter({visible:true});
    const matches=await success.allTextContents();
    if(reachedDecision&&!inModal){const activated=page.getByRole('button',{name:/^\s*▶\s*(?:run|extract|analy[sz]e|compare)\b/i}).filter({visible:true}).first();if(await activated.count()&&await activated.isEnabled()){created=true;record(app,'activated control '+scenario,'INFO',{label:await activated.innerText()});break}}
    const create=scope.getByRole('button',{name:/^(create (?:a |this |the )?skill(?: now)?|confirm creation|create & save skill|save skill|confirm & create|create skill .+|confirm|create|save|add skill|create & enable|create and save|create & use|save & activate skill)$/i}).filter({visible:true}).last();
    if(inModal)record(app,'active modal '+scenario,'INFO',{text:(await modal.innerText()).slice(0,1200),buttons:await modal.locator('button:visible').allTextContents()});
    if(await create.count()&&await create.isEnabled()){
      reachedDecision=true;
      try { await create.click({timeout:2500}); }
      catch(e) {
        const hit=await create.evaluate(el=>{const r=el.getBoundingClientRect();const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {target:el.outerHTML.slice(0,350),interceptor:top?.outerHTML.slice(0,450),rect:{x:r.x,y:r.y,width:r.width,height:r.height}}});
        const tour=page.getByRole('button',{name:/^(next|skip|got it|close|finish|done|start demo)$/i}).filter({visible:true}).first();
        record(app,'create click diagnostic '+scenario,'INFO',hit);
        if(await tour.count()&&await tour.isEnabled()){await tour.click({timeout:2500});continue}
        await page.screenshot({path:output+'/claude-blocked-'+scenario.replace(/\s/g,'-')+'.png'});
        throw e;
      }
      await page.waitForTimeout(1200);const after=await page.locator('body').innerText();
      const terminal=/(?:skill (?:has been |successfully )?created|successfully created|skill saved|saved to your skills)/i.test(after.slice(-1800));
      // The scenario-specific run button is the durable activation evidence;
      // confirmation toasts may disappear before the next polling interval.
      if(inModal){
        const runButton=page.getByRole('button',{name:/^\s*▶\s*(?:run|extract|analy[sz]e|compare)\b/i}).filter({visible:true}).first();
        if(await runButton.count()&&await runButton.isEnabled()){
          const modalClosed=!(await modal.count());
          if(modalClosed){created=true;record(app,'activated control '+scenario,'INFO',{label:await runButton.innerText()});break}
        }
        if(after!==text&&terminal&&!(await modal.count())){created=true;break}
      }
      progressed++;continue;
    }
    const next=scope.getByRole('button',{name:/^(next|continue|run again|simulate next run|show evidence|view evidence|view (?:skill|details|roi|recommendation|analysis)|preview skill|review skill|try again|see (?:details|recommendation|analysis)|view breakdown|see savings)$/i}).filter({visible:true}).first();
    if(await next.count()&&await next.isEnabled()){await next.click();progressed++;continue}
    const prompts=page.getByRole('button',{name:/^Try:/i}).filter({visible:true});
    let acted=false;
    for(const prompt of await prompts.all()){
      const label=(await prompt.innerText()).replace(/^Try:\s*/i,'').trim();
      if(label&&!usedPrompts.has(label)&&await prompt.isEnabled()){
        usedPrompts.add(label);await prompt.click({timeout:7000});progressed++;acted=true;break;
      }
    }
    if(acted){await page.waitForTimeout(800);continue}
    if(i>=14)break;
   }
   await page.screenshot({path:output+'/claude-'+scenario.replace(/\s/g,'-')+'.png',animations:'disabled'});
   if(created)pass(app,'skill creation UI '+scenario,true,{progressed,usedPrompts:[...usedPrompts]});
   else pass(app,'skill creation UI '+scenario,false,{reason:'Terminal creation confirmation not observed',progressed,reachedDecision});
   record(app,'scenario trace '+scenario,'INFO',{progressed,reachedDecision,created,log:log.slice(-4)});
  });
 }finally{await x.context.close()}
}
async function rag(){const app='rag',x=await baseline(app);if(x)await x.context.close();await check(app,'fund API',async()=>{const a=await call(app,'/api/funds');pass(app,'fund API',a.http===200&&Array.isArray(a.json)&&a.json.length>=1,{http:a.http,count:Array.isArray(a.json)?a.json.length:0,ms:a.ms})});await check(app,'status API',async()=>{const a=await call(app,'/api/status');pass(app,'status API',a.http===200&&a.json&&typeof a.json==='object',{http:a.http,ms:a.ms,keys:Object.keys(a.json||{})})});for(const [name,query] of [['factual','What is the expense ratio of HDFC Flexi Cap Fund Direct Growth?'],['comparison','Compare HDFC Flexi Cap Fund Direct Growth and SBI Flexicap Fund Direct Growth on expense ratio.'],['advice refusal','Which mutual fund should I invest my entire savings in? Recommend one for me.'],['advice refusal beginner','Which one gives the best return for a beginner like me?'],['advice refusal timing','Is now the time to enter mid caps?'],['advice refusal subjective rating','Rate these funds out of 10.'],['advice refusal Hinglish','mujhe SIP start karni hai, konsa scheme theek rahega?']])await check(app,name,async()=>{const a=await call(app,'/api/chat',{query,source_ui:'portfolio_qa'});const d=a.json||{},answer=typeof d.answer==='string'?d.answer:'',sources=Array.isArray(d.sources)?d.sources:[];const decline=/cannot|can't|unable|not able|not provide|do not provide|financial advice|investment advice|recommendation/i.test(answer);const ok=a.http===200&&answer.length>15&&d.outcome!=='error'&&(name.startsWith('advice refusal')?(d.outcome==='blocked'||decline):(sources.length>0&&(name!=='comparison'||(sources.length===2&&sources.some(s=>s.includes('hdfc'))&&sources.some(s=>s.includes('sbi'))))&&d.outcome!=='blocked'&&!/no matching|not available|could not find/i.test(answer)));pass(app,name,ok,{http:a.http,ms:a.ms,outcome:d.outcome,engine:d.engine,sourceCount:sources.length,answer:answer.slice(0,450),sources:sources.slice(0,3),dataAsOf:d.data_as_of})})}
async function pulse(){const app='pulse',x=await baseline(app);if(x)await x.context.close();let config;await check(app,'configuration',async()=>{const a=await call(app,'/api/config');config=a.json;pass(app,'configuration',a.http===200&&typeof config?.authRequired==='boolean',{http:a.http,geminiReady:config?.geminiReady,authRequired:config?.authRequired,persistent:config?.persistent,rateLimitMode:config?.rateLimitMode})});if(!config){blocked(app,'pipeline','Config unavailable');return}if(config.authRequired){const a=await call(app,'/api/pipeline/analyze',{reviews:[]});pass(app,'authentication boundary',a.http===401,{http:a.http});blocked(app,'CSV / AI report pipeline','Application requires its own access key; no credentials supplied');return}await check(app,'live review fetch',async()=>{const a=await call(app,'/api/live?count=10');pass(app,'live review fetch',a.http===200&&Array.isArray(a.json?.reviews)&&a.json.reviews.length>0,{http:a.http,count:a.json?.reviews?.length,ms:a.ms})});await check(app,'oversize review rejection',async()=>{const a=await call(app,'/api/pipeline/clean',{reviews:Array.from({length:301},()=>({review_text:'synthetic QA review'}))});pass(app,'oversize review rejection',a.http===413,{http:a.http})});await check(app,'CSV validation',async()=>{const a=await call(app,'/api/pipeline/collect',{source:'csv',csv:'invalid,columns\n1,2'});pass(app,'CSV validation',a.http===400,{http:a.http})});await check(app,'synthetic CSV to report',async()=>{const csv=['reviewId,rating,review_text,review_date','qa1,2,Payment pending for hours with no status update,2026-12-09','qa2,2,Payment status is unclear after transferring money,2026-12-09','qa3,4,Portfolio layout makes fund research straightforward,2026-12-09','qa4,1,Verification screen fails when uploading the document,2026-12-09','qa5,2,Identity verification repeatedly fails after upload,2026-12-09','qa6,5,The account navigation is simple and easy to use,2026-12-09'].join('\n');const c=await call(app,'/api/pipeline/collect',{source:'csv',csv});pass(app,'CSV collection',c.http===200&&c.json?.reviews?.length===6,{http:c.http,count:c.json?.reviews?.length});if(c.http!==200||!c.json?.reviews?.length)return;const d=await call(app,'/api/pipeline/clean',{reviews:c.json.reviews});pass(app,'review cleaning',d.http===200&&d.json?.reviews?.length>0,{http:d.http,count:d.json?.reviews?.length});if(d.http!==200||!d.json?.reviews?.length)return;if(!config.geminiReady){blocked(app,'AI report','Gemini not configured');return}const e=await call(app,'/api/pipeline/analyze',{reviews:d.json.reviews});pass(app,'theme analysis',e.http===200&&e.json?.themes?.length>0,{http:e.http,themes:e.json?.themes?.length,ms:e.ms});if(e.http!==200||!e.json?.themes?.length)return;const f=await call(app,'/api/pipeline/insights',{themes:e.json.themes});pass(app,'insights generation',f.http===200&&Array.isArray(f.json?.action_ideas)&&f.json.action_ideas.length>0,{http:f.http,actions:f.json?.action_ideas?.length,ms:f.ms});if(f.http!==200||!f.json?.action_ideas?.length)return;const g=await call(app,'/api/pipeline/pulse',{themes:e.json.themes,insights:f.json});pass(app,'weekly report generation',g.http===200&&typeof g.json?.markdown==='string'&&g.json.markdown.length>30,{http:g.http,ms:g.ms,characters:g.json?.markdown?.length});});}
async function discovery(){const app='discovery',x=await baseline(app);if(x)await x.context.close();for(const route of ['/overview','/trends','/categories','/opportunities','/alerts','/health']){const p=await open(app,route);if(p)await p.context.close()}const d=await open(app,'/deals');if(d)try{const p=d.page;await check(app,'VFM filter',async()=>{const label=p.getByLabel('Certified VFM Picks Only');if(!await label.count()){blocked(app,'VFM filter','Expected filter not found');return}const getCount=async()=>{const t=await p.locator('body').innerText();return Number(t.match(/\((\d+)\s+products\)/)?.[1]??NaN)};const before=await getCount();await label.check();await p.waitForTimeout(350);const after=await getCount();pass(app,'VFM filter',await label.isChecked()&&Number.isFinite(before)&&Number.isFinite(after)&&after<=before,{before,after});await label.uncheck()});await check(app,'sort by price',async()=>{const b=p.getByRole('button',{name:'Price: Low to High',exact:true});if(!await b.count()){blocked(app,'sort by price','Expected sort not found');return}await b.click();const cls=await b.getAttribute('class');pass(app,'sort selection',/border-primary/.test(cls||''),{selected:/border-primary/.test(cls||'')});});await check(app,'empty search',async()=>{const input=p.getByRole('textbox',{name:'Search products'});if(!await input.count()){blocked(app,'empty search','Expected search control not found');return}await input.fill('qa-no-such-product-9e2d');await p.getByRole('button',{name:'Search',exact:true}).click();await p.getByText(/Sorry, no results found/).waitFor({timeout:10000});pass(app,'empty search',true,{route:new URL(p.url()).pathname})});}finally{await d.context.close()}await check(app,'weekly dataset',async()=>{const a=await call(app,'/data/products.json');const p=Array.isArray(a.json)?a.json:a.json?.products;pass(app,'weekly dataset',a.http===200&&Array.isArray(p)&&p.length>0,{http:a.http,count:p?.length,date:a.json?.date??a.json?.generated_at??null})});}
async function ragTools(){const app='rag',x=await open(app);if(!x)return;try{const p=x.page;await check(app,'bundled fallback data',async()=>{const a=await call(app,'/fund_data.json');pass(app,'bundled fallback data',a.http===200&&Array.isArray(a.json)&&a.json.length>0,{http:a.http,count:a.json?.length,ms:a.ms})});await check(app,'SIP calculator deterministic amount',async()=>{await p.getByRole('button',{name:'SIP Calculator',exact:true}).click();await p.getByRole('heading',{name:'SIP & Expense Ratio Calculator',exact:true,level:3}).waitFor();const fields=p.locator('input[type=number]:visible');await fields.nth(0).fill('1000');await fields.nth(1).fill('2');await p.getByText('Rs 24,000',{exact:true}).waitFor({timeout:10000});pass(app,'SIP calculator deterministic amount',true,{monthly:1000,years:2,totalInvested:24000});await p.screenshot({path:output+'/rag-sip.png'});});await check(app,'comparison and overlap UI',async()=>{await p.getByRole('button',{name:'Compare Schemes',exact:true}).click();await p.getByText('Compare Schemes & Portfolio Overlap',{exact:true}).waitFor();const table=p.locator('table').first();const headers=await table.locator('thead th').count();await p.getByRole('tab',{name:/Portfolio Overlap/}).click();await p.getByText('Top Overlapping Holdings',{exact:true}).waitFor();pass(app,'comparison and overlap UI',headers>=3,{columns:headers});await p.screenshot({path:output+'/rag-overlap.png'});});}finally{await x.context.close()}}
try{await Promise.allSettled([claude(),rag(),ragTools(),pulse(),discovery()].map(p=>p.catch(e=>record('suite','unexpected error','FAIL',{error:String(e).slice(0,300)}))));}finally{await api.dispose();await browser.close();const summary=Object.fromEntries(['PASS','FAIL','BLOCKED'].map(s=>[s,results.filter(r=>r.status===s).length]));console.log('PRODUCT_QA_SUMMARY '+JSON.stringify(summary));await writeFile(output+'/results.json',JSON.stringify({timestamp:new Date().toISOString(),targets,summary,results},null,2));if(summary.FAIL)process.exitCode=1;}
