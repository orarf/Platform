/* Assets, device properties and MQTT tables. Local demonstration only. */
window.createAssetWorkspace = function createAssetWorkspace(ctx) {
  'use strict';
  const {state, esc, icon, head, panel, badge, deviceTable, modal, closeModal, toast, persist, log, renderApp} = ctx;
  const q = s => document.querySelector(s);
  const now = () => new Date().toISOString();
  const time = ts => new Date(ts).toLocaleString('sv-SE', {timeZone:'Asia/Bangkok'});
  const uid = prefix => prefix + '-' + (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const token = () => 'MOCK-' + [...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
  const action = (label, name, attrs='', kind='') => `<button type="button" class="btn ${kind}" data-aw-action="${name}" ${attrs}>${label}</button>`;
  const go = (label, path, kind='') => `<a class="btn ${kind}" href="#/assets/${path}">${label}</a>`;
  const valueText = value => typeof value === 'string' ? value : JSON.stringify(value);
  const valueType = value => value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
  const noRows = text => `<tr><td colspan="8" class="aw-empty">${esc(text)}</td></tr>`;
  const badKeys = new Set(['__proto__','constructor','prototype']);
  let dataQuery='', detail;
  const profiles=window.createDeviceProfiles(ctx);
  const visibleTokens = new Set();

  function seedAssets() {
    if (state.assetModelVersion === 1 && Array.isArray(state.assets)) return;
    const rows = [
      ['engineering',null,'Engineering building','Faculty of Engineering'],
      ['lab301','engineering','IoT lab 301','Embedded systems & IoT'],
      ['panel1','lab301','Training panel, group 1','Single-phase energy meters'],
      ['panel2','lab301','Training panel, group 2','3-phase meters and motor monitoring'],
      ['panel3','lab301','Training panel, group 3','Advanced energy system'],
      ['farm205','engineering','Smart farm room 205','Greenhouse experiments'],
      ['farm-panel','farm205','Farm panel, group 4','Farm sensors and irrigation'],
      ['environment','engineering','Environment lab','Building environment monitoring'],
      ['environment-panel','environment','Environment panel, group 5','Environment sensors'],
      ['campus-air',null,'Campus air-quality network','Indoor and outdoor air quality'],
      ['air-indoor','campus-air','Indoor zones','Library and canteen'],
      ['air-indoor-group','air-indoor','Indoor air nodes','Library and canteen sensors'],
      ['air-outdoor','campus-air','Outdoor zones','Workshop, car park and rooftop'],
      ['air-outdoor-group','air-outdoor','Outdoor air nodes','Outdoor sensors and utilities'],
    ];
    state.assets=rows.map(([id,parentId,name,description])=>({id,parentId,name,description,updatedAt:'2026-10-16T05:00:00Z'}));
    state.assetExpanded=['engineering','lab301','campus-air'];
    state.selectedAssetId='engineering';
    for (const d of state.devices) {
      d.assetId=d.group==='Group 1'?'panel1':d.group==='Group 2'?'panel2':d.group==='Group 3'?'panel3':d.group==='Group 4'?'farm-panel':d.group==='Group 5'?'environment-panel':/library|canteen/.test(d.name)?'air-indoor-group':'air-outdoor-group';
    }
    state.assetModelVersion=1;
  }
  function ensureDevice(d, isNew=false) {
    profiles.ensureDevice(d,isNew);
    if (!Object.hasOwn(d,'assetId')) d.assetId=null;
    d.label ??= d.profile.includes('meter') ? 'Energy meter' : 'IoT device';
    d.tags ??= [d.group?.replace(' ','-').toLowerCase() || 'demo', d.protocol.toLowerCase()];
    if(d.archived)d.token=null;else d.token ||= token();
    d.description ??= '';
    const stamp = new Date(d.seen.replace(' ','T')+':00+07:00').toISOString();
    if (!d.telemetry) {
      d.telemetry=[];
      if (!isNew) for(let i=0;i<12;i++) {
        const ts=new Date(new Date(stamp).getTime()-(11-i)*300000).toISOString();
        const values={voltage_V:Number((229.4+Math.sin(i)*1.2).toFixed(2)),power_W:d.power??782,energy_Wh:77844-(11-i)*65,temp_C:Number((34.3+Math.sin(i*.4)).toFixed(1))};
        for(const [key,value] of Object.entries(values)) d.telemetry.push({key,value,ts});
      }
    }
    d.clientAttributes ??= isNew?[]:[{key:'firmwareVersion',value:'1.4.2',ts:stamp},{key:'serialNumber',value:'DEMO-'+d.id.toUpperCase(),ts:stamp},{key:'model',value:d.profile,ts:stamp}];
    d.sharedAttributes ??= isNew?[]:[{key:'reportingInterval',value:60,ts:stamp},{key:'voltageLimit',value:250,ts:stamp},{key:'enabled',value:true,ts:stamp}];
    d.rpcLogs ??= isNew?[]:[{id:'MOCK-RPC-'+d.id,ts:stamp,responseTs:d.status==='Active'?new Date(new Date(stamp).getTime()+24).toISOString():null,source:'Dashboard GUI',method:'getStatus',params:{},response:d.status==='Active'?{relay:!!d.relay,connected:true}:null,status:d.status==='Active'?'Success':'Timeout',duration:d.status==='Active'?24:5000}];
    d.sharedDeliveries ??= [];
  }
  seedAssets();
  state.devices.forEach(d=>ensureDevice(d));
  state.assetExpanded ||= [];

  const find = id => state.assets.find(a=>a.id===id);
  function ancestors(id) {
    const list=[],seen=new Set();let node=find(id);
    while(node&&!seen.has(node.id)){seen.add(node.id);list.unshift(node);node=find(node.parentId);}
    return list;
  }
  const depth = id => id ? ancestors(id).length : 0;
  function descendants(id) {
    const ids=new Set([id]);let changed=true;
    while(changed){changed=false;for(const a of state.assets)if(ids.has(a.parentId)&&!ids.has(a.id)){ids.add(a.id);changed=true;}}
    return ids;
  }
  const path = id => id ? ancestors(id).map(a=>a.name).join(' / ') : 'Unassigned';
  const selectedId = () => find(state.selectedAssetId) ? state.selectedAssetId : null;
  function assetOptions(value='', allowRoot=true, excluded=new Set(), maxDepth=3) {
    return `${allowRoot?`<option value="" ${!value?'selected':''}>Unassigned</option>`:''}${state.assets.filter(a=>!excluded.has(a.id)&&depth(a.id)<=maxDepth).map(a=>`<option value="${esc(a.id)}" ${a.id===value?'selected':''}>${esc(path(a.id))}</option>`).join('')}`;
  }
  function assetSelectField(name='assetId', value='') {
    return `<div class="field"><label class="field-label" for="aw-${name}">Asset group</label><select class="field-control" id="aw-${name}" name="${name}">${assetOptions(value)}</select></div>`;
  }
  function sectionNav(current) {
    return `<nav class="aw-section-nav" aria-label="Assets sections"><a href="#/assets" class="${current==='hierarchy'?'active':''}" ${current==='hierarchy'?'aria-current="page"':''}>${icon('flow')}Asset hierarchy</a><a href="#/assets/devices" class="${current==='devices'?'active':''}" ${current==='devices'?'aria-current="page"':''}>${icon('cpu')}All devices <span class="aw-count">${state.devices.filter(d=>!d.archived).length}</span></a><a href="#/assets/ota" class="${current==='ota'?'active':''}" ${current==='ota'?'aria-current="page"':''}>${icon('upload')}Device profiles &amp; OTA</a></nav>`;
  }
  function crumbs(id, deviceName='') {
    return `<nav class="aw-crumbs" aria-label="Asset location"><a href="#/assets">Devices</a>${ancestors(id).map(a=>`<span>/</span><a href="#/assets/group/${a.id}">${esc(a.name)}</a>`).join('')}${!id?'<span>/</span><a href="#/assets/group/unassigned">Unassigned</a>':''}${deviceName?`<span>/</span><strong>${esc(deviceName)}</strong>`:''}</nav>`;
  }
  function nodeDevices(id,includeInactive=false) {
    if(id==='all')return state.devices.filter(d=>!d.archived&&(includeInactive||profiles.active(d)));
    if(id==='unassigned')return state.devices.filter(d=>!d.archived&&(includeInactive||profiles.active(d))&&(!d.assetId||!find(d.assetId)));
    const ids=descendants(id);return state.devices.filter(d=>!d.archived&&(includeInactive||profiles.active(d))&&ids.has(d.assetId));
  }
  function assetDeviceTable(list) {
    return `<div class="table-wrap"><table><thead><tr><th>DEVICE / LABEL</th><th>OTA PROFILE</th><th>CONNECTION</th><th>LAST RESPONSE</th></tr></thead><tbody>${list.map(d=>`<tr data-device="${d.id}"><td><a class="cell-main" href="#/assets/device/${d.id}">${esc(d.name)}</a><span class="cell-sub">${esc(d.label)}</span></td><td>${profiles.profileLink(d)}</td><td>${profiles.connection(d)}</td><td>${d.lastResponseAt?time(d.lastResponseAt):'No response recorded'}</td></tr>`).join('')||noRows('No active devices in this group. Inactive devices are available in All devices.')}</tbody></table></div><div class="table-footer"><span>${list.length} active devices</span><span>Inactive devices are hidden from this hierarchy.</span></div>`;
  }
  function treeNode(a) {
    const children=state.assets.filter(n=>n.parentId===a.id), devices=state.devices.filter(d=>profiles.active(d)&&d.assetId===a.id);
    const expanded=state.assetExpanded.includes(a.id), selected=state.selectedAssetId===a.id, count=nodeDevices(a.id).length;
    return `<li class="aw-tree-node"><div class="aw-tree-row ${selected?'selected':''}"><button type="button" class="aw-expand ${expanded?'expanded':''}" data-aw-action="expand" data-id="${a.id}" aria-label="${expanded?'Collapse':'Expand'} ${esc(a.name)}" aria-expanded="${expanded}" ${!children.length&&!devices.length?'disabled':''}>${icon('chevron')}</button><a class="aw-tree-link" href="#/assets/group/${a.id}" ${selected?'aria-current="page"':''}>${icon(depth(a.id)===1?'building':depth(a.id)===2?'folder':'layers')}<span>${esc(a.name)}</span></a><span class="aw-tree-count">${count}</span></div>${expanded?`<ul>${children.map(treeNode).join('')}${devices.map(d=>`<li class="aw-device-leaf"><a href="#/assets/device/${d.id}">${icon('cpu')}<span>${esc(d.name)}</span><i class="status-dot ${profiles.online(d)?'teal':'muted'}"></i></a></li>`).join('')}</ul>`:''}</li>`;
  }
  function hierarchy() {
    const parts=location.hash.replace(/^#\/?/,'').split('/');
    if(parts[1]==='group'){
      if(state.selectedAssetId!==parts[2])dataQuery='';
      state.selectedAssetId=parts[2]||'all';
    }
    if(!['all','unassigned'].includes(state.selectedAssetId)&&!find(state.selectedAssetId))state.selectedAssetId='all';
    const id=state.selectedAssetId||'all', node=find(id), list=nodeDevices(id);
    const viewList=list.filter(d=>(d.name+' '+d.label+' '+d.tags.join(' ')).toLowerCase().includes(dataQuery.toLowerCase()));
    const title=node?.name||(id==='unassigned'?'Unassigned devices':'All assets');
    const controls=node?`<div class="aw-actions">${action(icon('plus')+'Child group','add-child',depth(id)>=3?'disabled title="Asset groups support a maximum of three levels"':'')}${action('Edit','edit-group',`data-id="${id}"`)}${action(icon('trash'),'delete-group',`data-id="${id}" aria-label="Delete selected asset group"`,'danger')}</div>`:'';
    const all=nodeDevices(id,true);
    const summary=`<div class="aw-summary"><div><strong>${list.filter(profiles.online).length}</strong><span>Online</span></div><div><strong>${list.filter(d=>!profiles.online(d)).length}</strong><span>Offline</span></div><div><strong>${list.length}</strong><span>Active devices</span></div><div><strong>${all.filter(d=>!profiles.active(d)).length}</strong><span>Inactive devices</span></div></div>`;
    const tree=`<section class="panel aw-tree"><div class="panel-head"><h2>Asset groups</h2>${action(icon('plus'),'add-root','aria-label="Create top-level asset group"')}</div><div class="aw-tree-scroll"><a class="aw-tree-collection ${id==='all'?'selected':''}" href="#/assets/group/all">${icon('layers')}All assets<span>${state.devices.filter(profiles.active).length}</span></a><ul class="aw-tree-list">${state.assets.filter(a=>!a.parentId).map(treeNode).join('')}</ul><a class="aw-tree-collection ${id==='unassigned'?'selected':''}" href="#/assets/group/unassigned">${icon('folder')}Unassigned<span>${nodeDevices('unassigned').length}</span></a></div><div class="aw-tree-footer">3 group levels · Devices are leaves</div></section>`;
    persist();
    return sectionNav('hierarchy')+head('Devices','Organize any IoT device into up to three levels of asset groups.',go(icon('plus')+'Add device','devices/new'))+`<div class="aw-hierarchy">${tree}<div class="aw-asset-content"><section class="panel"><div class="panel-head"><div>${node?crumbs(id):''}<h2>${esc(title)}</h2><p>${esc(node?.description||'Select a group or open a device to inspect its data.')}</p></div>${controls}</div>${summary}</section><section class="panel section-gap"><div class="filters"><div class="search-input">${icon('search')}<input data-aw-search="devices" value="${esc(dataQuery)}" placeholder="Search name, label or tag..." aria-label="Search devices in this asset"></div>${node?action('Assign devices','assign-devices'):''}<span class="small muted">${viewList.length} devices${node?' · including child groups':''}</span></div>${assetDeviceTable(viewList)}</section></div></div>`;
  }
  function groupEditor(id=null, parentId=null) {
    const node=find(id), excluded=node?descendants(id):new Set();
    const subtreeHeight=node?Math.max(...[...excluded].map(x=>depth(x)))-depth(id)+1:1;
    const maxParentDepth=3-subtreeHeight;
    const options=`<option value="">Top level (level 1)</option>${state.assets.filter(a=>!excluded.has(a.id)&&depth(a.id)<=maxParentDepth).map(a=>`<option value="${a.id}" ${a.id===(node?.parentId||parentId)?'selected':''}>${esc(path(a.id))} → level ${depth(a.id)+1}</option>`).join('')}`;
    modal(node?'Edit asset group':'Create asset group','Up to three levels. Devices remain independent of group depth.',`<form data-aw-form="group" data-id="${esc(id||'')}"><div class="field"><label class="field-label" for="asset-name">Group name</label><input class="field-control" id="asset-name" name="name" value="${esc(node?.name||'')}" required maxlength="80"></div><div class="field"><label class="field-label" for="asset-parent">Parent group</label><select class="field-control" id="asset-parent" name="parentId">${options}</select></div><div class="field"><label class="field-label" for="asset-description">Description</label><textarea class="field-control" id="asset-description" name="description" maxlength="240">${esc(node?.description||'')}</textarea></div><p class="small muted mb-5">${node?'Moving a group also moves its child groups and devices.':'Choose a parent to create a room or device group.'}</p><button class="btn primary" type="submit">${node?'Save group':'Create group'}</button></form>`);
  }
  function deleteGroup(id) {
    const node=find(id);if(!node)return;
    const ids=descendants(id), affected=state.devices.filter(d=>ids.has(d.assetId));
    modal('Delete asset group?',esc(node.name),`<p class="aw-dialog-copy">This removes <strong>${ids.size} group${ids.size===1?'':'s'}</strong>, including child groups. Its <strong>${affected.length} device${affected.length===1?'':'s'}</strong> will move to <strong>Unassigned</strong>. Device data and credentials are kept.</p><div class="aw-actions">${action('Cancel','close')}${action('Delete group','confirm-delete-group',`data-id="${id}"`,'danger')}</div>`);
  }
  function assignmentDialog() {
    const node=find(state.selectedAssetId);if(!node)return;
    modal('Assign existing devices',esc(node.name)+' · selected devices will move into this group.',`<form data-aw-form="assign" data-id="${node.id}"><div class="aw-assignment-list">${state.devices.filter(d=>!d.archived).map(d=>`<label class="aw-assignment"><input type="checkbox" name="deviceIds" value="${d.id}" ${d.assetId===node.id?'checked disabled':''}><span><strong>${esc(d.name)}</strong><small>${esc(path(d.assetId))}</small></span>${d.assetId===node.id?'<span class="badge gray">Already here</span>':''}</label>`).join('')}</div><div class="aw-actions"><button class="btn primary" type="submit">Assign selected devices</button></div></form>`);
  }

  function validateGroup(id,parentId,name) {
    if(parentId&&!find(parentId))throw Error('Choose an existing parent group.');
    const ids=id?descendants(id):new Set();
    if(ids.has(parentId))throw Error('A group cannot move inside itself or one of its children.');
    const subtreeHeight=id?Math.max(...[...ids].map(x=>depth(x)))-depth(id)+1:1;
    if(depth(parentId)+subtreeHeight>3)throw Error('This move would exceed the maximum of three asset levels.');
    if(!name.trim())throw Error('Enter a group name.');
    if(state.assets.some(a=>a.id!==id&&(a.parentId||null)===(parentId||null)&&a.name.toLowerCase()===name.trim().toLowerCase()))throw Error('A group with this name already exists under that parent.');
  }

  document.addEventListener('click',async e=>{
    const target=e.target.closest('[data-aw-action]');if(!target)return;
    e.preventDefault();const a=target.dataset.awAction,id=target.dataset.id,d=state.devices.find(d=>d.id===id),scope=target.dataset.scope;
    if(a==='close'){closeModal();return;}
    if(a==='expand'){const i=state.assetExpanded.indexOf(id);if(i<0)state.assetExpanded.push(id);else state.assetExpanded.splice(i,1);persist();renderApp();return;}
    if(a==='add-root'){groupEditor();return;}
    if(a==='add-child'){const parent=selectedId();if(parent&&depth(parent)<3)groupEditor(null,parent);return;}
    if(a==='edit-group'){groupEditor(id);return;}
    if(a==='delete-group'){deleteGroup(id);return;}
    if(a==='confirm-delete-group'){
      const node=find(id);if(!node)return;const ids=descendants(id);
      for(const device of state.devices)if(ids.has(device.assetId)){profiles.recordActivity(device,'Configuration','Asset group deleted; device moved to Unassigned',path(device.assetId));device.assetId=null;}
      state.assets=state.assets.filter(n=>!ids.has(n.id));state.assetExpanded=state.assetExpanded.filter(x=>!ids.has(x));state.selectedAssetId='unassigned';
      log('Asset group · Delete',node.name);closeModal();location.hash='#/assets/group/unassigned';toast('Group removed. Its devices are in Unassigned.');return;
    }
    if(a==='assign-devices'){assignmentDialog();return;}

  });
  document.addEventListener('input', e=>{
    if(e.target.dataset.awSearch){const start=e.target.selectionStart;dataQuery=e.target.value;renderApp();const input=q('[data-aw-search]');input?.focus();input?.setSelectionRange(start,start);}
  });
  document.addEventListener('submit', e=>{
    const form=e.target;if(!form.dataset.awForm)return;e.preventDefault();if(!form.reportValidity())return;
    const values=new FormData(form),data=Object.fromEntries(values),type=form.dataset.awForm,id=form.dataset.id,d=state.devices.find(d=>d.id===id);
    try {
      if(type==='group'){
        const parentId=data.parentId||null;validateGroup(id||null,parentId,data.name);
        const existing=find(id),node=existing||{id:uid('asset')};Object.assign(node,{name:data.name.trim(),parentId,description:data.description.trim(),updatedAt:now()});
        if(!existing)state.assets.push(node);
        for(const a of ancestors(node.id))if(!state.assetExpanded.includes(a.id))state.assetExpanded.push(a.id);
        state.selectedAssetId=node.id;log('Asset group · '+(existing?'Update':'Create'),node.name);closeModal();
        const hash='#/assets/group/'+node.id;if(location.hash===hash)renderApp();else location.hash=hash;toast('Asset group saved.');return;
      }
      if(type==='assign'){
        if(!find(id))throw Error('This asset group no longer exists.');
        const ids=values.getAll('deviceIds');for(const device of state.devices)if(ids.includes(device.id)&&!device.archived&&device.assetId!==id){profiles.recordActivity(device,'Configuration','Device asset assignment changed',path(device.assetId)+' → '+path(id));device.assetId=id;}
        log('Asset · Assign devices',find(id).name+' / '+ids.length);closeModal();renderApp();toast('Devices assigned to this group.');return;
      }
    } catch(error){toast(error instanceof SyntaxError?'Enter valid JSON. Strings need double quotes.':error.message);}
  });
  detail=window.createDeviceDetail({...ctx,profiles,ensureDevice,assetSelectField,assetPath:path,sectionNav,crumbs});
  return {
    render() {
      const parts=location.hash.replace(/^#\/?/,'').split('/');
      if(parts[1]==='device')return detail.renderDevice(parts[2]);
      if(parts[1]==='devices'&&parts[2]==='new')return sectionNav('devices')+ctx.openDeviceWizard();
      if(parts[1]==='ota')return sectionNav('ota')+profiles.renderProfiles();
      if(parts[1]==='devices')return sectionNav('devices')+detail.renderList();
      return hierarchy();
    },
    assetSelectField,
    assetPath:path,
    defaultAssetId:selectedId,
    initializeDevice(d,assetId=null,profileId=null){d.assetId=find(assetId)?assetId:null;profiles.ensureDevice(d,true,profileId);ensureDevice(d,true);},
    recordRpc:(...args)=>detail.recordRpc(...args),
    renderDeviceTable:(...args)=>detail.deviceTable(...args),
    renderDeviceList:()=>detail.renderList(),
    renderArchiveList:()=>detail.renderArchiveList(),
    renderProfiles:()=>profiles.renderProfiles(),
    profileField:profiles.profileField,
    defaultProfileId:()=>state.deviceProfiles[0]?.id,
    profileName:id=>profiles.profile(id)?.name||'No OTA profile',
    profileProtocol:id=>profiles.profile(id)?.protocol||'MQTT',
    isActive:profiles.active,
    isOnline:profiles.online,
    connection:profiles.connection,
    projectDevices:profiles.projectDevices,
    projectLinkButton:profiles.projectLinkButton,
    onNavigate(){detail.onNavigate();profiles.onNavigate();},
    searchItems(){return [...profiles.searchItems(),...state.assets.map(a=>({name:a.name,route:'assets/group/'+a.id,kind:'Asset group · level '+depth(a.id),ic:'folder'}))];},
  };
};
