// Opened in Safari from the Home Screen app; the events travel in the #hash and never leave the phone.
const go = document.getElementById('go');
let text = '';
try { text = decodeURIComponent(location.hash.slice(1)); } catch { /* handled below */ }
if (!text.startsWith('BEGIN:VCALENDAR')) { document.getElementById('t').textContent = 'There is nothing to add. Go back to the app and try again.'; go.hidden = true; }
go.addEventListener('click', () => { location.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' })); });
