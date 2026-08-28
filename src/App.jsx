import React, { useState, useRef } from 'react';
import {
    FileText, Briefcase, Zap, Search, BarChart3,
    User, CheckCircle2, AlertTriangle, XCircle,
    ArrowRight, ShieldCheck, HelpCircle, Layout,
    Link as LinkIcon, Upload, FileUp, Globe, Target
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function App() {
    const [cvText, setCvText] = useState('');
    const [jdText, setJdText] = useState('');
    const [jdUrl, setJdUrl] = useState('');
    const [analyzing, setAnalyzing] = useState(false);
    const [scraping, setScraping] = useState(false);
    const [parsing, setParsing] = useState(false);
    const [result, setResult] = useState(null);

    const fileInputRef = useRef(null);

    const handleAnalyze = async () => {
        if (!cvText || !jdText) return alert("Please provide both CV and JD text.");
        setAnalyzing(true);
        try {
            const response = await fetch('http://localhost:5001/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cvText, jdText })
            });
            const data = await response.json();
            if (data.error) throw new Error(data.error);
            setResult(data);
        } catch (err) {
            alert("Analysis failed: " + err.message);
        } finally {
            setAnalyzing(false);
        }
    };

    const handleScrape = async () => {
        if (!jdUrl) return;
        setScraping(true);
        try {
            const response = await fetch('http://localhost:5001/api/scrape', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ url: jdUrl })
            });
            const data = await response.json();
            if (data.error) throw new Error(data.detail ? `${data.error}: ${data.detail}` : data.error);
            setJdText(data.text);
        } catch (err) {
            alert("Scraping failed: " + err.message);
        } finally {
            setScraping(false);
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        setParsing(true);
        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch('http://localhost:5001/api/parse-cv', {
                method: 'POST',
                body: formData
            });
            const data = await response.json();
            if (data.error) throw new Error(data.error);
            setCvText(data.text);
        } catch (err) {
            alert("Error parsing file: " + err.message);
        } finally {
            setParsing(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    return (
        <div className="min-h-screen relative overflow-hidden">
            {/* Ambient Background Orbs */}
            <div className="orb w-[500px] h-[500px] bg-indigo-600 top-[-200px] left-[-100px]"></div>
            <div className="orb w-[400px] h-[400px] bg-blue-600 bottom-[-100px] right-[-100px] animation-delay-2000"></div>
            <div className="orb w-[300px] h-[300px] bg-emerald-600 top-1/2 left-1/2 opacity-10"></div>

            <nav className="p-5 border-b border-white/5 flex justify-between items-center glass-panel m-6 rounded-3xl sticky top-6 z-50">
                <div className="flex items-center gap-3">
                    <div className="bg-indigo-600 p-2 rounded-xl glow-indigo">
                        <Zap size={22} className="text-white fill-white" />
                    </div>
                    <div>
                        <span className="text-2xl font-black tracking-tight block leading-none">OPTIMA<span className="text-indigo-400">ATS</span></span>
                        <span className="text-[10px] font-bold text-indigo-300 tracking-[0.2em] uppercase opacity-80">Enterprise Engine</span>
                    </div>
                </div>
                <div className="flex items-center gap-6">
                    <div className="hidden lg:flex items-center gap-2 px-4 py-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                        <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Groq Llama 3 Connected</span>
                    </div>
                    <button className="text-xs font-bold px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 transition-all border border-white/10 text-slate-300">Docs</button>
                </div>
            </nav>

            <main className="max-w-[1600px] mx-auto px-6 grid grid-cols-1 xl:grid-cols-12 gap-8 mt-4 pb-20">
                {/* Input Stream (Column 5/12) */}
                <div className="xl:col-span-5 flex flex-col gap-8">
                    <motion.section
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                        className="glass-panel p-8 rounded-[32px] relative overflow-hidden"
                    >
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-xl font-bold flex items-center gap-3">
                                <FileText className="text-indigo-400" size={22} />
                                CV Intelligence
                            </h2>
                            <div className="flex gap-2">
                                <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} accept=".pdf,.docx,.txt" />
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="text-[10px] bg-indigo-500/10 hover:bg-indigo-500/20 px-4 py-2 rounded-xl flex items-center gap-2 border border-indigo-500/20 transition-all font-black uppercase tracking-widest text-indigo-300"
                                    disabled={parsing}
                                >
                                    {parsing ? <div className="animate-spin w-2 h-2 border-t-2 border-indigo-400 rounded-full" /> : <FileUp size={14} />}
                                    {parsing ? "READING..." : "UPLOAD RESUME"}
                                </button>
                            </div>
                        </div>
                        <textarea
                            className="input-enterprise min-h-[350px] font-mono text-sm leading-relaxed border-dashed resize-none"
                            placeholder="Input target resume data or upload PDF/Docx..."
                            value={cvText}
                            onChange={(e) => setCvText(e.target.value)}
                        />
                    </motion.section>

                    <motion.section
                        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
                        className="glass-panel p-8 rounded-[32px]"
                    >
                        <h2 className="text-xl font-bold flex items-center gap-3 mb-6">
                            <Briefcase className="text-blue-400" size={22} />
                            Target Alignment
                        </h2>

                        <div className="flex gap-2 mb-4">
                            <div className="relative flex-1 group">
                                <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-blue-400 transition-colors" size={16} />
                                <input
                                    type="text"
                                    placeholder="Paste LinkedIn/Indeed job URL..."
                                    className="input-enterprise pl-11 py-3 text-sm"
                                    value={jdUrl}
                                    onChange={(e) => setJdUrl(e.target.value)}
                                />
                            </div>
                            <button
                                onClick={handleScrape}
                                disabled={scraping || !jdUrl}
                                className="bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 px-6 rounded-xl text-xs font-black uppercase tracking-widest transition-all"
                            >
                                {scraping ? <div className="animate-spin w-3 h-3 border-t-2 border-blue-400 rounded-full" /> : "FETCH"}
                            </button>
                        </div>

                        <textarea
                            className="input-enterprise min-h-[140px] text-sm resize-none"
                            placeholder="Paste specific job requirements here..."
                            value={jdText}
                            onChange={(e) => setJdText(e.target.value)}
                        />

                        <button
                            onClick={handleAnalyze}
                            className="btn-enterprise w-full mt-6 py-5 justify-center text-lg glow-indigo"
                            disabled={analyzing}
                        >
                            {analyzing ? (
                                <>
                                    <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-white"></div>
                                    <span>CALCULATING OPTIMA SCORES...</span>
                                </>
                            ) : (
                                <>
                                    <ShieldCheck size={24} />
                                    <span>RUN ADVANCED SIMULATION</span>
                                </>
                            )}
                        </button>
                    </motion.section>
                </div>

                {/* Processing/Results (Column 7/12) */}
                <div className="xl:col-span-7">
                    <AnimatePresence mode="wait">
                        {!result && !analyzing && (
                            <motion.div
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="glass-panel h-full rounded-[40px] flex flex-col items-center justify-center p-12 text-center border-dashed border-2"
                            >
                                <div className="w-24 h-24 bg-indigo-500/5 rounded-full flex items-center justify-center mb-8 border border-white/5">
                                    <Search size={48} className="text-slate-600" />
                                </div>
                                <h3 className="text-3xl font-black text-white mb-4">Enterprise Analysis Queue</h3>
                                <p className="text-slate-400 max-w-sm text-lg font-medium leading-relaxed">
                                    Deploy your CV and Job Specification to generate multi-perspective scoring cards.
                                </p>
                                <div className="flex gap-4 mt-8 opacity-40">
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10" />
                                        <div className="w-12 h-2 bg-white/5 rounded-full" />
                                    </div>
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10" />
                                        <div className="w-12 h-2 bg-white/5 rounded-full" />
                                    </div>
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10" />
                                        <div className="w-12 h-2 bg-white/5 rounded-full" />
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {analyzing && (
                            <motion.div
                                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                                className="glass-panel h-full rounded-[40px] flex flex-col items-center justify-center p-12 text-center"
                            >
                                <div className="relative mb-12">
                                    <div className="absolute inset-0 animate-ping rounded-full bg-indigo-500 opacity-10"></div>
                                    <div className="relative bg-indigo-950/40 p-16 rounded-full border border-indigo-500/20 glow-indigo">
                                        <Layout size={80} className="text-indigo-400" />
                                    </div>
                                </div>
                                <p className="text-4xl font-black text-white tracking-tight mb-4">Parsing Semantic Layers...</p>
                                <p className="text-slate-400 text-lg font-medium">Llama-3.3-70b-versatile is cross-referencing your experience against the JD.</p>
                                <div className="flex gap-3 mt-10">
                                    <div className="px-5 py-2 rounded-full border border-white/5 bg-white/5 text-[10px] font-black uppercase tracking-widest text-indigo-400 animate-pulse">Schema Build</div>
                                    <div className="px-5 py-2 rounded-full border border-white/5 bg-white/5 text-[10px] font-black uppercase tracking-widest text-indigo-400 animate-pulse delay-75">Tokenizing</div>
                                </div>
                            </motion.div>
                        )}

                        {result && !analyzing && (
                            <motion.div
                                initial={{ scale: 0.98, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                                className="flex flex-col gap-8"
                            >
                                {/* Header Verdict */}
                                <div className="glass-panel p-10 rounded-[40px] relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-10 opacity-10 pointer-events-none">
                                        <Target size={200} className="text-white" />
                                    </div>
                                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-8 relative z-10">
                                        <div>
                                            <div className="flex items-center gap-3 mb-2">
                                                <span className="px-3 py-1 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] font-black uppercase tracking-[0.2em]">Verdict</span>
                                                <span className="h-px w-8 bg-white/10"></span>
                                            </div>
                                            <h2 className="text-5xl font-black tracking-tight mb-2 uppercase italic">{result.atsScore > 75 ? 'Recommended' : 'Action Required'}</h2>
                                            <p className="text-slate-400 text-xl font-medium tracking-tight">AI Detected: <span className="text-white font-bold">{result.roleType}</span></p>
                                        </div>
                                        <div className="flex gap-6 items-center">
                                            <div className="text-center group">
                                                <div className="text-6xl font-black text-white leading-none mb-2 glow-indigo group-hover:scale-110 transition-transform">{result.atsScore}</div>
                                                <div className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Global Rank</div>
                                            </div>
                                            <div className="w-px h-16 bg-white/10" />
                                            <div className="bg-emerald-500/10 border border-emerald-500/20 p-4 rounded-3xl">
                                                <div className="text-2xl font-black text-emerald-400 leading-none">{result.recruiterScore}%</div>
                                                <div className="text-[8px] font-black text-emerald-500 uppercase tracking-widest mt-1">Human Signal</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    {/* Format Audit */}
                                    <div className="glass-panel p-8 rounded-[32px]">
                                        <h3 className="text-lg font-bold mb-6 flex items-center gap-3 uppercase tracking-wider">
                                            <AlertTriangle className="text-amber-500" size={20} />
                                            Formatting Audit
                                        </h3>
                                        <div className="space-y-4">
                                            {result.issues.length === 0 ? (
                                                <div className="p-6 bg-emerald-500/5 rounded-2xl border border-emerald-500/10 text-emerald-400 text-sm font-medium italic">
                                                    Perfect formatting signature detected. High parser compatibility.
                                                </div>
                                            ) : (
                                                result.issues.map((issue, i) => (
                                                    <div key={i} className="p-5 bg-slate-900/40 rounded-2xl border border-white/5 hover:border-white/10 transition-all">
                                                        <div className="flex items-start gap-4">
                                                            <div className={`p-2 rounded-xl ${issue.type === 'BREAKING' ? 'bg-rose-500/10 text-rose-500' : 'bg-amber-500/10 text-amber-500'}`}>
                                                                {issue.type === 'BREAKING' ? <XCircle size={18} /> : <AlertTriangle size={18} />}
                                                            </div>
                                                            <div>
                                                                <h4 className="font-bold text-white mb-1">{issue.message}</h4>
                                                                <p className="text-xs text-slate-400 mb-3">{issue.detail}</p>
                                                                <div className="text-[10px] bg-indigo-500/5 p-3 rounded-xl border border-indigo-500/10 text-indigo-300 font-medium">
                                                                    <span className="font-black text-indigo-400 mr-2">FIX:</span>{issue.fix}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>

                                    {/* Semantic Signals */}
                                    <div className="glass-panel p-8 rounded-[32px]">
                                        <h3 className="text-lg font-bold mb-6 flex items-center gap-3 uppercase tracking-wider">
                                            <Target className="text-blue-500" size={20} />
                                            Semantic Density
                                        </h3>
                                        <div className="space-y-8">
                                            <div>
                                                <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Core Strengths ({result.keywordAnalysis.matches.length})</h4>
                                                <div className="flex flex-wrap gap-2">
                                                    {result.keywordAnalysis.matches.map(k => (
                                                        <span key={k} className="text-[10px] px-3 py-1.5 bg-emerald-500/5 text-emerald-400 border border-emerald-500/10 rounded-lg font-bold">
                                                            {k}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                            <div>
                                                <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-4">Missing Signals ({result.keywordAnalysis.missing.length})</h4>
                                                <div className="flex flex-wrap gap-2">
                                                    {result.keywordAnalysis.missing.map(k => (
                                                        <span key={k} className="text-[10px] px-3 py-1.5 bg-rose-500/5 text-rose-400 border border-rose-500/10 rounded-lg font-bold">
                                                            {k}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Action Matrix */}
                                <div className="glass-panel p-10 rounded-[40px] bg-gradient-to-br from-indigo-950/20 to-transparent border-indigo-500/20">
                                    <h3 className="text-2xl font-black mb-8 flex items-center gap-4 uppercase italic">
                                        <Zap className="text-indigo-400 fill-indigo-400 glow-indigo" size={24} />
                                        Optimization Matrix
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {result.actionPlan.map((step, i) => (
                                            <div key={i} className="flex items-center gap-5 p-5 bg-white/5 rounded-3xl border border-white/5 hover:bg-white/10 transition-all group">
                                                <div className="w-10 h-10 rounded-2xl border border-white/10 flex items-center justify-center text-xs font-black bg-indigo-500/5 text-indigo-400 group-hover:scale-110 transition-transform">
                                                    {i + 1}
                                                </div>
                                                <div className="flex-1">
                                                    <p className="text-sm font-bold text-white mb-1 uppercase tracking-tight">{step.task}</p>
                                                    <p className="text-[11px] text-slate-400 font-medium leading-relaxed">{step.fix}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                    <button
                                        onClick={() => setResult(null)}
                                        className="w-full mt-10 py-5 rounded-3xl border border-white/5 text-xs font-black uppercase tracking-[0.3em] hover:bg-rose-500/5 hover:text-rose-400 hover:border-rose-500/20 transition-all text-slate-500"
                                    >
                                        Initialize New Analysis Session
                                    </button>
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </main>
        </div>
    );
}

export default App;
