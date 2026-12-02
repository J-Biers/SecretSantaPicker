/**
 * Secret Santa email endpoint. Deploy as a Web app (Execute as: Me, Access: Anyone).
 * Set Script property SECRET (Project Settings → Script properties).
 */
function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || body.secret !== secret) return json_({ ok: false, error: 'Bad secret.' });

    var ev = body.event || {};
    var sent = [], failed = [];
    (body.assignments || []).forEach(function (a) {
      a.to.forEach(function (person) {
        try {
          MailApp.sendEmail({
            to: person.email,
            subject: '🎁 ' + (ev.name || 'Secret Santa') + ' — your match!',
            htmlBody: html_(a, person, ev),
            name: ev.name || 'Secret Santa',
          });
          sent.push(person.email);
        } catch (err) {
          failed.push({ to: person.email, error: String(err) });
        }
      });
    });
    return json_({ ok: true, sent: sent, failed: failed });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function esc_(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function html_(a, person, ev) {
  var who = a.isGroup ? 'Your household (' + esc_(a.giver) + ') is' : 'You are';
  var lists = (a.wishlists || []).map(function (w) {
    var url = /^https?:\/\//i.test(w.url) ? w.url : '';
    return url ? '<li><a href="' + esc_(url) + '">' + esc_(w.name) + '’s wish list</a></li>' : '';
  }).join('');
  var details = [];
  if (ev.budget) details.push('Budget: <b>' + esc_(ev.budget) + '</b>');
  if (ev.date) details.push('Exchange date: <b>' + esc_(ev.date) + '</b>');
  return '<div style="font-family:Georgia,serif;max-width:480px;margin:auto;padding:24px;background:#eaf5ff;border-radius:12px;color:#17324d">' +
    '<h2 style="color:#c0392b;margin-top:0">❄️ ' + esc_(ev.name || 'Secret Santa') + ' ❄️</h2>' +
    '<p>Hi ' + esc_(person.name) + '!</p>' +
    '<p>' + who + ' buying a gift for:</p>' +
    '<p style="font-size:26px;text-align:center;margin:16px 0"><b>🎁 ' + esc_(a.receiver) + ' 🎁</b></p>' +
    (lists ? '<p>Wish list:</p><ul>' + lists + '</ul>' : '<p><i>No wish list was provided.</i></p>') +
    (details.length ? '<p>' + details.join('<br>') + '</p>' : '') +
    '<p style="color:#2e7d32">Shh — keep it a secret! 🤫</p></div>';
}
