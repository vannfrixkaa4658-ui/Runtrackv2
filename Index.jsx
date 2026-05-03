import { useState, useEffect, useRef } from "react";

const DAYS = ["Sen","Sel","Rab","Kam","Jum","Sab","Min"];
const FULL_DAYS = ["Senin","Selasa","Rabu","Kamis","Jumat","Sabtu","Minggu"];
const MONTHS = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
const RUN_TYPES = ["Easy Run","Tempo Run","Long Run","Interval","Recovery Run","Trail Run"];

const S = {
  orange: "#FC4C02",
  navy: "#1A2B4A",
  navyMid: "#243554",
  blue: "#3D6FCC",
  blueLight: "#5584DC",
  white: "#FFFFFF",
  offWhite: "#F4F6FA",
  gray: "#8A9BB5",
  grayLight: "#EBEEf5",
  grayBorder: "#CDD4E2",
  text: "#1A2B4A",
  textMid: "#4A5A78",
  textLight: "#8A9BB5",
  success: "#29B87F",
  red: "#E8344E",
};

const typeConfig = {
  "Easy Run":     { color:"#29B87F", bg:"#E5F8F0", label:"EASY" },
  "Tempo Run":    { color:"#FC4C02", bg:"#FFEEE7", label:"TEMPO" },
  "Long Run":     { color:"#3D6FCC", bg:"#EAF0FB", label:"LONG" },
  "Interval":     { color:"#9B59B6", bg:"#F5EAF9", label:"INTV" },
  "Recovery Run": { color:"#F39C12", bg:"#FEF7E5", label:"REC" },
  "Trail Run":    { color:"#795548", bg:"#EDE8E6", label:"TRAIL" },
};

const FEELS = ["😫","😕","😐","🙂","💪"];
const FEEL_LABELS = ["Sangat Berat","Berat","Oke","Bagus","Luar Biasa"];

const defaultSchedule = [
  { id:1, day:0, time:"06:00", type:"Easy Run",     distance:5,  done:false },
  { id:2, day:2, time:"06:30", type:"Tempo Run",    distance:8,  done:false },
  { id:3, day:4, time:"05:45", type:"Long Run",     distance:12, done:false },
  { id:4, day:6, time:"07:00", type:"Recovery Run", distance:4,  done:false },
];

const quickMessages = [
  "Jadwal lari pemula 8 minggu",
  "Tips pace 5:00/km",
  "Latihan lari pagi",
  "Program 10K",
];

