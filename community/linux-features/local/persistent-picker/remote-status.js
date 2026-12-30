'use strict';
// Only specialize the failure explanation. Enrollment and the MFA result are owned by the app.
const errorId = 'codexMobile.setupDialog.initial.startSetupError';
const check = 'e instanceof d.L&&"codex_workspace_access_denied"===e.errorCode?"workspace-access-denied":"unknown"';
const fallback = '(0,c.jsx)(s.s,{id:"'+errorId+'",';
const marker = '/*codexn-remote-session*/';
function apply(source) {
  if (source.includes(marker)) {
    if (source.split(marker).length !== 2 || !source.includes('"codexn-sign-in"===S?')) throw Error('Partial Remote setup hint');
    return source;
  }
  for (const token of [check, fallback, '"workspace-access-denied"===S?', '}(ef.error)']) {
    if (source.split(token).length !== 2) throw Error('Unexpected Remote setup structure');
  }
  const help = JSON.stringify("Sign in to the same ChatGPT account and workspace on both devices, then try again. Remote control requires a ChatGPT sign-in.");
  return source.replace(check, () => marker+check.slice(0,-'"unknown"'.length)+
    '["Workspace routing is unavailable","Sign in to ChatGPT to check remote control authorization."].includes(e?.message)?"codexn-sign-in":"unknown"')
    .replace(fallback, () => '"codexn-sign-in"===S?'+help+':'+fallback);
}
module.exports = {apply,errorId};
