/* Local firmware storage and simulated OTA jobs. No device or network access. */
window.createOtaUpdate = function(ctx, model) {
  const {state,esc,icon,modal,closeModal,toast,persist,log,renderApp}=ctx;
  const {active,online,profile,recordActivity}=model;
  state.otaJobs ||= [];
  const stamp=()=>new Date().toISOString();
  const time=v=>new Date(v).toLocaleString('sv-SE',{timeZone:'Asia/Bangkok'});
  const btn=(label,a,id,extra='')=>`<button type="button" class="btn" data-ota-action="${a}" data-id="${id}" ${extra}>${label}</button>`;
  let pending=null,busy=false;
  function database(){return new Promise((resolve,reject)=>{
    const r=indexedDB.open('iot-demo-firmware',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('packages',{keyPath:'id'});
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(Error('Firmware storage is unavailable in this browser.'));
  });}
  async function packageStore(mode,record){
    const db=await database();
    try{return await new Promise((resolve,reject)=>{
      const tx=db.transaction('packages',mode),store=tx.objectStore('packages');let value;
      const req=mode==='readwrite'?store.put(record):store.get(record);
      req.onsuccess=()=>value=req.result;
      tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(Error('Could not save the firmware file.'));tx.onabort=()=>reject(Error('Firmware storage was interrupted.'));
    });}finally{db.close();}
  }
  function activity(p,type,description,details){
    for(const d of state.devices.filter(d=>d.profileId===p.id))recordActivity(d,type,description,details);
  }
  function execute(job){
    const ts=stamp();job.startedAt=ts;job.status='Completed (simulation)';
    for(const target of job.targets){
      const d=state.devices.find(d=>d.id===target.id);
      target.status=!d||!active(d)||d.profileId!==job.profileId?'Excluded':!online(d)?'Deferred · offline':'Simulated success';
      if(d&&target.status==='Simulated success'){
        d.clientAttributes ||= [];
        const r=d.clientAttributes.find(r=>r.key==='firmwareVersion');
        if(r)Object.assign(r,{value:job.version,ts});else d.clientAttributes.push({key:'firmwareVersion',value:job.version,ts});
        d.lastResponseAt=ts;
      }
      if(d)recordActivity(d,'OTA','OTA update simulation',`Job ${job.id}; package ${job.package.name}; target ${job.version}; ${target.status}`,target.status);
    }
    job.finishedAt=ts;
    log('OTA · Simulated update',job.profileName);
  }
  function runDue(){
    let changed=false;
    for(const job of state.otaJobs)if(job.status==='Scheduled'&&new Date(job.scheduledAt)<=new Date()){execute(job);changed=true;}
    if(changed){persist();if(location.hash.includes('/assets/ota'))renderApp();toast('Scheduled OTA simulation completed.');}
  }
  // A local preview can execute schedules only while the page is open.
  setInterval(runDue,15000);
  setTimeout(runDue,0);
  function render(p){
    const f=p.firmwareFile,jobs=state.otaJobs.filter(j=>j.profileId===p.id);
    return `<section class="panel section-gap"><div class="panel-head"><div><h2>Firmware package & OTA update</h2><p>Local simulation · No firmware is sent to devices</p></div><span class="badge blue">BIN package</span></div><div class="panel-body ota-body"><form data-ota-form="upload" data-id="${p.id}" class="ota-upload"><label class="field-label" for="ota-bin">Upload firmware (.bin, up to 32 MB)</label><div class="ota-file-row"><input class="field-control" id="ota-bin" name="firmware" type="file" accept=".bin,application/octet-stream" required><button class="btn" type="submit">Upload BIN file</button></div></form>${f?`<div class="ota-package"><strong>${esc(f.name)}</strong><span>${(f.size/1024).toFixed(1)} KB · Uploaded ${time(f.uploadedAt)}</span><code title="SHA-256">SHA-256 ${esc(f.sha256)}</code></div>`:'<p class="small muted">No BIN file uploaded. Upload a package before starting or scheduling an update.</p>'}<form data-ota-form="prepare" data-id="${p.id}" class="ota-run"><div class="ota-target">Target firmware <strong>${esc(p.targetFirmware||'Not configured')}</strong><span class="small muted">Active online devices simulate success; offline devices are deferred; inactive devices are excluded.</span></div><div class="ota-schedule"><div class="field"><label class="field-label" for="ota-mode">Run time</label><select class="field-control" id="ota-mode" name="mode"><option value="now">Start now</option><option value="schedule">Schedule update</option></select></div><div class="field"><label class="field-label" for="ota-date">Schedule date & time · Bangkok (UTC+7)</label><input class="field-control" id="ota-date" name="scheduledAt" type="datetime-local" disabled></div><button class="btn primary" type="submit" ${!f||!p.targetFirmware?'disabled':''} id="ota-submit">Start OTA update</button></div></form><p class="small muted">Schedules run while this demo is open. An overdue schedule runs when the demo is reopened. Deferred devices are not retried automatically.</p></div></section><section class="panel section-gap"><div class="panel-head"><div><h2>Update jobs</h2><p>Created time, schedule and per-device simulation results · Bangkok</p></div></div><div class="table-wrap"><table data-table="ota-jobs"><thead><tr><th>CREATED / SCHEDULED</th><th>PACKAGE / TARGET</th><th>STATUS</th><th>RESULTS</th><th></th></tr></thead><tbody>${jobs.map(j=>`<tr><td>${time(j.createdAt)}<span class="cell-sub">${j.scheduledAt?'Scheduled '+time(j.scheduledAt):'Started immediately'}</span></td><td>${esc(j.package.name)}<span class="cell-sub">${esc(j.version)}</span></td><td><span class="badge ${j.status==='Scheduled'?'blue':'gray'}">${esc(j.status)}</span></td><td>${j.targets.filter(t=>t.status==='Simulated success').length} success · ${j.targets.filter(t=>t.status?.startsWith('Deferred')).length} deferred · ${j.targets.filter(t=>t.status==='Excluded').length} excluded</td><td>${btn('Details','details',j.id)}${j.status==='Scheduled'?btn('Cancel','cancel',j.id):''}</td></tr>`).join('')||'<tr><td colspan="5" class="aw-empty">No update jobs yet.</td></tr>'}</tbody></table></div></section>`;
  }
  document.addEventListener('change',e=>{
    if(e.target.id==='ota-mode'){const date=document.querySelector('#ota-date');date.disabled=e.target.value!=='schedule';date.required=!date.disabled;document.querySelector('#ota-submit').textContent=date.disabled?'Start OTA update':'Schedule OTA update';}
  });
  document.addEventListener('submit',async e=>{
    const form=e.target,kind=form.dataset.otaForm;if(!kind)return;e.preventDefault();if(!form.reportValidity()||busy)return;
    const p=profile(form.dataset.id);if(!p)return;
    try{
      if(kind==='upload'){
        const f=form.querySelector('[type=file]').files[0];
        if(!f||!f.name.toLowerCase().endsWith('.bin')||!f.size||f.size>32*1024*1024)throw Error('Choose a non-empty .bin file up to 32 MB.');
        busy=true;const submit=form.querySelector('[type=submit]');submit.disabled=true;submit.textContent='Saving file…';
        const bytes=await f.arrayBuffer(),hash=await crypto.subtle.digest('SHA-256',bytes);
        const meta={id:'bin-'+crypto.randomUUID(),name:f.name,size:f.size,sha256:Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join(''),uploadedAt:stamp()};
        await packageStore('readwrite',{...meta,blob:new Blob([bytes],{type:'application/octet-stream'})});
        p.firmwareFile=meta;p.otaPackage=f.name;
        activity(p,'OTA','Firmware package uploaded',`${f.name}; SHA-256 ${meta.sha256}`);log('OTA · Upload BIN package',p.name);persist();renderApp();toast('BIN file saved in this browser.');return;
      }
      if(kind==='prepare'){
        if(!p.firmwareFile||!p.targetFirmware)throw Error('Upload a BIN package and configure a target version first.');
        const stored=await packageStore('readonly',p.firmwareFile.id);if(!stored?.blob)throw Error('The stored BIN file is missing. Upload it again.');
        const data=new FormData(form),scheduled=data.get('mode')==='schedule';let scheduledAt=null;
        if(scheduled){scheduledAt=new Date(data.get('scheduledAt')+':00+07:00');if(!Number.isFinite(+scheduledAt)||scheduledAt<=new Date())throw Error('Choose a future schedule date and time in Bangkok.');scheduledAt=scheduledAt.toISOString();}
        const devices=state.devices.filter(d=>d.profileId===p.id);
        if(!devices.some(active))throw Error('This profile has no active devices to update.');
        pending={id:'OTA-'+crypto.randomUUID().slice(0,8),profileId:p.id,profileName:p.name,version:p.targetFirmware,package:{...p.firmwareFile},scheduledAt,targets:devices.map(d=>({id:d.id,name:d.name,status:active(d)?'Pending':'Excluded'}))};
        modal(scheduled?'Schedule OTA update?':'Start OTA update?',esc(p.name)+' · Local simulation',`<p class="aw-dialog-copy">${esc(p.firmwareFile.name)} → ${esc(p.targetFirmware)}<br>${devices.filter(active).length} active devices (${devices.filter(online).length} online).<br>${scheduled?'Schedule: '+time(scheduledAt)+' Bangkok':'Start the simulation now.'}</p><p class="small muted">No firmware will be delivered to physical devices.</p><div class="aw-actions">${btn('Cancel','dismiss','')}${btn(scheduled?'Schedule OTA update':'Start OTA update','confirm',p.id)}</div>`);
      }
    }catch(error){toast(error.message);}finally{busy=false;const submit=document.querySelector('[data-ota-form=upload] [type=submit]');if(submit){submit.disabled=false;submit.textContent='Upload BIN file';}}
  });
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-ota-action]');if(!el)return;e.preventDefault();const a=el.dataset.otaAction;
    if(a==='dismiss'){pending=null;closeModal();return;}
    if(a==='confirm'&&pending){
      const job=pending;pending=null;job.createdAt=stamp();job.createdBy=state.profileName||'Thana Sukjai';job.status=job.scheduledAt?'Scheduled':'Pending';state.otaJobs.unshift(job);
      const p=profile(job.profileId);
      if(job.scheduledAt){activity(p,'OTA','OTA update scheduled',`Job ${job.id}; ${job.package.name}; ${time(job.scheduledAt)} Bangkok`);log('OTA · Schedule update',p.name);}else execute(job);
      persist();closeModal();renderApp();toast(job.scheduledAt?'OTA simulation scheduled.':'OTA simulation completed.');return;
    }
    const job=state.otaJobs.find(j=>j.id===el.dataset.id);if(!job)return;
    if(a==='cancel'&&job.status==='Scheduled'){job.status='Cancelled';job.cancelledAt=stamp();activity(profile(job.profileId),'OTA','Scheduled OTA update cancelled',`Job ${job.id}`);log('OTA · Cancel schedule',job.profileName);persist();renderApp();toast('Schedule cancelled.');}
    if(a==='details')modal('OTA job details',esc(job.id)+' · Created by '+esc(job.createdBy),`<p class="small muted">${esc(job.package.name)} · ${esc(job.version)} · ${esc(job.status)}</p><div class="table-wrap"><table><thead><tr><th>DEVICE</th><th>SIMULATION RESULT</th></tr></thead><tbody>${job.targets.map(t=>`<tr><td>${esc(t.name)}</td><td>${esc(t.status)}</td></tr>`).join('')}</tbody></table></div>`);
  });
  return {render,onNavigate(){pending=null;}};
};
