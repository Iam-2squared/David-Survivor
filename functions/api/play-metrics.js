// Gameplay metrics retired. Reject requests from previously loaded clients without accessing storage.
export function onRequest(){
 return new Response(null,{status:410,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}
