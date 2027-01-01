function readApplications(root,name){
  const rows=new Map()
  const cards=root.querySelectorAll('article,li,tr,[data-testid*="application" i],[class*="application-card" i],[class*="jobTuple"],[class*="appliedJob"],[class*="job-card"],[class*="jobCard"],[class*="job-tuple"],[class*="applyTuple"],[class*="applicationCard"],[class*="jobContainer"],[data-testid*="job-card"],[class*="job-card"],[class*="applied-job"],.entity-result,.artdeco-entity-lockup,[role="listitem"]')
  for(const card of cards){
    const text=card.innerText?.trim()||''
    if(!text||text.length>1500||/recommended jobs|similar jobs|apply now|easy apply|save job/i.test(text))continue
    const title=card.querySelector('[data-testid*="job-title" i],.job-card-list__title,.job-card-container__link,.title,[class*="jobTitle"],[class*="job-title"],a[href*="/jobs/view/"],a[href*="job-listings"],h2,h3,h4')
    const company=card.querySelector('[data-testid*="company" i],[class*="company" i],.comp-name,.compName,.comp-name-wrapper,.comp,.subtitle,[class*="employer" i],.job-card-container__primary-description,.entity-result__primary-subtitle,.artdeco-entity-lockup__subtitle')
    const role=title?.innerText?.split('\n')[0].trim()
    const employer=company?.innerText?.split('\n')[0].trim()
    if(card.querySelectorAll('a[href*="/jobs/view/"],a[href*="job-listings"]').length>3)continue
    if(!role||!employer||role===employer||role.length>180||employer.length>120)continue
    const status=[
      [/withdrawn/i,'Withdrawn'],[/rejected|not selected|not moving forward|not proceeding|unsuccessful/i,'Rejected'],
      [/offer received|offer extended/i,'Offer'],[/interview scheduled/i,'Interview Scheduled'],
      [/shortlisted/i,'Shortlisted'],[/assessment invited|assessment scheduled/i,'Assessment'],
      [/under review|in review|application viewed|resume viewed/i,'Under Review'],
      [/applied|application submitted|application received/i,'Applied']
    ].find(([pattern])=>pattern.test(text))
    if(!status)continue
    const anchor=card.querySelector('a[href*="/jobs/view/"],a[href*="job-listings"],a[href*="/applications/"],a[href*="viewjob"]')
    let url=''
    if(anchor?.href){
      const parsed=new URL(anchor.href)
      if(parsed.protocol==='https:'&&parsed.hostname===location.hostname){
        const job=parsed.searchParams.get('jk')
        url=parsed.origin+parsed.pathname+(job?'?jk='+encodeURIComponent(job):'')
      }
    }
    const date=text.match(/applied(?: on)?\s+(\d{4}-\d{2}-\d{2})/i)?.[1]||''
    rows.set(url||role+'|'+employer,{company:employer,role,stage:status[1],url,applied:date,platform:name})
  }
  return [...rows.values()]
}
async function start(){
  const enabled=await chrome.runtime.sendMessage({action:'enabled'})
  if(!enabled)return
  const {name,binding}=enabled
  let previous=''
  function scan(){
    if(!/applied|myapply|applications|my-jobs|myjobs|applyhistory/i.test(location.pathname+location.search)&&
       !/^(my applications|applied jobs|jobs applied|your applications|applications)$/im.test(document.querySelector('h1')?.innerText||''))return
    if(document.querySelector('input[type=password]'))return
    const rows=readApplications(document.querySelector('main')||document,name)
    const fingerprint=JSON.stringify(rows)
    if(!rows.length||previous===fingerprint)return
    previous=fingerprint
    chrome.runtime.sendMessage({action:'records',rows,binding})
  }
  let timer
  const observer=new MutationObserver(()=>{
    clearTimeout(timer)
    timer=setTimeout(scan,1200)
  })
  observer.observe(document.body,{childList:true,subtree:true})
  timer=setTimeout(scan,1800)
}
start()
