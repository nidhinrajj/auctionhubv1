# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: auction.acceptance.spec.mjs >> Player master data >> remove player asks for confirmation and removes the row
- Location: tests\acceptance\auction.acceptance.spec.mjs:81:2

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.fill: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('.add-player-card input').first()

```

# Page snapshot

```yaml
- generic [ref=f1e2]:
  - banner [ref=f1e3]:
    - generic [ref=f1e4]:
      - generic [ref=f1e5]: 🏆
      - generic [ref=f1e6]:
        - generic [ref=f1e7]: PLAYER AUCTION
        - generic [ref=f1e8]: ADMIN CONTROL
    - navigation [ref=f1e9]:
      - button "🎡 Live Auction" [ref=f1e10] [cursor=pointer]
      - button "🏟 Tournaments" [ref=f1e11] [cursor=pointer]
      - button "👤 Captains & Managers" [ref=f1e12] [cursor=pointer]
      - button "⚙ Configuration" [ref=f1e13] [cursor=pointer]
      - button "👥 Team Purse & Squad" [ref=f1e14] [cursor=pointer]
      - button "✏ Player Prices" [ref=f1e15] [cursor=pointer]
      - button "⬇ Workbook" [ref=f1e16] [cursor=pointer]
      - button "🏆 Sold Players" [ref=f1e17] [cursor=pointer]
    - generic [ref=f1e18]:
      - generic [ref=f1e19]:
        - text: Nidhin
        - generic [ref=f1e20]: Administrator
      - button "🖥 Presentation" [ref=f1e21] [cursor=pointer]
      - button "Sign out" [ref=f1e22] [cursor=pointer]
  - main [ref=f1e23]:
    - generic [ref=f1e24]:
      - generic [ref=f1e25]:
        - heading "LIVE AUCTION" [level=1] [ref=f1e26]
        - paragraph [ref=f1e27]: Central auction screen · Round 1
      - generic [ref=f1e28]:
        - generic [ref=f1e29]: "40"
        - text: Available
        - generic [ref=f1e30]: "0"
        - text: Unsold
        - generic [ref=f1e31]: "0"
        - text: Sold
    - generic [ref=f1e32]:
      - complementary [ref=f1e33]:
        - generic [ref=f1e34]:
          - generic [ref=f1e35]:
            - heading "PLAYER PRICES" [level=3] [ref=f1e36]
            - generic [ref=f1e37]: "40"
          - generic [ref=f1e38]:
            - button "Abiraj Batsman · Base £1,000 £1,000" [ref=f1e39] [cursor=pointer]:
              - generic [ref=f1e40]:
                - generic [ref=f1e41]: Abiraj
                - generic [ref=f1e42]: Batsman · Base £1,000
              - generic [ref=f1e43]: £1,000
            - button "Ali Bowler · Base £1,000 £1,000" [ref=f1e44] [cursor=pointer]:
              - generic [ref=f1e45]:
                - generic [ref=f1e46]: Ali
                - generic [ref=f1e47]: Bowler · Base £1,000
              - generic [ref=f1e48]: £1,000
            - button "Anoop All-Rounder · Base £1,000 £1,000" [ref=f1e49] [cursor=pointer]:
              - generic [ref=f1e50]:
                - generic [ref=f1e51]: Anoop
                - generic [ref=f1e52]: All-Rounder · Base £1,000
              - generic [ref=f1e53]: £1,000
            - button "Anosh Wicketkeeper · Base £1,000 £1,000" [ref=f1e54] [cursor=pointer]:
              - generic [ref=f1e55]:
                - generic [ref=f1e56]: Anosh
                - generic [ref=f1e57]: Wicketkeeper · Base £1,000
              - generic [ref=f1e58]: £1,000
            - button "Arjun Batsman · Base £1,000 £1,000" [ref=f1e59] [cursor=pointer]:
              - generic [ref=f1e60]:
                - generic [ref=f1e61]: Arjun
                - generic [ref=f1e62]: Batsman · Base £1,000
              - generic [ref=f1e63]: £1,000
            - button "Arun S Bowler · Base £1,000 £1,000" [ref=f1e64] [cursor=pointer]:
              - generic [ref=f1e65]:
                - generic [ref=f1e66]: Arun S
                - generic [ref=f1e67]: Bowler · Base £1,000
              - generic [ref=f1e68]: £1,000
            - button "Arun Hari All-Rounder · Base £1,000 £1,000" [ref=f1e69] [cursor=pointer]:
              - generic [ref=f1e70]:
                - generic [ref=f1e71]: Arun Hari
                - generic [ref=f1e72]: All-Rounder · Base £1,000
              - generic [ref=f1e73]: £1,000
            - button "Aswin Wicketkeeper · Base £1,000 £1,000" [ref=f1e74] [cursor=pointer]:
              - generic [ref=f1e75]:
                - generic [ref=f1e76]: Aswin
                - generic [ref=f1e77]: Wicketkeeper · Base £1,000
              - generic [ref=f1e78]: £1,000
            - button "Basil Batsman · Base £1,000 £1,000" [ref=f1e79] [cursor=pointer]:
              - generic [ref=f1e80]:
                - generic [ref=f1e81]: Basil
                - generic [ref=f1e82]: Batsman · Base £1,000
              - generic [ref=f1e83]: £1,000
            - button "Bibin Bowler · Base £1,000 £1,000" [ref=f1e84] [cursor=pointer]:
              - generic [ref=f1e85]:
                - generic [ref=f1e86]: Bibin
                - generic [ref=f1e87]: Bowler · Base £1,000
              - generic [ref=f1e88]: £1,000
            - button "Dominic All-Rounder · Base £1,000 £1,000" [ref=f1e89] [cursor=pointer]:
              - generic [ref=f1e90]:
                - generic [ref=f1e91]: Dominic
                - generic [ref=f1e92]: All-Rounder · Base £1,000
              - generic [ref=f1e93]: £1,000
            - button "Eldho Jacob Wicketkeeper · Base £1,000 £1,000" [ref=f1e94] [cursor=pointer]:
              - generic [ref=f1e95]:
                - generic [ref=f1e96]: Eldho Jacob
                - generic [ref=f1e97]: Wicketkeeper · Base £1,000
              - generic [ref=f1e98]: £1,000
            - button "Gopal Batsman · Base £1,000 £1,000" [ref=f1e99] [cursor=pointer]:
              - generic [ref=f1e100]:
                - generic [ref=f1e101]: Gopal
                - generic [ref=f1e102]: Batsman · Base £1,000
              - generic [ref=f1e103]: £1,000
            - button "Ijaz Bowler · Base £1,000 £1,000" [ref=f1e104] [cursor=pointer]:
              - generic [ref=f1e105]:
                - generic [ref=f1e106]: Ijaz
                - generic [ref=f1e107]: Bowler · Base £1,000
              - generic [ref=f1e108]: £1,000
            - button "Jabitty All-Rounder · Base £1,000 £1,000" [ref=f1e109] [cursor=pointer]:
              - generic [ref=f1e110]:
                - generic [ref=f1e111]: Jabitty
                - generic [ref=f1e112]: All-Rounder · Base £1,000
              - generic [ref=f1e113]: £1,000
            - button "Jees Wicketkeeper · Base £1,000 £1,000" [ref=f1e114] [cursor=pointer]:
              - generic [ref=f1e115]:
                - generic [ref=f1e116]: Jees
                - generic [ref=f1e117]: Wicketkeeper · Base £1,000
              - generic [ref=f1e118]: £1,000
            - button "Jijo Batsman · Base £1,000 £1,000" [ref=f1e119] [cursor=pointer]:
              - generic [ref=f1e120]:
                - generic [ref=f1e121]: Jijo
                - generic [ref=f1e122]: Batsman · Base £1,000
              - generic [ref=f1e123]: £1,000
            - button "Jimmy Bowler · Base £1,000 £1,000" [ref=f1e124] [cursor=pointer]:
              - generic [ref=f1e125]:
                - generic [ref=f1e126]: Jimmy
                - generic [ref=f1e127]: Bowler · Base £1,000
              - generic [ref=f1e128]: £1,000
            - button "Jimmy Lalu All-Rounder · Base £1,000 £1,000" [ref=f1e129] [cursor=pointer]:
              - generic [ref=f1e130]:
                - generic [ref=f1e131]: Jimmy Lalu
                - generic [ref=f1e132]: All-Rounder · Base £1,000
              - generic [ref=f1e133]: £1,000
            - button "Jishad Wicketkeeper · Base £1,000 £1,000" [ref=f1e134] [cursor=pointer]:
              - generic [ref=f1e135]:
                - generic [ref=f1e136]: Jishad
                - generic [ref=f1e137]: Wicketkeeper · Base £1,000
              - generic [ref=f1e138]: £1,000
            - button "Jose Batsman · Base £1,000 £1,000" [ref=f1e139] [cursor=pointer]:
              - generic [ref=f1e140]:
                - generic [ref=f1e141]: Jose
                - generic [ref=f1e142]: Batsman · Base £1,000
              - generic [ref=f1e143]: £1,000
            - button "Jubin Bowler · Base £1,000 £1,000" [ref=f1e144] [cursor=pointer]:
              - generic [ref=f1e145]:
                - generic [ref=f1e146]: Jubin
                - generic [ref=f1e147]: Bowler · Base £1,000
              - generic [ref=f1e148]: £1,000
            - button "Justin All-Rounder · Base £1,000 £1,000" [ref=f1e149] [cursor=pointer]:
              - generic [ref=f1e150]:
                - generic [ref=f1e151]: Justin
                - generic [ref=f1e152]: All-Rounder · Base £1,000
              - generic [ref=f1e153]: £1,000
            - button "Libin Wicketkeeper · Base £1,000 £1,000" [ref=f1e154] [cursor=pointer]:
              - generic [ref=f1e155]:
                - generic [ref=f1e156]: Libin
                - generic [ref=f1e157]: Wicketkeeper · Base £1,000
              - generic [ref=f1e158]: £1,000
            - button "Libin Joseph Batsman · Base £1,000 £1,000" [ref=f1e159] [cursor=pointer]:
              - generic [ref=f1e160]:
                - generic [ref=f1e161]: Libin Joseph
                - generic [ref=f1e162]: Batsman · Base £1,000
              - generic [ref=f1e163]: £1,000
            - button "Maneesh Bowler · Base £1,000 £1,000" [ref=f1e164] [cursor=pointer]:
              - generic [ref=f1e165]:
                - generic [ref=f1e166]: Maneesh
                - generic [ref=f1e167]: Bowler · Base £1,000
              - generic [ref=f1e168]: £1,000
            - button "Midhun All-Rounder · Base £1,000 £1,000" [ref=f1e169] [cursor=pointer]:
              - generic [ref=f1e170]:
                - generic [ref=f1e171]: Midhun
                - generic [ref=f1e172]: All-Rounder · Base £1,000
              - generic [ref=f1e173]: £1,000
            - button "Mujeeb Wicketkeeper · Base £1,000 £1,000" [ref=f1e174] [cursor=pointer]:
              - generic [ref=f1e175]:
                - generic [ref=f1e176]: Mujeeb
                - generic [ref=f1e177]: Wicketkeeper · Base £1,000
              - generic [ref=f1e178]: £1,000
            - button "Nidhin Batsman · Base £1,000 £1,000" [ref=f1e179] [cursor=pointer]:
              - generic [ref=f1e180]:
                - generic [ref=f1e181]: Nidhin
                - generic [ref=f1e182]: Batsman · Base £1,000
              - generic [ref=f1e183]: £1,000
            - button "Nithin K Bowler · Base £1,000 £1,000" [ref=f1e184] [cursor=pointer]:
              - generic [ref=f1e185]:
                - generic [ref=f1e186]: Nithin K
                - generic [ref=f1e187]: Bowler · Base £1,000
              - generic [ref=f1e188]: £1,000
            - button "Ramzan All-Rounder · Base £1,000 £1,000" [ref=f1e189] [cursor=pointer]:
              - generic [ref=f1e190]:
                - generic [ref=f1e191]: Ramzan
                - generic [ref=f1e192]: All-Rounder · Base £1,000
              - generic [ref=f1e193]: £1,000
            - button "Rinesh Wicketkeeper · Base £1,000 £1,000" [ref=f1e194] [cursor=pointer]:
              - generic [ref=f1e195]:
                - generic [ref=f1e196]: Rinesh
                - generic [ref=f1e197]: Wicketkeeper · Base £1,000
              - generic [ref=f1e198]: £1,000
            - button "Rosin Batsman · Base £1,000 £1,000" [ref=f1e199] [cursor=pointer]:
              - generic [ref=f1e200]:
                - generic [ref=f1e201]: Rosin
                - generic [ref=f1e202]: Batsman · Base £1,000
              - generic [ref=f1e203]: £1,000
            - button "Royal Bowler · Base £1,000 £1,000" [ref=f1e204] [cursor=pointer]:
              - generic [ref=f1e205]:
                - generic [ref=f1e206]: Royal
                - generic [ref=f1e207]: Bowler · Base £1,000
              - generic [ref=f1e208]: £1,000
            - button "Shibin Joy All-Rounder · Base £1,000 £1,000" [ref=f1e209] [cursor=pointer]:
              - generic [ref=f1e210]:
                - generic [ref=f1e211]: Shibin Joy
                - generic [ref=f1e212]: All-Rounder · Base £1,000
              - generic [ref=f1e213]: £1,000
            - button "Shibin Stephen Wicketkeeper · Base £1,000 £1,000" [ref=f1e214] [cursor=pointer]:
              - generic [ref=f1e215]:
                - generic [ref=f1e216]: Shibin Stephen
                - generic [ref=f1e217]: Wicketkeeper · Base £1,000
              - generic [ref=f1e218]: £1,000
            - button "Sumesh Batsman · Base £1,000 £1,000" [ref=f1e219] [cursor=pointer]:
              - generic [ref=f1e220]:
                - generic [ref=f1e221]: Sumesh
                - generic [ref=f1e222]: Batsman · Base £1,000
              - generic [ref=f1e223]: £1,000
            - button "Suraj Bowler · Base £1,000 £1,000" [ref=f1e224] [cursor=pointer]:
              - generic [ref=f1e225]:
                - generic [ref=f1e226]: Suraj
                - generic [ref=f1e227]: Bowler · Base £1,000
              - generic [ref=f1e228]: £1,000
            - button "Vaishak All-Rounder · Base £1,000 £1,000" [ref=f1e229] [cursor=pointer]:
              - generic [ref=f1e230]:
                - generic [ref=f1e231]: Vaishak
                - generic [ref=f1e232]: All-Rounder · Base £1,000
              - generic [ref=f1e233]: £1,000
            - button "Vishnu PC Wicketkeeper · Base £1,000 £1,000" [ref=f1e234] [cursor=pointer]:
              - generic [ref=f1e235]:
                - generic [ref=f1e236]: Vishnu PC
                - generic [ref=f1e237]: Wicketkeeper · Base £1,000
              - generic [ref=f1e238]: £1,000
      - generic [ref=f1e239]:
        - generic [ref=f1e240]:
          - generic [ref=f1e241]: ROUND 1
          - generic [ref=f1e242]: Ready for the first draw
          - generic [ref=f1e243]: 0/40 SOLD
        - generic [ref=f1e244]:
          - generic [ref=f1e245]: ▼
          - generic [ref=f1e246]:
            - img "Player images"
            - generic [ref=f1e247]: 🎯
        - button "🎡 SPIN & NOMINATE" [ref=f1e248] [cursor=pointer]
        - button "🎯 PICK PLAYER DIRECTLY" [ref=f1e249] [cursor=pointer]
