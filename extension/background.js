const dashboard='https://roleorbit.invalid'
const portals={Naukri:'https://www.naukri.com/mnjuser/homepage',LinkedIn:'https://www.linkedin.com/my-items/saved-jobs/?cardType=APPLIED',Greenhouse:'https://my.greenhouse.io/',Indeed:'https://myjobs.indeed.com/applied'}
const names=Object.keys(portals)
const validSession=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s)
chrome.runtime.onInstalled.addListener(()=>chrome.alarms.create('refresh',{periodInMinutes:1440}))
chrome.runtime.onStartup.addListener(async()=>{if(!await chrome.alarms.get('refresh'))chrome.alarms.create('refresh',{periodInMinutes:1440})})
async function announce(){const tabs=await chrome.tabs.query({});await Promise.allSettled(tabs.map(tab=>chrome.tabs.sendMessage(tab.id,{action:'changed'})))}
async function refresh(name,account,binding){
 if(!account||!binding)return;
 const url=account.page||portals[name],tab=await chrome.tabs.create({url,active:false});
 await chrome.storage.session.set({['scan'+tab.id]:{name,binding}});chrome.alarms.create('stop'+tab.id,{delayInMinutes:1})
}
async function view(session){const {binding,...accounts}=await chrome.storage.local.get(['binding',...names]);return !binding?{connected:false}:binding!==session?{connected:false,mismatch:true}:{connected:true,binding,accounts}}
chrome.alarms.onAlarm.addListener(async alarm=>{
 const {binding,...accounts}=await chrome.storage.local.get(['binding',...names]);
 if(alarm.name==='refresh'){for(const name of names)if(accounts[name]?.page)await refresh(name,accounts[name],binding)}
 else if(alarm.name.startsWith('stop')){
 const id=Number(alarm.name.slice(4)),key='scan'+id,scan=(await chrome.storage.session.get(key))[key];if(!scan)return;
 await chrome.storage.session.remove(key);
 const account=accounts[scan.name];if(account&&scan.binding===binding){account.message='Check login or open Applied jobs';await chrome.storage.local.set({[scan.name]:account});await announce()}
 const tab=await chrome.tabs.get(id).catch(()=>null);if(tab&&!tab.active&&tab.url===(account?.page||portals[scan.name]))await chrome.tabs.remove(id)
 }
})
async function handle(message,sender){
 if(!sender.url)return null;const page=new URL(sender.url);
 if(page.origin===dashboard){
 const {action,name,session}=message;if(!validSession(session))return null;
 const {binding}=await chrome.storage.local.get('binding');
 if(action==='bind'){if(!binding)await chrome.storage.local.set({binding:session});return view(session)}
 if(action==='reset'){await chrome.storage.local.remove(['binding',...names]);await chrome.storage.session.clear();return view(session)}
 if(binding!==session||action==='state')return view(session);
 if(!names.includes(name))return null;
 const account=(await chrome.storage.local.get(name))[name];
 if(action==='connect'){if(!account)await chrome.storage.local.set({[name]:{message:'Open Applied jobs to finish setup'}});await chrome.tabs.create({url:account?.page||portals[name]})}
 if(action==='refresh')await refresh(name,account,binding);
 if(action==='disconnect')await chrome.storage.local.remove(name);
 return view(session)
 }
 const name=names.find(key=>new URL(portals[key]).origin===page.origin);if(!name)return null;
 const {binding,[name]:account}=await chrome.storage.local.get(['binding',name]);
 if(message.action==='enabled')return binding&&account?{name,binding}:null;
 if(!account||!binding||message.binding!==binding||message.action!=='records'||!Array.isArray(message.rows)||!message.rows.length)return null;
 const pageUrl=new URL(page.origin+page.pathname);if(name==='LinkedIn'&&page.searchParams.get('cardType')==='APPLIED')pageUrl.searchParams.set('cardType','APPLIED');
 account.page=pageUrl.href;account.at=new Date().toISOString();account.rows=message.rows.slice(0,500);account.message=account.rows.length+' visible on last scan';
 await chrome.storage.local.set({[name]:account});await announce();
 const key='scan'+sender.tab.id,scan=(await chrome.storage.session.get(key))[key];if(scan?.name===name&&scan.binding===binding){await chrome.storage.session.remove(key);const tab=await chrome.tabs.get(sender.tab.id).catch(()=>null);if(tab&&!tab.active&&tab.url===sender.url)await chrome.tabs.remove(tab.id)}
}
chrome.runtime.onMessage.addListener((message,sender,reply)=>{handle(message,sender).then(reply).catch(()=>reply(null));return true})
