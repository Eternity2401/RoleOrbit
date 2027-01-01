import {setTimeout as sleep} from 'node:timers/promises'
import {readFile,writeFile} from 'node:fs/promises'
const {SUPABASE_URL:url,SUPABASE_SECRET_KEY:secret}=process.env
const publish=process.argv.includes('--public'),dry=publish||process.argv.includes('--dry')
if(!dry&&(!url||!secret))throw Error('Missing feed credentials')
const sources={
 Greenhouse:['rubrik','twilio','stripe','okta','cloudflare','mongodb','gitlab','databricks','coinbase'],
 Lever:['meesho','paytm','palantir','zoox'],
 Ashby:['linear','supabase']
}
const at=new Date().toISOString(),today=new Date(Date.now()+19800000).toISOString().slice(0,10)
const fetchJSON=async u=>{
 for(let i=0;i<2;i++){
  try{
   const res=await fetch(u,{signal:AbortSignal.timeout(35000)})
   if(!res.ok)throw Error('HTTP '+res.status)
   return await res.json()
  }catch(e){if(i||/HTTP 4(?!29)/.test(e.message))throw e;await sleep(1800)}
 }
}
const text=s=>String(s||'').replaceAll('&lt;','<').replaceAll('&gt;','>').replace(/<[^>]*>/g,' ').replace(/&\w+;|\s+/g,' ').replace(/ +/g,' ').trim()
const audit={at,sources:{},added:0,duplicates:0,excluded:0}
async function read(provider,company){
 const link={Greenhouse:'https://boards-api.greenhouse.io/v1/boards/'+company+'/jobs?content=true',Lever:'https://api.lever.co/v0/postings/'+company+'?mode=json',Ashby:'https://api.ashbyhq.com/posting-api/job-board/'+company}[provider]
 const list=await fetchJSON(link)
 const rows=Array.isArray(list)?list:list.jobs
 if(!Array.isArray(rows))throw Error('Unexpected format')
 const jobs=[]
 for(const j of rows){
  const role=text(j.title||j.text),location=text(j.location?.name||j.categories?.location||j.location)
  const jd=text(j.content||j.descriptionPlain),url=j.absolute_url||j.hostedUrl||j.jobUrl
  if(!/^https:\/\//.test(url)||j.isListed===false||!/(india|bengaluru|bangalore|gurugram|hyderabad|noida|pune|mumbai|chennai|worldwide)/i.test(location)||!/(engineer|develop|software|machine learning|data sci|cloud|backend|frontend)/i.test(role)||!/(\bintern|graduate|fresher|entry.level|junior|engineer i\b|sde 1\b)/i.test(role)||/senior|staff|manager|principal|unpaid/i.test(role+' '+jd.slice(0,60))||/unpaid internship|application fee required/i.test(jd)){audit.excluded++;continue}
  jobs.push({company:company[0].toUpperCase()+company.slice(1),role,location,url,jd:jd.slice(0,490),skills:[...new Set(jd.match(/\b(?:Python|SQL|Java|React|AWS|Go|Docker|TypeScript|Linux|Kubernetes|JavaScript)\b/gi))].join(', ')||'See listing',source:provider,date:today,type:/intern/i.test(role)?'Internship':text(j.employmentType||j.categories?.commitment)||'See listing',mode:/remote/i.test(location)?'Remote':'See listing',posted:'See listing',deadline:'Check employer',eligibility:'Verify batch and work authorization with employer',pay:'See listing',check:'Discovered via employer board. Verify details before applying.'})
 }
 return jobs
}
const endpoint=url+'/rest/v1/feed',headers={apikey:secret,'Content-Type':'application/json'}
if(secret?.startsWith('eyJ'))headers.Authorization='Bearer '+secret
let feed={jobs:[],reports:{},scans:[],updated:''}
if(publish){
 try{feed=JSON.parse(await readFile('results.json','utf8'))}catch(e){if(e.code!=='ENOENT')throw e}
}
if(!dry){
 const r=await fetch(endpoint+'?id=eq.1&select=payload',{headers})
 if(!r.ok)throw Error('Feed read failed')
 feed=(await r.json())[0]?.payload||feed
}
const key=j=>j.url.split('#')[0].replace(/[?&]utm_.*/,'')
const entries=new Map(feed.jobs.map(j=>[key(j),j]))
let ok=0
for(const [provider,companies] of Object.entries(sources)){
 if(process.env.SOURCE&&process.env.SOURCE!=='all'&&process.env.SOURCE!==provider)continue
 await Promise.all(companies.map(async name=>{
 const id=provider+'/'+name
 try{
 const rows=await read(provider,name)
 audit.sources[id]=rows.length;ok++
 for(const j of rows){
  if(entries.has(key(j))){audit.duplicates++;Object.assign(entries.get(key(j)),j,{date:entries.get(key(j)).date,lastSeen:today})}
  else{entries.set(key(j),{...j,lastSeen:today});audit.added++}
 }
 }catch(e){audit.sources[id]=e.message.slice(0,48)}
 }))
}
audit.status=!ok?'failed':ok<Object.keys(audit.sources).length?'partial':process.env.SOURCE&&process.env.SOURCE!=='all'?'targeted':'complete'
feed.scans.push(audit)
feed.scans=feed.scans.slice(-120)
if(ok){
 feed.updated=today
 feed.jobs=[...entries.values()].filter(j=>Date.parse(today)-Date.parse(j.lastSeen||j.date)<30*86400000)
 feed.reports={}
 for(const j of feed.jobs)(feed.reports[j.date]??=[]).push(j)
 feed.reports[today]??=[]
}
console.log(audit)
if(publish){
 for(const list of [feed.jobs,...Object.values(feed.reports)])for(const j of list)j.jd=j.role+' · '+j.location+'. Review the employer listing for responsibilities and eligibility.'
 await writeFile('results.json',JSON.stringify(feed,null,2))
}
else if(dry)await writeFile('review.json',JSON.stringify(feed))
else{
 const r=await fetch(endpoint,{method:'POST',headers:{...headers,Prefer:'resolution=merge-duplicates'},body:JSON.stringify({id:1,payload:feed})})
 if(!r.ok)throw Error('Feed write failed')
}
if(audit.status==='failed'||audit.status==='partial')process.exitCode=1
