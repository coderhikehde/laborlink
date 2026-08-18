import { useNavigate } from "react-router-dom";

export default function Landing() {
  const navigate = useNavigate();
  const portals = [
    { title: "CSC Agent Portal", subtitle: "Register construction workers", icon: "🏛️", path: "/csc" },
    { title: "Worker App", subtitle: "Attendance, wages & benefits", icon: "👷", path: "/app" },
    { title: "Supervisor Dashboard", subtitle: "Live site management", icon: "📊", path: "/supervisor" },
    { title: "Contractor Portal", subtitle: "Hire, pay & manage workers", icon: "🏗️", path: "/contractor" },
    { title: "Government Dashboard", subtitle: "Analytics & compliance", icon: "🇮🇳", path: "/govt" },
  ];
  return (
    <div style={{minHeight:"100vh",background:"#F5F7FA"}}>
      <div style={{height:"4px",background:"linear-gradient(to right,#FF9933 33%,#FFFFFF 33%,#FFFFFF 66%,#1B7A3E 66%)"}}></div>
      <div style={{background:"#003580",color:"white",padding:"32px 16px 48px",textAlign:"center"}}>
        <div style={{width:"80px",height:"80px",background:"white",borderRadius:"50%",margin:"0 auto 16px",display:"flex",alignItems:"center",justifyContent:"center"}}>
          <span style={{color:"#003580",fontWeight:900,fontSize:"24px"}}>LL</span>
        </div>
        <h1 style={{fontSize:"32px",fontWeight:900,marginBottom:"4px"}}>LaborLink</h1>
        <p style={{color:"#FF9933",fontWeight:600,fontSize:"14px",marginBottom:"8px"}}>श्रमिक डिजिटल सुरक्षा मंच</p>
        <p style={{color:"#93C5FD",fontSize:"14px",maxWidth:"400px",margin:"0 auto"}}>Construction workers ka digital identity, wage protection, aur government benefits — ek platform par.</p>
        <div style={{display:"flex",justifyContent:"center",gap:"24px",marginTop:"24px",paddingTop:"24px",borderTop:"1px solid #1e40af"}}>
          <div><p style={{fontSize:"20px",fontWeight:900,color:"#FF9933"}}>6.5Cr</p><p style={{color:"#93C5FD",fontSize:"12px"}}>Workers</p></div>
          <div><p style={{fontSize:"20px",fontWeight:900,color:"#FF9933"}}>85%</p><p style={{color:"#93C5FD",fontSize:"12px"}}>Miss Benefits</p></div>
          <div><p style={{fontSize:"20px",fontWeight:900,color:"#FF9933"}}>₹11K Cr</p><p style={{color:"#93C5FD",fontSize:"12px"}}>Wage Theft</p></div>
        </div>
      </div>
      <div style={{maxWidth:"448px",margin:"0 auto",padding:"24px 16px"}}>
        <p style={{color:"#003580",fontWeight:700,fontSize:"12px",textTransform:"uppercase",letterSpacing:"1px",marginBottom:"16px"}}>Select Your Portal</p>
        {portals.map((p)=>(
          <button key={p.path} onClick={()=>navigate(p.path)} style={{width:"100%",display:"flex",alignItems:"center",gap:"16px",background:"white",borderRadius:"12px",padding:"16px",marginBottom:"12px",border:"1px solid #E5E9F0",cursor:"pointer",textAlign:"left"}}>
            <div style={{width:"48px",height:"48px",background:"#003580",borderRadius:"12px",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"24px",flexShrink:0}}>{p.icon}</div>
            <div style={{flex:1}}><p style={{fontWeight:700,fontSize:"14px",color:"#1A1A2E"}}>{p.title}</p><p style={{color:"#6B7280",fontSize:"12px"}}>{p.subtitle}</p></div>
            <span style={{color:"#003580",fontSize:"18px"}}>›</span>
          </button>
        ))}
        <button onClick={()=>navigate("/demo-control")} style={{width:"100%",display:"flex",alignItems:"center",gap:"16px",background:"#FF6B00",borderRadius:"12px",padding:"16px",marginTop:"8px",border:"none",cursor:"pointer",textAlign:"left"}}>
          <div style={{width:"48px",height:"48px",background:"rgba(255,255,255,0.2)",borderRadius:"12px",display:"flex",alignItems:"center",justifyContent:"center",fontSize:"24px",flexShrink:0}}>🎮</div>
          <div style={{flex:1}}><p style={{fontWeight:700,fontSize:"14px",color:"white"}}>Demo Control Panel</p><p style={{color:"#FED7AA",fontSize:"12px"}}>For hackathon presentation</p></div>
          <span style={{color:"white",fontSize:"18px"}}>›</span>
        </button>
        <div style={{textAlign:"center",marginTop:"32px"}}>
          <div style={{height:"2px",background:"linear-gradient(to right,#FF9933,white,#1B7A3E)",marginBottom:"12px"}}></div>
          <p style={{color:"#9CA3AF",fontSize:"12px"}}>Powered by Ministry of Labour & Employment</p>
          <p style={{color:"#9CA3AF",fontSize:"12px"}}>Government of India Initiative</p>
        </div>
      </div>
    </div>
  );
}
