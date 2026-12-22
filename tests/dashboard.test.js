const test = require("node:test");
const { readFileSync } = require("node:fs");
const path = require("node:path");

test("dashboard local files and paired board operations", async () => {
 const [html,clientCode,dashboard,codec,example] = [
   "index.html","network.js","dashboard.js","files.js","tests/example.not3",
 ].map(file => readFileSync(path.join(__dirname, "..", file),"utf8"));
 const els={},events={},data={},requests=[];
 class El{
 constructor(tag){this.tagName=tag;this.children=[];this.value='';this.hidden=false;this.style={};this.classList={toggle(){}}}
 setAttribute(k,v){this[k]=v}append(...els){this.children.push(...els)}replaceChildren(...els){this.children=[...els]}
 showModal(){this.open=true}reportValidity(){return true}
 }
 for(let [,key]of html.matchAll(/\sid="([^"]+)"/g))els[key]=new El(key);
 const window={addEventListener:(k,fn)=>events[k]=fn},document={body:new El('body'),createElement:k=>new El(k),getElementById:k=>{if(!els[k])throw Error('missing '+k);return els[k]},addEventListener(){}};
 const localStorage={getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v,removeItem:k=>delete data[k]};
 let boards=[],conflict=false,role='editor',paused=false;
 const fetch=async (url,options)=>{
 const path=url.slice('https://host.invalid'.length);requests.push([path,options.method,options.headers]);
 if(path==='/pair')return {ok:true,status:201,json:async()=>({token:'test'})};
 if(options.headers.Authorization!=='Bearer test')throw Error('authorization');
 if(path==='/me')return {ok:true,status:200,json:async()=>({role,id:'phone',paused})};
 if(path==='/devices')return {ok:true,status:200,json:async()=>({devices:[],paused})};
 if(path==='/boards')return {ok:true,status:200,json:async()=>boards};
 if(options.method==='PUT')return {ok:!conflict,status:conflict?409:201,json:async()=>({rev:1})};
 if(path==='/boards/doc/2')return {ok:true,status:200,blob:async()=>'downloaded'};
 throw Error('unexpected path');
 };
 const built=new Function("window","document","localStorage","fetch","addEventListener","setInterval","confirm","crypto","AbortSignal",codec+"\n"+clientCode+"\n"+dashboard+"\nreturn {client,importFile,localRows,switchLibrary,render};");
 const api=built(window,document,localStorage,fetch,()=>{},()=>{},()=>true,{getRandomValues:a=>a.fill(2)},{timeout:()=>1});
 const check=(v,name)=>{if(!v)throw Error(name)};
 check(!requests.length&&els.heading.textContent==='Local only','offline');
 await api.importFile({name:'a.not3',text:async()=>example},false);
 const board={name:"Test",format:"tabl3",version:1,items:[]};
 const file={name:"doc.tabl3.json",text:async()=>JSON.stringify(board)};
 await api.importFile(file,false);
 const rows=api.localRows();check(rows.length===2&&rows.some(r=>r.href==='https://amarasades.github.io/tabl3/#doc')&&rows.some(r=>r.href.startsWith('https://amarasades.github.io/Not3/#note=')),'file rows');
 let failed=false;try{await api.importFile(file,false)}catch{failed=true}
 check(failed,'duplicate board protection');
 els.search.value='field';api.render();check(els.files.children.length===1,'search');
 delete data["tabl3:v1"];
 els.netCode.value="https://host.invalid#"+"X".repeat(43);
 els.netName.value='Test device';await els.netPair.onclick();
 check(api.client.paired()&&requests[0][0]==='/pair'&&requests[1][0]==='/me'&&requests[2][0]==='/boards'&&els.heading.textContent==='Connected','pairing');
 check(await api.client.revision('doc',2)==='downloaded','revision');
 await api.importFile(file,true);check(requests.at(-1)[1]==='PUT'&&requests.at(-1)[2]['If-Match']==='"0"','upload');
 conflict=true;failed=false;try{await api.importFile(file,true)}catch(e){failed=e.message.includes('changed')}
 check(failed,'conflict');
 role='viewer';await api.client.sync();
 check(els.admin.hidden && api.client.access().role==='viewer','read-only');
 const last=requests.length;
 failed=false;try{await api.client.upload('doc',board,1)}catch{failed=true}
 check(failed&&requests.length===last,'no viewer write');
 role='admin';await api.client.sync();
 check(!els.admin.hidden&&(await api.client.listDevices()).devices.length===0,'delegation');
 paused=true;await api.client.sync();
 check(els.heading.textContent==='Paused','paused');
 role='viewer';paused=false;await api.client.sync();
 check(els.admin.hidden,'demotion');
 els.netStop.onclick();check(!api.client.paired()&&!data['tabl3:n3twork']&&api.localRows().length===1,'disconnect');
});
