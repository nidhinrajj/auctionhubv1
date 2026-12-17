import {test,expect} from '@playwright/test';
import fs from 'node:fs';

function readSupabaseEnv(){
 const env={};for(const line of fs.readFileSync('.env.local','utf8').split(/\r?\n/)){const m=line.match(/^([^=]+)=(.*)$/);if(m)env[m[1]]=m[2].replace(/^['"]|['"]$/g,'')}
 return {url:env.VITE_SUPABASE_URL,projectRef:new URL(env.VITE_SUPABASE_URL).hostname.split('.')[0]};
}

async function mockSupabase(page,{role='admin',team='',signIn=false}={}){
 const {url}=readSupabaseEnv();
 await page.route('**/*',async route=>{
  const req=route.request(),target=req.url();
  if(!target.startsWith(url)){await route.continue();return}
  if(target.includes('/auth/v1/recover')){await route.fulfill({status:200,contentType:'application/json',body:'{}'});return}
  if(target.includes('/auth/v1/token')&&target.includes('grant_type=password')){const session=makeSession(role,team);await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(session)});return}
  if(target.includes('/auth/v1/logout')){await route.fulfill({status:204,body:''});return}
  if(target.includes('/rest/v1/profiles')){await route.fulfill({status:200,contentType:'application/json',headers:{'content-type':'application/json'},body:JSON.stringify({id:'test-user',name:role==='admin'?'Nidhin':'Bulls Captain',role,team,approval_status:'approved'})});return}
  if(target.includes('/rest/v1/tournaments')){if(req.method()==='POST'){await route.fulfill({status:201,contentType:'application/json',body:JSON.stringify({id:'tournament-new',name:'Test Tournament',description:'Acceptance test tournament',status:'open'})});return}await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify([{id:'tournament-1',name:'Winter Cricket Tournament',description:'Test tournament',status:'open'}])});return}
  if(target.includes('/rest/v1/tournament_players')){await route.fulfill({status:200,contentType:'application/json',body:'[]'});return}
  if(target.includes('/rest/v1/tournament_members')){if(req.method()==='POST'){await route.fulfill({status:201,contentType:'application/json',body:'[]'});return}await route.fulfill({status:200,contentType:'application/json',body:'[]'});return}
  await route.fulfill({status:200,contentType:'application/json',body:'[]'});
 });
}

function makeSession(role='admin',team=''){const now=Math.floor(Date.now()/1000);return {access_token:'acceptance-access-token',refresh_token:'acceptance-refresh-token',expires_in:3600,expires_at:now+3600,token_type:'bearer',user:{id:'test-user',email:role==='admin'?'nidhinauction@gmail.com':'captain@example.com',user_metadata:{name:role==='admin'?'Nidhin':'Bulls Captain',role,team}}}}

async function injectAdmin(page){const {projectRef}=readSupabaseEnv();await page.addInitScript(({key,session})=>localStorage.setItem(key,JSON.stringify(session)),{key:`sb-${projectRef}-auth-token`,session:makeSession('admin')})}

async function expectNoPageError(page,callback){const errors=[];const handler=e=>errors.push(e.message);page.on('pageerror',handler);await callback();await page.waitForTimeout(250);page.off('pageerror',handler);expect(errors,'runtime page errors').toEqual([])}

test.describe('Authentication and account recovery',()=>{
 test('login page loads and forgot-password flow sends reset request',async({page})=>{
  await mockSupabase(page);
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Run every player auction decision in one place.',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'Forgot password?',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Forgot password?',exact:true}).click();
  await page.getByRole('textbox',{name:'Email'}).fill('nidhinauction@gmail.com');
  await page.getByRole('button',{name:'SEND RESET LINK',exact:true}).click();
  await expect(page.getByText(/Password reset email sent/i)).toBeVisible();
 });

 test('valid sign-in opens the admin application',async({page})=>{
  await mockSupabase(page,{role:'admin'});
  await page.goto('/');
  await page.getByRole('textbox',{name:'Email'}).fill('nidhinauction@gmail.com');
  await page.getByLabel('Password').fill('Acceptance1!');
  await page.getByRole('button',{name:'SIGN IN',exact:true}).click();
  await expect(page.getByRole('heading',{name:'LIVE AUCTION',exact:true})).toBeVisible();
  await expect(page.getByText('ADMIN CONTROL')).toBeVisible();
 });
});