```

# Test source

```ts
  1  | import {test,expect} from '@playwright/test';
  2  | import fs from 'node:fs';
  3  | 
  4  | function readSupabaseEnv(){
  5  |  const env={};for(const line of fs.readFileSync('.env.local','utf8').split(/\r?\n/)){const m=line.match(/^([^=]+)=(.*)$/);if(m)env[m[1]]=m[2].replace(/^['"]|['"]$/g,'')}
  6  |  return {url:env.VITE_SUPABASE_URL,projectRef:new URL(env.VITE_SUPABASE_URL).hostname.split('.')[0]};
  7  | }
  8  | 
  9  | async function mockSupabase(page,{role='admin',team='',signIn=false}={}){
  10 |  const {url}=readSupabaseEnv();
  11 |  await page.route('**/*',async route=>{
  12 |   const req=route.request(),target=req.url();
  13 |   if(!target.startsWith(url)){await route.continue();return}
  14 |   if(target.includes('/auth/v1/recover')){await route.fulfill({status:200,contentType:'application/json',body:'{}'});return}
  15 |   if(target.includes('/auth/v1/token')&&target.includes('grant_type=password')){const session=makeSession(role,team);await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(session)});return}
  16 |   if(target.includes('/auth/v1/logout')){await route.fulfill({status:204,body:''});return}
  17 |   if(target.includes('/rest/v1/profiles')){await route.fulfill({status:200,contentType:'application/json',headers:{'content-type':'application/json'},body:JSON.stringify({id:'test-user',name:role==='admin'?'Nidhin':'Bulls Captain',role,team,approval_status:'approved'})});return}
  18 |   if(target.includes('/rest/v1/tournaments')){if(req.method()==='POST'){await route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({id:'tournament-new',name:'Test Tournament',description:'Acceptance test tournament',status:'open'})});return}await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{id:'tournament-1',name:'Winter Cricket Tournament',description:'Test tournament',status:'open'}])});return}
  19 |   if(target.includes('/rest/v1/tournament_players')){await route.fulfill({status:200,contentType:'application/json',body:'[]'});return}
  20 |   if(target.includes('/rest/v1/tournament_members')){if(req.method()==='POST'){await route.fulfill({status:201,contentType:'application/json',body:'[]'});return}await route.fulfill({status:200,contentType:'application/json',body:'[]'});return}
  21 |   await route.fulfill({status:200,contentType:'application/json',body:'[]'});
  22 |  });
  23 | }
  24 | 
  25 | function makeSession(role='admin',team=''){const now=Math.floor(Date.now()/1000);return {access_token:'acceptance-access-token',refresh_token:'acceptance-refresh-token',expires_in:3600,expires_at:now+3600,token_type:'bearer',user:{id:'test-user',email:role==='admin'?'nidhinauction@gmail.com':'captain@example.com',user_metadata:{name:role==='admin'?'Nidhin':'Bulls Captain',role,team}}}}
  26 | 
  27 | async function injectAdmin(page){const {projectRef}=readSupabaseEnv();await page.addInitScript(({key,session})=>localStorage.setItem(key,JSON.stringify(session)),{key:`sb-${projectRef}-auth-token`,session:makeSession('admin')})}
  28 | 
  29 | async function expectNoPageError(page,callback){const errors=[];const handler=e=>errors.push(e.message);page.on('pageerror',handler);await callback();await page.waitForTimeout(250);page.off('pageerror',handler);expect(errors,'runtime page errors').toEqual([])}
  30 | 
  31 | test.describe('Authentication and account recovery',()=>{
  32 |  test('login page loads and forgot-password flow sends reset request',async({page})=>{
  33 |   await mockSupabase(page);
  34 |   await page.goto('/');
  35 |   await expect(page.getByRole('heading',{name:'Run every player auction decision in one place.',exact:true})).toBeVisible();
  36 |   await expect(page.getByRole('button',{name:'Forgot password?',exact:true})).toBeVisible();
  37 |   await page.getByRole('button',{name:'Forgot password?',exact:true}).click();
  38 |   await page.getByRole('textbox',{name:'Email'}).fill('nidhinauction@gmail.com');
  39 |   await page.getByRole('button',{name:'SEND RESET LINK',exact:true}).click();
  40 |   await expect(page.getByText(/Password reset email sent/i)).toBeVisible();
  41 |  });
  42 | 
  43 |  test('valid sign-in opens the admin application',async({page})=>{
  44 |   await mockSupabase(page,{role:'admin'});
  45 |   await page.goto('/');
  46 |   await page.getByRole('textbox',{name:'Email'}).fill('nidhinauction@gmail.com');
  47 |   await page.getByLabel('Password').fill('Acceptance1!');
  48 |   await page.getByRole('button',{name:'SIGN IN',exact:true}).click();
  49 |   await expect(page.getByRole('heading',{name:'LIVE AUCTION',exact:true})).toBeVisible();
  50 |   await expect(page.getByText('ADMIN CONTROL')).toBeVisible();
  51 |  });
  52 | });
  53 | 
  54 | test.describe('Admin navigation and major pages',()=>{
  55 |  test.beforeEach(async({page})=>{await mockSupabase(page,{role:'admin'});await injectAdmin(page);await page.goto('/')});
  56 | 
  57 |  test('all admin navigation pages render without runtime errors',async({page})=>{
  58 |   const pages=['Tournaments','Captains & Managers','Configuration','Team Purse & Squad','Player Prices','Workbook','Sold Players','Live Auction'];
  59 |   for(const name of pages){await expectNoPageError(page,async()=>{await page.getByRole('button',{name:new RegExp(name,'i')}).first().click();await expect(page.locator('.app-nav')).toBeVisible();await expect(page.locator('#root')).not.toBeEmpty()})}
  60 |  });
  61 | 
  62 |  test('presentation mode opens successfully',async({page})=>{await page.getByRole('button',{name:/Presentation/i}).first().click();await page.waitForTimeout(300);await expect(page.getByText('PLAYER AUCTION')).toBeVisible()});
  63 | });
  64 | 
  65 | test.describe('Player master data',()=>{
  66 |  test.beforeEach(async({page})=>{await mockSupabase(page,{role:'admin'});await injectAdmin(page);await page.goto('/');await page.getByRole('button',{name:/Player Prices/i}).click()});
  67 | 
  68 |  test('add player saves and edit dropdowns are available',async({page})=>{
  69 |   await page.getByRole('button',{name:'＋ Add Player'}).click();
  70 |   await page.locator('.add-player-card input').first().fill('Acceptance Player');
  71 |   await page.getByRole('spinbutton',{name:'Base price'}).fill('2500');
  72 |   await page.getByRole('button',{name:'ADD PLAYER'}).click();
  73 |   await expect(page.getByText('Acceptance Player')).toBeVisible();
  74 |   await page.getByRole('button',{name:'Edit'}).first().click();
  75 |   await expect(page.locator('.player-edit-panel select')).toHaveCount(4);
  76 |   await page.locator('.player-edit-panel select').first().selectOption({label:'Bowler'});
  77 |   await page.getByRole('button',{name:'SAVE CHANGES'}).click();
  78 |   await expect(page.getByText('Bowler')).toBeVisible();
  79 |  });
  80 | 
  81 |  test('remove player asks for confirmation and removes the row',async({page})=>{
  82 |   await page.getByRole('button',{name:'＋ Add Player'}).click();
> 83 |   await page.locator('.add-player-card input').first().fill('Player To Remove');
     |                                                        ^ Error: locator.fill: Test timeout of 30000ms exceeded.
  84 |   await page.getByRole('button',{name:'ADD PLAYER'}).click();
  85 |   page.once('dialog',dialog=>dialog.accept());
  86 |   await page.getByRole('button',{name:'Remove'}).first().click();
  87 |   await expect(page.getByText('Player To Remove')).toHaveCount(0);
  88 |  });
  89 | 
  90 |  test('Excel template download is available',async({page})=>{const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:/Download Current Excel/i}).click();const download=await downloadPromise;expect(download.suggestedFilename()).toBe('player-master-template.xlsx')});
  91 | });
  92 | 
  93 | test.describe('Tournament and captain views',()=>{
  94 |  test('captain view hides admin-only pages',async({page})=>{await mockSupabase(page,{role:'captain',team:'Watford Bulls'});await injectAdmin(page);await page.goto('/');await expect(page.getByRole('heading',{name:'Watford Bulls'})).toBeVisible();await expect(page.getByRole('button',{name:/Player Prices/i})).toHaveCount(0)})
  95 | 
  96 |  test('tournament page allows creating a tournament',async({page})=>{await mockSupabase(page,{role:'admin'});await injectAdmin(page);await page.goto('/');await page.getByRole('button',{name:/Tournaments/i}).click();await page.getByPlaceholder('Winter Cricket Tournament').fill('Acceptance Tournament');await page.getByRole('button',{name:'CREATE TOURNAMENT'}).click();await expect(page.getByText(/Tournament created successfully/i)).toBeVisible()})
  97 | });
  98 | 
```