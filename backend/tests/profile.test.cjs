const test=require("node:test");
const assert=require("node:assert/strict");
process.env.JWT_SECRET="a".repeat(64);
process.env.CLIENT_URL="http://localhost:5173";
const {default:User}=require("../dist/models/User");
test("profile changes require the signed-in user, origin and validated public fields",async t=>{
 const model=require("../dist/models/authToken").default;
 const owner="a".repeat(24);
 const updates=[];
 t.mock.method(model,"findOne",async()=>({userId:owner}));
 t.mock.method(User,"findById",async()=>({_id:owner,emailVerified:true}));
 t.mock.method(User,"updateOne",async(q,update)=>{
  updates.push({q,update});
  return {matchedCount:1};
 });
 const app=require("../dist/app").default;
 const server=app.listen(0,"127.0.0.1");
 t.after(()=>server.close());
 await require("node:events").once(server,"listening");
 const url="http://127.0.0.1:"+server.address().port+"/api/auth/profile";
 const call=(body,origin="http://localhost:5173",signed=true)=>fetch(url,{
  method:"POST",headers:{"Content-Type":"application/json",Origin:origin,...(signed?{Cookie:"resumeai_session="+"b".repeat(64)}:{})},body:JSON.stringify(body)
 });
 const input={name:"  Demo User ",targetRole:"Software developer"};
 assert.equal((await call(input,"http://localhost:5173",false)).status,401);
 assert.equal((await call(input,"http://other.test")).status,403);
 assert.equal((await call({...input,role:"admin"})).status,400);
 assert.equal((await call({...input,name:" "})).status,400);
 assert.equal((await call(input)).status,200);
 assert.deepEqual(updates,[{q:{_id:owner},update:{$set:{name:"Demo User",targetRole:"Software developer"}}}]);
});
