const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
export async function onRequest({request,env}){
try{
 if(!env.RANKING)return json({error:'Ranking unavailable'},503);
 const db=env.RANKING;
 if(request.method==='GET'){let {results}=await db.prepare('SELECT name, meters FROM scores ORDER BY meters DESC, created_at ASC, id ASC LIMIT 10').all();return json({scores:results});}
 if(request.method!=='POST')return json({error:'Method not allowed'},405);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Invalid origin'},403);
 if(!(request.headers.get('Content-Type')||'').startsWith('application/json'))return json({error:'Invalid content type'},415);
 let raw=await request.text();if(raw.length>1024)return json({error:'Request too large'},413);
 let b;try{b=JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
 let name=typeof b?.name==='string'?b.name.normalize('NFKC').trim():'',id=b?.id,meters=b?.meters;
 if(!name||[...name].length>24||/[\u0000-\u001f\u007f]/.test(name)||typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)||!Number.isSafeInteger(meters)||meters<0||meters>1000000000)return json({error:'Invalid score'},400);
 // D1 batch is atomic: reject scores outside the top 10, then retain only the top 10.
 const order='meters DESC, created_at ASC, id ASC';
 const result=await db.batch([
 db.prepare('INSERT OR IGNORE INTO scores (id,name,meters) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM scores)<10 OR ?> (SELECT meters FROM scores ORDER BY '+order+' LIMIT 1 OFFSET 9)').bind(id,name,meters,meters),
 db.prepare('DELETE FROM scores WHERE id NOT IN (SELECT id FROM scores ORDER BY '+order+' LIMIT 10)'),
 db.prepare('SELECT id,meters FROM scores ORDER BY '+order+' LIMIT 10')
 ]);
 const list=result[2].results||[],rank=list.findIndex(q=>q.id===id)+1;
 if(!rank)return json({qualified:false},409);
 return json({qualified:true,rank,meters:list[rank-1].meters});
}catch(e){return json({error:'Ranking unavailable'},503)}
}