const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
const MAX_RANKS=50;
const distanceOrder='meters DESC, created_at ASC, id ASC';
const spinOrder='degrees DESC, created_at ASC, id ASC';
export async function onRequest({request,env}){
try{
 if(!env.RANKING)return json({error:'Ranking unavailable'},503);
 const db=env.RANKING;
 if(request.method==='GET'){
  const limit=new URL(request.url).searchParams.get('limit')==='50'?50:10;
  const [distance,spin]=await db.batch([
   db.prepare('SELECT name, meters FROM scores ORDER BY '+distanceOrder+' LIMIT ?').bind(limit),
   db.prepare('SELECT name, degrees FROM spin_scores ORDER BY '+spinOrder+' LIMIT ?').bind(limit)
  ]);
  return json({scores:distance.results||[],spins:spin.results||[]});
 }
 if(request.method!=='POST')return json({error:'Method not allowed'},405);
 if(request.headers.get('Origin')!==new URL(request.url).origin)return json({error:'Invalid origin'},403);
 if(!(request.headers.get('Content-Type')||'').startsWith('application/json'))return json({error:'Invalid content type'},415);
 let raw=await request.text();if(raw.length>1024)return json({error:'Request too large'},413);
 let b;try{b=JSON.parse(raw)}catch{return json({error:'Invalid JSON'},400)}
 let name=typeof b?.name==='string'?b.name.normalize('NFKC').trim():'',id=b?.id,meters=b?.meters,degrees=b?.degrees===undefined?0:b.degrees;
 if(!name||[...name].length>24||/[\u0000-\u001f\u007f]/.test(name)||typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)||!Number.isSafeInteger(meters)||meters<0||meters>1000000000||!Number.isSafeInteger(degrees)||degrees<0||degrees>1000000000||degrees%360!==0)return json({error:'Invalid score'},400);
 // Independent top-50 retention: either category may qualify. Existing scores table stays intact.
 const statements=[
  db.prepare('INSERT OR IGNORE INTO scores (id,name,meters) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM scores)<50 OR ?> (SELECT meters FROM scores ORDER BY '+distanceOrder+' LIMIT 1 OFFSET 49)').bind(id,name,meters,meters),
  db.prepare('DELETE FROM scores WHERE id NOT IN (SELECT id FROM scores ORDER BY '+distanceOrder+' LIMIT 50)'),
  db.prepare('SELECT id,meters FROM scores ORDER BY '+distanceOrder+' LIMIT 50')
 ];
 if(degrees>0)statements.push(
  db.prepare('INSERT OR IGNORE INTO spin_scores (id,name,degrees) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM spin_scores)<50 OR ?> (SELECT degrees FROM spin_scores ORDER BY '+spinOrder+' LIMIT 1 OFFSET 49)').bind(id,name,degrees,degrees),
  db.prepare('DELETE FROM spin_scores WHERE id NOT IN (SELECT id FROM spin_scores ORDER BY '+spinOrder+' LIMIT 50)'),
  db.prepare('SELECT id,degrees FROM spin_scores ORDER BY '+spinOrder+' LIMIT 50')
 );
 const result=await db.batch(statements),distance=result[2].results||[],spins=degrees>0?(result[5].results||[]):[],rank=distance.findIndex(q=>q.id===id)+1,spinRank=spins.findIndex(q=>q.id===id)+1;
 if(!rank&&!spinRank)return json({qualified:false},409);
 return json({qualified:true,rank:rank||null,spinRank:spinRank||null,meters:rank?distance[rank-1].meters:meters,degrees:spinRank?spins[spinRank-1].degrees:degrees});
}catch(e){return json({error:'Ranking unavailable'},503)}
}
