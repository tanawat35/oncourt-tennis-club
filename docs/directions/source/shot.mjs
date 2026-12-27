import { createRequire } from 'module';const require=createRequire(import.meta.url);const {chromium}=require('playwright');
const [,,page,out,w=1440,h=900,wait=600]=process.argv;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:+w,height:+h}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|swiftshader/i.test(m.text()))console.log(m.type(),m.text().slice(0,400))});
await p.goto('http://localhost:5050/docs/directions/source/'+page);const t=Date.now();
await p.waitForFunction(()=>document.title==='done',null,{timeout:+wait*1000});await p.waitForTimeout(300);
await p.screenshot({path:out+'.png',timeout:900000});console.log(out,((Date.now()-t)/1000).toFixed(0)+'s');await b.close();
