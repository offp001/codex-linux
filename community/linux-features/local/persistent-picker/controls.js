'use strict';

// Keep the original speed selector and its access checks. If the app didn't supply
// one, show a focusable explanation instead of a blank space or a fake toggle.
function CodexNHelp({kind, label, message, icon, className}) {
  const [open, setOpen] = d.useState(false);
  const text = label + ". " + message;
  return (0,l.jsxs)('div', {
    className, 'data-codexn-help': kind,
    style: {display:'flex', alignItems:'center', justifyContent:'center', position:'static', padding:0},
    onMouseLeave: () => setOpen(false), onBlur: () => setOpen(false),
    children:[
      (0,l.jsx)(b.m.Item, {
        variant:'unstyled', 'aria-label':label, 'aria-description':message, 'aria-expanded':open,
        onSelect: event => { event.preventDefault(); setOpen(v => !v); },
        tooltipText:open ? undefined : text, tooltipSide:'top',
        style:{display:'grid', placeItems:'center', width:28, height:28, padding:0, borderRadius:8,
          cursor:'help',opacity:.8,color:'var(--color-text-secondary)',background:open?'var(--color-background-secondary)':'transparent'},
        children:icon
      }),
      open && (0,l.jsx)('span', {
        role:'status', style: {position:'absolute',zIndex:12,insetInline:4,top:30,
          padding:'7px 10px',borderRadius:10,border:'1px solid var(--color-border)',
          background:'var(--color-background-primary)', color:'var(--color-text-primary)',
          fontSize:12, lineHeight:1.35, fontWeight:400, whiteSpace:'normal',textAlign:'center',
          boxShadow:'0 2px 10px #0002',pointerEvents:'none'},children:text
      })
    ]
  });
}

// The preset list may be empty for a custom provider. In manual mode only,
// reset the current model to its own advertised, selectable default effort.
function codexNReset(config, models, modelId, choices, selectPower, disabled, manual) {
  if (!manual || disabled || !config || config.selectionBusy || config.defaultOption || config.onResetToDefault || typeof selectPower!=='function') return config;
  const model=models?.find(v => v.model===modelId);
  const row=config.options?.find(v => v.id===modelId);
  if (!model?.defaultReasoningEffort || !row || row.disabled || row.isLocked || row.isRateLimited) return config;
  const choice=choices?.find(v => v.model===modelId && v.reasoningEffort===model.defaultReasoningEffort && !v.isLocked && !v.isCurrentOnly && !v.disabled);
  if (!choice) return config;
  return {...config, onResetToDefault:() => selectPower(choice), canResetToDefault:()=>true};
}

function once(source, needle, replacement) {
  if (source.split(needle).length !== 2) throw new Error('Unexpected CodexN picker structure: '+needle.slice(0,42));
  return source.replace(needle,()=>replacement);
}
const composerNeedles=['composer.intelligenceDropdown.tooltip','manual_model_picker_default','composer.modelPicker.selectEffort.label','onSelectModelOption:','serviceTierOptionsLoading:'];
function applyComposer(source) {
  if (!composerNeedles.every(k=>source.includes(k))) throw new Error('Unexpected CodexN composer');
  if (source.includes('/*codexn-reset*/')) {
    if (source.split('modelListConfig:codexNReset(').length!==3 || !source.includes('function codexNReset(')) throw new Error('Partial CodexN reset');
    return source;
  }
  for(const key of ['models:eL,modelOptions:eN','model:eC,modelPickerTriggerConfig:eP','x=[...eX]','let tC=function(e,t)','onSelectModel:eU','reasoningEffortDisabled:eY','let tO=tr||V']) {
    if(!source.includes(key)) throw new Error('Missing CodexN composer contract: '+key);
  }
  for(const [disabled, power] of [['n','i'],['tT','tO']]) {
    const key=`modelListConfig:tC,modelSelectionDisabled:${disabled},`;
    const scope=source.slice(source.indexOf(key),source.indexOf(key)+415);
    if (!scope.includes('onSelectPower:J,') || !scope.includes('powerSelectionDisabled:'+power+',')) throw new Error('Unexpected CodexN reset callbacks');
    source=once(source,key,`modelListConfig:codexNReset(tC,eL,eC,x,J,${disabled}||${power}||eb||!!eI,"model"===ts),modelSelectionDisabled:${disabled},`);
  }
  return once(source,'let tE=el,tS=',`/*codexn-reset*/${codexNReset.toString()}\nlet tE=el,tS=`);
}
function applyHeader(source) {
  if (source.includes('/*codexn-controls*/')) {
    if (!source.includes('function CodexNHelp(')||!source.includes('kind:"speed"')||!source.includes('kind:"reset"')) throw new Error('Partial CodexN header');
    return source;
  }
  for(const key of ['onResetToDefault:q,onSelectServiceTier:W','eG=w,eX=null;if(eB&&eH)','eB=null!=W&&ee.length>1','eM=r,ej=','eV.A.ResetToDefaultContent','className:eV.A.HeaderShortcuts','(0,d.useId)()','(0,l.jsx)(b.m.Item,']) {
    if(!source.includes(key)) throw new Error('Missing CodexN header contract: '+key);
  }
  const header='function e4(e){let t,n,r,a,o,s,u,m,f,h,g,v,y,C,w,k,M,j,S,P,N,A,T,D,_,E,I=';
  source=once(source,header,`/*codexn-controls*/${CodexNHelp.toString()}\n`+header);
  const speed='let eJ=V&&ev&&"ultra"===eg,e4=O??""';
  source=once(source,speed,`if(null==eX&&!eh&&!B){eX=(0,l.jsx)(CodexNHelp,{kind:"speed",className:eV.A.FastModeToggle,label:"Fast",icon:eG,message:"Fast mode is currently unavailable for this model or account."})}${speed}`);
  const reset='B||eh||null==q?null:(0,l.jsx)(b.m.Item,{"aria-label":eM,className:eV.A.ResetToDefault,';
  return once(source,reset,`B||eh?null:null==q?(0,l.jsx)(CodexNHelp,{kind:"reset",className:eV.A.ResetToDefault,label:eM,icon:(0,l.jsx)(p.a,{}),message:"No reset is available for this selection."}):(0,l.jsx)(b.m.Item,{"aria-label":eM,className:eV.A.ResetToDefault,`);
}
module.exports={applyHeader,applyComposer,composerNeedles,codexNReset};
