import { useState, useEffect, useRef } from 'react';
import { 
  ScanEye, 
  LayoutDashboard, 
  History, 
  Settings, 
  Video, 
  Cpu, 
  Zap, 
  ArrowRightCircle, 
  Box, 
  HotTub, 
  Droplets, 
  CheckCircle,
  Activity,
  Droplet,
  Flame,
  Volume2,
  Camera,
  Upload
} from 'lucide-react';

const API_BASE = "http://127.0.0.1:8000";

// --- Sub-Components ---
const SignalNode = ({ label, active, icon: Icon, subLabel }) => (
  <div className={`flex flex-col items-center gap-2 transition-all duration-700 ${active ? 'scale-110 opacity-100' : 'opacity-30 grayscale'}`}>
    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border-2 ${active ? 'bg-indigo-500/20 border-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.5)]' : 'bg-slate-900 border-slate-800'}`}>
      <Icon className={active ? 'text-indigo-400' : 'text-slate-600'} size={24} />
    </div>
    <div className="text-center">
      <div className="text-[10px] font-black uppercase tracking-tighter text-slate-300">{label}</div>
      {subLabel && <div className="text-[8px] font-bold text-slate-500 uppercase">{subLabel}</div>}
    </div>
  </div>
);

const FlowConnector = ({ active }) => (
  <div className="flex-1 h-[2px] bg-slate-800 relative min-w-[30px] mx-1">
    {active && <div className="absolute inset-0 bg-indigo-500 shadow-[0_0_10px_#6366f1] animate-pulse"></div>}
  </div>
);

const Card = ({ title, children, icon: Icon, className = "" }) => (
  <div className={`glass rounded-[2.5rem] p-8 ${className}`}>
    <div className="flex items-center justify-between mb-8">
      <h3 className="text-xs font-black text-slate-500 uppercase tracking-widest flex items-center gap-3">
        {Icon && <Icon size={18} className="text-indigo-400" />}
        {title}
      </h3>
    </div>
    {children}
  </div>
);

function App() {
  const [status, setStatus] = useState({ state: 'OFFLINE', hardware: {} });
  const [prediction, setPrediction] = useState({ label: 'none', confidence: 0 });
  const [stats, setStats] = useState({ total: 0, defect_rate: 0, avg_confidence: 0 });
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [view, setView] = useState('dashboard');
  const [history, setHistory] = useState([]);
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    const sync = async () => {
      try {
        const [stRes, statsRes] = await Promise.all([
          fetch(`${API_BASE}/status`),
          fetch(`${API_BASE}/stats`)
        ]);
        const stData = await stRes.json();
        const statsData = await statsRes.json();
        setStatus({ state: 'ONLINE', hardware: stData.hardware });
        setStats(statsData);
      } catch (e) { setStatus(s => ({ ...s, state: 'OFFLINE' })); }
    };
    const timer = setInterval(sync, 2000);
    return () => clearInterval(timer);
  }, []);

  const toggleCamera = async () => {
    if (!isCameraActive) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        videoRef.current.srcObject = stream;
        setIsCameraActive(true);
      } catch (err) { alert("Camera access denied."); }
    } else {
      if (videoRef.current.srcObject) videoRef.current.srcObject.getTracks().forEach(t => t.stop());
      setIsCameraActive(false);
    }
  };

  const capture = async () => {
    if (!isCameraActive || !videoRef.current) return;
    setIsAnalyzing(true);
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d').drawImage(videoRef.current, 0, 0);
    canvas.toBlob(async (blob) => {
      const fd = new FormData();
      fd.append('file', blob, 'scan.jpg');
      try {
        const res = await fetch(`${API_BASE}/predict`, { method: 'POST', body: fd });
        const data = await res.json();
        if (res.ok && data.label) {
          setPrediction(data);
        } else {
          alert("AI Analysis Failed: " + (data.detail || "Server error"));
        }
      } catch (e) { 
        alert("Connection failed! Is the backend running?"); 
      } finally {
        setIsAnalyzing(false);
      }
    }, 'image/jpeg');
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => setUploadedImage(e.target.result);
    reader.readAsDataURL(file);

    event.target.value = null;

    if (isCameraActive) {
      toggleCamera();
    }

    setIsAnalyzing(true);
    const fd = new FormData();
    fd.append('file', file);
    try {
      const res = await fetch(`${API_BASE}/predict`, { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok && data.label) {
        setPrediction(data);
      } else {
        alert("AI Analysis Failed: " + (data.detail || "Server error"));
      }
    } catch (e) { 
      alert("Connection failed! Is the backend running?");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const h = status.hardware || {};
  
  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-200">
      {/* Sidebar */}
      <aside className="w-72 border-r border-slate-800 p-8 flex flex-col bg-slate-900/40">
        <div className="flex items-center gap-3 text-indigo-400 font-extrabold text-3xl mb-16 italic tracking-tight">
          <ScanEye size={36} />
          FABRIQS AI
        </div>
        <nav className="space-y-6 flex-1">
          <button onClick={() => setView('dashboard')} className={`w-full p-4 rounded-2xl flex items-center gap-4 transition-all ${view === 'dashboard' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-xl' : 'text-slate-500 hover:text-slate-300'}`}>
            <LayoutDashboard size={20} /> <span className="font-bold">DASHBOARD</span>
          </button>
          <button onClick={() => setView('history')} className={`w-full p-4 rounded-2xl flex items-center gap-4 transition-all ${view === 'history' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-xl' : 'text-slate-500 hover:text-slate-300'}`}>
            <History size={20} /> <span className="font-bold">HISTORY</span>
          </button>
          <button className="w-full p-4 rounded-2xl flex items-center gap-4 text-slate-500 hover:text-slate-300 transition-all">
            <Settings size={20} /> <span className="font-bold">SETTINGS</span>
          </button>
        </nav>
        
        <div className="mt-auto pt-8 border-t border-slate-800">
          <div className="flex items-center gap-4 p-4 bg-slate-900/50 rounded-2xl">
            <div className={`w-3 h-3 rounded-full ${status.state === 'ONLINE' ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 'bg-rose-500 animate-pulse'}`}></div>
            <span className="text-xs font-black uppercase tracking-widest text-slate-400">System {status.state}</span>
          </div>
        </div>
      </aside>

      <main className="flex-1 p-10 overflow-y-auto">
        <header className="mb-12 flex justify-between items-end">
          <div>
            <h1 className="text-5xl font-black text-white tracking-tighter">Automated Analysis</h1>
            <p className="text-slate-500 mt-2 uppercase text-xs font-black tracking-[6px]">Modular Signal Flow System v4.0</p>
          </div>
          <div className="flex gap-6">
            <div className="glass px-8 py-3 rounded-3xl text-center border-indigo-500/10 hover:border-indigo-500/30 transition-all">
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Live Speed</div>
              <div className="font-bold text-xl text-indigo-400">{h.sensors?.line_speed || '0.00'}<span className="text-xs ml-1 opacity-50">m/m</span></div>
            </div>
            <div className="glass px-8 py-3 rounded-3xl text-center border-emerald-500/10">
              <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Yield</div>
              <div className="font-bold text-xl text-emerald-400">{100 - stats.defect_rate}%</div>
            </div>
          </div>
        </header>

        {view === 'dashboard' ? (
          <div className="space-y-8">
            <Card title="Signal Flow Control Bridge" icon={Cpu}>
              <div className="flex items-center justify-between px-6 min-w-[900px]">
                <SignalNode label="Entry" active={true} icon={ArrowRightCircle} />
                <FlowConnector active={true} />
                <SignalNode label="Camera" active={isCameraActive} icon={Video} />
                <FlowConnector active={isCameraActive} />
                <SignalNode label="AI Core" active={prediction.label !== 'none'} icon={Box} subLabel={prediction.label !== 'none' ? `${Math.round(prediction.confidence)}%` : ''} />
                <FlowConnector active={prediction.label !== 'none'} />
                
                <div className="flex-1 flex items-center justify-center relative">
                  <FlowConnector active={prediction.label !== 'none'} />
                  <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-45 w-20 h-20 border-2 flex items-center justify-center transition-all duration-700 ${prediction.label !== 'none' ? 'bg-indigo-500/10 border-indigo-500/50 shadow-2xl' : 'bg-slate-900 border-slate-700'}`}>
                    <div className="-rotate-45 text-[10px] font-black uppercase text-slate-400">Decision</div>
                  </div>
                </div>
                
                <FlowConnector active={h.relay === 'ON'} />
                <SignalNode label="Relay" active={h.relay === 'ON'} icon={Zap} />
                <FlowConnector active={h.solenoid_valve === 'ON'} />
                <SignalNode label="Valve + Heat" active={h.solenoid_valve === 'ON' || h.heater === 'ON'} icon={Flame} />
                <FlowConnector active={h.dye_tank === 'ON'} />
                <SignalNode label="Dye Tank" active={h.dye_tank === 'ON'} icon={Droplets} />
                <FlowConnector active={prediction.label === 'good'} />
                <SignalNode label="Result" active={prediction.label === 'good'} icon={CheckCircle} />
              </div>
            </Card>

            <div className="grid grid-cols-12 gap-8">
              <div className="col-span-12 lg:col-span-8">
                <Card title="Industrial Inspection Stream" icon={Video} className="relative overflow-hidden">
                  <div className="aspect-video bg-slate-900 rounded-[3rem] overflow-hidden relative shadow-inner border border-slate-800/50">
                    <video ref={videoRef} autoPlay playsInline className={`w-full h-full object-cover ${uploadedImage && !isCameraActive ? 'hidden' : ''}`} />
                    {uploadedImage && !isCameraActive && (
                        <img src={uploadedImage} className="w-full h-full object-contain bg-slate-950" />
                    )}
                    {isCameraActive && <div className="scan-anim"></div>}
                    {!isCameraActive && !uploadedImage && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/60 backdrop-blur-3xl capitalize">
                        <ScanEye size={80} className="text-slate-800 mb-6" />
                        <p className="text-slate-500 font-black text-sm tracking-[5px]">Signal Feed Ready</p>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-4 w-full mt-10">
                    <button onClick={toggleCamera} className={`flex-1 py-4 rounded-2xl font-extrabold text-xs tracking-widest uppercase transition-all shadow-xl flex items-center justify-center gap-2 ${isCameraActive ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' : 'bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700'}`}>
                      <Video size={16} /> {isCameraActive ? 'Camera Off' : 'Camera On'}
                    </button>
                    <button onClick={capture} disabled={!isCameraActive} className={`flex-1 py-4 rounded-2xl font-extrabold text-xs tracking-widest uppercase transition-all shadow-xl flex items-center justify-center gap-2 ${isCameraActive ? 'bg-gradient-to-r from-indigo-600 to-indigo-500 text-white shadow-indigo-500/30 hover:scale-[1.02]' : 'bg-slate-900 border border-slate-800 text-slate-600 cursor-not-allowed'}`}>
                      <Camera size={16} /> Take Photo
                    </button>
                    <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
                    <button onClick={() => fileInputRef.current.click()} className="flex-1 py-4 rounded-2xl font-extrabold text-xs tracking-widest uppercase transition-all shadow-xl flex items-center justify-center gap-2 bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700">
                      <Upload size={16} /> Upload Photo
                    </button>
                  </div>
                </Card>
              </div>

              <div className="col-span-12 lg:col-span-4 space-y-8">
                <Card title="Live Detection State" icon={Volume2}>
                  <div className={`text-4xl lg:text-5xl font-black uppercase text-center py-10 tracking-tighter transition-all duration-1000 ${isAnalyzing ? 'text-indigo-400 animate-pulse' : prediction.label === 'reject' ? 'text-rose-500 shadow-rose-500/20' : prediction.label === 'repair' ? 'text-amber-500' : 'text-emerald-500'}`}>
                    {isAnalyzing ? 'ANALYZING...' : prediction.label === 'none' ? '--' : prediction.label === 'good' ? 'Safe to Use' : prediction.label === 'repair' ? 'Needs Repair' : 'Not Safe'}
                  </div>
                  <div className="space-y-4 bg-slate-950/60 p-6 rounded-3xl border border-slate-800/50">
                    <div className="flex justify-between text-[10px] font-black text-slate-500 uppercase tracking-widest">
                      <span>Signal Confidence</span>
                      <span className="text-indigo-400">{Math.round(prediction.confidence)}%</span>
                    </div>
                    <div className="h-4 bg-slate-900 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 shadow-[0_0_20px_#6366f1] transition-all duration-1000" style={{ width: `${prediction.confidence}%` }}></div>
                    </div>
                  </div>
                </Card>

                <Card title="IO Node Status" icon={Zap}>
                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { id: 'relay', icon: Activity, label: 'Relay' },
                      { id: 'solenoid_valve', icon: Droplet, label: 'Valve' },
                      { id: 'heater', icon: Flame, label: 'Heater' },
                      { id: 'dye_tank', icon: Droplets, label: 'Tank' }
                    ].map(node => (
                      <div key={node.id} className="p-5 bg-slate-900/60 rounded-3xl border border-slate-800/50 flex flex-col items-center group hover:border-indigo-500/30 transition-all">
                        <node.icon size={20} className={h[node.id] === 'ON' ? 'text-emerald-400' : 'text-slate-700'} />
                        <div className="text-[10px] font-black text-slate-600 uppercase mt-3">{node.label}</div>
                        <div className={`text-sm font-bold mt-1 ${h[node.id] === 'ON' ? 'text-emerald-400' : 'text-slate-700'}`}>{h[node.id] || 'OFF'}</div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            </div>
          </div>
        ) : (
          <div className="glass rounded-[3rem] overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-900/50 text-[11px] font-black uppercase text-slate-500 tracking-[3px]">
                  <th className="p-8">Timestamp</th>
                  <th className="p-8">Decision Signal</th>
                  <th className="p-8">Quality Conf.</th>
                  <th className="p-8">IO Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/30">
                {history.map((log, i) => (
                  <tr key={i} className="hover:bg-white/5 transition-colors">
                    <td className="p-8 text-sm text-slate-500">{new Date(log.timestamp).toLocaleTimeString()}</td>
                    <td className="p-8">
                      <span className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase border ${log.label === 'reject' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' : log.label === 'repair' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>{log.label}</span>
                    </td>
                    <td className="p-8 text-xl font-black text-slate-300">{Math.round(log.confidence)}%</td>
                    <td className="p-8">
                      <div className="flex gap-3">
                        {Object.entries(JSON.parse(log.hardware_state || '{}')).filter(([k]) => !['system', 'sensors'].includes(k)).map(([k,v]) => (
                          <div key={k} className={`w-3 h-3 rounded-full ${v === 'ON' ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-slate-800'}`} title={k}></div>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
