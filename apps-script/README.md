# Email endpoint (Google Apps Script)

1. Go to https://script.google.com → **New project**, paste in `Code.gs`.
2. **Project Settings → Script properties → Add**: name `SECRET`, value any long random string.
3. **Deploy → New deployment → Web app**: *Execute as* **Me**, *Who has access* **Anyone**. Authorize when prompted (it needs permission to send mail).
4. Copy the Web app URL (ends in `/exec`).
5. In the app: **Settings** → paste the URL and the same secret. Use **Send test to me** first.

Notes
- Emails are sent from your Gmail account; consumer accounts allow ~100 recipients/day.
- After editing `Code.gs`, use **Deploy → Manage deployments → Edit → New version**; the URL stays the same.
- The secret is stored only in this browser's localStorage and is never exported or committed.
