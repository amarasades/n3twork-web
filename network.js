// Optional N3twork client. No server requests before explicit pairing.
window.createN3twork = function(adapter) {
  const key='tabl3:n3twork';
  const get=id=>document.getElementById(id);
  const dialog=get('network');
  let session, access=null, busy=false;
  try{session=JSON.parse(localStorage.getItem(key))}catch{}
  function report(text){
    get('netStatus').textContent=[access?.role,text].filter(Boolean).join(' · ');
    get('netOpen').textContent=session?'N3twork · '+text:'Connect N3twork';
    get('netSetup').hidden=!!session;
    get('netStop').hidden=!session;
    adapter.status?.({paired:!!session,url:session?.url,text,access});
    get('netNow').hidden=!session;
    get('netHost').textContent=session?.url||'';
  }
  async function request(client,path,options={}){
    const headers=client.token?{Authorization:'Bearer '+client.token}:{};
    const response=await fetch(client.url+path,{...options,headers:{...headers,...options.headers},
      mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',
      signal:AbortSignal.timeout(15000)});
    if(response.status===401){
      if(session===client)access=null;
      throw Error('Access denied. Pair again.');
    }
    if(response.status===403)throw Error('Permission denied. Check your device role.');
    if(response.status===423)throw Error('Board access paused.');
    if(response.status===404)throw Error('Revision unavailable.');
    if(response.status===409)throw Error('Board changed. Refresh before retrying.');
    if(!response.ok)throw Error('Sync paused · '+response.status);
    return response;
  }
  function showError(e){
    if(e.message==='Permission denied. Check your device role.')access=null;
    report(e instanceof TypeError || e.name==='TimeoutError'?'Offline · retrying':e.message);
  }
  get('netOpen').onclick=()=>{adapter.hideMenu();dialog.showModal()};
  get('netStop').onclick=()=>{
    access=null;session=null;localStorage.removeItem(key);
    report('Disconnected. Local copies remain. Revoke this device on the laptop.');
  };
  get('netPair').onclick=async()=>{
    const [url,code]=get('netCode').value.trim().split('#');
    if(!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(url)||!/^[\w-]{43}$/.test(code)){
      report('Paste a full invitation from your laptop.');return;
    }
    if(!adapter.ready()){report('Finish editing and use browser storage to pair.');return}
    if(!confirm('Pair with '+url+'? Editor and admin access sync ALL browser boards. Viewer access allows downloads only.'))return;
    get('netPair').disabled=true;
    try{
      const response=await request({url},'/pair',{method:'POST',headers:{
        'X-Invitation':code,'X-Device':get('netName').value.replace(/[^ -~]/g,'').trim()||'Tabl3'}});
      const {token}=await response.json();
      const client={url,token};
      localStorage.setItem(key,JSON.stringify(client));
      session=client;
      get('netCode').value='';
      report('Connecting…');
      await sync();
    }catch(e){showError(e)}
    finally{get('netPair').disabled=false}
  };
  const idOK=id=>typeof id==='string' && /^[a-zA-Z0-9_-]{1,60}$/.test(id) && !(id in Object.prototype);
  function checked(board){
    if(!board||board.format!=='tabl3'||board.version!==1||typeof board.name!=='string'||!Array.isArray(board.items))return false;
    return board.items.every(i=>i&&idOK(i.id)&&
      ['link','frame','sticky','text','rect','ellipse','doc','image','swatch','pen'].includes(i.type)&&
      (i.color==null||/^(ink|#[0-9a-f]{6})$/i.test(i.color))&&
      (i.text==null||typeof i.text==='string')&&
      (i.type==='link' ? idOK(i.from)&&idOK(i.to) : [i.x,i.y,i.w,i.h].every(Number.isFinite))&&
      (i.type!=='pen'||Array.isArray(i.pts)&&i.pts.every(pt=>Array.isArray(pt)&&pt.every(Number.isFinite)))&&
      (!i.portal||idOK(i.portal))&&
      (!i.file||/^assets\/[\w.-]+$/.test(i.file))&&
      (!i.src||/^data:image\/(png|jpeg|webp|gif);base64,/i.test(i.src)));
  }
  function snapshot(d,id){
    const meta=d.boards[id];
    if(!meta)return null;
    return {format:'tabl3',version:1,name:meta.name,created:meta.created,updated:meta.updated,
      items:Object.values(d.objs[id]||{})};
  }
  async function fingerprint(b){
    const bytes=new TextEncoder().encode(JSON.stringify([b.name,b.items]));
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  }
  function active(client){
    return client===session&&adapter.ready()&&JSON.parse(localStorage.getItem(key))?.token===client.token;
  }
  async function reconcile(client,id,remote){
    if(!idOK(id))throw Error('Unsupported board ID');
    const before=adapter.load(),local=snapshot(before,id);
    const base=before.network?.[id];
    const known=base?.url===client.url?base:null;
    if(!local&&known?.hidden)return;
    const hash=local&&await fingerprint(local);
    if(!active(client))return;
    if(remote&&known?.rev===remote.rev&&known.hash===hash)return;
    if(remote&&remote.rev!==known?.rev){
      const res=await request(client,'/boards/'+id+'/'+remote.rev);
      const incoming=await res.json();
      if(!checked(incoming))throw Error('Check board format · '+id);
      const nextHash=await fingerprint(incoming);
      if(!active(client))return;
      const d=adapter.load();
      if(JSON.stringify(snapshot(d,id))!==JSON.stringify(local))return;
      let copy;
      if(local&&hash!==nextHash&&known?.hash!==hash&&before.seeds?.[id]!==hash){
        copy='copy-'+crypto.randomUUID();
        d.boards[copy]={...d.boards[id],name:local.name+' (conflict copy)',updated:Date.now()};
        d.objs[copy]=d.objs[id];
      }
      d.boards[id]={name:incoming.name,created:incoming.created,updated:incoming.updated};
      d.objs[id]=Object.fromEntries(incoming.items.map(item=>[item.id,item]));
      (d.network??={})[id]={url:client.url,rev:remote.rev,hash:nextHash};
      adapter.save(d,hash!==nextHash?id:null,copy);
      return;
    }
    if(!local)return;
    if(!checked(local))throw Error('Check board format · '+id);
    const res=await request(client,'/boards/'+id,{method:'PUT',body:JSON.stringify(local),
      headers:{'Content-Type':'application/json','If-Match':'"'+(remote?.rev||0)+'"'}});
    const {rev}=await res.json();
    if(!active(client))return;
    const d=adapter.load();
    if(!d.boards[id])return;
    (d.network??={})[id]={url:client.url,rev,hash};
    adapter.save(d);
  }
  async function sync(){
    const client=session;
    if(!client||busy||document.hidden)return;
    if(!adapter.ready()){report('Paused · finish editing or switch to browser storage');return}
    busy=true;
    try{
      const response=await fetch(client.url+'/me',{
        headers:{Authorization:'Bearer '+client.token},credentials:'omit',cache:'no-store',
        redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)
      });
      if(!active(client))return;
      // Previous servers expose an editor-only board API and return 404 for /me.
      if(response.status===404)access={role:'editor',legacy:true,paused:false};
      else{
        if(!response.ok){access=null;throw Error('Check device access or pair again.')}
        const current=await response.json();
        if(!active(client))return;
        if(!['viewer','editor','admin'].includes(current.role)){access=null;throw Error('Unknown device role.')}
        access=current;
      }
      if(access.paused){report('Board access paused.');return}
      const heads=await (await request(client,'/boards')).json();
      if(!active(client))return;
      adapter.heads?.(heads);
      if(access.role==='viewer'){
        report('Last check '+new Date().toLocaleTimeString()+' · Download only. Edits stay local.');
        return;
      }
      const remote=new Map(heads.map(b=>[b.id,b]));
      const ids=new Set([...Object.keys(adapter.load().boards),...remote.keys()]);
      let error;
      for(const id of ids){
        if(!active(client))return;
        try{await reconcile(client,id,remote.get(id))}
        catch(e){
          if(e.message.startsWith('Check board format'))error=e;
          else throw e;
        }
      }
      if(error)throw error;
      if(active(client))report('Last check '+new Date().toLocaleTimeString());
    }catch(e){if(client===session)showError(e)}
    finally{busy=false}
  }
  get('netNow').onclick=sync;
  report(session?'Waiting to sync':'');
  setInterval(sync,4000);
  addEventListener('online',sync);
  document.addEventListener('visibilitychange',sync);
  // Limit dashboard operations to the authenticated board API.
  async function revision(id,rev){
    const client=session;
    if(!client||!idOK(id)||!Number.isSafeInteger(rev)||rev<1)throw Error('Choose a board revision.');
    const response=await request(client,'/boards/'+id+'/'+rev);
    if(!active(client))throw Error('Connection changed. Try again.');
    return response.blob();
  }
  async function upload(id,board,base){
    const client=session;
    if(!client||!access||access.role==='viewer'||access.paused)throw Error('Board upload unavailable.');
    if(!client||!idOK(id)||!checked(board)||!Number.isSafeInteger(base)||base<0)
      throw Error('Invalid board or revision.');
    return request(client,'/boards/'+id,{method:'PUT',body:JSON.stringify(board),
      headers:{'Content-Type':'application/json','If-Match':'"'+base+'"'}});
  }
  async function manage(path,method='GET',role){
    if(!session||access?.role!=='admin')throw Error('Admin access required.');
    const current=session;
    const response=await request(current,path,{method,headers:role?{'X-Role':role}:{}});
    if(current!==session)throw Error('Connection changed.');
    return response.json();
  }

  return {
    sync,fingerprint,paired:()=>!!session,revision,upload,checked,snapshot,idOK,
    access:()=>access,
    listDevices:()=>manage('/devices'),
    invite:role=>manage('/invite','POST',role),
    cancelInvite:()=>manage('/invite','DELETE'),
    changeDevice:(id,role)=>manage('/devices/'+encodeURIComponent(id),role?'PUT':'DELETE',role),
    pause:paused=>manage(paused?'/pause':'/resume','POST'),
  };
};
