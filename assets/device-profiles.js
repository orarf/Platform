/* Device profiles and independent project links. Configuration/OTA design demo. */
window.createDeviceProfiles = function createDeviceProfiles(ctx) {
  const {state,esc,icon,head,panel,modal,closeModal,toast,persist,log,renderApp}=ctx;
  const q=s=>document.querySelector(s);
  const uid=()=> 'profile-'+crypto.randomUUID();
  const active=d=>d.enabled!==false && !d.archived;
  const online=d=>active(d)&&d.connectionStatus==='Online';
  const profile=id=>state.deviceProfiles.find(p=>p.id===id);
  let editing='', search='', pendingProfile=null, pendingProjectLinks=null;
  const button=(label,action,id='',kind='')=>`<button type="button" class="btn ${kind}" data-pf-action="${action}" data-id="${esc(id)}">${label}</button>`;
  const linkedDevices=p=>state.devices.filter(d=>(p.deviceIds||[]).includes(d.id));
  function defaults(name,protocol) {
    return {id:uid(),name,protocol:protocol||'MQTT',description:'',reportingInterval:60,targetFirmware:'1.5.0',otaPackage:'',channel:'Stable',requiredKeys:{telemetry:/meter/i.test(name)?['voltage_V','power_W']:['temp_C'],client:['serialNumber'],shared:['reportingInterval']}};
  }
  state.deviceProfiles ||= [];
  state.ruleChains ||= [
    {id:'rule-root',name:'Root Rule Chain'}, {id:'rule-meter',name:'Meter alarms'},
    {id:'rule-motor',name:'Motor protection'}, {id:'rule-environment',name:'Environment alerts'},
    {id:'rule-air',name:'Air quality alerts'}, {id:'rule-farm',name:'Farm irrigation'}
  ];
  const ruleChain=id=>state.ruleChains.find(c=>c.id===id);
  function canUseRuleChain(device,id){if(!id)return true;const chain=ruleChain(id);if(!chain)return false;if(!chain.projectId)return true;const project=state.projects.find(p=>p.id===chain.projectId);return !!(device&&project&&(project.deviceIds||[]).includes(device.id));}
  function canUsePrimary(device,id){const chain=ruleChain(id);return !id||!!(chain&&!chain.projectId);}
  function ruleChainField(value,device){const chains=state.ruleChains.filter(c=>!c.projectId);return `<div class="field"><label class="field-label" for="device-primary-rule-chain">Primary rule chain</label><select class="field-control" id="device-primary-rule-chain" name="primaryRuleChainId"><option value="" ${!value?'selected':''}>No primary rule chain</option>${chains.map(c=>`<option value="${esc(c.id)}" ${c.id===value?'selected':''}>${esc(c.name)}</option>`).join('')}</select><span class="dd-field-help">Choose a Primary to run project rule chains. It runs once, then each active linked project receives a separate copy.</span></div>`;}

  function setProfile(d,id){
    if(d.archived)throw Error('Restore this device before changing its OTA profile.');
    if(!id){d.profileId=null;d.profile='No OTA profile';return;}
    const p=profile(id);if(!p)throw Error('Select an existing OTA profile.');
    d.profileId=p.id;d.profile=p.name;d.protocol=p.protocol;
  }
  const profileLink=d=>d.profileId?`<a href="#/assets/ota/${esc(d.profileId)}">${esc(d.profile)}</a>`:'<span class="muted">No OTA profile</span>';

  function ensureDevice(d,isNew=false,profileId=undefined) {
    if(typeof d.enabled!=='boolean')d.enabled=true;
    if(!d.connectionStatus)d.connectionStatus=d.status==='Active'?'Online':'Offline';
    if(!Object.hasOwn(d,'lastResponseAt'))d.lastResponseAt=isNew?null:new Date(d.seen.replace(' ','T')+':00+07:00').toISOString();
    d.description??='';d.notes??='';
    d.createdAt ||= isNew?new Date().toISOString():'2026-10-15T02:00:00.000Z';
    d.activityLogs ||= [{id:'created-'+d.id,ts:d.createdAt,actor:isNew?(state.profileName||'Thana Sukjai'):'Demo seed',type:'Lifecycle',description:'Device created',details:isNew?'Registered in this local workspace':'Illustrative creation event for sample device',status:'Success'}];
    if(!Object.hasOwn(d,'ruleChainId'))d.ruleChainId='rule-root';
    if(isNew&&!Object.hasOwn(d,'primaryRuleChainId')){d.primaryRuleChainId=canUsePrimary(d,d.ruleChainId)?d.ruleChainId:null;}
    if(profileId!==undefined)d.profileId=profileId||null;
    if(Object.hasOwn(d,'profileId')&&d.profileId===null){d.profile='No OTA profile';return;}
    let p=profile(d.profileId);
    if(!p){p=state.deviceProfiles.find(p=>p.name===d.profile);if(!p){p=defaults(d.profile||'General device',d.protocol);state.deviceProfiles.push(p);}}
    d.profileId=p.id;d.profile=p.name;d.protocol=p.protocol;
  }
  function recordActivity(d,type,description,details='',status='Success'){
    d.activityLogs ||= [];
    d.activityLogs.unshift({id:'event-'+crypto.randomUUID(),ts:new Date().toISOString(),actor:state.profileName||'Thana Sukjai',type,description,details:typeof details==='string'?details:JSON.stringify(details),status});
  }
  state.devices.forEach(d=>ensureDevice(d));
  for(const p of state.projects)if(!Array.isArray(p.deviceIds))p.deviceIds=state.devices.filter(d=>d.project===p.name).map(d=>d.id);
  for(const device of state.devices){
    if(!Object.hasOwn(device,'primaryRuleChainId')){const legacy=ruleChain(device.ruleChainId);device.primaryRuleChainId=legacy?.projectId?(canUsePrimary(device,'rule-root')?'rule-root':null):(legacy?.id||null);}
  }
  for(const chain of state.ruleChains.filter(chain=>chain.projectId)){if(typeof chain.active!=='boolean')chain.active=state.devices.some(d=>(d.secondaryRuleChainId===chain.id||(!Object.hasOwn(d,'secondaryRuleChainId')&&d.ruleChainId===chain.id))&&canUseRuleChain(d,chain.id));}
  for(const device of state.devices){delete device.secondaryRuleChainId;device.ruleChainId=device.primaryRuleChainId||null;}

  state.deviceModelVersion=2;
  function options(value) {return `<option value="" ${!value?'selected':''}>No OTA profile</option>`+state.deviceProfiles.map(p=>`<option value="${esc(p.id)}" ${p.id===value?'selected':''}>${esc(p.name)}</option>`).join('');}
  function profileField(value,name='profileId') {return `<div class="field"><label class="field-label" for="device-profile">OTA Profile</label><select class="field-control" id="device-profile" name="${name}">${options(value)}</select></div>`;}
  function status(d) {return `<span class="badge ${active(d)?'green':'gray'}">${d.archived?'Archived':active(d)?'Active':'Inactive'}</span>`;}
  function connection(d) {return `<span class="badge ${online(d)?'green':'gray'}"><span class="status-dot"></span>${!active(d)?'Disabled':d.connectionStatus}</span>`;}
  function required(d,scope,key) {return (profile(d.profileId)?.requiredKeys?.[scope]||[]).includes(key);}
  function profileEditor(p) {
    const locked=editing!==p.id;
    return `<form data-pf-form="settings" data-id="${p.id}" class="panel-body"><fieldset class="pf-fields" ${locked?'disabled':''}><section class="pf-settings-group"><div class="pf-group-heading"><h3>Profile details</h3><p>Name and connection type for this group of devices.</p></div><div class="pf-field-grid"><div class="field"><label class="field-label" for="profile-name">Profile name</label><input class="field-control" id="profile-name" name="name" value="${esc(p.name)}" required maxlength="80"></div><div class="field"><label class="field-label" for="profile-protocol">Transport</label><select class="field-control" id="profile-protocol" name="protocol">${['MQTT','HTTPS','CoAP'].map(v=>`<option ${v===p.protocol?'selected':''}>${v}</option>`).join('')}</select></div></div><div class="field"><label class="field-label" for="profile-description">Description</label><textarea class="field-control" id="profile-description" name="description" maxlength="500">${esc(p.description)}</textarea></div></section><section class="pf-settings-group"><div class="pf-group-heading"><h3>Device data policy</h3><p>Defaults do not overwrite existing device values. Required keys cannot be deleted from device tables.</p></div><div class="pf-field-grid"><div class="field"><label class="field-label" for="profile-interval">Default reporting interval (seconds)</label><input class="field-control" id="profile-interval" name="reportingInterval" type="number" min="1" max="86400" value="${p.reportingInterval}" required></div></div><h3 class="pf-subheading">Required keys</h3><div class="pf-required-grid">${['telemetry','client','shared'].map(scope=>`<div class="field"><label class="field-label" for="required-${scope}">${scope==='client'?'Client attributes':scope==='shared'?'Shared attributes':'Current telemetry'} keys</label><input class="field-control" id="required-${scope}" name="required-${scope}" value="${esc(p.requiredKeys[scope].join(', '))}" placeholder="Comma-separated keys" maxlength="500"></div>`).join('')}</div></section><section class="pf-settings-group"><div class="pf-group-heading"><h3>Firmware settings</h3><p>Set the version and channel here. Upload a package and start an update below.</p></div><div class="pf-field-grid"><div class="field"><label class="field-label" for="profile-firmware">Target firmware version</label><input class="field-control" id="profile-firmware" name="targetFirmware" value="${esc(p.targetFirmware)}" maxlength="60"></div><div class="field"><label class="field-label" for="profile-channel">Update channel</label><select class="field-control" id="profile-channel" name="channel">${['Stable','Beta','Lab'].map(v=>`<option ${v===p.channel?'selected':''}>${v}</option>`).join('')}</select></div></div></section></fieldset>${!locked?`<div class="aw-actions"><button class="btn primary" type="submit">Review changes</button>${button('Cancel','cancel-edit',p.id)}</div>`:''}</form>`;
  }
  const membership=window.createProfileMembership(ctx,{active,online,profile,setProfile,recordActivity,status,connection});
  const ota=window.createOtaUpdate(ctx,{active,online,profile,recordActivity});
  function renderProfiles() {
    const id=location.hash.replace(/^#\/?/,'').split('/')[2],p=profile(id);
    if(id&&!p)return head('Profile not found','Choose a device configuration profile.','<a class="btn" href="#/assets/ota">All device profiles</a>');
    if(p){
      const devices=state.devices.filter(d=>d.profileId===p.id);
      return head(esc(p.name),'Manage device settings, assigned devices and firmware updates.','<a class="btn" href="#/assets/ota">All device profiles</a>')+`<div class="pf-profile-layout">${panel('Profile settings','Shared configuration for devices assigned to this profile.',profileEditor(p),editing===p.id?'<span class="badge orange">Editing</span>':button('Edit profile','edit',p.id))}<div>${panel('Devices in this profile',`${devices.length} devices · ${devices.filter(active).length} active · ${devices.filter(online).length} online`,membership.render(p),`<div class="aw-actions">${membership.addButton(p)}${button('Preview OTA targets','ota-preview',p.id)}</div>`)}${ota.render(p)}<div class="sample-note section-gap">${icon('help')}Local simulation. BIN packages are stored in this browser; scheduled jobs run while the demo is open or when reopened.</div></div></div>`;
    }
    const list=state.deviceProfiles.filter(p=>(p.name+' '+p.description+' '+p.protocol).toLowerCase().includes(search.toLowerCase()));
    return head('Device profiles & OTA','Manage device profiles and their firmware updates.',button('Create profile','create','','primary'))+`<section class="panel"><div class="filters"><div class="search-input">${icon('search')}<input data-pf-search value="${esc(search)}" aria-label="Search profiles" placeholder="Search profiles, description or transport..."></div><span class="small muted">${list.length} profiles</span></div><div class="table-wrap"><table><thead><tr><th>PROFILE</th><th>TRANSPORT</th><th>DEVICES</th><th>ACTIVE / ONLINE</th><th>FIRMWARE TARGET</th><th></th></tr></thead><tbody>${list.map(p=>{const devices=state.devices.filter(d=>d.profileId===p.id);return `<tr><td><a class="cell-main" href="#/assets/ota/${p.id}">${esc(p.name)}</a><span class="cell-sub">${esc(p.description||'Control and OTA configuration')}</span></td><td><span class="chip">${esc(p.protocol)}</span></td><td>${devices.length}</td><td>${devices.filter(active).length} active / ${devices.filter(online).length} online</td><td>${esc(p.targetFirmware||'Not configured')}<span class="cell-sub">${esc(p.firmwareFile?.name||'No BIN package')}</span></td><td><a class="btn" href="#/assets/ota/${p.id}">Open</a></td></tr>`;}).join('')}</tbody></table></div></section>`;
  }
  function projectGroupDescendants(id){const ids=new Set([id]);let changed=true;while(changed){changed=false;for(const group of state.assets)if(ids.has(group.parentId)&&!ids.has(group.id)){ids.add(group.id);changed=true;}}return ids;}
  function projectGroupPath(id){const names=[],seen=new Set();let group=state.assets.find(a=>a.id===id);while(group&&!seen.has(group.id)){seen.add(group.id);names.unshift(group.name);group=state.assets.find(a=>a.id===group.parentId);}return names.join(' / ');}
  function selectedProjectLinks(form,p){
    const values=new FormData(form),valid=new Set(state.devices.map(d=>d.id));
    if(form.elements.selectionMode.value==='device'){const retained=state.devices.filter(d=>d.archived&&(p.deviceIds||[]).includes(d.id)).map(d=>d.id);return [...new Set([...values.getAll('deviceIds'),...retained])].filter(id=>valid.has(id));}
    const groups=new Set(values.getAll('assetGroups')),groupIds=new Set();for(const id of groups)if(id!=='unassigned'&&state.assets.some(a=>a.id===id))for(const child of projectGroupDescendants(id))groupIds.add(child);
    const selected=state.devices.filter(d=>!d.archived&&(groupIds.has(d.assetId)||(groups.has('unassigned')&&(!d.assetId||!state.assets.some(a=>a.id===d.assetId))))).map(d=>d.id);
    return [...new Set([...(p.deviceIds||[]).filter(id=>valid.has(id)),...selected])];
  }
  function updateProjectPicker(form){const p=state.projects.find(p=>p.id===form.dataset.id);if(!p)return;const group=form.elements.selectionMode.value==='group';form.querySelector('[data-pf-device-picker]').hidden=group;form.querySelector('[data-pf-group-picker]').hidden=!group;const ids=selectedProjectLinks(form,p),selected=new Set(ids),existing=new Set(p.deviceIds||[]),added=ids.filter(id=>!existing.has(id)).length,removed=[...existing].filter(id=>!selected.has(id)).length;form.querySelector('[data-pf-selection-count]').textContent=ids.length+' linked after save ('+added+' added, '+removed+' removed)';}
  function linkDialog(id) {
    const p=state.projects.find(p=>p.id===id);if(!p||p.archived)return;const linked=new Set(p.deviceIds||[]),groups=state.assets.slice().sort((a,b)=>projectGroupPath(a.id).localeCompare(projectGroupPath(b.id)));
    modal('Link devices to project',esc(p.name)+' &middot; a device may belong to multiple projects.',`<form data-pf-form="project-links" data-id="${esc(p.id)}"><fieldset class="pm-selection-mode"><legend class="field-label">Select devices by</legend><label><input type="radio" name="selectionMode" value="device" checked> Device name</label><label><input type="radio" name="selectionMode" value="group"> Asset hierarchy group</label></fieldset><div data-pf-device-picker><p class="small muted pm-group-help">Select devices to link. Unchecking a linked device removes it from this project.</p><div class="search-input pm-picker-search">${icon('search')}<input data-pf-link-search aria-label="Find devices to link" placeholder="Find device name, label or profile..."></div><div class="aw-assignment-list">${state.devices.filter(d=>!d.archived||linked.has(d.id)).map(d=>`<label class="aw-assignment" data-pf-link-candidate data-search="${esc((d.name+' '+d.label+' '+d.profile+' '+(d.tags||[]).join(' ')).toLowerCase())}"><input type="checkbox" name="deviceIds" value="${esc(d.id)}" ${linked.has(d.id)?'checked':''} ${d.archived?'disabled':''}><span><strong>${esc(d.name)}</strong><small>${esc(d.profile)} &middot; ${d.archived?'Archived (read only)':active(d)?'Active':'Inactive'}${linked.has(d.id)?' &middot; Already linked':''}</small></span></label>`).join('')||'<p class="aw-empty">No devices available.</p>'}</div></div><div data-pf-group-picker hidden><p class="small muted pm-group-help">Selected groups add their devices, including child groups and inactive devices. Existing project links are kept.</p><div class="aw-assignment-list">${groups.map(group=>{const ids=projectGroupDescendants(group.id),count=state.devices.filter(d=>ids.has(d.assetId)&&!linked.has(d.id)&&!d.archived).length;return `<label class="aw-assignment"><input type="checkbox" name="assetGroups" value="${esc(group.id)}" ${count?'':'disabled'}><span><strong>${esc(projectGroupPath(group.id))}</strong><small>${count} new device${count===1?'':'s'} including child groups</small></span></label>`;}).join('')}${(()=>{const count=state.devices.filter(d=>(!d.assetId||!state.assets.some(a=>a.id===d.assetId))&&!linked.has(d.id)&&!d.archived).length;return `<label class="aw-assignment"><input type="checkbox" name="assetGroups" value="unassigned" ${count?'':'disabled'}><span><strong>Unassigned</strong><small>${count} new device${count===1?'':'s'}</small></span></label>`;})()}</div></div><div class="aw-actions"><span class="small muted" data-pf-selection-count>${linked.size} linked after save (0 added, 0 removed)</span><button class="btn primary" type="submit">Review changes</button></div></form>`);
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-pf-action]');if(!el)return;e.preventDefault();const a=el.dataset.pfAction,id=el.dataset.id,p=profile(id);
    if(a==='link-project'){linkDialog(id);return;}
    if(a==='cancel-project-links'){pendingProjectLinks=null;closeModal();return;}
    if(a==='confirm-project-links'&&pendingProjectLinks){const update=pendingProjectLinks,project=state.projects.find(project=>project.id===update.projectId);if(!project||project.archived){pendingProjectLinks=null;closeModal();toast('Project is unavailable.');return;}const current=[...new Set(project.deviceIds||[])].sort();if(JSON.stringify(current)!==JSON.stringify(update.baseline)){pendingProjectLinks=null;closeModal();toast('Project links changed. Open Link devices and review again.');return;}if(update.ids.some(deviceId=>state.devices.some(device=>device.id===deviceId&&device.archived)&&!update.baseline.includes(deviceId))){pendingProjectLinks=null;closeModal();toast('A selected device was archived. Review the project links again.');return;}const valid=new Set(state.devices.map(device=>device.id));project.deviceIds=update.ids.filter(deviceId=>valid.has(deviceId));pendingProjectLinks=null;log('Project links updated',project.name);closeModal();renderApp();toast('Project device links saved.');return;}

    if(a==='create'){modal('Create device profile','Profiles configure devices independently of projects.',`<form data-pf-form="create"><div class="field"><label class="field-label" for="new-profile-name">Profile name</label><input class="field-control" id="new-profile-name" name="name" required maxlength="80"></div><div class="field"><label class="field-label" for="new-profile-protocol">Transport</label><select class="field-control" id="new-profile-protocol" name="protocol"><option>MQTT</option><option>HTTPS</option><option>CoAP</option></select></div><button class="btn primary" type="submit">Create profile</button></form>`);return;}
    if(a==='confirm-save'&&pendingProfile){
      const update=pendingProfile,target=profile(update.id);if(!target)return;
      const changes=Object.keys(update).filter(k=>k!=='id'&&JSON.stringify(target[k])!==JSON.stringify(update[k])).map(k=>({field:k,before:target[k],after:update[k]}));
      Object.assign(target,update);for(const d of state.devices)if(d.profileId===target.id&&!d.archived){d.profile=target.name;d.protocol=target.protocol;recordActivity(d,'Configuration','Profile configuration updated',{profile:target.name,changes});}
      editing='';pendingProfile=null;log('Profile · Update',target.name);closeModal();renderApp();toast('Profile settings saved.');return;
    }
    if(a==='cancel-review'){pendingProfile=null;closeModal();return;}
    if(!p)return;
    if(a==='edit'){editing=id;renderApp();return;}
    if(a==='cancel-edit'){editing='';renderApp();return;}
    if(a==='ota-preview'){
      const devices=state.devices.filter(d=>d.profileId===id);
      modal('OTA target preview',esc(p.name)+' · eligibility only; no update is queued or sent.',`<p class="small muted mb-3">Target firmware: ${esc(p.targetFirmware||'Not configured')} · Package: ${esc(p.otaPackage||'Not configured')}</p><div class="table-wrap"><table><thead><tr><th>DEVICE</th><th>ELIGIBILITY</th></tr></thead><tbody>${devices.map(d=>`<tr><td>${esc(d.name)}</td><td><span class="badge ${online(d)?'green':'gray'}">${!active(d)?'Excluded · inactive':!online(d)?'Deferred · offline':!p.targetFirmware||!p.firmwareFile?'Needs package configuration':'Eligible · online'}</span></td></tr>`).join('')}</tbody></table></div>`);
    }
  });
  document.addEventListener('input',e=>{if(e.target.hasAttribute('data-pf-link-search')){const term=e.target.value.toLowerCase();document.querySelectorAll('[data-pf-link-candidate]').forEach(row=>row.hidden=!row.dataset.search.includes(term));}if(e.target.hasAttribute('data-pf-search')){const pos=e.target.selectionStart;search=e.target.value;renderApp();q('[data-pf-search]')?.focus();q('[data-pf-search]')?.setSelectionRange(pos,pos);}});
  document.addEventListener('change',e=>{const form=e.target.closest('[data-pf-form="project-links"]');if(form)updateProjectPicker(form);});
  document.addEventListener('submit',e=>{
    const form=e.target;if(!form.dataset.pfForm)return;e.preventDefault();if(!form.reportValidity())return;
    const values=new FormData(form),data=Object.fromEntries(values),kind=form.dataset.pfForm;
    try{
      if(kind==='project-links'){
        const p=state.projects.find(p=>p.id===form.dataset.id);if(!p)return;const ids=selectedProjectLinks(form,p),baseline=[...new Set(p.deviceIds||[])].sort(),before=new Set(baseline),after=new Set(ids),added=state.devices.filter(d=>after.has(d.id)&&!before.has(d.id)),removed=state.devices.filter(d=>before.has(d.id)&&!after.has(d.id));
        if(!added.length&&!removed.length){toast('No changes to project device links.');return;}
        pendingProjectLinks={projectId:p.id,ids,baseline};modal('Review project device links',esc(p.name),`<p class="aw-dialog-copy">${added.length} device${added.length===1?'':'s'} to link; ${removed.length} to remove from this project.</p><div class="table-wrap"><table><thead><tr><th>DEVICE</th><th>CHANGE</th><th>OTA PROFILE</th></tr></thead><tbody>${[...added.map(d=>({d,action:'Link'})),...removed.map(d=>({d,action:'Remove'}))].map(({d,action})=>`<tr><td>${esc(d.name)}</td><td>${action}</td><td>${esc(d.profile)}</td></tr>`).join('')}</tbody></table></div><p class="small muted mt-3">Removing a link stops this project from receiving the device's processed data. Primary and other project links remain unchanged.</p><div class="aw-actions mt-3">${button('Cancel','cancel-project-links')}${button('Confirm changes','confirm-project-links','','primary')}</div>`);return;
      }
      const name=data.name.trim();if(!name)throw Error('Enter a profile name.');
      if(state.deviceProfiles.some(p=>p.id!==form.dataset.id&&p.name.toLowerCase()===name.toLowerCase()))throw Error('A profile with this name already exists.');
      if(kind==='create'){const p=defaults(name,data.protocol);state.deviceProfiles.push(p);log('Profile · Create',name);closeModal();location.hash='#/assets/ota/'+p.id;return;}
      if(kind==='settings'){
        if(editing!==form.dataset.id)throw Error('Click Edit profile before changing configuration.');
        const requiredKeys={};for(const scope of ['telemetry','client','shared']){const keys=[...new Set(data['required-'+scope].split(',').map(k=>k.trim()).filter(Boolean))];if(keys.some(k=>!/^[A-Za-z0-9_.-]{1,64}$/.test(k)||['__proto__','constructor','prototype'].includes(k)))throw Error('Required keys must contain letters, digits, underscore, dot or hyphen.');requiredKeys[scope]=keys;}
        const interval=Number(data.reportingInterval);if(!Number.isInteger(interval)||interval<1||interval>86400)throw Error('Reporting interval must be 1–86400 seconds.');
        pendingProfile={id:form.dataset.id,name,protocol:data.protocol,description:data.description.trim(),reportingInterval:interval,targetFirmware:data.targetFirmware.trim(),channel:data.channel,requiredKeys};
        const count=state.devices.filter(d=>d.profileId===form.dataset.id).length;
        modal('Save profile configuration?',`${count} devices use this profile.`, `<p class="aw-dialog-copy">Save settings for <strong>${esc(name)}</strong>? Required-key protection applies to its device tables. Device values will stay as they are, and no control command or OTA update will be sent.</p><div class="aw-actions">${button('Keep editing','cancel-review')}${button('Save profile','confirm-save','','primary')}</div>`);
      }
    }catch(error){toast(error.message);}
  });
  return {active,online,profile,required,recordActivity,profileField,profileLink,ruleChain,ruleChainField,canUseRuleChain,canUsePrimary,options,status,connection,ensureDevice,renderProfiles,projectDevices:linkedDevices,
    setProfile,
    projectLinkButton:p=>button('Link devices','link-project',p),
    onNavigate(){editing='';pendingProfile=null;pendingProjectLinks=null;ota.onNavigate();membership.onNavigate();},
    searchItems:()=>state.deviceProfiles.map(p=>({name:p.name,route:'assets/ota/'+p.id,kind:'Device profile',ic:'layers'}))};
};
