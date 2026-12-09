// Private gameplay telemetry writer; there is intentionally no public read endpoint.
const headers={'Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
const response=(status)=>new Response(status===204?null:JSON.stringify({error:'invalid or unavailable'}),{status,headers});
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
export async function onRequest({request,env}){
 if(request.method!=='POST')return response(405);
 const url=new URL(request.url);
 if(url.hostname!=='david-survivor.pages.dev'||request.headers.get('Origin')!==url.origin)return response(403);
 if(request.headers.get('Sec-GPC')==='1'||request.headers.get('DNT')==='1')return response(204);
 if(!(request.headers.get('Content-Type')||'').startsWith('application/json'))return response(415);
 if(Number(request.headers.get('Content-Length')||0)>512)return response(413);
 try{
  const raw=await request.text();if(raw.length>512)return response(413);
  let b;try{b=JSON.parse(raw)}catch(e){return response(400)}
  if(!b||typeof b.run!=='string'||typeof b.browser!=='string'||!uuid.test(b.run)||!uuid.test(b.browser)||!Number.isSafeInteger(b.ms)||b.ms<0||b.ms>86400000)return response(400);
  if(!env.RANKING)return response(503);
  const c=request.cf?.country;const country=typeof c==='string'&&/^[A-Z]{2}$/.test(c)?c:'XX';
  await env.RANKING.prepare(`INSERT INTO gameplay_runs(run_id,browser_id,country,started_at,last_seen_at,active_ms)
    VALUES(?,?,?,unixepoch(),unixepoch(),min(?,60000))
    ON CONFLICT(run_id) DO UPDATE SET
      last_seen_at=unixepoch(),
      active_ms=max(gameplay_runs.active_ms,min(?,max(0,unixepoch()-gameplay_runs.started_at)*1000+60000))
    WHERE gameplay_runs.browser_id=excluded.browser_id`).bind(b.run,b.browser,country,b.ms,b.ms).run();
  return response(204);
 }catch(e){return response(503)}
}
