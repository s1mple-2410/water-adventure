const { chromium } = require('playwright');
const B = 'http://localhost:3100', OUT = process.argv[2];
const results = [];
const ok = (n, c, extra='') => { results.push([c ? 'PASS' : 'FAIL', n, extra]); };
(async () => {
  const browser = await chromium.launch();
  const errors = [];
  const mk = async (vp, mobile) => { const ctx = await browser.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: 1 }); const p = await ctx.newPage(); p.on('console', m => m.type()==='error' && errors.push(m.text())); p.on('pageerror', e => errors.push('PAGEERR '+e.message)); return p; };

  // ---------- overflow check across sizes/pages
  const sizes = [[360,740,true],[390,844,true],[768,1024,false],[1280,800,false],[1920,1080,false]];
  const pages = ['/', '/activities', '/activities/jet-ski', '/activities/waterskiing', '/locations', '/about', '/contact'];
  for (const [w,h,m] of sizes) { const p = await mk({width:w,height:h}, m);
    for (const u of pages) { await p.goto(B+u, {waitUntil:'networkidle'}); const o = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); ok(`no horizontal overflow ${w}px ${u}`, o <= 0, `overflow=${o}`); }
    await p.context().close(); }

  // ---------- MOBILE journey
  const p = await mk({width:390,height:844}, true);
  await p.goto(B+'/', {waitUntil:'networkidle'});
  await p.screenshot({ path: `${OUT}/m-home-top.png` });
  await p.screenshot({ path: `${OUT}/m-home-full.png`, fullPage: true });
  // inline filter without navigation
  const url0 = p.url();
  await p.getByRole('button', {name: /Relaxation & Leisure/}).first().click();
  ok('home chip filters inline (no navigation)', p.url() === url0 && (await p.locator('article').count()) > 0);
  const cards = await p.locator('#find article h3').allInnerTexts();
  ok('relaxation filter shows only relaxation items', cards.length>0 && cards.every(t=>/Paddle|Kayak|Pedal|Sail|Wind/i.test(t)), cards.join(','));
  // mobile menu
  await p.getByRole('button',{name:'Open menu'}).click();
  ok('mobile menu opens', await p.locator('#mobile-menu').isVisible());
  await p.screenshot({ path: `${OUT}/m-menu.png` });
  await p.locator('#mobile-menu').getByRole('link',{name:'Activities',exact:true}).click(); await p.waitForURL('**/activities');
  ok('mobile menu navigates', p.url().endsWith('/activities'));

  // activities page: search, empty state, sort
  await p.fill('input[type=search]', 'kayak');
  ok('search narrows to kayaks', (await p.locator('article').count()) === 3, String(await p.locator('article').count()));
  await p.fill('input[type=search]', 'zzzz');
  ok('empty state appears', await p.getByText('No activities match').isVisible());
  await p.screenshot({ path: `${OUT}/m-empty.png` });
  await p.getByRole('button',{name:'Clear all filters'}).click();
  ok('clear filters restores all', (await p.locator('article').count()) === 19);
  await p.selectOption('select >> nth=1', 'lt150');
  ok('price filter works', (await p.locator('article').count()) > 0 && (await p.locator('article').count()) < 19);
  await p.selectOption('select >> nth=1', 'any');
  await p.selectOption('select >> nth=2', 'price-asc');
  const first = await p.locator('article h3').first().innerText();
  ok('sort price asc: first is cheapest (AED 70)', /Paddle|Single Kayak/.test(first), first);
  await p.selectOption('select >> nth=0', 'jbr-2');
  ok('centre filter works', (await p.locator('article').count()) === 5, String(await p.locator('article').count()));
  await p.screenshot({ path: `${OUT}/m-activities.png` });

  // detail page + booking sheet
  await p.goto(B+'/activities/jet-ski', {waitUntil:'networkidle'});
  await p.screenshot({ path: `${OUT}/m-detail.png` });
  ok('mobile sticky bar visible', await p.getByRole('button',{name:'Check & book'}).isVisible());
  await p.getByRole('button',{name:'Check & book'}).click();
  ok('booking sheet opens', await p.locator('#booking').isVisible());
  await p.screenshot({ path: `${OUT}/m-book-1.png` });
  // price/duration/location/conditions visible BEFORE details
  const sheet = await p.locator('#booking').innerText();
  ok('price, duration, location, conditions shown before personal details', /AED 250/.test(sheet) && /15 min/.test(sheet) && /Centre 1/.test(sheet) && /Cancellation/.test(sheet) && !/Full name/.test(sheet));
  // validation: continue without date
  await p.getByRole('button',{name:/^Continue/}).click();
  ok('date required error', await p.getByText('Choose a date.').isVisible());
  await p.getByRole('radio').nth(1).check();
  await p.getByRole('button',{name:'Tomorrow'}).click();
  await p.getByRole('button',{name:'Add a participant'}).click(); // 3
  const tot = await p.locator('#booking p[aria-live=polite]').first().innerText();
  ok('total updates: 30min, 3 riders => 2 skis x 420 = AED 840', /AED 840/.test(tot), tot);
  await p.getByRole('button',{name:'Morning'}).click();
  await p.getByRole('button',{name:/^Continue/}).click();
  ok('step 2 shows details form', await p.getByLabel(/Full name/).isVisible());
  await p.getByRole('button',{name:'Review request'}).click();
  ok('details validation errors shown', await p.getByText('Please enter your full name.').isVisible() && await p.getByText(/valid email/).isVisible());
  await p.screenshot({ path: `${OUT}/m-book-2-errors.png` });
  await p.getByLabel(/Full name/).fill('Sara Test'); await p.getByLabel(/^Email/).fill('sara@example.com'); await p.getByLabel(/Phone/).fill('+971 50 123 4567');
  await p.getByRole('button',{name:'Review request'}).click();
  // back preserves selections
  await p.getByRole('button',{name:/Back to details/}).click(); await p.getByRole('button',{name:/Back to selection/}).click();
  ok('selections preserved going back', (await p.locator('#booking').innerText()).includes('AED 840') && await p.getByRole('radio').nth(1).isChecked());
  await p.getByRole('button',{name:/^Continue/}).click(); await p.getByRole('button',{name:'Review request'}).click();
  await p.screenshot({ path: `${OUT}/m-book-3.png` });
  await p.getByRole('button',{name:'Send booking request'}).click();
  ok('must accept conditions', await p.getByText(/accept the booking conditions/i).isVisible());
  await p.locator('input[type=checkbox]').check();
  await p.getByRole('button',{name:'Send booking request'}).click();
  await p.getByText('Request received').waitFor();
  const conf = await p.locator('#booking').innerText();
  ok('confirmation says NOT confirmed + reference + support', /Not confirmed yet/.test(conf) && /WAD-REQ-/.test(conf) && /\+971 54 411 5599/.test(conf));
  await p.screenshot({ path: `${OUT}/m-book-done.png` });

  // contact form
  await p.goto(B+'/contact', {waitUntil:'networkidle'});
  await p.getByRole('button',{name:'Send message'}).click();
  ok('contact validation', await p.getByText('Please enter your name.').isVisible());
  await p.getByLabel(/Your name/).fill('Ann'); await p.getByLabel(/^Email/).fill('ann@example.com'); await p.getByLabel(/How can we help/).fill('Do you have a family offer?');
  await p.getByRole('button',{name:'Send message'}).click();
  await p.getByText('Message sent').waitFor(); ok('contact success state', true);
  await p.screenshot({ path: `${OUT}/m-contact.png` });

  // hero search -> prefilled booking
  await p.goto(B+'/', {waitUntil:'networkidle'});
  await p.selectOption('form[aria-label="Quick activity search"] select', 'flyboard');
  await p.getByRole('button',{name:'Check & book'}).first().click();
  await p.waitForURL('**/activities/flyboard**');
  ok('hero search opens prefilled booking sheet', await p.locator('#booking').isVisible() && p.url().includes('book=1'));
  await p.getByRole('button',{name:'Close booking panel'}).click();
  ok('sheet closes', !(await p.locator('#booking').isVisible()));

  // ---------- DESKTOP
  const d = await mk({width:1440,height:900}, false);
  await d.goto(B+'/', {waitUntil:'networkidle'});
  await d.screenshot({ path: `${OUT}/d-home-top.png` });
  await d.screenshot({ path: `${OUT}/d-home-full.png`, fullPage: true });
  await d.goto(B+'/activities', {waitUntil:'networkidle'}); await d.screenshot({ path: `${OUT}/d-activities.png` });
  await d.goto(B+'/activities/waterskiing', {waitUntil:'networkidle'});
  ok('desktop booking panel visible without click', await d.locator('#booking').isVisible());
  await d.screenshot({ path: `${OUT}/d-detail.png` });
  await d.getByRole('radio').nth(0).check();
  ok('waterski 15min caps guests at 1', await d.getByRole('button',{name:'Add a participant'}).isDisabled());
  await d.getByRole('radio').nth(2).check();
  for (let i=0;i<5;i++) if (await d.getByRole('button',{name:'Add a participant'}).isEnabled()) await d.getByRole('button',{name:'Add a participant'}).click();
  ok('waterski 60min caps at 4, flat AED 850', (await d.locator('#booking').innerText()).includes('AED 850'));
  await d.goto(B+'/locations', {waitUntil:'networkidle'}); await d.screenshot({ path: `${OUT}/d-locations.png` });
  await d.goto(B+'/activities/donut-ride', {waitUntil:'networkidle'});
  ok('donut min 2 people', await d.getByRole('button',{name:'Remove a participant'}).isDisabled());

  ok('no console errors', errors.length === 0, errors.slice(0,5).join(' | '));
  await browser.close();
  for (const r of results) console.log(r.join(' | '));
  console.log(`\n${results.filter(r=>r[0]==='PASS').length}/${results.length} passed`);
})().catch(e => { console.error('SCRIPT ERROR', e); process.exit(1); });
