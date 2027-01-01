'use strict'
const el=s=>document.querySelector(s), config=window.orbitConfig, enabled=Boolean(config.url&&config.publishableKey)
const day=n=>new Date(Date.now()+19800000+n*86400000).toISOString().slice(0,10)
function examples(){
 const jobs=[
 ['Juniper Bay','Backend Engineering Intern','Python, FastAPI, PostgreSQL','Bengaluru','Build search endpoints and test database migrations for a collaboration product.'],
 ['Kiteworks Lab','AI Engineering Intern','Python, PyTorch, NLP','India','Evaluate document retrieval and improve search quality for multilingual questions.'],
 ['Pineglass','Frontend Developer','TypeScript, React, CSS','Pune','Design accessible charts and keyboard navigation for a finance dashboard.'],
 ['Northline Studio','Software Engineer I','Java, Spring, SQL','Hyderabad','Build reliable order processing and integration tests for a logistics service.'],
 ['Cloudreef','Cloud Engineering Intern','AWS, Terraform, Linux','Chennai','Automate infrastructure changes and monitor deployment health.'],
 ['Fig & Finch','Product Engineering Intern','React, Node.js, Redis','India','Develop search and bookmarking tools for small teams.'],
 ['Helio Grove','Data Engineering Intern','Python, Spark, SQL','Delhi','Build batch pipelines and validate daily imports.'],
 ['Lakebird','Platform Engineer','Go, Docker, Linux','Mumbai','Improve task scheduling and production monitoring.'],
 ['Nimbus Vale','QA Automation Intern','Playwright, JavaScript','Kolkata','Write browser tests for authentication and checkout.'],
 ['Parcel Mint','Software Intern','C++, SQL','Noida','Test efficient indexing for a parcel routing service.']
 ].map(([company,role,skills,city,jd],i)=>({company,role,skills,jd,type:role.includes('Intern')?'Internship':'Full-time',location:city==='India'?city:city+', India',mode:city==='India'?'Remote':'Hybrid',source:['Greenhouse','Lever','Ashby'][i%3],url:'https://example.invalid/jobs/'+i,eligibility:'Sample listing for computer science students',pay:'Undisclosed',posted:day(-i),date:day(-Math.floor(i/2)),deadline:day(i===9?-1:i+2),status:i===9?'Expired':'Open',check:'Fictional recruiter demo'}))
 const reports={}
 for(const j of jobs)(reports[j.date]??=[]).push(j)
 return {jobs,reports,updated:day(0)}
}
const sample=examples()
function fresh(guest){
 const profile={name:'',headline:'',location:'',education:'',graduation:'',skills:'',email:'',about:'',visa:'',portfolio:'',resumeName:''}
 if(guest)Object.assign(profile,{name:'Alex',headline:'Computer science student · Software engineering',skills:'Python, SQL, React'})
 return {profile,applications:guest?['Saved','Applied','Under review','Assessment','Interview','Applied','Rejected'].map((stage,i)=>({...sample.jobs[i+2],stage,id:crypto.randomUUID(),applied:i?day(-i):'',follow:i===3?day(1):i===4?day(2):'',platform:sample.jobs[i+2].source,events:[],notes:''})):[],drafts:[],archived:[],sources:[]}
}
let client
const key="roleorbit:sample:v1"
async function openDesk(user){
 const guest=!user, uid=user?.id||'demo';window.orbitOwner=uid
 let record={state:fresh(guest),rev:0}
 if(guest){try{record=JSON.parse(sessionStorage.getItem(key))||record}catch{}}
 else{
  const {data,error}=await client.from('workspaces').select('state,rev').eq('owner',uid).maybeSingle()
  if(error)throw error
  if(data)record=data
 }
 document.body.replaceChildren(el('#workspace').content.cloneNode(true))
 document.body.classList.remove('locked')
 el('.brand').onclick=e=>{e.preventDefault();el('nav [data-tab=home]')?.click()};const bar=el('#orbitBar')
 bar.innerHTML=(guest?'<strong>Guest demo</strong><span>Sample data · This tab only</span><button id="resetDemo">Reset demo</button>':'<strong>My workspace</strong>')+'<button id="exitDesk">'+(guest?'Exit demo':'Sign out')+'</button>'
 if(guest)el('#resetDemo').onclick=()=>{sessionStorage.removeItem(key);location.hash='demo';location.reload()}
 el('#exitDesk').onclick=async()=>{if(guest)sessionStorage.removeItem(key);else await client.auth.signOut({scope:'local'});location.hash='';location.reload()}
 const binding=guest?'demo':Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(location.origin+uid))),b=>b.toString(16).padStart(2,'0')).join('')
 const reply=data=>({json:async()=>structuredClone(data)})
 const request=async(path,o={})=>{
  if(path==='/api/session'){if(!guest&&(await client.auth.getSession()).data.session?.user.id!==uid)throw Error('Session changed');return reply({session:binding})}
  if(path==='/api/shared-platforms')return reply([])
  if(path==='/api/workspace'){
   if(o.method==='PUT'){
    const next=JSON.parse(o.body)
    if(next.rev!==record.rev)throw Error('Reload to see newer changes.')
    const row={owner:uid,state:next.state,rev:next.rev+1}
    if(guest){sessionStorage.setItem(key,JSON.stringify(row))}
    else{
     const db=client.from('workspaces')
     const {error}=await (next.rev?db.update(row).eq('owner',uid).eq('rev',next.rev):db.insert(row)).select('rev').single()
     if(error)throw Error('Save failed. Reload before editing again.')
    }
    record=row
   }
   return reply({...record,session:binding})
  }
  if(['/api/avatar','/api/resume'].includes(path)){
   const name=uid+'/'+path.split('/').pop()
   if(guest){
    if(o.method)throw Error('File changes are disabled in the guest demo.')
    throw Error('No file')
   }
   const bucket=client.storage.from('private-files')
   const {error,data}=await(o.method==='PUT'?bucket.upload(name,o.body,{upsert:true}):o.method==='DELETE'?bucket.remove([name]):bucket.download(name))
   if(error)throw error
   return {blob:async()=>data}
  }
  throw Error('Unsupported request')
 }
 window.launchOrbit({guest,extension:!guest&&config.extension,request,feed:async()=>{
  if(guest)return sample
  const {error,data}=await client.from('feed').select('payload').eq('id',1).maybeSingle()
  if(error)throw error
  if(data?.payload)return data.payload
  const res=await fetch('https://raw.githubusercontent.com/Eternity2401/RoleOrbit/main/results.json',{cache:'no-store',signal:AbortSignal.timeout(9000)})
  if(!res.ok)throw Error('Could not load public employer results')
  return await res.json()
 },health:d=>{
  el('#published').textContent=guest?'Sample listings':d.updated?'Last report · '+d.updated:'Awaiting first scan'
  let box=el('#health')
  if(!box){box=document.createElement('details');box.id='health';bar.after(box)}
  box.hidden=guest
  box.replaceChildren()
  const summary=document.createElement('summary')
  summary.textContent='Scan history · '+(d.scans?.at(-1)?.status||'No runs yet')
  box.append(summary)
  for(const scan of [...(d.scans||[])].reverse()){
   const p=document.createElement('p')
   p.textContent=scan.at+' · '+scan.status+' · '+Object.entries(scan.sources).map(([s,v])=>s+' '+v).join(' / ')
   box.append(p)
  }
 }})
}
const gate=el('#gate')
gate.innerHTML=`<div class="intro"><div class="word"><img src="mark.svg" alt="">roleorbit<b>.</b></div>
<div class="pitch"><small>CAREER WORKSPACE</small><h1>From first save<br>to <em>first offer.</em></h1><p>Keep openings, applications and interview dates together.</p></div>
<svg class="sky" viewBox="0 0 640 300" aria-hidden="true"><g fill="none" stroke="#89b4a4" stroke-width="1.4" transform="rotate(-23 338 256)"><ellipse cx="336" cy="256" rx="380" ry="105"/><ellipse cx="336" cy="256" rx="450" ry="164"/><ellipse cx="336" cy="256" rx="535" ry="222"/><circle cx="590" cy="178" r="14" fill="#dbf3bd"/><circle cx="156" cy="106" r="8" fill="#ffd795"/></g><circle cx="305" cy="285" r="102" fill="#bae4c7"/><path d="M115 300 Q345 296 502 197" fill="none" stroke="#659885" stroke-width="2"/></svg></div>
<div class="entry"><form id="access"><h2>Welcome back</h2><p>Sign in to your career workspace.</p>
<button type="button" id="google"><b style="color:#356ed1">G</b> Continue with Google</button>
<div class="or">or use email</div><label>Email<input required type="email" autocomplete="email" placeholder="you@example.com"></label>
<label>Password<input required type="password" minlength="8" autocomplete="current-password" placeholder="At least 8 characters"></label>
<button id="submit">Sign in</button><button type="button" id="switchMode">Create an account</button>
<div id="info" role="status"></div><div class="preview"><strong>Reviewing RoleOrbit?</strong><p>Try the tracker with sample applications.</p><button type="button" id="guest">Explore as guest</button></div></form></div>`
const info=el('#info'), form=el('#access')
let signup=false
function unavailable(){info.textContent='Guest preview · Google and email sign-in are not connected yet.'}
el('#guest').onclick=()=>{location.hash='demo';openDesk(null).catch(e=>info.textContent=e.message)}
el('#switchMode').onclick=()=>{
 signup=!signup
 el('#access h2').textContent=signup?'Create account':'Welcome back'
 el('#access p').textContent=signup?'Start a private career workspace.':'Sign in to your career workspace.'
 el('#submit').textContent=signup?'Create account':'Sign in'
 el('#switchMode').textContent=signup?'Already registered? Sign in':'Create an account'
 form.elements[2].autocomplete=signup?'new-password':'current-password'
}
form.onsubmit=async e=>{
 e.preventDefault()
 if(!client){info.textContent='Account service is still loading. Try again in a moment.';return}
 const [email,password]=[...form.querySelectorAll('input')].map(i=>i.value)
 try{
 const {error,data}=await client.auth[signup?'signUp':'signInWithPassword']({email,password})
 if(error)throw error
 if(data.session)await openDesk(data.user)
 else info.textContent='Check your email to confirm your address.'
 }catch(e){info.textContent=e.message}
}
el('#google').onclick=async()=>{
 if(!config.google){info.textContent='Google sign-in is awaiting provider configuration. Use email or guest access.';return}if(!client){info.textContent='Account service is still loading. Try again in a moment.';return}
 const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}})
 if(error)info.textContent=error.message
}
if(location.hash==='#demo')el('#guest').click()
else if(enabled){
 if(!config.google){el('#google').disabled=true;el('#google').textContent='Google sign-in · Coming soon'}
 const sdk=document.createElement('script');sdk.src='./supabase.js'
 sdk.onload=async()=>{
 client=window.supabase.createClient(config.url,config.publishableKey)
 client.auth.onAuthStateChange((event,session)=>{if(!gate.isConnected&&!el('#resetDemo')&&(event==='SIGNED_OUT'||(session&&window.orbitOwner&&session.user.id!==window.orbitOwner)))location.reload()});const {data}=await client.auth.getUser()
 if(data.user&&gate.isConnected)openDesk(data.user).catch(e=>info.textContent=e.message)
 }
 sdk.onerror=unavailable;document.head.append(sdk)
}else{
 unavailable()
 for(const x of form.querySelectorAll('input,button:not(#guest)'))x.disabled=true
}
