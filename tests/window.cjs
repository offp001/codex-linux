const fs = require('node:fs');
const assert = require('node:assert/strict');
const {chromium} = require(process.argv[2]+'/cua_node/lib/node_modules/playwright-core');
const [port] = fs.readFileSync(process.argv[3],'utf8').split('\n');
async function run() {
  const browser=await chromium.connectOverCDP('http://127.0.0.1:'+Number(port));
  try {
    let page;
    for (let n=0;n<100;n++) {
      page=browser.contexts().flatMap(c=>c.pages()).find(p=>p.url().includes('index.html') || p.url().includes('app://') || p.url().includes('chatgpt://'));
      if(page)break;
      await new Promise(resolve=>setTimeout(resolve,160));
    }
    if(!page) {
      console.log('Page types',browser.contexts().flatMap(c=>c.pages().map(p=>p.url().split('/')[0])));
      throw Error('No desktop window');
    }
    await page.waitForFunction(()=>document.body?.innerText.length>10,null,{timeout:16000});
    await page.waitForTimeout(1600);
    const view=await page.evaluate(()=>({lang:document.documentElement.lang, browser:navigator.language,text:document.body.innerText}));
    await page.screenshot({path:'/results/first-window.png'});
    console.log('Window',view.lang,view.browser,JSON.stringify(view.text.slice(0,120)));
    assert.match(view.lang||view.browser,/^(?:tr|en)(?:-|$)/i);
    assert.match(view.text,/log in|sign in|continue|welcome|start|new chat|open a folder|what should|let.s|build|create|help|chatgpt|codex/i);

  } finally {
    await browser.close();
  }
}
run().catch(error=>{console.error(error.message);process.exitCode=1});
