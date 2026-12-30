"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { apply, descriptors } = require("./patch");
const ui =
  process.env.PICKER_FIXTURE &&
  readFileSync(process.env.PICKER_FIXTURE, "utf8");
test("Refuses unrelated bundles and incomplete updates", () => {
  assert.throws(() => apply(""), /structure/);
  assert.throws(
    () =>
      apply(
        descriptors[0].assetNeedles.join(" ") + " data-linux-persistent-hint",
      ),
    /Partial/,
  );
});
test(
  "Unique and idempotent on the official Linux bundle",
  { skip: !ui },
  () => {
    const patched = apply(ui);
    assert.notEqual(ui, patched);
    assert.equal(apply(patched), patched);
    assert.throws(() => apply(ui + ui), /Expected one/);
    assert.throws(
      () => apply(ui.replace('"orbit"===eb', '"future"===eb')),
      /native orbit/,
    );
    for (const token of [
      "onSelectServiceTier:",
      "onResetToDefault:",
      "onCommitPower:",
      "isLocked:",
      "setPointerCapture(",
      "onReselect?.(",
      "showLockedPowerSlider:",
      "shouldReduceMotion:",
      "data-persistent",
      "data-fast-mode-enabled",
      "onKeyDown:",
      "durationMs:",
      "onHold:",
    ]) {
      assert.ok(ui.includes(token), token);
      assert.equal(patched.split(token).length, ui.split(token).length, token);
    }
  },
);
test(
  "The warning remains limited to explicit and unlocked choices",
  { skip: !ui },
  () => {
    const patched = apply(ui);
    const result = patched.match(/,ez=([^,]+)\/\*orbit-warning\*\/(.+?),eU=/);
    assert.ok(result);
    assert.equal(result[1] + result[2], "K&&!eF&&(ea||eo||ex)&&!eh");
    assert.match(patched, /aria-description.+variant==="orbit"/);
    assert.ok(patched.includes("May consume more usage limits"));
  },
);
const {codexNReset,applyComposer}=require('./controls');
test('manual reset uses only the selected, available default through the supplied selector',()=>{
 const cfg={options:[{id:'m'}]}, models=[{model:'m',defaultReasoningEffort:'low'}], choices=[{model:'m',reasoningEffort:'ultra'},{model:'m',reasoningEffort:'low'}];let called=[];
 const reset=(params={})=>codexNReset(params.cfg??cfg,models,'m',params.choices??choices,x=>called.push(x),!!params.disabled,params.manual??true);
 const x=reset();assert.equal(called.length,0);x.onResetToDefault();assert.deepEqual(called,[choices[1]]);
 for (const params of [{manual:false},{disabled:true},{choices:[]},{choices:[{...choices[1],isLocked:true}]},{choices:[{...choices[1],isCurrentOnly:true}]},{cfg:{options:[{id:'m',disabled:true}]}},{cfg:{options:[{id:'m',isRateLimited:true}]}},{cfg:{...cfg,selectionBusy:true}},{cfg:{...cfg,defaultOption:{}}},{cfg:{...cfg,onResetToDefault:()=>{}}}])assert.equal(reset(params),params.cfg??cfg);
});
test('manual composer and header preserve native tier checks, labels and callbacks',{skip:!process.env.COMPOSER_FIXTURE||!ui},()=>{
 const c=readFileSync(process.env.COMPOSER_FIXTURE,'utf8'), out=applyComposer(c), patched=apply(ui);
 assert.equal(applyComposer(out),out);assert.throws(()=>applyComposer(c+c));assert.throws(()=>applyComposer(c.replace('onSelectPower:J,','onSelectPower:ZZ,')));
 for (const key of ['lZ=!lf&&!n_&&null!=lr&&lo.availableOptions.length>1','serviceTierOptions:lZ?lo.availableOptions:[]','onSelectServiceTier:lZ?'])assert.ok(out.includes(key));
 assert.equal(out.split('modelListConfig:codexNReset(').length,3);
 assert.ok(patched.includes('if(null==eX&&!eh&&!B)'));assert.ok(patched.includes('eB=null!=W&&ee.length>1'));assert.ok(patched.includes('e.preventDefault(),W(eS?eP.value:eN.value)'));
});
