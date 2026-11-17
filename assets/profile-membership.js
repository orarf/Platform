/* OTA profile membership is stored once, on the device's profileId. */
window.createProfileMembership = function(ctx,model){
  const {state,esc,icon,modal,closeModal,toast,log,renderApp}=ctx;
  const {profile,setProfile,recordActivity,status,connection}=model;
  const button=(label,action,id,extra='')=>`<button type="button" class="btn" data-pm-action="${action}" data-id="${esc(id)}" ${extra}>${label}</button>`;
  const searches=new Map();
  let pending=null;
  function render(p){
    const term=searches.get(p.id)||'',all=state.devices.filter(d=>d.profileId===p.id);
    const list=all.filter(d=>(d.name+' '+d.label+' '+d.tags.join(' ')).toLowerCase().includes(term.toLowerCase()));
    return `<div class="filters"><div class="search-input">${icon('search')}<input data-pm-search="${p.id}" aria-label="Search devices in this OTA profile" placeholder="Search name, label or tag..." value="${esc(term)}"></div><span class="small muted">${list.length} / ${all.length} devices</span></div><div class="table-wrap pm-device-scroll" role="region" aria-label="Devices in this profile" tabindex="0"><table data-table="profile-devices"><thead><tr><th>DEVICE</th><th>ACTIVE</th><th>CONNECTION</th><th>LAST RESPONSE · BANGKOK</th><th>MEMBERSHIP</th></tr></thead><tbody>${list.map(d=>`<tr data-device="${esc(d.id)}"><td><a class="cell-main" href="#/assets/device/${d.id}">${esc(d.name)}</a><span class="cell-sub">${esc(d.label)}</span></td><td>${status(d)}</td><td>${connection(d)}</td><td>${d.lastResponseAt?new Date(d.lastResponseAt).toLocaleString('sv-SE',{timeZone:'Asia/Bangkok'}):'No response yet'}</td><td>${d.archived?'<span class="small muted">Archived - read only</span>':button('Remove','remove',d.id,`data-profile="${p.id}" aria-label="Remove ${esc(d.name)} from OTA profile"`)}</td></tr>`).join('')||'<tr><td colspan="5" class="aw-empty">No matching devices. Use Add devices to assign an OTA profile.</td></tr>'}</tbody></table></div><div class="table-footer">Membership is also shown in Device properties → OTA Profile.</div>`;
  }
  function groupDescendants(id){const ids=new Set([id]);let changed=true;while(changed){changed=false;for(const group of state.assets)if(ids.has(group.parentId)&&!ids.has(group.id)){ids.add(group.id);changed=true;}}return ids;}
  function groupPath(id){const parts=[],seen=new Set();let group=state.assets.find(a=>a.id===id);while(group&&!seen.has(group.id)){seen.add(group.id);parts.unshift(group.name);group=state.assets.find(a=>a.id===group.parentId);}return parts.join(' / ');}
  function pickerDevices(form,p){
    if(form.elements.selectionMode.value==='device'){const ids=new Set(new FormData(form).getAll('deviceIds'));return state.devices.filter(d=>ids.has(d.id)&&!d.archived&&d.profileId!==p.id);}
    const groups=new Set(new FormData(form).getAll('assetGroups')),groupIds=new Set();for(const id of groups)if(id!=='unassigned'&&state.assets.some(a=>a.id===id))for(const descendant of groupDescendants(id))groupIds.add(descendant);
    return state.devices.filter(d=>!d.archived&&d.profileId!==p.id&&(groupIds.has(d.assetId)||(groups.has('unassigned')&&(!d.assetId||!state.assets.some(a=>a.id===d.assetId)))));
  }
  function updatePicker(form){const p=profile(form.dataset.id);if(!p)return;const byGroup=form.elements.selectionMode.value==='group';form.querySelector('[data-pm-device-picker]').hidden=byGroup;form.querySelector('[data-pm-group-picker]').hidden=!byGroup;const count=pickerDevices(form,p).length;form.querySelector('#pm-selection-count').textContent=count+' selected';form.querySelector('[data-pm-review]').disabled=!count;}
  function addDialog(p){
    const candidates=state.devices.filter(d=>!d.archived&&d.profileId!==p.id),groups=state.assets.slice().sort((a,b)=>groupPath(a.id).localeCompare(groupPath(b.id)));
    modal('Add devices to OTA profile',esc(p.name),`<form data-pm-form="add" data-id="${esc(p.id)}"><p class="aw-dialog-copy">Each device has one OTA Profile. Devices already assigned elsewhere will move to this profile after confirmation. Their asset group, rule chain and saved readings are kept.</p><fieldset class="pm-selection-mode"><legend class="field-label">Select devices by</legend><label><input type="radio" name="selectionMode" value="device" checked> Device name</label><label><input type="radio" name="selectionMode" value="group"> Asset hierarchy group</label></fieldset><div data-pm-device-picker><div class="search-input pm-picker-search">${icon('search')}<input data-pm-picker-search aria-label="Find devices to add" placeholder="Find name, tag or current OTA profile..."></div><div class="aw-assignment-list">${candidates.map(d=>`<label class="aw-assignment" data-pm-candidate data-search="${esc((d.name+' '+d.label+' '+d.tags.join(' ')+' '+d.profile).toLowerCase())}"><input type="checkbox" name="deviceIds" value="${esc(d.id)}"><span><strong>${esc(d.name)}</strong><small>${esc(d.profile)} &middot; ${d.enabled?'Active':'Inactive'} &middot; ${esc(d.connectionStatus)}</small></span></label>`).join('')||'<p class="aw-empty">All devices already belong to this profile.</p>'}</div></div><div data-pm-group-picker hidden><p class="small muted pm-group-help">Selecting a group includes eligible devices in its child groups, including inactive devices. Devices already in this profile are skipped.</p><div class="aw-assignment-list">${groups.map(group=>{const ids=groupDescendants(group.id),count=candidates.filter(d=>ids.has(d.assetId)).length;return `<label class="aw-assignment"><input type="checkbox" name="assetGroups" value="${esc(group.id)}" ${count?'':'disabled'}><span><strong>${esc(groupPath(group.id))}</strong><small>${count} eligible device${count===1?'':'s'} including child groups</small></span></label>`;}).join('')}${(()=>{const count=candidates.filter(d=>!d.assetId||!state.assets.some(a=>a.id===d.assetId)).length;return `<label class="aw-assignment"><input type="checkbox" name="assetGroups" value="unassigned" ${count?'':'disabled'}><span><strong>Unassigned</strong><small>${count} eligible device${count===1?'':'s'}</small></span></label>`;})()}</div></div><div class="aw-actions"><span class="small muted" id="pm-selection-count">0 selected</span><button class="btn primary" type="submit" data-pm-review disabled>Review assignment</button></div></form>`);
  }
  document.addEventListener('input',e=>{
    if(e.target.hasAttribute('data-pm-search')){
      const input=e.target,id=input.dataset.pmSearch,pos=input.selectionStart;searches.set(id,input.value);renderApp();
      const next=document.querySelector('[data-pm-search]');next?.focus();next?.setSelectionRange(pos,pos);
    }
    if(e.target.hasAttribute('data-pm-picker-search')){
      const term=e.target.value.toLowerCase();document.querySelectorAll('[data-pm-candidate]').forEach(row=>row.hidden=!row.dataset.search.includes(term));
    }
  });
  document.addEventListener('change',e=>{const form=e.target.closest('[data-pm-form="add"]');if(form)updatePicker(form);});
  document.addEventListener('submit',e=>{
    const form=e.target;if(!form.dataset.pmForm)return;e.preventDefault();
    const p=profile(form.dataset.id);if(!p)return;
    const devices=pickerDevices(form,p);
    if(!devices.length){toast('Select at least one device to add.');return;}
    pending={profileId:p.id,deviceIds:devices.map(d=>d.id),remove:false};
    modal('Confirm OTA profile assignment',esc(p.name),`<p class="aw-dialog-copy">Assign ${devices.length} device${devices.length===1?'':'s'} to this OTA profile? The OTA Profile field in each device's properties will update.</p><div class="table-wrap"><table><thead><tr><th>DEVICE</th><th>CURRENT OTA PROFILE</th><th>NEW OTA PROFILE</th></tr></thead><tbody>${devices.map(d=>`<tr><td>${esc(d.name)}</td><td>${esc(d.profile)}</td><td>${esc(p.name)}</td></tr>`).join('')}</tbody></table></div><p class="small muted mt-3">Existing scheduled jobs keep their original target list. At run time, only devices still in that job's profile are eligible.</p><div class="aw-actions mt-3">${button('Cancel','cancel','')}${button('Assign devices','confirm',p.id)}</div>`);
  });
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-pm-action]');if(!el)return;e.preventDefault();
    const a=el.dataset.pmAction,id=el.dataset.id;
    if(a==='cancel'){pending=null;closeModal();return;}
    if(a==='add'){const p=profile(id);if(p)addDialog(p);return;}
    if(a==='remove'){
      const d=state.devices.find(d=>d.id===id),p=profile(el.dataset.profile);if(!d||!p||d.archived||d.profileId!==p.id)return;
      pending={profileId:p.id,deviceIds:[id],remove:true};
      modal('Remove device from OTA profile?',esc(d.name),`<p class="aw-dialog-copy">Remove this device from <strong>${esc(p.name)}</strong>? Its OTA Profile will become <strong>No OTA profile</strong>. The device stays in Assets with its rule chain, data and credentials. Pending OTA jobs for this profile will skip it.</p><div class="aw-actions">${button('Keep device','cancel','')}${button('Remove from profile','confirm',p.id)}</div>`);return;
    }
    if(a==='confirm'&&pending){
      const update=pending,p=profile(update.profileId);if(!p)return;
      let count=0;
      for(const id of update.deviceIds){
        const d=state.devices.find(d=>d.id===id);if(!d||d.archived||(update.remove&&d.profileId!==p.id)||(!update.remove&&(d.archived||d.profileId===p.id)))continue;
        const before=d.profile;setProfile(d,update.remove?null:p.id);
        recordActivity(d,'Configuration',update.remove?'Removed from OTA profile':'OTA profile assignment changed',{before,after:d.profile});count++;
      }
      pending=null;log('OTA Profile · '+(update.remove?'Remove device':'Assign devices'),p.name+' / '+count);closeModal();renderApp();toast(update.remove?'Device removed from OTA profile.':'OTA profile assignments saved.');
    }
  });
  return {render,addButton:p=>button(icon('plus')+'Add devices','add',p.id),onNavigate(){pending=null;}};
};