export default function RunTrack() {
  const [tab, setTab] = useState("jadwal");
  const [schedule, setSchedule] = useState(defaultSchedule);
  const [showAdd, setShowAdd] = useState(false);
  const [newSched, setNewSched] = useState({ day:0, time:"06:00", type:"Easy Run", distance:5 });
  const [messages, setMessages] = useState([
    { role:"assistant", text:"Halo! Saya Coach AI kamu 🏃‍♂️\nTanyakan apapun — jadwal, tips, program latihan, atau cara meningkatkan performa!" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [today] = useState(new Date());
  const chatRef = useRef(null);

  const emptyLog = {
    type:"Easy Run", date:new Date().toISOString().slice(0,10),
    distance:"", duration:"", pace:"", heartRate:"", elevation:"", calories:"", feel:3, notes:""
  };
  const [logs, setLogs] = useState([
    { type:"Easy Run",  date:"2025-04-28", distance:5.2,  duration:"30:10", pace:"5:48", heartRate:148, elevation:42,  calories:312, feel:4, notes:"Cuaca bagus pagi ini!" },
    { type:"Tempo Run", date:"2025-04-26", distance:8.1,  duration:"42:07", pace:"5:12", heartRate:168, elevation:88,  calories:521, feel:3, notes:"" },
    { type:"Long Run",  date:"2025-04-23", distance:12.3, duration:"1:14:15", pace:"6:02", heartRate:155, elevation:130, calories:780, feel:2, notes:"Lumayan berat, tapi selesai!" },
  ]);
  const [showLogForm, setShowLogForm] = useState(false);
  const [newLog, setNewLog] = useState(emptyLog);
  const [logStep, setLogStep] = useState(1);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages]);

  const todayIdx = today.getDay()===0 ? 6 : today.getDay()-1;
  const totalKm = logs.reduce((a,b)=>a+parseFloat(b.distance||0),0);
  const weekKm = logs.filter(l=>{
    const d=new Date(l.date), now=new Date(), wa=new Date(now);
    wa.setDate(now.getDate()-7); return d>=wa;
  }).reduce((a,b)=>a+parseFloat(b.distance||0),0);

  async function sendMessage(text) {
    const msg = text||input.trim();
    if (!msg) return;
    setInput("");
    setMessages(m=>[...m,{role:"user",text:msg}]);
    setLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514", max_tokens:1000,
          system:"Kamu adalah asisten pelatih lari profesional berbahasa Indonesia seperti di Strava. Berikan saran praktis, motivasi, dan program latihan spesifik. Jawab singkat, padat, dan actionable. Gunakan emoji relevan. Fokus: jadwal, teknik, nutrisi, pemulihan, performa.",
          messages:[...messages.map(m=>({role:m.role,content:m.text})),{role:"user",content:msg}]
        })
      });
      const data = await res.json();
      const reply = data.content?.map(c=>c.text||"").join("")||"Maaf, coba lagi ya!";
      setMessages(m=>[...m,{role:"assistant",text:reply}]);
    } catch { setMessages(m=>[...m,{role:"assistant",text:"Koneksi bermasalah. Coba lagi!"}]); }
    setLoading(false);
  }

  function toggleDone(id){ setSchedule(s=>s.map(x=>x.id===id?{...x,done:!x.done}:x)); }
  function addSchedule(){ setSchedule(s=>[...s,{...newSched,id:Date.now(),done:false}]); setShowAdd(false); setNewSched({day:0,time:"06:00",type:"Easy Run",distance:5}); }
  function deleteSchedule(id){ setSchedule(s=>s.filter(x=>x.id!==id)); }
  function openLogForm(){ setNewLog(emptyLog); setLogStep(1); setShowLogForm(true); }
  function addLog(){ if(!newLog.distance)return; setLogs(l=>[{...newLog,distance:parseFloat(newLog.distance)},...l]); setShowLogForm(false); }

  const fieldStyle = { width:"100%", padding:"11px 14px", borderRadius:10, border:`1.5px solid ${S.grayBorder}`, fontSize:14, background:S.white, color:S.text, boxSizing:"border-box", outline:"none", fontFamily:"inherit" };
  const labelStyle = { fontSize:10, color:S.textLight, fontWeight:800, letterSpacing:1, marginBottom:6, textTransform:"uppercase", display:"block" };

  return (
    <div style={{fontFamily:"'Barlow','Segoe UI',sans-serif",background:S.offWhite,minHeight:"100vh",maxWidth:480,margin:"0 auto"}}>
      <link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700;800;900&display=swap" rel="stylesheet"/>

      {/* HEADER */}
      <div style={{background:S.navy,padding:"18px 20px 0",color:S.white,position:"sticky",top:0,zIndex:50}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}>
          <div>
            <div style={{fontSize:10,color:"rgba(255,255,255,0.5)",letterSpacing:1.2,textTransform:"uppercase",marginBottom:3}}>
              {FULL_DAYS[todayIdx]}, {today.getDate()} {MONTHS[today.getMonth()]} {today.getFullYear()}
            </div>
            <div style={{fontSize:26,fontWeight:900,letterSpacing:-0.5,lineHeight:1}}>
              <span style={{color:S.orange}}>RUN</span><span style={{color:S.white}}>TRACK</span>
            </div>
          </div>
          <div style={{display:"flex",gap:8}}>
            {[{val:`${weekKm.toFixed(1)}`,label:"km/minggu",color:S.orange},{val:logs.length,label:"sesi",color:S.blueLight}].map(({val,label,color})=>(
              <div key={label} style={{background:"rgba(255,255,255,0.08)",borderRadius:10,padding:"8px 12px",textAlign:"center",minWidth:52}}>
                <div style={{fontSize:18,fontWeight:900,color}}>{val}</div>
                <div style={{fontSize:9,color:"rgba(255,255,255,0.45)",textTransform:"uppercase",letterSpacing:0.5}}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Week dots */}
        <div style={{display:"flex",gap:4,marginBottom:0}}>
          {DAYS.map((d,i)=>{
            const has=schedule.some(s=>s.day===i);
            const isT=i===todayIdx;
            const done=schedule.filter(s=>s.day===i&&s.done).length;
            const total=schedule.filter(s=>s.day===i).length;
            return(
              <div key={i} style={{flex:1,textAlign:"center"}}>
                <div style={{fontSize:9,color:isT?S.orange:"rgba(255,255,255,0.35)",fontWeight:isT?900:400,marginBottom:5,textTransform:"uppercase",letterSpacing:0.5}}>{d}</div>
                <div style={{height:32,borderRadius:"8px 8px 0 0",background:isT?S.orange:has?"rgba(255,255,255,0.1)":"rgba(255,255,255,0.04)",display:"flex",alignItems:"center",justifyContent:"center"}}>
                  {has&&<div style={{width:6,height:6,borderRadius:"50%",background:isT?S.white:done===total&&total>0?S.success:"rgba(255,255,255,0.5)"}}/>}
                </div>
              </div>
            );
          })}
        </div>

        {/* Tabs */}
        <div style={{display:"flex",borderTop:"1px solid rgba(255,255,255,0.08)"}}>
          {[["jadwal","JADWAL"],["log","AKTIVITAS"],["chat","COACH AI"]].map(([val,label])=>(
            <button key={val} onClick={()=>setTab(val)} style={{flex:1,padding:"11px 0",fontSize:10,fontWeight:900,background:"none",border:"none",cursor:"pointer",letterSpacing:1.2,color:tab===val?S.orange:"rgba(255,255,255,0.4)",borderBottom:tab===val?`2.5px solid ${S.orange}`:"2.5px solid transparent",transition:"all 0.15s",fontFamily:"inherit"}}>{label}</button>
          ))}
        </div>
      </div>

      {/* TAB JADWAL */}
      {tab==="jadwal"&&(
        <div style={{padding:16}}>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:18}}>
            {[
              {label:"Streak",val:"5",unit:"hari",color:S.orange},
              {label:"Target",val:"40",unit:"km/mgg",color:S.blue},
              {label:"Selesai",val:`${schedule.filter(s=>s.done).length}/${schedule.length}`,unit:"sesi",color:S.success},
            ].map(({label,val,unit,color})=>(
              <div key={label} style={{background:S.white,borderRadius:12,padding:"13px 10px",border:`1px solid ${S.grayBorder}`,textAlign:"center"}}>
                <div style={{fontSize:21,fontWeight:900,color,lineHeight:1}}>{val}</div>
                <div style={{fontSize:9,color:S.textLight,textTransform:"uppercase",letterSpacing:0.5,margin:"3px 0"}}>{unit}</div>
                <div style={{fontSize:10,color:S.textMid,fontWeight:600}}>{label}</div>
              </div>
            ))}
          </div>

          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{fontSize:12,fontWeight:900,color:S.navy,textTransform:"uppercase",letterSpacing:1}}>Minggu Ini</div>
            <button onClick={()=>setShowAdd(true)} style={{background:S.orange,color:S.white,border:"none",borderRadius:8,padding:"7px 16px",fontSize:11,fontWeight:900,cursor:"pointer",letterSpacing:0.8,textTransform:"uppercase",fontFamily:"inherit"}}>+ Tambah</button>
          </div>

          {schedule.length===0&&<div style={{textAlign:"center",padding:"50px 0",color:S.textLight}}><div style={{fontSize:48,marginBottom:10}}>👟</div><div style={{fontWeight:700}}>Belum ada jadwal</div></div>}

          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {[...schedule].sort((a,b)=>a.day-b.day||a.time.localeCompare(b.time)).map(s=>{
              const cfg=typeConfig[s.type]||typeConfig["Easy Run"];
              const isT=s.day===todayIdx;
              return(
                <div key={s.id} style={{background:S.white,borderRadius:14,overflow:"hidden",border:`1px solid ${isT?S.orange:S.grayBorder}`,display:"flex",opacity:s.done?0.55:1,transition:"all 0.2s"}}>
                  <div style={{width:4,background:s.done?S.success:cfg.color,flexShrink:0}}/>
                  <div style={{flex:1,padding:"12px 14px",display:"flex",alignItems:"center",gap:12}}>
                    <button onClick={()=>toggleDone(s.id)} style={{width:28,height:28,borderRadius:"50%",flexShrink:0,cursor:"pointer",border:`2px solid ${s.done?S.success:S.grayBorder}`,background:s.done?S.success:"transparent",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,color:S.white,fontWeight:900}}>{s.done?"✓":""}</button>
                    <div style={{flex:1}}>
                      <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:5}}>
                        <span style={{fontSize:13,fontWeight:800,color:S.navy,textDecoration:s.done?"line-through":"none"}}>{FULL_DAYS[s.day]}</span>
                        {isT&&<span style={{fontSize:9,background:S.orange,color:S.white,borderRadius:5,padding:"2px 7px",fontWeight:900,textTransform:"uppercase",letterSpacing:0.5}}>Hari ini</span>}
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:7,flexWrap:"wrap"}}>
                        <span style={{fontSize:9,background:cfg.bg,color:cfg.color,borderRadius:5,padding:"2px 8px",fontWeight:900,letterSpacing:0.5}}>{cfg.label}</span>
                        <span style={{fontSize:11,color:S.textMid}}>⏰ {s.time}</span>
                        <span style={{fontSize:11,color:S.textMid}}>📍 {s.distance} km</span>
                      </div>
                    </div>
                    <button onClick={()=>deleteSchedule(s.id)} style={{background:"none",border:"none",color:S.textLight,cursor:"pointer",fontSize:20,padding:"0 4px",lineHeight:1}}>×</button>
                  </div>
                </div>
              );
            })}
          </div>

          {showAdd&&(
            <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.65)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:200}}>
              <div style={{background:S.white,borderRadius:"22px 22px 0 0",width:"100%",maxWidth:480}}>
                <div style={{background:S.navy,borderRadius:"22px 22px 0 0",padding:"18px 20px 16px",color:S.white,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <div style={{fontSize:15,fontWeight:900,textTransform:"uppercase",letterSpacing:0.5}}><span style={{color:S.orange}}>Tambah</span> Jadwal</div>
                  <button onClick={()=>setShowAdd(false)} style={{background:"rgba(255,255,255,0.15)",border:"none",color:S.white,width:30,height:30,borderRadius:"50%",cursor:"pointer",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
                </div>
                <div style={{padding:"20px 20px 0"}}>
                  {[
                    {label:"HARI",el:<select value={newSched.day} onChange={e=>setNewSched(n=>({...n,day:+e.target.value}))} style={fieldStyle}>{FULL_DAYS.map((d,i)=><option key={i} value={i}>{d}</option>)}</select>},
                    {label:"WAKTU",el:<input type="time" value={newSched.time} onChange={e=>setNewSched(n=>({...n,time:e.target.value}))} style={fieldStyle}/>},
                    {label:"TIPE LARI",el:<select value={newSched.type} onChange={e=>setNewSched(n=>({...n,type:e.target.value}))} style={fieldStyle}>{RUN_TYPES.map(t=><option key={t}>{t}</option>)}</select>},
                    {label:"JARAK (KM)",el:<input type="number" value={newSched.distance} onChange={e=>setNewSched(n=>({...n,distance:+e.target.value}))} min={1} max={100} style={fieldStyle}/>},
                  ].map(({label,el})=>(
                    <div key={label} style={{marginBottom:12}}><label style={labelStyle}>{label}</label>{el}</div>
                  ))}
                </div>
                <div style={{display:"flex",gap:10,padding:"16px 20px 28px"}}>
                  <button onClick={()=>setShowAdd(false)} style={{flex:1,padding:13,borderRadius:10,border:`1.5px solid ${S.grayBorder}`,background:"none",cursor:"pointer",fontSize:13,fontWeight:700,color:S.textMid,fontFamily:"inherit"}}>Batal</button>
                  <button onClick={addSchedule} style={{flex:2,padding:13,borderRadius:10,background:S.orange,color:S.white,border:"none",cursor:"pointer",fontSize:13,fontWeight:900,fontFamily:"inherit",textTransform:"uppercase",letterSpacing:0.5}}>Simpan Jadwal</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB LOG */}
      {tab==="log"&&(
        <div style={{padding:16}}>
          <div style={{background:S.navy,borderRadius:14,padding:"16px 20px",marginBottom:16,display:"flex",justifyContent:"space-around"}}>
            {[
              {val:`${totalKm.toFixed(0)}`,label:"Total KM",color:S.orange},
              {val:logs.length,label:"Aktivitas",color:S.blueLight},
              {val:logs.reduce((a,b)=>a+parseInt(b.calories||0),0).toLocaleString(),label:"Kalori",color:S.success},
            ].map(({val,label,color})=>(
              <div key={label} style={{textAlign:"center"}}>
                <div style={{fontSize:24,fontWeight:900,color,lineHeight:1}}>{val}</div>
                <div style={{fontSize:9,color:"rgba(255,255,255,0.45)",textTransform:"uppercase",letterSpacing:0.6,marginTop:4}}>{label}</div>
              </div>
            ))}
          </div>

          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
            <div style={{fontSize:12,fontWeight:900,color:S.navy,textTransform:"uppercase",letterSpacing:1}}>Riwayat Aktivitas</div>
            <button onClick={openLogForm} style={{background:S.orange,color:S.white,border:"none",borderRadius:8,padding:"7px 16px",fontSize:11,fontWeight:900,cursor:"pointer",letterSpacing:0.8,textTransform:"uppercase",fontFamily:"inherit"}}>+ Catat</button>
          </div>

          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {logs.map((l,i)=>{
              const cfg=typeConfig[l.type]||typeConfig["Easy Run"];
              return(
                <div key={i} style={{background:S.white,borderRadius:14,overflow:"hidden",border:`1px solid ${S.grayBorder}`}}>
                  <div style={{height:3,background:cfg.color}}/>
                  <div style={{padding:"13px 16px"}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                      <div>
                        <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:4}}>
                          <span style={{fontSize:9,background:cfg.bg,color:cfg.color,borderRadius:5,padding:"2px 8px",fontWeight:900,letterSpacing:0.5}}>{cfg.label}</span>
                          <span style={{fontSize:11,color:S.textLight}}>{l.date}</span>
                        </div>
                        <div style={{fontSize:11,color:S.textMid,fontWeight:500}}>{l.notes||l.type}</div>
                      </div>
                      <div style={{textAlign:"right"}}>
                        <div style={{fontSize:28,fontWeight:900,color:S.navy,lineHeight:1}}>{parseFloat(l.distance).toFixed(1)}</div>
                        <div style={{fontSize:9,color:S.textLight,textTransform:"uppercase",letterSpacing:0.5}}>km</div>
                      </div>
                    </div>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",borderTop:`1px solid ${S.grayLight}`,paddingTop:10}}>
                      {[["⚡","PACE",l.pace||"—"],["⏱","DURASI",l.duration||"—"],["❤️","BPM",l.heartRate||"—"],["🔥","KKAL",l.calories||"—"]].map(([icon,lbl,val])=>(
                        <div key={lbl} style={{textAlign:"center",padding:"4px 0"}}>
                          <div style={{fontSize:13,marginBottom:2}}>{icon}</div>
                          <div style={{fontSize:12,fontWeight:800,color:S.navy}}>{val}</div>
                          <div style={{fontSize:9,color:S.textLight,textTransform:"uppercase",letterSpacing:0.4}}>{lbl}</div>
                        </div>
                      ))}
                    </div>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:8,paddingTop:8,borderTop:`1px solid ${S.grayLight}`}}>
                      <div style={{display:"flex",alignItems:"center",gap:5}}>
                        <span style={{fontSize:16}}>{FEELS[(l.feel||3)-1]}</span>
                        <span style={{fontSize:11,color:S.textLight}}>{FEEL_LABELS[(l.feel||3)-1]}</span>
                      </div>
                      {l.elevation&&<span style={{fontSize:11,color:S.textMid,fontWeight:600}}>↑ {l.elevation}m</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* CATAT FORM */}
          {showLogForm&&(
            <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.7)",display:"flex",alignItems:"flex-end",justifyContent:"center",zIndex:200}}>
              <div style={{background:S.white,borderRadius:"22px 22px 0 0",width:"100%",maxWidth:480,maxHeight:"92vh",display:"flex",flexDirection:"column",overflow:"hidden"}}>

                {/* Modal top */}
                <div style={{background:S.navy,padding:"18px 20px 14px",color:S.white,flexShrink:0}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
                    <div style={{fontSize:16,fontWeight:900,textTransform:"uppercase",letterSpacing:0.5}}><span style={{color:S.orange}}>Catat</span> Aktivitas</div>
                    <button onClick={()=>setShowLogForm(false)} style={{background:"rgba(255,255,255,0.15)",border:"none",color:S.white,width:30,height:30,borderRadius:"50%",cursor:"pointer",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
                  </div>
                  {/* Steps */}
                  <div style={{display:"flex",alignItems:"center",gap:4}}>
                    {["Info Dasar","Detail","Perasaan"].map((s,i)=>(
                      <div key={i} style={{display:"flex",alignItems:"center",gap:4,flex:1}}>
                        <div style={{width:22,height:22,borderRadius:"50%",background:logStep>i?S.orange:logStep===i+1?"rgba(252,76,2,0.4)":"rgba(255,255,255,0.1)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,fontWeight:900,color:S.white,flexShrink:0,transition:"background 0.2s"}}>{logStep>i+1?"✓":i+1}</div>
                        <span style={{fontSize:9,color:logStep===i+1?S.white:"rgba(255,255,255,0.35)",fontWeight:logStep===i+1?800:400,textTransform:"uppercase",letterSpacing:0.5}}>{s}</span>
                        {i<2&&<div style={{flex:1,height:1,background:"rgba(255,255,255,0.12)"}}/>}
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{overflowY:"auto",padding:"20px",flex:1}}>

                  {/* STEP 1 */}
                  {logStep===1&&(
                    <div>
                      <label style={labelStyle}>Tipe Lari</label>
                      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8,marginBottom:16}}>
                        {RUN_TYPES.map(t=>{
                          const cfg=typeConfig[t];
                          const sel=newLog.type===t;
                          return(
                            <button key={t} onClick={()=>setNewLog(n=>({...n,type:t}))} style={{padding:"10px 6px",borderRadius:10,border:`2px solid ${sel?cfg.color:S.grayBorder}`,background:sel?cfg.bg:S.white,cursor:"pointer",textAlign:"center",transition:"all 0.15s",fontFamily:"inherit"}}>
                              <div style={{fontSize:9,fontWeight:900,color:sel?cfg.color:S.textLight,letterSpacing:0.5,textTransform:"uppercase"}}>{cfg.label}</div>
                              <div style={{fontSize:10,color:S.textMid,marginTop:2,fontWeight:sel?700:400}}>{t.replace(" Run","")}</div>
                            </button>
                          );
                        })}
                      </div>

                      <div style={{marginBottom:14}}>
                        <label style={labelStyle}>Tanggal</label>
                        <input type="date" value={newLog.date} onChange={e=>setNewLog(n=>({...n,date:e.target.value}))} style={fieldStyle}/>
                      </div>

                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:14}}>
                        <div>
                          <label style={labelStyle}>Jarak (km) *</label>
                          <input type="number" value={newLog.distance} onChange={e=>setNewLog(n=>({...n,distance:e.target.value,calories:Math.round(parseFloat(e.target.value||0)*65)||""}))} placeholder="5.0" min="0" step="0.1" style={fieldStyle}/>
                        </div>
                        <div>
                          <label style={labelStyle}>Durasi</label>
                          <input type="text" value={newLog.duration} onChange={e=>setNewLog(n=>({...n,duration:e.target.value}))} placeholder="45:30" style={fieldStyle}/>
                        </div>
                      </div>

                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                        <div>
                          <label style={labelStyle}>Pace (min/km)</label>
                          <input type="text" value={newLog.pace} onChange={e=>setNewLog(n=>({...n,pace:e.target.value}))} placeholder="5:42" style={fieldStyle}/>
                        </div>
                        <div>
                          <label style={labelStyle}>Heart Rate (bpm)</label>
                          <input type="number" value={newLog.heartRate} onChange={e=>setNewLog(n=>({...n,heartRate:e.target.value}))} placeholder="155" style={fieldStyle}/>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 2 */}
                  {logStep===2&&(
                    <div>
                      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:14}}>
                        <div>
                          <label style={labelStyle}>Elevasi (m)</label>
                          <input type="number" value={newLog.elevation} onChange={e=>setNewLog(n=>({...n,elevation:e.target.value}))} placeholder="120" style={fieldStyle}/>
                        </div>
                        <div>
                          <label style={labelStyle}>Kalori (kkal)</label>
                          <input type="number" value={newLog.calories} onChange={e=>setNewLog(n=>({...n,calories:e.target.value}))} placeholder="Otomatis" style={fieldStyle}/>
                        </div>
                      </div>
                      {newLog.distance&&(
                        <div style={{marginBottom:14,padding:"10px 14px",background:"#EAF0FB",borderRadius:10,fontSize:12,color:S.blue,fontWeight:500}}>
                          💡 Estimasi kalori otomatis: <strong>{Math.round(parseFloat(newLog.distance)*65)} kkal</strong> dari {newLog.distance} km
                        </div>
                      )}
                      <div>
                        <label style={labelStyle}>Catatan</label>
                        <textarea value={newLog.notes} onChange={e=>setNewLog(n=>({...n,notes:e.target.value}))} placeholder="Gimana larinya? Rute, cuaca, target..." rows={4} style={{...fieldStyle,resize:"none",lineHeight:1.5}}/>
                      </div>
                    </div>
                  )}

                  {/* STEP 3 */}
                  {logStep===3&&(
                    <div>
                      <div style={{textAlign:"center",marginBottom:22,paddingTop:4}}>
                        <div style={{fontSize:14,fontWeight:800,color:S.navy,marginBottom:4}}>Gimana perasaanmu hari ini?</div>
                        <div style={{fontSize:12,color:S.textLight}}>Ini membantu analisis performa kamu</div>
                      </div>
                      <div style={{display:"flex",justifyContent:"center",gap:10,marginBottom:8}}>
                        {FEELS.map((f,i)=>(
                          <button key={i} onClick={()=>setNewLog(n=>({...n,feel:i+1}))} style={{width:52,height:52,borderRadius:"50%",border:`2.5px solid ${newLog.feel===i+1?S.orange:S.grayBorder}`,background:newLog.feel===i+1?"#FFF0EB":S.white,cursor:"pointer",fontSize:24,transition:"all 0.15s",transform:newLog.feel===i+1?"scale(1.2)":"scale(1)"}}>
                            {f}
                          </button>
                        ))}
                      </div>
                      <div style={{textAlign:"center",fontSize:13,fontWeight:700,color:S.orange,marginBottom:22,minHeight:20}}>
                        {newLog.feel?FEEL_LABELS[newLog.feel-1]:""}
                      </div>

                      {/* Summary */}
                      <div style={{background:S.offWhite,borderRadius:12,padding:"14px 16px",border:`1px solid ${S.grayBorder}`}}>
                        <div style={{fontSize:10,fontWeight:900,color:S.textLight,letterSpacing:1,textTransform:"uppercase",marginBottom:10}}>Ringkasan</div>
                        {[
                          ["Tanggal",newLog.date],["Tipe",newLog.type],
                          ["Jarak",newLog.distance?`${newLog.distance} km`:"—"],["Durasi",newLog.duration||"—"],
                          ["Pace",newLog.pace||"—"],["Heart Rate",newLog.heartRate?`${newLog.heartRate} bpm`:"—"],
                          ["Elevasi",newLog.elevation?`${newLog.elevation} m`:"—"],["Kalori",newLog.calories?`${newLog.calories} kkal`:"—"],
                        ].map(([k,v])=>(
                          <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderBottom:`1px solid ${S.grayLight}`}}>
                            <span style={{fontSize:11,color:S.textLight,textTransform:"uppercase",letterSpacing:0.5}}>{k}</span>
                            <span style={{fontSize:12,fontWeight:800,color:S.navy}}>{v}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Footer */}
                <div style={{padding:"12px 20px 28px",background:S.white,borderTop:`1px solid ${S.grayLight}`,display:"flex",gap:10,flexShrink:0}}>
                  {logStep>1
                    ?<button onClick={()=>setLogStep(s=>s-1)} style={{flex:1,padding:13,borderRadius:10,border:`1.5px solid ${S.grayBorder}`,background:"none",cursor:"pointer",fontSize:13,fontWeight:700,color:S.textMid,fontFamily:"inherit"}}>← Kembali</button>
                    :<button onClick={()=>setShowLogForm(false)} style={{flex:1,padding:13,borderRadius:10,border:`1.5px solid ${S.grayBorder}`,background:"none",cursor:"pointer",fontSize:13,fontWeight:700,color:S.textMid,fontFamily:"inherit"}}>Batal</button>
                  }
                  {logStep<3
                    ?<button onClick={()=>{if(logStep===1&&!newLog.distance){alert("Isi jarak dulu ya!");return;}setLogStep(s=>s+1);}} style={{flex:2,padding:13,borderRadius:10,background:S.orange,color:S.white,border:"none",cursor:"pointer",fontSize:13,fontWeight:900,fontFamily:"inherit",textTransform:"uppercase",letterSpacing:0.5}}>Lanjut →</button>
                    :<button onClick={addLog} style={{flex:2,padding:13,borderRadius:10,background:S.orange,color:S.white,border:"none",cursor:"pointer",fontSize:13,fontWeight:900,fontFamily:"inherit",textTransform:"uppercase",letterSpacing:0.5}}>✓ Simpan Aktivitas</button>
                  }
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB CHAT */}
      {tab==="chat"&&(
        <div style={{display:"flex",flexDirection:"column",height:"calc(100vh - 148px)"}}>
          <div style={{padding:"10px 16px 0",display:"flex",gap:7,overflowX:"auto"}}>
            {quickMessages.map(q=>(
              <button key={q} onClick={()=>sendMessage(q)} style={{background:S.white,border:`1px solid ${S.grayBorder}`,borderRadius:20,padding:"6px 13px",fontSize:11,color:S.textMid,cursor:"pointer",whiteSpace:"nowrap",flexShrink:0,fontWeight:700,fontFamily:"inherit"}}>{q}</button>
            ))}
          </div>

          <div ref={chatRef} style={{flex:1,overflowY:"auto",padding:16,display:"flex",flexDirection:"column",gap:12}}>
            {messages.map((m,i)=>(
              <div key={i} style={{display:"flex",justifyContent:m.role==="user"?"flex-end":"flex-start",alignItems:"flex-end",gap:8}}>
                {m.role==="assistant"&&<div style={{width:30,height:30,borderRadius:"50%",background:S.navy,color:S.white,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,flexShrink:0}}>🏃</div>}
                <div style={{maxWidth:"78%",padding:"11px 15px",borderRadius:m.role==="user"?"18px 18px 4px 18px":"18px 18px 18px 4px",background:m.role==="user"?S.orange:S.white,color:m.role==="user"?S.white:S.text,fontSize:14,lineHeight:1.55,border:m.role==="assistant"?`1px solid ${S.grayBorder}`:"none",whiteSpace:"pre-wrap",fontFamily:"inherit"}}>{m.text}</div>
              </div>
            ))}
            {loading&&(
              <div style={{display:"flex",alignItems:"flex-end",gap:8}}>
                <div style={{width:30,height:30,borderRadius:"50%",background:S.navy,color:S.white,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>🏃</div>
                <div style={{background:S.white,borderRadius:"18px 18px 18px 4px",padding:"12px 16px",border:`1px solid ${S.grayBorder}`}}>
                  <div style={{display:"flex",gap:5}}>
                    {[0,0.18,0.36].map(d=><div key={d} style={{width:7,height:7,borderRadius:"50%",background:S.orange,animation:`bounce 1s infinite ${d}s`}}/>)}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div style={{padding:"10px 16px 20px",background:S.white,borderTop:`1px solid ${S.grayBorder}`,display:"flex",gap:10}}>
            <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&!e.shiftKey&&sendMessage()} placeholder="Tanya Coach AI kamu..." style={{flex:1,padding:"11px 16px",borderRadius:24,border:`1.5px solid ${S.grayBorder}`,fontSize:14,outline:"none",fontFamily:"inherit",color:S.text}}/>
            <button onClick={()=>sendMessage()} disabled={loading||!input.trim()} style={{width:44,height:44,borderRadius:"50%",background:input.trim()?S.orange:S.grayLight,border:"none",cursor:input.trim()?"pointer":"default",color:S.white,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,fontWeight:900,transition:"background 0.2s"}}>↑</button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
        ::-webkit-scrollbar{display:none}
        *{-ms-overflow-style:none;scrollbar-width:none}
        input,select,textarea{font-family:'Barlow','Segoe UI',sans-serif}
        input[type=date]::-webkit-calendar-picker-indicator{opacity:0.5;cursor:pointer}
      `}</style>
    </div>
  );
}
