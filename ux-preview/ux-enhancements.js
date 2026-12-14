/* Shared, progressive UX enhancements for the isolated preview only. */
(function(){
'use strict';
var projects=[
 ['claude-skills-decision-intelligence.html','Claude Skills',['product','ai']],
 ['mutual-fund-ai-reliability.html','MF Facts',['ai','analytics']],
 ['revenue-funnel-intelligence.html','Revenue Intelligence',['analytics']],
 ['chatgpt-voice-input-india.html','ChatGPT Voice',['product','ai']],
 ['app-review-weekly-pulse.html','App Review Weekly Pulse',['ai','analytics']],
 ['cricbuzz-engagement-retention.html','Cricbuzz',['product']],
 ['ecommerce-category-intelligence.html','E-commerce Intelligence',['product','analytics']],
 ['n8n-product-teardown.html','n8n',['product']],
 ['eazydiner-product-teardown.html','EazyDiner',['product']]
];
var home=document.body.classList.contains('editorial-home');
var casePage=document.body.classList.contains('editorial-case');
var root=document.documentElement;
var nav=document.querySelector('body > nav');
var jump=document.querySelector('.vp-jump');
function element(tag,cls,text){var el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;}
function button(cls,text){var b=element('button',cls,text);b.type='button';return b;}
function routeName(a){try{return new URL(a.href,location.href).pathname.split('/').pop();}catch(e){return '';}}
function safeGet(key){try{return JSON.parse(sessionStorage.getItem(key)||'null');}catch(e){return null;}}
function safeSet(key,value){try{sessionStorage.setItem(key,JSON.stringify(value));}catch(e){}}
function measure(){if(nav)root.style.setProperty('--ux-nav-height',nav.getBoundingClientRect().height+'px');if(jump)root.style.setProperty('--ux-jump-height',jump.getBoundingClientRect().height+'px');}
var main=document.querySelector('main');
if(main){if(!main.id)main.id='ux-main';main.tabIndex=-1;var skip=element('a','ux-skip','Skip to content');skip.href='#'+main.id;document.body.prepend(skip);}
if(casePage)root.classList.add('ux-case-page');
if(home)root.classList.add('ux-home-page');
function activateSections(links,ids,offset){
 var targets=ids.map(function(id){return document.getElementById(id);}).filter(Boolean);
 var queued=false;
 function update(){queued=false;if(!targets.length)return;var selected=targets[0],line=offset()+12;
 targets.forEach(function(t){if(t.getBoundingClientRect().top<=line)selected=t;});
 if(window.scrollY>0&&window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-4)selected=targets[targets.length-1];
 links.forEach(function(a){if(a.getAttribute('href')==='#'+selected.id)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});}
 function schedule(){if(!queued){queued=true;requestAnimationFrame(update);}}
 window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);window.addEventListener('hashchange',schedule);schedule();
}
if(home){
 var menu=document.querySelector('.vp-menu');
 if(menu){
 document.addEventListener('click',function(e){if(menu.open&&!menu.contains(e.target))menu.open=false;});
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus();}});
 }
 if(nav){var quick=element('div','ux-quicknav');quick.setAttribute('aria-label','Quick section navigation');[['Work','#projects'],['Experience','#experience'],['About','#about'],['Résumé','../assets/mihir-sadhwani-resume.pdf']].forEach(function(x){var a=element('a','',x[0]);a.href=x[1];if(x[0]==='Résumé'){a.target='_blank';a.rel='noopener noreferrer';}quick.appendChild(a);});nav.appendChild(quick);}
 var section=document.getElementById('projects'), extra=document.querySelector('.vp-more-wrap'), feature=document.querySelector('.vp-featured'), allCards=Array.from(document.querySelectorAll('.vp-featured .vp-project,.vp-more .vp-mini'));
 var extraDetails=null,extraSummary=null,selected='all',filterButtons=[],countEl,subtitle=section&&section.querySelector('.vp-section-head p:last-child'),originalSubtitle=subtitle&&subtitle.textContent;
 if(extra){extraDetails=element('details','ux-more');extraSummary=element('summary','','More projects & teardowns (6)');extra.parentNode.insertBefore(extraDetails,extra);extraDetails.append(extraSummary,extra);}
 function findProject(card){var a=Array.from(card.querySelectorAll('a[href]')).find(function(x){return projects.some(function(p){return p[0]===routeName(x);});});return a?projects.find(function(p){return p[0]===routeName(a);}):null;}
 allCards.forEach(function(card){var p=findProject(card);if(p){card.dataset.uxCategories=p[2].join(' ');card.classList.add('ux-card');card.addEventListener('click',function(e){if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.target.closest('a,button,input,summary,select,textarea')||String(window.getSelection()).trim())return;location.href=p[0];});}});
 function filter(key,forceExpanded){selected=key;var featuredCount=0,extraCount=0;allCards.forEach(function(card){var show=key==='all'||(card.dataset.uxCategories||'').split(' ').includes(key);card.hidden=!show;if(show){if(card.classList.contains('vp-mini'))extraCount++;else featuredCount++;}});
 filterButtons.forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.filter===key));});
 if(feature)feature.hidden=featuredCount===0;
 if(extraDetails){extraDetails.hidden=extraCount===0;extraSummary.textContent='More projects & teardowns ('+extraCount+')';extraDetails.open=typeof forceExpanded==='boolean'?forceExpanded:key!=='all'&&extraCount>0;}
 if(subtitle)subtitle.textContent=key==='all'?originalSubtitle:featuredCount+' featured and '+extraCount+' additional '+(featuredCount+extraCount===1?'project.':'projects.');
 if(countEl)countEl.textContent=(featuredCount+extraCount)+' '+(featuredCount+extraCount===1?'project':'projects');}
 if(section&&feature){var filters=element('div','ux-filterbar'), group=element('div','ux-filterset');group.setAttribute('role','group');group.setAttribute('aria-label','Filter projects');[['All','all'],['Product','product'],['AI','ai'],['Analytics','analytics']].forEach(function(x){var b=button('',x[0]);b.dataset.filter=x[1];b.addEventListener('click',function(){filter(x[1]);});group.appendChild(b);filterButtons.push(b);});countEl=element('span','ux-filter-count','');countEl.setAttribute('role','status');filters.append(group,countEl);feature.parentNode.insertBefore(filters,feature);filter('all');}
 var saved=safeGet('portfolio-ux-preview-v1');
 var fromCase=new URLSearchParams(location.search).get('return')==='1';
 var navigation=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];
 var restore=!!(saved&&(fromCase||(navigation&&navigation.type==='back_forward'))&&Date.now()-saved.time<86400000);
 if(restore){filter(['all','product','ai','analytics'].includes(saved.filter)?saved.filter:'all',!!saved.expanded);
 var returnTo=function(){if(Number.isFinite(saved.scroll))window.scrollTo({top:saved.scroll,behavior:'instant'});};
 requestAnimationFrame(function(){requestAnimationFrame(returnTo);});if(document.fonts&&document.fonts.ready)document.fonts.ready.then(returnTo);}
 document.addEventListener('click',function(e){var a=e.target.closest('a');if(a&&projects.some(function(p){return p[0]===routeName(a);}))safeSet('portfolio-ux-preview-v1',{scroll:window.scrollY,filter:selected,expanded:!!(extraDetails&&extraDetails.open),time:Date.now()});},true);
 window.addEventListener('pagehide',function(){safeSet('portfolio-ux-preview-v1',{scroll:window.scrollY,filter:selected,expanded:!!(extraDetails&&extraDetails.open),time:Date.now()});});
 activateSections(Array.from(document.querySelectorAll('.vp-nav a[href^="#"]')),['top','projects','experience','about','connect'],function(){return nav?nav.getBoundingClientRect().height:0;});
}
if(casePage){
 var current=location.pathname.split('/').pop(), index=projects.findIndex(function(p){return p[0]===current;});
 document.querySelectorAll('a[href="index.html#projects"]').forEach(function(a){a.href='index.html?return=1#projects';});
 var story=document.querySelector('.vp-story .vp-shell');
 if(story&&index!==-1){var pn=element('div','ux-project-nav');pn.setAttribute('role','navigation');pn.setAttribute('aria-label','Browse case studies');
 function projectLink(p,cls,label){var a=element('a',cls);a.href=p[0];a.append(element('span','',label),element('strong','',p[1]));return a;}
 if(index>0)pn.appendChild(projectLink(projects[index-1],'ux-previous','← Previous project'));
 if(index<projects.length-1)pn.appendChild(projectLink(projects[index+1],'ux-next','Next project →'));
 var back=element('a','ux-all','All projects ↑');back.href='index.html?return=1#projects';pn.appendChild(back);story.appendChild(pn);}
 if(story){var readable=Array.from(story.querySelectorAll('.vp-story-section')).filter(function(s){return s.id!=='vp-evidence';}).map(function(s){return s.innerText;}).join(' ');var count=readable.trim().split(/\s+/).length;var all=story.textContent.trim().split(/\s+/).length;var timing=element('p','ux-reading-time','Approx. '+Math.max(1,Math.ceil(count/220))+' min overview · '+Math.max(2,Math.ceil(all/220))+' min full study');var actions=document.querySelector('.vp-case-hero .vp-actions');if(actions)actions.insertAdjacentElement('afterend',timing);}
 if(jump)activateSections(Array.from(jump.querySelectorAll('a[href^="#"]')),Array.from(jump.querySelectorAll('a[href^="#"]')).map(function(a){return a.hash.slice(1);}),function(){return (nav?nav.getBoundingClientRect().height:0)+jump.getBoundingClientRect().height;});
}
if(typeof HTMLDialogElement!=='undefined'&&HTMLDialogElement.prototype.showModal){
 var dialog=element('dialog','ux-lightbox');dialog.setAttribute('aria-label','Enlarged project image');
 var bar=element('div','ux-lightbox-head'), title=element('p','','Project image'), close=button('','Close ×'), content=element('div','');bar.append(title,close);dialog.append(bar,content);document.body.appendChild(dialog);var trigger=null;
 close.addEventListener('click',function(){dialog.close();});dialog.addEventListener('click',function(e){if(e.target===dialog){var r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
 dialog.addEventListener('close',function(){content.replaceChildren();if(trigger)trigger.focus({preventScroll:true});});
 function openImage(source,caption,from){trigger=from;title.textContent=caption||'Project image';content.replaceChildren();if(source.tagName==='IMG'){var img=element('img','');img.src=source.currentSrc||source.src;img.alt=source.alt||caption||'Project image';content.appendChild(img);}else{var v=element('div','vp-visual');v.setAttribute('role','img');v.setAttribute('aria-label',caption||'Project image');v.style.cssText=source.style.cssText;content.appendChild(v);}dialog.showModal();close.focus();}
 Array.from(document.querySelectorAll('.vp-visual[role="img"]')).forEach(function(visual){var label=visual.getAttribute('aria-label')||'Project visual',b=button(visual.className+' ux-zoom','');b.style.cssText=visual.style.cssText;b.setAttribute('aria-label','Enlarge image: '+label);visual.replaceWith(b);b.addEventListener('click',function(){openImage(b,label,b);});});
 if(casePage)Array.from(document.querySelectorAll('.vp-story img')).forEach(function(img){if(img.closest('a'))return;var b=button('ux-image-action','Enlarge image ⤢');img.insertAdjacentElement('afterend',b);b.addEventListener('click',function(){openImage(img,img.alt,b);});});
}
measure();window.addEventListener('resize',measure,{passive:true});if(typeof ResizeObserver!=='undefined'){var observer=new ResizeObserver(measure);if(nav)observer.observe(nav);if(jump)observer.observe(jump);}
})();
