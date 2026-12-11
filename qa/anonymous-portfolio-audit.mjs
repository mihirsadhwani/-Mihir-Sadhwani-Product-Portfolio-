import {webkit,request,devices} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const base='https://mihirsadhwani.com/';
const pages=['','revenue-funnel-intelligence.html','revenue-intelligence-demo.html','claude-skills-decision-intelligence.html','mutual-fund-ai-reliability.html','chatgpt-voice-input-india.html','app-review-weekly-pulse.html','cricbuzz-engagement-retention.html','ecommerce-category-intelligence.html','n8n-product-teardown.html','eazydiner-product-teardown.html'];
const apps=['https://repetition-intelligence.vercel.app/','https://rag-chatbot-flame.vercel.app/','https://app-review-weekly-pulse.vercel.app/','https://weekly-product-discovery-dashboard.vercel.app/'];
const rows=[]; const linkMap=new Map();
const record=(type,status,data)=>{const row={type,status,...data};rows.push(row);console.log('AUDIT '+JSON.stringify(row));};
await mkdir('anonymous-audit',{recursive:true});
const browser=await webkit.launch({headless:true});
const context=await browser.newContext({...devices['iPhone 13'],deviceScaleFactor:1});
const api=await request.newContext({timeout:18000,userAgent:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15'});
const mobile=async(url,slug,collect)=>{
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(String(e).slice(0,180)));
 try{
  const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForTimeout(900);
  await page.evaluate(async()=>{for(const im of document.images)im.loading='eager';await Promise.race([Promise.allSettled([...document.images].map(im=>im.decode())),new Promise(r=>setTimeout(r,3500))]);await document.fonts.ready;}).catch(()=>{});
  const inspect=()=>page.evaluate(()=>{
    const vw=innerWidth,vis=e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'};
    const outside=[...document.querySelectorAll('main,section,article,.card,.panel,.kpi,.hero,.container,figure,img,header,nav')].filter(e=>vis(e)&&!e.closest('.table-scroll,.car-track,[aria-hidden=true],svg,.portrait-stage')).map(e=>{let r=e.getBoundingClientRect();return {tag:e.tagName,cls:String(e.className).slice(0,85),left:Math.round(r.left),right:Math.round(r.right)}}).filter(x=>x.left< -3||x.right>vw+3);
    return {title:document.title,viewport:vw,scrollWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,outside:outside.slice(0,15),broken:[...document.images].filter(i=>vis(i)&&i.complete&&!i.naturalWidth).map(i=>i.src).slice(0,5),text:document.body.innerText.slice(0,320),links:[...document.querySelectorAll('a[href]')].map(a=>({href:a.href,label:a.textContent.trim().replace(/\s+/g,' ').slice(0,100)}))};
  });
  let layout=await inspect();
  if(collect)for(const l of layout.links){if(!/^https?:/.test(l.href))continue;const parsed=new URL(l.href);if(parsed.origin===new URL(base).origin&&parsed.hash){parsed.hash='';}const key=parsed.href;if(!linkMap.has(key))linkMap.set(key,{url:key,labels:[],sources:[]});const v=linkMap.get(key);if(l.label&&!v.labels.includes(l.label))v.labels.push(l.label);if(!v.sources.includes(slug))v.sources.push(slug);}
  const png=await page.screenshot({path:'anonymous-audit/'+slug+'.png',fullPage:true,animations:'disabled',timeout:15000});
  const shotWidth=png.readUInt32BE(16);
  const {links,...info}=layout;
  const ok=response?.ok()&&info.viewport===390&&info.scrollWidth<=393&&shotWidth<=393&&!info.outside.length&&!info.broken.length&&!errors.length;
  record(collect?'portfolio-mobile':'prototype-mobile',ok?'PASS':'REVIEW',{url,slug,http:response?.status(),shotWidth,errors,...info});
  if(slug==='home'){
    for(const sel of ['#experience .mobile-disclose','#projects .mobile-disclose','#projects details.mobile-group summary','#about details.mobile-group summary']){
      const el=page.locator(sel).first();try{await el.click({timeout:4000});const expansion=await inspect();record('mobile-disclosure',expansion.scrollWidth<=393&&!expansion.outside.length?'PASS':'REVIEW',{selector:sel,scrollWidth:expansion.scrollWidth,outside:expansion.outside});await el.click({timeout:4000});}catch(e){record('mobile-disclosure','REVIEW',{selector:sel,error:String(e).slice(0,200)});}
    }
  }
 }catch(e){record(collect?'portfolio-mobile':'prototype-mobile','REVIEW',{url,slug,error:String(e).slice(0,350)});}finally{await page.close();}
};
for(const path of pages)await mobile(new URL(path,base).href,path.replace('.html','')||'home',true);
for(const [i,url] of apps.entries())await mobile(url,'prototype-'+(i+1),false);
const inspectLink=async entry=>{
 const url=entry.url;const u=new URL(url);const common={url,labels:entry.labels,sources:entry.sources};
 try{
   if(u.hostname==='drive.google.com'&&u.pathname.startsWith('/file/d/')){
     const id=u.pathname.split('/')[3];const res=await api.get(url);const h=await res.text();const title=h.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'';
     let direct=null;
     try{const dl=await api.get('https://drive.google.com/uc?export=download&id='+encodeURIComponent(id));const b=await dl.body();direct={http:dl.status(),mime:dl.headers()['content-type'],pdf:b.subarray(0,5).toString()==='%PDF-',bytes:b.length,final:dl.url()};}catch(e){direct={error:String(e).slice(0,200)};}
     record('drive-document',direct?.pdf&&res.ok()?'PUBLIC_PDF':/accounts\.google\.com|sign in|request access|you need access/i.test(res.url()+' '+title)||[401,403,404].includes(res.status())?'RESTRICTED_OR_MISSING':'UNVERIFIED',{...common,http:res.status(),title,final:res.url(),direct});
   }else if(u.hostname.includes('notion.')||u.hostname==='app.powerbi.com'||u.hostname==='www.linkedin.com'){
     const pg=await browser.newPage();
     try{const res=await pg.goto(url,{waitUntil:'domcontentloaded',timeout:20000});await pg.waitForTimeout(2000);const title=await pg.title();const body=(await pg.locator('body').innerText({timeout:6000}).catch(()=>'' )).slice(0,350);
       const restricted=/sign in|log in|login|request access|you do not have access|page not found|not authorized|private page/i.test(title+' '+pg.url()+' '+body);
       record('access-sensitive-link',restricted?'RESTRICTED':res?.ok()&&body.length>50?'REACHABLE_REVIEW':'UNVERIFIED',{...common,http:res?.status(),title,final:pg.url(),body});
     }catch(e){record('access-sensitive-link','UNVERIFIED',{...common,error:String(e).slice(0,200)});}finally{await pg.close();}
   }else{
     const res=await api.get(url);const ct=res.headers()['content-type']||'';const pdf=u.pathname.endsWith('.pdf');const b=pdf?await res.body():null;
     record(pdf?'hosted-pdf':'link',res.ok()&&(!pdf||b.subarray(0,5).toString()==='%PDF-')?'PASS':'REVIEW',{...common,http:res.status(),final:res.url(),mime:ct,...(b?{bytes:b.length}:{}),...(pdf?{validPDF:b.subarray(0,5).toString()==='%PDF-'}:{})});
   }
 }catch(e){record('link','UNVERIFIED',{...common,error:String(e).slice(0,300)});}
};
const entries=[...linkMap.values()].sort((a,b)=>a.url.localeCompare(b.url));
for(let i=0;i<entries.length;i+=5)await Promise.all(entries.slice(i,i+5).map(inspectLink));
await api.dispose();await browser.close();
const summary=Object.fromEntries([...new Set(rows.map(x=>x.status))].map(s=>[s,rows.filter(x=>x.status===s).length]));console.log('AUDIT_SUMMARY '+JSON.stringify({uniqueLinks:entries.length,summary}));
await writeFile('anonymous-audit/report.json',JSON.stringify({base,uniqueLinks:entries.length,summary,rows},null,2));