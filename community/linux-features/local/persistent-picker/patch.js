"use strict";
// Do not add an option to a catalog. Decorate only an existing native Orbit selection.
const { applyHeader, applyComposer, composerNeedles } = require("./controls");
const MARK = "data-linux-persistent-hint";
const anchors = [
  "composer.modelPicker.power.keepHolding",
  "composer.modelPicker.resetToDefault",
  "composer.intelligencePicker.fastMode.moreUsage.tooltip",
  "data-has-orbit",
  "data-model-picker-power-slider",
  "data-ultra-warning-visible",
];
const id = "[A-Za-z_$][\\w$]*";
const warningState = new RegExp(
  `(\\b${id}=${id}&&!${id}&&\\()(${id}\\|\\|${id})(\\)&&!${id},${id}=${id}\\?${id}:${id},)`,
  "gu",
);
const orbitState = new RegExp(
  `(${id})="orbit"===${id},${id}=${id}\\?\\.effort;`,
  "gu",
);
const warningMessage =
  /\(0,[\w$]+\.jsx\)\([\w$]+\.s,\{id:"composer\.modelPicker\.power\.ultraUsageWarning",defaultMessage:"Consumes usage limits faster"\}\)/gu;
const tick =
  /"data-variant":([\w$]+)\?\.variant,"data-single-tick":null!=\1\?[\w$]+:void 0,/gu;
const checkbox =
  /"aria-keyshortcuts":"ArrowLeft ArrowRight","aria-label":[\w$]+\?\?/gu;
const option =
  /let [\w$]+=([\w$]+)\?\.label,[\w$]+=\1\?\.id===[\w$]+\.id;return\(0,[\w$]+\.jsx\)\([\w$]+\.m\.Item,\{allowWrap:!0,role:/gu;
const english = "May consume more usage limits";
const hint = JSON.stringify("Persistent. " + english);
function exactlyOne(s, pattern, name) {
  const matches = [...s.matchAll(pattern)];
  if (matches.length !== 1)
    throw new Error(
      `Expected one ${name}. Found ${matches.length}. Review the current picker before building.`,
    );
  return matches[0];
}
function apply(source) {
  if (!anchors.every((x) => source.includes(x)))
    throw new Error("Unexpected picker structure");
  if (source.includes(MARK)) {
    if (
      source.split(MARK).length !== 2 ||
      !source.includes("/*orbit-usage-label*/") ||
      !source.includes("/*orbit-description*/") ||
      !source.includes("/*orbit-warning*/")
    )
      throw new Error("Partial picker patch");
    if (!source.includes("/*codexn-controls*/")) throw new Error("Partial picker controls");
    return applyHeader(source);
  }
  const label = exactlyOne(source, warningMessage, "usage warning");
  const scope = source.slice(
    source.lastIndexOf(
      "function ",
      source.indexOf("composer.modelPicker.resetToDefault"),
    ),
    label.index,
  );
  const state = exactlyOne(scope, warningState, "warning state");
  const orbit = exactlyOne(scope, orbitState, "native orbit state")[1];
  const single = exactlyOne(source, tick, "single tick");
  const key = exactlyOne(source, checkbox, "slider keyboard control");
  const tooltip = exactlyOne(
    source,
    /tooltipText:([\w$]+)\?\?([\w$]+),tooltipDisabled:([\w$]+)\?\.label!=null/gu,
    "native tooltip",
  );
  const item = exactlyOne(source, option, "slider menu item")[1];
  if (
    source.split(state[0]).length !== 2 ||
    !scope.includes("?.reasoningEffort") ||
    !scope.includes("showUsageWarning:")
  )
    throw new Error("Ambiguous header");
  const text = `(${orbit}?"${english}":${label[0]})`;
  return applyHeader(source)
    .replace(
      state[0],
      () => `${state[1]}${state[2]}||${orbit}/*orbit-warning*/${state[3]}`,
    )
    .replace(label[0], () => `/*orbit-usage-label*/${text}`)
    .replace(
      single[0],
      () =>
        `${single[0]}"${MARK}":${single[1]}?.variant==="orbit"&&!${single[1]}.isLocked?"":void 0,`,
    )
    .replace(
      tooltip[0],
      () =>
        `tooltipText:${item}?.variant==="orbit"&&!${item}.isLocked?${hint}:${tooltip[1]}??${tooltip[2]},tooltipDisabled:${tooltip[3]}?.label!=null`,
    )
    .replace(
      key[0],
      () =>
        `/*orbit-description*/"aria-description":${item}?.variant==="orbit"&&!${item}.isLocked?${hint}:void 0,${key[0]}`,
    );
}
module.exports = {
  apply,
  descriptors: [
    {
      id: "native-orbit-usage",
      phase: "webview-asset",
      order: 24500,
      ciPolicy: "optional",
      assetNeedles: anchors,
      assetMatch: (s) => anchors.every((x) => s.includes(x)),
      missingDescription: "native power-slider header",
      skipDescription: "Persistent picker",
      apply,
    },
    {
      id: "manual-model-reset",
      phase: "webview-asset",
      order: 24501,
      ciPolicy: "optional",
      assetNeedles: composerNeedles,
      assetMatch: (s) => composerNeedles.every((x) => s.includes(x)),
      missingDescription: "manual model picker default",
      skipDescription: "CodexN manual model reset",
      apply: applyComposer,
    },
    {
      id: "remote-session-hint",
      phase: "webview-asset",
      order: 24502,
      ciPolicy: "optional",
      assetNeedles: [require("./remote-status").errorId],
      missingDescription: "Remote setup dialog",
      skipDescription: "Remote setup session hint",
      apply: require("./remote-status").apply,
    },
  ],
};
