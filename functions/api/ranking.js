const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
export async function onRequest({request,env}){
try{
 if(!env.RANKING)return json({error:'Ranking unavailable'},503);
 const db=env.RANKING;
 if(request.method==='GET'){let {results}=await db.prepare('SELECT name, meters FROM scores ORDER BY meters DESC, created_at ASC, id ASC LIMIT 50').all();return json({scores:results});}
 if(request.method!=='POST')return json({error:'Method not allowed'},405);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Invalid origin'},403);
 if(!(request.headers.get('Content-Type')||'').startsWith('application/json'))return json({error:'Invalid content type'},415);
 let raw=await request.text();if(raw.length>1024)return json({error:'Request too large'},413);
 let b;try{b=JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
 let name=typeof b?.name==='string'?b.name.normalize('NFKC').trim():'',id=b?.id,meters=b?.meters;
 if(!name||[...name].length>24||/[\u0000-\u001f\u007f]/.test(name)||typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)||!Number.isSafeInteger(meters)||meters<0||meters>1000000000)return json({error:'Invalid score'},400);
 await db.prepare('INSERT OR IGNORE INTO scores (id,name,meters) VALUES (?,?,?)').bind(id,name,meters).run();
 let entry=await db.prepare('SELECT meters,created_at FROM scores WHERE id=?').bind(id).first();
 let rank=await db.prepare('SELECT COUNT(*)+1 AS rank FROM scores WHERE meters > ? OR (meters = ? AND (created_at < ? OR (created_at = ? AND id < ?)))').bind(entry.meters,entry.meters,entry.created_at,entry.created_at,id).first();
 return json({rank:rank.rank,meters:entry.meters});
}catch(e){return json({error:'Ranking unavailable'},503)}
}