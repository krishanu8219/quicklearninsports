/**
 * Saves website form submissions to a Google Sheet and emails them to the team.
 * Set-up steps are in docs/HOWTO.md. Change the address below before deploying.
 */
const TEAM_EMAIL = 'contact@quicklearninsports.com';

function doPost(e) {
  const p = e.parameter || {};
  if (p.website) return out('ok'); // spam trap
  const row = [new Date(), p.form, p.name, p.email, p.phone, p.service || p.help, p.message, p.page];
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sheet.getLastRow() === 0) sheet.appendRow(['Time', 'Form', 'Name', 'Email', 'Phone', 'Service / help', 'Message', 'Page']);
  // A leading apostrophe stops text such as "=HYPERLINK(...)" running as a formula.
  sheet.appendRow(row.map((v, i) => (i && /^[=+\-@]/.test(String(v || '')) ? "'" + v : v || '')));
  const opts = {};
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email || '')) opts.replyTo = p.email;
  MailApp.sendEmail(TEAM_EMAIL, 'Website: ' + (p.form || 'form') + ' from ' + (p.name || 'someone').slice(0, 80), row.slice(1).join('\n'), opts);
  return out('ok');
}
function out(t) { return ContentService.createTextOutput(t); }
