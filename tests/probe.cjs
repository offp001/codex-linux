const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(process.argv[2]||__dirname+'/main.js','utf8');
const deps={53630:{jr:'unified-computer-use',jE:'browser',Li:({localVersion})=>'/fake/cache/'+localVersion,uF:()=>true},95440:{$:()=>({warning(){}})},11125:{D:()=>'/fake'},50836:{x:{resolve:()=>'/demo'}},63116:{r:()=> 'openai-bundled',S:'openai-bundled'},66711:{r:()=>true,L:async()=>({serviceAppPath:null})},87954:{w:()=>({platform:'linux',nodePath:'/node',nodeReplPath:'/repl'})}};
function load(id){
 const start=src.indexOf('},'+id+'(')+2; assert(start>1);
 const text=src.slice(start); const end=text.search(/\},\d+\([\w,]+\)\{/);assert(end>0);
 const mod=vm.runInNewContext('({'+text.slice(0,end+1)+'})')[id];
 const req=id=>deps[id]??load(id);req.d=(out,keys,literals)=>Object.assign(out,literals);
 const out={};mod({},out,req);return out
}
(async()=>{
const sel=load(61888);
for (const marketplaces of [undefined,null,[],[{name:'openai-bundled',path:'/demo',plugins:[{name:'unified-computer-use',installed:true,enabled:true,localVersion:'test',availability:'AVAILABLE'}]}]]){
const out=await sel.g({appServerConnection:{},desktopFeatureAvailability:{computerUse:true,browserUseTinysky:true},marketplaces,shouldUseWslPaths:false});
assert.equal(out.computerUse,!!marketplaces?.length);
assert.equal(out.codexLinuxCuaPluginRoot,marketplaces?.length?'/fake/cache/test':null);console.log('PASS',marketplaces?.length??String(marketplaces),out.computerUse)
}})().catch(e=>{console.error(e.stack.slice(0,430));process.exitCode=1})
