const { useState, useEffect, useRef } = React;

// --- UI Components ---
const Badge = ({ variant, children }) => {
    const styles = {
        good: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
        repair: "bg-amber-500/10 text-amber-400 border-amber-500/20",
        reject: "bg-rose-500/10 text-rose-400 border-rose-500/20",
        none: "bg-slate-500/10 text-slate-400 border-slate-500/20"
    };
    return (
        <span className={`px-3 py-1 rounded-full text-xs font-bold border uppercase tracking-wider ${styles[variant]}`}>
            {children}
        </span>
    );
};

const Card = ({ title, children, icon: Icon, className = "" }) => (
    <div className={`glass rounded-2xl p-6 ${className}`}>
        <div className="flex items-center justify-between mb-6">
            <h3 className="text-sm font-semibold text-slate-400 flex items-center gap-2">
                {Icon && <Icon size={18} className="text-primary" />}
                {title}
            </h3>
        </div>
        {children}
    </div>
);

const ChartCard = ({ title, id }) => (
    <Card title={title}>
        <div className="h-44 flex items-center justify-center">
            <canvas id={id}></canvas>
        </div>
    </Card>
);

// --- Main App ---
function App() {
    const [status, setStatus] = useState({ state: 'OFFLINE', relay: 'OFF', valve: 'OFF', heater: 'OFF', alarm: 'OFF' });
    const [prediction, setPrediction] = useState({ label: 'none', confidence: 0 });
    const [history, setHistory] = useState([]);
    const [stats, setStats] = useState({ good: 0, repair: 0, reject: 0 });
    const [isCameraActive, setIsCameraActive] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const videoRef = useRef(null);
    
    const doughnutChartRef = useRef(null);
    const lineChartRef = useRef(null);
    
    // Poll Status
    useEffect(() => {
        const timer = setInterval(async () => {
            try {
                const res = await fetch('http://localhost:8000/api/status');
                const data = await res.json();
                setStatus({ ...data.hardware, state: 'ONLINE' });
            } catch (e) {
                setStatus(s => ({ ...s, state: 'OFFLINE' }));
            }
        }, 2000);
        return () => clearInterval(timer);
    }, []);

    const toggleCamera = async () => {
        if (!isCameraActive) {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                videoRef.current.srcObject = stream;
                setIsCameraActive(true);
            } catch (err) {
                alert("Camera access denied.");
            }
        } else {
            const tracks = videoRef.current.srcObject.getTracks();
            tracks.forEach(t => t.stop());
            videoRef.current.srcObject = null;
            setIsCameraActive(false);
        }
    };

    const captureAndAnalyze = async () => {
        if (!isCameraActive || !videoRef.current) return;
        
        const canvas = document.createElement('canvas');
        canvas.width = videoRef.current.videoWidth;
        canvas.height = videoRef.current.videoHeight;
        canvas.getContext('2d').drawImage(videoRef.current, 0, 0);

        canvas.toBlob(async (blob) => {
            const formData = new FormData();
            formData.append('file', blob, 'capture.jpg');
            try {
                const res = await fetch('http://localhost:8000/api/predict', { method: 'POST', body: formData });
                const data = await res.json();
                setPrediction(data);
                setStats(prev => ({ ...prev, [data.label]: prev[data.label] + 1 }));
                setHistory(prev => [{...data, timestamp: new Date().toLocaleTimeString()}, ...prev].slice(0, 10));
            } catch (e) { console.error("Auto-inspect failed"); }
        }, 'image/jpeg');
    };

    useEffect(() => {
        let interval;
        if (isCameraActive) {
            interval = setInterval(captureAndAnalyze, 5000);
        }
        return () => clearInterval(interval);
    }, [isCameraActive]);

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        setIsProcessing(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch('http://localhost:8000/api/predict', { method: 'POST', body: formData });
            const data = await res.json();
            setPrediction(data);
            setStats(prev => ({ ...prev, [data.label]: prev[data.label] + 1 }));
            setHistory(prev => [{...data, timestamp: new Date().toLocaleTimeString()}, ...prev].slice(0, 10));
        } catch (e) {
            console.error("Prediction failed");
        } finally {
            setIsProcessing(false);
        }
    };

    // Initialize & Update Charts
    useEffect(() => {
        const ctxD = document.getElementById('doughnutChart').getContext('2d');
        doughnutChartRef.current = new Chart(ctxD, {
            type: 'doughnut',
            data: {
                labels: ['Good', 'Repair', 'Reject'],
                datasets: [{
                    data: [stats.good, stats.repair, stats.reject],
                    backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
                    borderWidth: 0, cutout: '70%'
                }]
            },
            options: { plugins: { legend: { display: false } }, maintainAspectRatio: false }
        });

        const ctxL = document.getElementById('lineChart').getContext('2d');
        lineChartRef.current = new Chart(ctxL, {
            type: 'line',
            data: {
                labels: Array(10).fill(''),
                datasets: [{
                    label: 'Confidence',
                    data: Array(10).fill(0),
                    borderColor: '#6366f1',
                    backgroundColor: 'rgba(99, 102, 241, 0.1)',
                    fill: true, tension: 0.4, pointRadius: 0
                }]
            },
            options: { 
                plugins: { legend: { display: false } }, 
                scales: { x: { display: false }, y: { display: false } },
                maintainAspectRatio: false 
            }
        });
        return () => {
            doughnutChartRef.current.destroy();
            lineChartRef.current.destroy();
        };
    }, []);

    useEffect(() => {
        if (doughnutChartRef.current) {
            doughnutChartRef.current.data.datasets[0].data = [stats.good, stats.repair, stats.reject];
            doughnutChartRef.current.update();
        }
        if (lineChartRef.current && history.length > 0) {
            const confSamples = history.slice(0, 10).reverse().map(i => i.confidence);
            lineChartRef.current.data.datasets[0].data = confSamples;
            lineChartRef.current.update();
        }
    }, [stats, history]);

    return (
        <div className="flex min-h-screen">
            {/* Sidebar */}
            <aside className="w-64 bg-slate-950/50 border-r border-slate-800 p-6 flex flex-col hidden lg:flex">
                <div className="flex items-center gap-3 text-primary font-bold text-xl mb-12">
                    <div className="p-2 bg-primary/10 rounded-lg">
                        <lucide.ScanEye size={24} />
                    </div>
                    <span>FABRIQS <span className="text-slate-500 text-sm">AI</span></span>
                </div>
                
                <nav className="space-y-2 flex-1">
                    {['Dashboard', 'History', 'Config', 'Docs'].map((item, idx) => (
                        <a key={item} href="#" className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${idx === 0 ? 'bg-primary/10 text-primary' : 'text-slate-400 hover:bg-slate-800/50'}`}>
                            {idx === 0 && <lucide.LayoutDashboard size={20} />}
                            {idx === 1 && <lucide.History size={20} />}
                            {idx === 2 && <lucide.Settings size={20} />}
                            {idx === 3 && <lucide.FileText size={20} />}
                            {item}
                        </a>
                    ))}
                </nav>

                <div className="mt-auto pt-6 border-t border-slate-800 flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${status.state === 'ONLINE' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-rose-500'}`}></div>
                    <span className="text-xs font-semibold text-slate-400">SYSTEM {status.state}</span>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 p-8 overflow-y-auto">
                <header className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-2xl font-bold">Inspection Dashboard</h1>
                        <p className="text-slate-500 text-sm">Real-time fabric defect analysis</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="text-right hidden md:block">
                            <p className="text-xs text-slate-500 uppercase font-bold tracking-widest">Operator Session</p>
                            <p className="text-sm font-medium">Palak Verma</p>
                        </div>
                        <button className="p-3 bg-slate-800/50 rounded-xl hover:bg-slate-800 transition-colors">
                            <lucide.Bell size={20} className="text-slate-400" />
                        </button>
                        <div className="w-10 h-10 bg-gradient-to-br from-primary to-indigo-400 rounded-xl"></div>
                    </div>
                </header>

                <div className="grid grid-cols-12 gap-6">
                    {/* Live Feed */}
                    <div className="col-span-12 lg:col-span-8 space-y-6">
                        <Card title="Live Inspection Stream" icon={lucide.Video} className="relative">
                            <div className="aspect-video bg-black rounded-xl overflow-hidden relative group">
                                <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                                {!isCameraActive && (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80">
                                        <lucide.CameraOff size={48} className="text-slate-700 mb-4" />
                                        <p className="text-slate-500">Camera Feed Inactive</p>
                                    </div>
                                )}
                                {isCameraActive && <div className="absolute inset-0 scan-line h-1 animate-[scan_3s_infinite_linear]" style={{animation: 'scan 2.5s infinite alternate'}}></div>}
                                {isProcessing && (
                                    <div className="absolute inset-0 bg-primary/20 backdrop-blur-[2px] flex items-center justify-center">
                                        <div className="flex gap-2">
                                            {[0, 1, 2].map(i => (
                                                <div key={i} className="w-3 h-3 bg-white rounded-full animate-bounce" style={{animationDelay: `${i*0.1}s`}}></div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="flex gap-4 mt-6">
                                <button onClick={toggleCamera} className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold transition-all ${isCameraActive ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' : 'bg-primary text-white shadow-lg shadow-primary/20'}`}>
                                    <lucide.Camera size={18} />
                                    {isCameraActive ? 'Stop Stream' : 'Start Camera'}
                                </button>
                                <input type="file" id="up" hidden onChange={handleFileUpload} />
                                <button onClick={() => document.getElementById('up').click()} className="px-6 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl font-bold flex items-center gap-2 transition-all">
                                    <lucide.Upload size={18} />
                                    Upload Sample
                                </button>
                            </div>
                        </Card>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <ChartCard title="Defect Distribution" id="doughnutChart" />
                            <ChartCard title="System Performance (Confidence Trend)" id="lineChart" />
                        </div>

                        <Card title="Recent History" icon={lucide.History}>
                            <div className="overflow-x-auto">
                                <table className="w-full text-left">
                                    <thead className="text-xs text-slate-500 border-b border-slate-800">
                                        <tr>
                                            <th className="pb-4 font-bold uppercase tracking-wider">Result</th>
                                            <th className="pb-4 font-bold uppercase tracking-wider">Confidence</th>
                                            <th className="pb-4 font-bold uppercase tracking-wider">Timestamp</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/50">
                                        {history.length === 0 ? (
                                            <tr><td colSpan="3" className="py-8 text-center text-slate-600 italic">No inspection data available</td></tr>
                                        ) : (
                                            history.map((item, i) => (
                                                <tr key={i} className="group hover:bg-white/5 transition-colors">
                                                    <td className="py-4"><Badge variant={item.label}>{item.label}</Badge></td>
                                                    <td className="py-4 text-sm font-mono text-slate-400">{item.confidence.toFixed(1)}%</td>
                                                    <td className="py-4 text-sm text-slate-500">{item.timestamp}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </Card>
                    </div>

                    {/* Sidebar Stats */}
                    <div className="col-span-12 lg:col-span-4 space-y-6">
                        <Card title="Detection Result" icon={lucide.Cpu}>
                            <div className="text-center py-4">
                                <div className="mb-4">
                                    <Badge variant={prediction.label}>{prediction.label}</Badge>
                                </div>
                                <div className="text-4xl font-bold mb-6 tracking-tight">
                                    {prediction.label === 'none' ? '--' : prediction.label.toUpperCase()}
                                </div>
                                <div className="space-y-2">
                                    <div className="flex justify-between text-xs text-slate-500 font-bold uppercase">
                                        <span>Confidence</span>
                                        <span>{Math.round(prediction.confidence)}%</span>
                                    </div>
                                    <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden">
                                        <div 
                                            className="h-full bg-primary transition-all duration-1000" 
                                            style={{ width: `${prediction.confidence}%` }}>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </Card>

                        <Card title="Hardware Simulation" icon={lucide.Zap}>
                            <div className="grid grid-cols-2 gap-4">
                                {[
                                    { id: 'relay', label: 'Conveyor', icon: lucide.Activity },
                                    { id: 'valve', label: 'Valve', icon: lucide.Droplet },
                                    { id: 'heater', label: 'Heater', icon: lucide.Flame },
                                    { id: 'alarm', label: 'Alarm', icon: lucide.BellRing }
                                ].map(hw => (
                                    <div key={hw.id} className={`p-4 rounded-2xl border transition-all ${status[hw.id] === 'ON' ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-slate-900/50 border-slate-800'}`}>
                                        <hw.icon size={18} className={status[hw.id] === 'ON' ? 'text-emerald-500' : 'text-slate-600'} />
                                        <p className="mt-3 text-xs text-slate-500 font-bold uppercase">{hw.label}</p>
                                        <p className={`text-lg font-bold ${status[hw.id] === 'ON' ? 'text-emerald-400' : 'text-slate-600'}`}>
                                            {status[hw.id]}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </Card>

                        <div className="p-6 bg-gradient-to-br from-primary to-indigo-600 rounded-2xl text-white relative overflow-hidden group shadow-2xl shadow-primary/20">
                            <div className="relative z-10">
                                <p className="text-xs font-bold uppercase opacity-80 mb-1">System Health</p>
                                <h4 className="text-2xl font-bold mb-4">Nominal</h4>
                                <button className="text-sm font-bold bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg transition-all">Generate Report</button>
                            </div>
                            <lucide.ShieldCheck className="absolute -bottom-4 -right-4 text-white/10 w-32 h-32 transform rotate-12 group-hover:scale-110 transition-transform" />
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