test.describe('Admin navigation and major pages',()=>{
 test.beforeEach(async({page})=>{await mockSupabase(page,{role:'admin'});await injectAdmin(page);await page.goto('/')});

 test('all admin navigation pages render without runtime errors',async({page})=>{
  const pages=['Tournaments','Captains & Managers','Configuration','Team Purse & Squad','Player Prices','Workbook','Sold Players','Live Auction'];
  for(const name of pages){await expectNoPageError(page,async()=>{await page.getByRole('button',{name:new RegExp(name,'i')}).first().click();await expect(page.locator('.app-nav')).toBeVisible();await expect(page.locator('#root')).not.toBeEmpty()})}
 });

 test('presentation mode opens successfully',async({page})=>{await page.getByRole('button',{name:/Presentation/i}).first().click();await page.waitForTimeout(300);await expect(page.getByText('PLAYER AUCTION')).toBeVisible()});
});

test.describe('Player master data',()=>{
 test.beforeEach(async({page})=>{await mockSupabase(page,{role:'admin'});await injectAdmin(page);await page.goto('/');await page.getByRole('button',{name:/Player Prices/i}).click()});

 test('add player saves and edit dropdowns are available',async({page})=>{
  await page.getByRole('button',{name:'＋ Add Player'}).click();
  await page.locator('.add-player-card input').first().fill('Acceptance Player');
  await page.getByRole('spinbutton',{name:'Base price'}).fill('2500');
  await page.getByRole('button',{name:'ADD PLAYER'}).click();
  await expect(page.getByText('Acceptance Player')).toBeVisible();
  await page.getByRole('button',{name:'Edit'}).first().click();
  await expect(page.locator('.player-edit-panel select')).toHaveCount(4);
  await page.locator('.player-edit-panel select').first().selectOption({label:'Bowler'});
  await page.getByRole('button',{name:'SAVE CHANGES'}).click();
  await expect(page.getByText('Bowler')).toBeVisible();
 });

 test('remove player asks for confirmation and removes the row',async({page})=>{
  await page.getByRole('button',{name:'＋ Add Player'}).click();
  await page.locator('.add-player-card input').first().fill('Player To Remove');
  await page.getByRole('button',{name:'ADD PLAYER'}).click();
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Remove'}).first().click();
  await expect(page.getByText('Player To Remove')).toHaveCount(0);
 });

 test('Excel template download is available',async({page})=>{const downloadPromise=page.waitForEvent('download');await page.getByRole('button',{name:/Download Current Excel/i}).click();const download=await downloadPromise;expect(download.suggestedFilename()).toBe('player-master-template.xlsx')});
});

test.describe('Tournament and captain views',()=>{
 test('captain view hides admin-only pages',async({page})=>{await mockSupabase(page,{role:'captain',team:'Watford Bulls'});await injectAdmin(page);await page.goto('/');await expect(page.getByRole('heading',{name:'Watford Bulls'})).toBeVisible();await expect(page.getByRole('button',{name:/Player Prices/i})).toHaveCount(0)})

 test('admin can register a tournament with name and sport',async({page})=>{await mockSupabase(page,{role:'admin'});await injectAdmin(page);await page.goto('/');await page.getByRole('button',{name:/Tournaments/i}).click();await page.getByPlaceholder('Enter tournament name').fill('Acceptance Tournament');await page.getByPlaceholder('Enter sport, e.g. Cricket').fill('Cricket');await page.getByLabel('Team 1 name').fill('Acceptance Lions');await page.getByLabel('Team 2 name').fill('Acceptance Tigers');await page.getByRole('button',{name:'REGISTER TOURNAMENT'}).click();await expect(page.getByText(/is registered/i)).toBeVisible()})
});
