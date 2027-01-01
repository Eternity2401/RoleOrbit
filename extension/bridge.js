let session='';
function send(message){chrome.runtime.sendMessage(message).then(data=>{if(data)window.postMessage({type:'roleorbit-careers-result',session:message.session,data},location.origin)}).catch(()=>{})}
window.addEventListener('message',event=>{
 if(event.source!==window||event.origin!==location.origin||event.data?.type!=='roleorbit-careers-request')return;
 const {action,name,session:s}=event.data;if(!/^[a-f0-9]{64}$/.test(s)||!['state','bind','reset','connect','refresh','disconnect'].includes(action))return;
 session=s;send({action,name,session})
})
chrome.runtime.onMessage.addListener(message=>{if(message.action==='changed'&&session)send({action:'state',session})})
