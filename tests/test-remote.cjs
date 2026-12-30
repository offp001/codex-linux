const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm");
const code=fs.readFileSync(__dirname+"/web-remote.js","utf8");
const {apply}=require("../community/linux-features/local/persistent-picker/remote-status.js")
assert.equal(apply(code),code)
const start=code.lastIndexOf("function(e){",code.indexOf("/*codexn-remote-session*/"))
const end=code.indexOf("}(ef.error)",start)
assert(start>0 && end>start && end-start<500);
class Denied extends Error{}
const mapper=vm.runInNewContext("("+code.slice(start,end+1)+")",{d:{L:Denied}})
for(const text of ['Workspace routing is unavailable','Sign in to ChatGPT to check remote control authorization.']){
  assert.equal(mapper(new Error(text)),'codexn-sign-in');
  assert.equal(mapper(Object.assign(new Denied(text),{errorCode:'codex_workspace_access_denied'})),'workspace-access-denied');
}
assert.equal(mapper(new Error('transient')),'unknown')
assert.equal(mapper(null),undefined)
console.log('PASS remote sign-in, access denied, unknown errors and success');
