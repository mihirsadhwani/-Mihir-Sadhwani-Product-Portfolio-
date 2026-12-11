import {webkit,devices,request} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const out='mobile-readiness';
await mkdir(out,{recursive:true});
const rows=[];
const record=(name,result)=>{rows.push({name,...result});console.log('MOBILE_RECHECK '+JSON.stringify({name,...result}));};
const browser=await webkit.launch({headless:true});
const inspect=page=>page.evaluate(()=>{
 const w=innerWidth,h=innerHeight;
 const visible=e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return r.width>0&&r.height>0&&r.right>0&&r.left<w&&r.bottom>0&&r.top<h&&s.display!=='none'&&s.visibility!=='hidden'&&s.opacity!=='0'};
 const buttons=[...document.querySelectorAll('button,a[role=button]')].filter(visible).map(e=>{const r=e.getBoundingClientRect();return {label:(e.getAttribute('aria-label')||e.textContent||'').trim().slice(0,80),left:Math.round(r.left),right:Math.round(r.right),top:Math.round(r.top),bottom:Math.round(r.bottom)}}).slice(0,40);
 return {title:document.title,viewport:w,scrollWidth:document.documentElement.scrollWidth,text:(document.body?.innerText||'').slice(0,900),buttons};
});
const target=[['claude','https://repetition-intelligence.vercel.app/'],['mf','https://rag-chatbot-flame.vercel.app/'],['pulse','https://app-review-weekly-pulse.vercel.app/']];
await Promise.all(target.map(async([name,url])=>{
 const ctx=await browser.newContext({...devices['iPhone 13'],deviceScaleFactor:1});const page=await ctx.newPage();
 const errors=[],failed=[],httpErrors=[];
 page.on('pageerror',e=>errors.push(String(e).slice(0,220)));
 page.on('requestfailed',r=>failed.push({url:r.url().slice(0,180),error:r.failure()?.errorText}));
 page.on('response',r=>{if(r.status()>=400)httpErrors.push({url:r.url().slice(0,180),http:r.status()});});
 try{
 const start=Date.now();
 const res=await page.goto(url,{waitUntil:'domcontentloaded',timeout:40000});
 const ready=await page.waitForFunction(()=>document.body.innerText.trim().length>150,{},{timeout:25000}).then(()=>true).catch(()=>false);
 const readyMs=Date.now()-start;
 const state=await inspect(page);
 await page.screenshot({path:out+'/'+name+'-ready.png',animations:'disabled',timeout:15000});
 if(name==='claude'){
   for(let i=0;i<6;i++){const modal=page.getByRole('button',{name:/^(next|skip|got it|close|start demo|finish|done)$/i}).filter({visible:true}).first();if(!await modal.count())break;await modal.click({timeout:3000}).catch(()=>{});await page.waitForTimeout(150);}
   await page.screenshot({path:out+'/claude-after-intro.png',animations:'disabled'});
   const after=await inspect(page);
   const scenarios=[];
   for(const n of ['Pricing Analysis','Sales Report','Invoice Extraction']){
     const l=page.getByRole('button',{name:new RegExp(n,'i')}).first();
     let rect=null;if(await l.count())rect=await l.boundingBox();
     scenarios.push({name:n,rect,fullyInViewport:!!rect&&rect.x>=-1&&rect.x+rect.width<=391});
   }
   record(name,{http:res?.status(),ready,readyMs,state:after,scenarios,errors,failed:httpErrors});
 }else if(name==='mf'){
   record(name,{http:res?.status(),ready,readyMs,state,errors,failed:httpErrors});
 }else{
   const app=await page.locator('#app').innerText().catch(()=>'');
   record(name,{http:res?.status(),ready,readyMs,appText:app.slice(0,600),state,errors,failed,httpErrors});
 }
 }catch(e){record(name,{error:String(e),errors,failed,httpErrors});}finally{await ctx.close();}
}));
await browser.close();
const api=await request.newContext({timeout:15000});
const refs=['https://raw.githubusercontent.com/mihirsadhwani/-Weekly-Product-Discovery-Dashboard-/main/phase4_frontend/public/data/fresh_finds.json','https://raw.githubusercontent.com/mihirsadhwani/App-Review-Weekly-Pulse-/main/phase5_weekly_pulse/services/pulse_generator.py','https://raw.githubusercontent.com/mihirsadhwani/RAG-Chatbot/main/docs/EVAL_METHODOLOGY.md','https://raw.githubusercontent.com/mihirsadhwani/RAG-Chatbot/main/docs/SIMULATED_TESTING.md','https://raw.githubusercontent.com/mihirsadhwani/RAG-Chatbot/main/eval/REDTEAM_RESULTS.md'];
await Promise.all(refs.map(async url=>{try{const r=await api.get(url);record('github-raw-retry',{url,http:r.status(),bytes:(await r.body()).length});}catch(e){record('github-raw-retry',{url,error:String(e)});}}));
await api.dispose();await writeFile(out+'/report.json',JSON.stringify(rows,null,2));