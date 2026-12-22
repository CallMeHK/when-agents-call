// Optional typesetting step. Use a local Node installation with playwright and marked.
const fs = require('node:fs');
const path = require('node:path');
const {createRequire} = require('node:module');
const moduleName = process.env.PLAYWRIGHT_MODULE || 'playwright';
const {chromium} = require(moduleName);
const {marked} = createRequire(require.resolve(moduleName))('marked');
const base = path.resolve(__dirname, '..');
const font = f => fs.readFileSync(path.resolve(base,'docs/fonts',f+'.ttf')).toString('base64');
const sections = fs.readFileSync(path.join(__dirname,'paper.md'),'utf8').trim().split('\n---\n');
const css = `
@font-face{font-family:Geist;src:url(data:font/ttf;base64,${font('geist')}) format('truetype');font-weight:100 900}
@font-face{font-family:Display;src:url(data:font/ttf;base64,${font('instrument-serif')}) format('truetype')}
@page{size:letter;margin:0}
:root {--ink:#14292f;--accent:#066458;--line:#b2c8c6;--hint:#4b6467}
*{box-sizing:border-box}
body{margin:0;color:var(--ink);font:11.2pt/1.45 Geist,sans-serif;-webkit-print-color-adjust:exact}
article{position:relative;width:8.5in;height:11in;padding:.49in .76in .46in;break-after:page}
article:last-of-type{break-after:auto;font-size:11.1pt;line-height:1.44}
header,footer{display:flex;align-items:center;justify-content:space-between;color:var(--hint);font-size:8.7pt}
header{font-weight:650;text-transform:uppercase;letter-spacing:1.65px;padding-bottom:10px;border-bottom:1px solid var(--ink);margin-bottom:24px}
header span:first-child{color:var(--accent)}
footer{position:absolute;bottom:.4in;left:.76in;right:.76in;border-top:1px solid var(--line);padding-top:9px}
h1,h2,p{margin:0}
h1{font:normal 38pt/1.04 Display,serif;letter-spacing:-.7px}
h1+p{font-weight:450;color:var(--accent);font-size:12.3pt;margin:8px 0 24px}
h2{font-size:15pt;font-weight:620;line-height:1.15;margin:22px 0 8px;letter-spacing:-.4px}
p+p{margin-top:10px}
strong{font-weight:650}
a{color:var(--accent)}
.abstract{padding:17px 20px 19px;border-left:3px solid var(--accent);background:#eff6f3}
.abstract h2{margin:0 0 7px;color:var(--accent);font-size:9.5pt;letter-spacing:1.6px;text-transform:uppercase}
article:last-of-type h2:first-child{margin:0 0 10px;font:normal 27pt/1.1 Display,serif}
code{font:normal .91em 'DejaVu Sans Mono',monospace;color:var(--accent);white-space:nowrap}
table{width:100%;border-collapse:collapse;margin:10px 0;font-size:9.8pt;line-height:1.3}
th{font-weight:580;color:white;background:#184a48}
td,th{padding:6px 9px}
td{border-bottom:1px solid var(--line)}
tbody tr:nth-child(odd){background:#f1f6f5}
td:nth-child(3){font-weight:640;font-variant-numeric:tabular-nums;color:var(--accent)}
`;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_BIN});
 try{
  const page=await browser.newPage();
  await page.route('**/*', r=>r.abort());
  const html=sections.map((s,i)=>`<article>
   <header><span>CallMeHK · Research note</span><span>December 2026</span></header>
   <main>${marked.parse(s)}</main>
   <footer><span>When does an AI agent call for help?</span><span>${i+1} &nbsp; / &nbsp; 2</span></footer>
   </article>`).join('');
  await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>When does an AI agent call for help? | Research note</title><style>${css}</style></head><body>${html}</body></html>`);
  const gaps=await page.evaluate(async()=>{
    const h=document.querySelector('h2'),p=h.nextElementSibling,box=document.createElement('section');
    box.className='abstract';h.before(box);box.append(h,p);

    await document.fonts.ready;
    if(!Array.from(document.fonts).every(f=>f.status==='loaded'))throw Error('Missing font');
    return Array.from(document.querySelectorAll('article'),a=>Math.floor(a.querySelector('footer').getBoundingClientRect().top-a.querySelector('main').getBoundingClientRect().bottom));
  });
  console.log('Body to footer clearance in CSS px',gaps);
  if(gaps.some(n=>n<12))throw Error('Insufficient clearance');
  await page.pdf({path:path.join(base,'docs','paper.pdf'),preferCSSPageSize:true,printBackground:true,tagged:true,outline:true});
 } finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
