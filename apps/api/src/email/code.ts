/* The only email we send. Plain text on purpose: filling it in costs nothing, and Cloudflare's free plan allows 10 ms per request.
   Same look as the game: black pen on white. Tables and inline styles, because email. */
const p = "font-family:'Patrick Hand','Comic Sans MS','Trebuchet MS',sans-serif;font-size:18px;line-height:26px;color:#111;margin:0 0 16px";
const table = 'role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" align="center"';

export function codeEmail(origin: string, code: string) {
  return {
    subject: `${code} is your moose code`,
    html: `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="x-apple-disable-message-reformatting"><title>Your code is ${code}</title></head>
<body style="background-color:#dcdcd8;margin:0;padding:0"><div style="display:none;overflow:hidden;max-height:0;opacity:0">Type it in the game. It works for 10 minutes.</div>
<table ${table}><tr><td style="background-color:#dcdcd8;padding:24px 12px"><table ${table} style="max-width:460px;background-color:#fff;border:3px solid #111"><tr><td style="padding:20px 24px 8px">
<img src="${new URL(origin).origin}/icon-192.png" width="96" height="96" alt="A badly drawn moose" style="display:block;border:0;margin:0 auto">
<h1 style="font-family:Anton,Impact,'Arial Black',sans-serif;font-size:30px;line-height:36px;text-align:center;color:#111;margin:8px 0 18px">HERE’S YOUR CODE</h1>
<p style="${p}">Type this in the game. It works for 10 minutes.</p>
<table ${table} style="border:3px dashed #111;margin:0 0 18px"><tr><td style="padding:12px 0;text-align:center;font-family:Menlo,Consolas,monospace;font-size:36px;line-height:44px;letter-spacing:8px;color:#111">${code}</td></tr></table>
<p style="${p}">Didn’t ask for it? Some moose typed the wrong email. Ignore this and nothing happens.</p>
</td></tr></table></td></tr></table></body></html>`,
    text: `HERE’S YOUR CODE\n\n${code}\n\nType this in the game. It works for 10 minutes.\n\nDidn’t ask for it? Some moose typed the wrong email. Ignore this and nothing happens.\n`,
  };
}
