const http=require('http'),fs=require('fs'),path=require('path');
const {WebSocketServer}=require('ws');
const W=800,H=480,GY1=180,GY2=300,PR=16,BR=9,SP=200;
const page=fs.readFileSync(path.join(__dirname,'index.html'));
const srv=http.createServer((q,r)=>{r.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});r.end(page)});
const wss=new WebSocketServer({server:srv});
const players=new Map();let nid=1,score=[0,0];
const ball={x:W/2,y:H/2,vx:0,vy:0};
const clamp=v=>Math.max(-1,Math.min(1,+v||0));
function reset(){ball.x=W/2;ball.y=H/2;ball.vx=ball.vy=0}
wss.on('connection',ws=>{
  const n=[...players.values()],t0=n.filter(p=>p.t===0).length,t=t0<=n.length-t0?0:1;
  const p={id:nid++,t,x:t?600:200,y:240,ix:0,iy:0};
  players.set(ws,p);ws.send(JSON.stringify({me:p.id}));
  ws.on('message',m=>{try{const d=JSON.parse(m);p.ix=clamp(d.ix);p.iy=clamp(d.iy)}catch(e){}});
  ws.on('close',()=>players.delete(ws));
});
let tk=0;const dt=1/60;
setInterval(()=>{
  const ps=[...players.values()];
  for(const p of ps){
    let l=Math.hypot(p.ix,p.iy);if(l>1){p.ix/=l;p.iy/=l}
    p.x=Math.max(PR,Math.min(W-PR,p.x+p.ix*SP*dt));p.y=Math.max(PR,Math.min(H-PR,p.y+p.iy*SP*dt));
    const dx=ball.x-p.x,dy=ball.y-p.y,d=Math.hypot(dx,dy);
    if(d<PR+BR&&d>0){ball.vx=dx/d*330;ball.vy=dy/d*330;ball.x=p.x+dx/d*(PR+BR+1);ball.y=p.y+dy/d*(PR+BR+1)}
  }
  ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;ball.vx*=0.985;ball.vy*=0.985;
  if(ball.y<BR){ball.y=BR;ball.vy=Math.abs(ball.vy)}
  if(ball.y>H-BR){ball.y=H-BR;ball.vy=-Math.abs(ball.vy)}
  const g=ball.y>GY1&&ball.y<GY2;
  if(ball.x<BR){if(g){score[1]++;reset()}else{ball.x=BR;ball.vx=Math.abs(ball.vx)}}
  if(ball.x>W-BR){if(g){score[0]++;reset()}else{ball.x=W-BR;ball.vx=-Math.abs(ball.vx)}}
  if(++tk%2===0){
    const msg=JSON.stringify({p:ps.map(p=>[p.id,p.t,Math.round(p.x),Math.round(p.y)]),b:[Math.round(ball.x),Math.round(ball.y)],s:score});
    for(const ws of players.keys())if(ws.readyState===1)ws.send(msg);
  }
},1000/60);
srv.listen(process.env.PORT||3000,()=>console.log('Chạy tại cổng',process.env.PORT||3000));
