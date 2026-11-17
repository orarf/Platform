/* Browser-local appearance settings with reversible preview and menu ordering. */
window.createThemeSettings=function(ctx){
  const {state,panels,esc,icon,head,log,toast,renderApp,renderNav}=ctx;
  const groups=['Workspace','Data & analytics','Assets management','Administration'];
  const fonts={arial:'Arial, "Segoe UI", sans-serif',segoe:'"Segoe UI", Tahoma, sans-serif',tahoma:'Tahoma, Arial, sans-serif',verdana:'Verdana, Arial, sans-serif',system:'system-ui, sans-serif'};
  const fontNames={arial:'Arial · Google-style default',segoe:'Segoe UI · Windows',tahoma:'Tahoma · Thai-friendly',verdana:'Verdana',system:'System font'};
  const presets={google:{name:'Google blue',primary:'#0b57d0',canvas:'#f6f8fc',sidebar:'#f6f8fc',panel:'#ffffff',text:'#202124'},forest:{name:'Forest green',primary:'#146c43',canvas:'#f3f8f5',sidebar:'#edf5ef',panel:'#ffffff',text:'#202a23'},indigo:{name:'Soft indigo',primary:'#5945b8',canvas:'#f6f5fb',sidebar:'#efedf8',panel:'#ffffff',text:'#282334'},graphite:{name:'Warm graphite',primary:'#615342',canvas:'#f8f6f2',sidebar:'#f0ede7',panel:'#ffffff',text:'#2e2923'}};
  const defaults=()=>({...Object.fromEntries(['primary','canvas','sidebar','panel','text'].map(k=>[k,presets.google[k]])),font:'arial',fontSize:14,systemName:'Trinergy IoT Platform',logo:'',groupOrderRevision:3,groupOrder:[...groups],menuOrder:Object.fromEntries(groups.map(g=>[g,Object.keys(panels).filter(k=>panels[k][2]===g&&!['profile','dashboards','theme','roles','notifications','analytics'].includes(k))]))});
  const clone=v=>JSON.parse(JSON.stringify(v));
  function normalize(value){
    const base=defaults(),input=value&&typeof value==='object'?value:{};
    for(const key of ['primary','canvas','sidebar','panel','text'])if(/^#[0-9a-f]{6}$/i.test(input[key]||''))base[key]=input[key].toLowerCase();
    if(typeof input.systemName==='string' && input.systemName.trim())base.systemName=input.systemName.trim().slice(0,60);
    if(typeof input.logo==='string' && input.logo.length<=410000 && /^data:image\/(png|jpeg|webp|gif);base64,[a-z0-9+/=]+$/i.test(input.logo))base.logo=input.logo;
    if(Object.hasOwn(fonts,input.font))base.font=input.font;
    if([13,14,15,16].includes(Number(input.fontSize)))base.fontSize=Number(input.fontSize);
    const savedGroups=Array.isArray(input.groupOrder)?input.groupOrder.map(g=>g==='Device management'?'Assets management':g).filter(g=>groups.includes(g)):[];
    if(savedGroups.length&&!savedGroups.includes('Assets management')){const workspace=savedGroups.indexOf('Workspace');savedGroups.splice(workspace<0?0:workspace+1,0,'Assets management');}
    base.groupOrder=input.groupOrderRevision===3?[...new Set([...savedGroups,...groups])].filter(g=>groups.includes(g)):[...groups];
    for(const group of groups){const allowed=base.menuOrder[group];base.menuOrder[group]=[...new Set([...(Array.isArray(input.menuOrder?.[group])?input.menuOrder[group]:group==='Assets management'&&Array.isArray(input.menuOrder?.['Device management'])?input.menuOrder['Device management']:[]),...allowed])].filter(k=>allowed.includes(k));}
    return base;
  }
  state.theme=normalize(state.theme);
  let draft=clone(state.theme);
  const rgb=hex=>hex.slice(1).match(/../g).map(x=>parseInt(x,16));
  const mix=(a,b,p)=>'#'+rgb(a).map((v,i)=>Math.round(v*(1-p)+rgb(b)[i]*p).toString(16).padStart(2,'0')).join('');
  const luminance=hex=>rgb(hex).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
  const contrast=(a,b)=>{const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  function readableAccent(primary,surface){
    if(contrast(primary,surface)>=4.5)return primary;
    const destination=contrast('#000000',surface)>contrast('#ffffff',surface)?'#000000':'#ffffff';
    for(let p=.1;p<=1;p+=.1){const candidate=mix(primary,destination,p);if(contrast(candidate,surface)>=4.5)return candidate;}
    return destination;
  }
  function apply(t){
    const onPrimary=contrast('#ffffff',t.primary)>=contrast('#000000',t.primary)?'#ffffff':'#000000';
    const vars={primary:t.primary,canvas:t.canvas,sidebar:t.sidebar,panel:t.panel,text:t.text,font:fonts[t.font],size:t.fontSize+'px',onPrimary,link:readableAccent(t.primary,t.panel),navLink:readableAccent(t.primary,t.sidebar),tint:mix(t.panel,t.primary,.08),navTint:mix(t.sidebar,t.primary,.15),muted:mix(t.text,t.panel,.27),navMuted:mix(t.text,t.sidebar,.27),line:mix(t.panel,t.text,.14),input:mix(t.panel,t.text,.025)};
    for(const [k,v]of Object.entries(vars))document.documentElement.style.setProperty('--theme-'+k,v);
    document.documentElement.style.setProperty('--brand',t.primary);
    document.documentElement.style.setProperty('--ink',t.text);
    document.documentElement.style.setProperty('--muted',vars.muted);
    document.documentElement.style.setProperty('--surface',t.canvas);
    document.documentElement.style.setProperty('--line',vars.line);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',t.canvas);
    const name=t.systemName.trim()||'Trinergy IoT Platform';
    const favicon=document.querySelector('link[rel="icon"]');if(favicon){favicon.setAttribute('href',t.logo||'assets/favicon.svg');favicon.removeAttribute('type');}
    document.title=(document.title.split(' \u00b7 ')[0]||'Home')+' \u00b7 '+name;
  }
  function changed(){return JSON.stringify(draft)!==JSON.stringify(state.theme);}
  function updateStatus(){
    const el=document.querySelector('[data-theme-status]');if(el){el.textContent=changed()?'Unsaved preview':'Saved theme';el.className='badge '+(changed()?'orange':'green');}
    const save=document.querySelector('[data-theme-action="save"]');if(save)save.disabled=!changed();
    const ratio=contrast(draft.text,draft.panel),hint=document.querySelector('[data-theme-contrast]');if(hint)hint.textContent=`Text contrast ${ratio.toFixed(1)}:1${ratio<4.5?' · Choose a stronger text/surface contrast for readability':''}`;
    document.querySelectorAll('[data-theme-color-code]').forEach(el=>el.textContent=draft[el.dataset.themeColorCode].toUpperCase());
    document.querySelectorAll('[data-theme-preset]').forEach(el=>el.setAttribute('aria-pressed',String(['primary','canvas','sidebar','panel','text'].every(k=>draft[k]===presets[el.dataset.themePreset][k]))));
  }
  function preview(){apply(draft);renderNav();updateStatus();}
  const moveButton=(label,action,id,group,disabled)=>`<button class="icon-btn" type="button" data-theme-action="${action}" data-id="${esc(id)}" data-group="${esc(group)}" aria-label="${esc(label)}" title="${esc(label)}" ${disabled?'disabled':''}>${icon(action.endsWith('up')?'up':'down')}</button>`;
  function render(embedded=false){
    return (embedded?'<div class="settings-embedded-heading"><div><h2>Appearance &amp; navigation</h2><p>Customize branding, colors, font and menu sequence.</p></div><span data-theme-status class="badge '+(changed()?'orange':'green')+'">'+(changed()?'Unsaved preview':'Saved theme')+'</span></div>':'<a class="project-back" href="#/settings/appearance">'+icon('arrow')+' System settings</a>'+head('Theme','Customize branding, colors, font and menu sequence.','<span data-theme-status class="badge '+(changed()?'orange':'green')+'">'+(changed()?'Unsaved preview':'Saved theme')+'</span>'))+`<div class="th-toolbar"><p>Live preview · Settings are saved in this browser for the local demo.</p><div class="aw-actions"><button class="btn" type="button" data-theme-action="reset">Restore defaults</button><button class="btn" type="button" data-theme-action="cancel">Cancel</button><button class="btn primary" type="button" data-theme-action="save" ${!changed()?'disabled':''}>Save changes</button></div></div><div class="th-layout"><div><section class="panel th-branding"><div class="panel-head"><div><h2>System branding</h2><p>Choose a workspace logo and a name for the browser tab.</p></div></div><div class="panel-body"><div class="field"><label class="field-label" for="theme-system-name">System name</label><input class="field-control" id="theme-system-name" data-theme-field="systemName" value="${esc(draft.systemName)}" maxlength="60" required></div><div class="th-logo-control"><img class="th-logo-preview" src="${esc(draft.logo||'assets/favicon.svg')}" alt="Logo preview"><div><label class="field-label" for="theme-logo">System logo</label><input class="field-control" id="theme-logo" type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-theme-logo><p class="small muted mt-2">PNG, JPEG, WebP or GIF, up to 300 KB.</p>${draft.logo?'<button class="text-btn mt-2" type="button" data-theme-action="remove-logo">Use default logo</button>':''}</div></div></div></section><section class="panel section-gap"><div class="panel-head"><div><h2>Colors & typography</h2><p>Start with a preset, then adjust individual colors.</p></div></div><div class="panel-body"><div class="th-presets" aria-label="Color presets">${Object.entries(presets).map(([id,p])=>`<button class="th-preset" type="button" data-theme-preset="${id}" aria-pressed="${['primary','canvas','sidebar','panel','text'].every(k=>draft[k]===p[k])}"><span class="th-swatches"><i style="background:${p.primary}"></i><i style="background:${p.sidebar}"></i><i style="background:${p.text}"></i></span>${p.name}</button>`).join('')}</div><div class="th-colors">${[['primary','Primary / action color'],['canvas','Workspace background'],['sidebar','Menu & top bar background'],['panel','Content / card background'],['text','Text color']].map(([key,label])=>`<label class="th-color-row" for="theme-${key}"><span>${label}<code data-theme-color-code="${key}">${draft[key].toUpperCase()}</code></span><input id="theme-${key}" data-theme-field="${key}" type="color" value="${draft[key]}" aria-label="${label}"></label>`).join('')}</div><p class="th-contrast" data-theme-contrast>Text contrast ${contrast(draft.text,draft.panel).toFixed(1)}:1</p><div class="th-fonts"><div class="field"><label class="field-label" for="theme-font">Font family</label><select class="field-control" id="theme-font" data-theme-field="font">${Object.entries(fontNames).map(([id,name])=>`<option value="${id}" ${draft.font===id?'selected':''}>${name}</option>`).join('')}</select></div><div class="field"><label class="field-label" for="theme-font-size">Interface text size</label><select class="field-control" id="theme-font-size" data-theme-field="fontSize">${[13,14,15,16].map(n=>`<option value="${n}" ${draft.fontSize===n?'selected':''}>${n}px${n===14?' · Default':''}</option>`).join('')}</select></div></div><p class="small muted">Fonts use those installed on this computer. Status colors keep their meaning.</p></div></section><section class="panel section-gap"><div class="panel-head"><div><h2>Component preview</h2><p>These controls use your current theme.</p></div></div><div class="panel-body th-preview"><div><h3>Your connected workspace</h3><p class="muted">Device settings, data and daily operations</p><p>อุปกรณ์ IoT · Temperature sensor · Device 01</p></div><div class="aw-actions"><button class="btn primary" type="button" data-theme-action="sample">Primary action</button><button class="btn" type="button" data-theme-action="sample">Secondary action</button><span class="badge green">Online</span><span class="badge gray">Offline</span></div><div class="table-wrap"><table><thead><tr><th>DEVICE</th><th>STATUS</th><th>LAST RESPONSE</th></tr></thead><tbody><tr><td><strong class="cell-main">Room sensor 01</strong><span class="cell-sub">Environment monitoring</span></td><td><span class="badge green">Online</span></td><td>Just now</td></tr></tbody></table></div></div></section></div><section class="panel"><div class="panel-head"><div><h2>Menu sequence</h2><p>Move sections and menu items with the arrow buttons.</p></div></div><div class="th-order-body">${draft.groupOrder.map((group,gi)=>`<section class="th-order-group"><div class="th-order-group-head"><h3>${esc(group)}</h3><div class="aw-actions">${moveButton('Move '+group+' section up','group-up',group,group,gi===0)}${moveButton('Move '+group+' section down','group-down',group,group,gi===draft.groupOrder.length-1)}</div></div><ol>${draft.menuOrder[group].map((id,i,arr)=>`<li data-theme-menu-item="${id}"><span class="th-order-number">${i+1}</span>${icon(panels[id][3])}<span>${esc(panels[id][0])}</span><div class="aw-actions">${moveButton('Move '+panels[id][0]+' up','item-up',id,group,i===0)}${moveButton('Move '+panels[id][0]+' down','item-down',id,group,i===arr.length-1)}</div></li>`).join('')}</ol></section>`).join('')}<p class="small muted">The account profile stays in the sidebar footer.</p></div></section></div>`;
  }
  document.addEventListener('input',e=>{
    const key=e.target.dataset.themeField;if(!key)return;
    if(key==='systemName')draft.systemName=e.target.value.slice(0,60);
    else if(['primary','canvas','sidebar','panel','text'].includes(key)&&/^#[0-9a-f]{6}$/i.test(e.target.value))draft[key]=e.target.value.toLowerCase();
    else if(key==='font'&&Object.hasOwn(fonts,e.target.value))draft.font=e.target.value;
    else if(key==='fontSize'&&[13,14,15,16].includes(Number(e.target.value)))draft.fontSize=Number(e.target.value);
    preview();
  });
  document.addEventListener('change',e=>{
    if(!e.target.matches('[data-theme-logo]'))return;
    const input=e.target,file=input.files[0],currentDraft=draft;if(!file)return;
    if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)||!file.size||file.size>300*1024){input.value='';toast('Choose a PNG, JPEG, WebP or GIF logo up to 300 KB.');return;}
    const reader=new FileReader();reader.onload=()=>{if(draft!==currentDraft||!input.isConnected)return;draft.logo=reader.result;preview();renderApp();};reader.onerror=()=>toast('Could not read the logo.');reader.readAsDataURL(file);
  });
  document.addEventListener('click',e=>{
    const preset=e.target.closest('[data-theme-preset]');if(preset){for(const k of ['primary','canvas','sidebar','panel','text'])draft[k]=presets[preset.dataset.themePreset][k];preview();renderApp();return;}
    const el=e.target.closest('[data-theme-action]');if(!el)return;e.preventDefault();const a=el.dataset.themeAction;
    if(a==='sample'){toast('Theme preview action.');return;}
    if(a==='remove-logo'){draft.logo='';preview();renderApp();return;}
    if(a==='save'){if(!draft.systemName.trim()){toast('Enter a system name.');document.querySelector('#theme-system-name')?.focus();return;}const previous=state.theme;state.theme=normalize(draft);try{localStorage.setItem('trinergy-platform-v1',JSON.stringify(state));}catch(_){state.theme=previous;toast('Could not save the theme. Browser storage may be full or unavailable.');return;}draft=clone(state.theme);apply(draft);log('Theme update','Branding, colors, font and menu sequence');renderApp();toast('Theme saved in this browser.');return;}
    if(a==='cancel'){draft=clone(state.theme);preview();renderApp();toast('Saved theme restored.');return;}
    if(a==='reset'){draft=defaults();preview();renderApp();toast('Defaults previewed. Save changes to keep them.');return;}
    if(['item-up','item-down','group-up','group-down'].includes(a)){
      const list=a.startsWith('group-')?draft.groupOrder:draft.menuOrder[el.dataset.group];
      if(!list)return;const i=list.indexOf(el.dataset.id),j=i+(a.endsWith('up')?-1:1);if(i<0||j<0||j>=list.length)return;
      [list[i],list[j]]=[list[j],list[i]];preview();renderApp();
      document.querySelector(`[data-theme-action="${a}"][data-id="${el.dataset.id}"]`)?.focus();
    }
  });
  apply(draft);
  return {render,branding:()=>({name:draft.systemName.trim()||'Trinergy IoT Platform',logo:draft.logo||'assets/favicon.svg'}),sections:()=>draft.groupOrder,entries:group=>draft.menuOrder[group].map(k=>[k,panels[k]]),onNavigate(){draft=clone(state.theme);apply(draft);}};
};
