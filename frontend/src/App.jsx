  import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Compass,
  Database,
  ExternalLink,
  Flame,
  Globe2,
  GraduationCap,
  HeartHandshake,
  Layers,
  LogOut,
  MapPin,
  MessageSquare,
  PlusCircle,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  ThumbsUp,
  TrendingUp,
  UserRound,
  Users
} from 'lucide-react';
import GisMap from './components/GisMap';
import LoginPage from './LoginPage';
const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
function Dashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [problems, setProblems] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [stats, setStats] = useState(null);
  const [dbStatus, setDbStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedProblem, setSelectedProblem] = useState(null);
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Citizen Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Water & Sanitation',
    urgency: 'Medium',
    location_name: '',
    latitude: 28.6250,
    longitude: 77.2100,
    citizen_name: '',
    citizen_contact: ''
  });
  const [aiPreview, setAiPreview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Proposal Modal State
  const [proposalModal, setProposalModal] = useState(null);
  const [proposalData, setProposalData] = useState({
    solver_name: '',
    solver_type: 'University / Academia',
    proposal_title: '',
    proposal_details: '',
    estimated_cost: '',
    estimated_timeline: '3-4 Weeks'
  });

  // Fetch all initial data
  const loadData = async () => {
    try {
      setLoading(true);
      const [probRes, alertRes, statsRes, dbRes] = await Promise.all([
        fetch(`${API_BASE_URL}/api/problems`),
        fetch(`${API_BASE_URL}/api/alerts`),
        fetch(`${API_BASE_URL}/api/stats`),
        fetch(`${API_BASE_URL}/api/stats/db-status`)
      ]);

    const parseJson = async (res) => {
    const text = await res.text();
    return text ? JSON.parse(text) : {};
    };
    const [probData, alertData, statsData, dbData] = await Promise.all([
      parseJson(probRes),
      parseJson(alertRes),
      parseJson(statsRes),
      parseJson(dbRes)
    ]);

    if (probData.success) setProblems(probData.data);
    if (alertData.success) setAlerts(alertData.data);
    if (statsData.success) setStats(statsData.stats);
    if (dbData.success) setDbStatus(dbData.status);
    } catch (err) {
      console.error('Failed to connect to backend API:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 20000); // Polling every 20s
    return () => clearInterval(interval);
  }, []);

  // AI Live Prediction Effect as user types
  useEffect(() => {
    if (formData.title.length > 5 || formData.description.length > 10) {
      const text = `${formData.title} ${formData.description}`.toLowerCase();
      let urgencyScore = 45;
      let matchedSolver = 'Academic Research Wing & Local Industry';
      let autoCategory = formData.category;

      if (text.includes('water') || text.includes('drain') || text.includes('pipe') || text.includes('sewage')) {
        autoCategory = 'Water & Sanitation';
        matchedSolver = 'Civil & Environmental Engineering Labs + Water Board';
      } else if (text.includes('pothole') || text.includes('road') || text.includes('accident') || text.includes('bridge')) {
        autoCategory = 'Roads & Infrastructure';
        matchedSolver = 'Structural Engineering Faculty & PWD Contractor';
      } else if (text.includes('garbage') || text.includes('smoke') || text.includes('smog') || text.includes('pollution')) {
        autoCategory = 'Environment & Pollution';
        matchedSolver = 'CleanTech Recycling Startups + Env. Sciences Dept';
      } else if (text.includes('doctor') || text.includes('clinic') || text.includes('hospital') || text.includes('illness')) {
        autoCategory = 'Healthcare & Hygiene';
        matchedSolver = 'Medical College Community Health Cell';
      }

      if (text.includes('danger') || text.includes('death') || text.includes('flood') || text.includes('critical') || text.includes('emergency')) {
        urgencyScore = 90;
      } else if (text.includes('severe') || text.includes('accident') || text.includes('illness') || text.includes('leak')) {
        urgencyScore = 75;
      }

      setAiPreview({
        category: autoCategory,
        urgencyScore,
        matchedSolver,
        urgencyBadge: urgencyScore >= 80 ? 'Critical' : urgencyScore >= 60 ? 'High' : 'Medium'
      });
    } else {
      setAiPreview(null);
    }
  }, [formData.title, formData.description, formData.category]);

  // Handle Problem Submission
  const handleProblemSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitSuccess(false);

    try {
      const res = await fetch(`${API_BASE_URL}/api/problems`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const text = await res.text();
      const data = text ? JSON.parse(text) : {};
      if(!res.ok){
        throw new Error(data.message || `server error: ${res.status}`);
      }
      if (data.success) {
        setSubmitSuccess(true);
        setFormData({
          title: '',
          description: '',
          category: 'Water & Sanitation',
          urgency: 'Medium',
          location_name: '',
          latitude: 28.6250,
          longitude: 77.2100,
          citizen_name: '',
          citizen_contact: ''
        });
        loadData();
        setTimeout(() => setSubmitSuccess(false), 5000);
      }
    } catch (err) {
      alert('Failed to submit: ' + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Upvote Problem
  const handleUpvote = async (id, e) => {
    e.stopPropagation();
    try {
      const res = await fetch(`${API_BASE_URL}/api/problems/${id}/upvote`, { method: 'POST' });
      const text = await res.text();
      const data = text ? JSON.parse(text) : {};
      if (data.success) {
        setProblems(prev => prev.map(p => p.id === id ? { ...p, upvotes: p.upvotes + 1 } : p));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Submit Solution Proposal
  const handleProposalSubmit = async (e) => {
    e.preventDefault();
    if (!proposalModal) return;

    try {
      const res = await fetch(`${API_BASE_URL}/api/solutions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problem_id: proposalModal.id,
          ...proposalData
        })
      });
      const text = await res.text();
      const data = text ? JSON.parse(text) : {};
      if(!res.ok){
        throw new Error(data.message || `server error: ${res.status}`);
      }
      if (data.success) {
        alert('Solution proposal submitted successfully! Problem moved to Matched state.');
        setProposalModal(null);
        setProposalData({
          solver_name: '',
          solver_type: 'University / Academia',
          proposal_title: '',
          proposal_details: '',
          estimated_cost: '',
          estimated_timeline: '3-4 Weeks'
        });
        loadData();
      }
    } catch (err) {
      alert('Submission failed: ' + err.message);
    }
  };

  // Simulate Hazard Event
  const handleSimulateHazard = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/alerts/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'Simulated Urban Waterlogging Hazard (IMD SACHET Alert)',
          severity: 'Warning',
          category: 'Weather Hazard',
          region: 'Connaught Place & Ring Road Metro Sector',
          latitude: 28.6315,
          longitude: 77.2167,
          description: 'Excessive rainwater flow detected. S3 alert triggered to redirect municipal pumps and caution citizens.'
        })
      });
      const text = await res.text();
      const data = text ? JSON.parse(text) : {};
      if (data.success) {
        alert('Hazard simulation alert broadcasted! Check GIS Map.');
        loadData();
        setActiveTab('gis');
      }
    } catch (err) {
      alert('Error triggering simulation: ' + err.message);
    }
  };

  // Filtered problems list
  const filteredProblems = problems.filter(p => {
    const matchCategory = filterCategory === 'All' || p.category === filterCategory;
    const matchStatus = filterStatus === 'All' || p.status === filterStatus;
    const matchSearch = !searchQuery ||
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.location_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchStatus && matchSearch;
  });

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
      {/* Top Banner & Header */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/25">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-lg sm:text-xl tracking-tight text-white">
                  SocioSolve System <span className="text-blue-400 font-black">(S3)</span>
                </h1>
                <span className="bg-blue-900/60 text-blue-300 text-[11px] font-semibold px-2 py-0.5 rounded-full border border-blue-700/50">
                  Team ID: GI2026030
                </span>
              </div>
              <p className="text-xs text-slate-400">
                A digital platform to solve societal challenges through academia & industry collaboration
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 text-right">
              <UserRound className="w-4 h-4 text-blue-300" />
              <div>
                <p className="text-xs font-semibold text-slate-100">{user.name}</p>
                <p className="text-[10px] text-slate-400">{user.email}</p>
              </div>
            </div>
            <button
              onClick={onLogout}
              className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-700"
              type="button"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>

          {/* Database Live Badge */}
          {/* <div className="flex items-center gap-2.5">
            <div className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 flex items-center gap-2 text-xs">
              <Database className={`w-3.5 h-3.5 ${dbStatus?.connected ? 'text-emerald-400' : 'text-amber-400'}`} />
              <div className="flex flex-col">
                <span className="font-semibold text-slate-200">
                  DB: {dbStatus?.type || 'Connecting...'}
                </span>
                <span className="text-[10px] text-slate-400">
                  Backend API: http://localhost:5000
                </span>
              </div>
              <div className={`w-2 h-2 rounded-full ${dbStatus?.connected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`}></div>
            </div>

            <button
              onClick={loadData}
              title="Refresh Data"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div> */}
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-800">
          <nav className="flex space-x-1 sm:space-x-4 overflow-x-auto py-2 text-xs sm:text-sm font-medium">
            {[
              { id: 'overview', label: 'Home & Workflow', icon: Globe2 },
              { id: 'report', label: 'Report Problem (Citizen)', icon: PlusCircle },
              { id: 'gis', label: 'GIS Map & Explorer', icon: MapPin },
              { id: 'solvers', label: 'Academia & Industry Hub', icon: GraduationCap },
              { id: 'alerts', label: 'Early Warnings & Alerts', icon: ShieldAlert }
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg whitespace-nowrap transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-sm font-semibold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">

        {/* TAB 1: OVERVIEW & WORKFLOW */}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            {/* Hero Card */}
            <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-slate-900 rounded-2xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
              <div className="max-w-2xl relative z-10">
                <span className="inline-block bg-blue-500/30 text-blue-200 text-xs font-semibold px-3 py-1 rounded-full border border-blue-400/30 mb-3">
                  SocioSolve System (S3) • Project Prototype
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight mb-3">
                  Connecting Societal Challenges with Academia & Industry
                </h2>
                <p className="text-blue-100 text-sm sm:text-base leading-relaxed mb-6">
                  Empowering citizens to report real-world community issues, categorizing them using AI,
                  and smart-matching with universities and industries to engineer and track sustainable solutions.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    onClick={() => setActiveTab('report')}
                    className="bg-white text-blue-900 font-bold px-5 py-2.5 rounded-xl shadow hover:bg-blue-50 transition flex items-center gap-2 text-sm"
                  >
                    <PlusCircle className="w-4 h-4" /> Report a Problem
                  </button>
                  <button
                    onClick={() => setActiveTab('gis')}
                    className="bg-blue-800/80 hover:bg-blue-800 text-white font-semibold px-5 py-2.5 rounded-xl border border-blue-500/40 transition flex items-center gap-2 text-sm"
                  >
                    <MapPin className="w-4 h-4" /> View GIS Live Map
                  </button>
                </div>
              </div>
              <div className="hidden lg:block absolute -right-10 -bottom-10 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
            </div>

            {/* KPI Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Layers className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-800">{stats?.totalReported ?? problems.length}</div>
                  <div className="text-xs text-slate-500">Reported Issues</div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-800">{stats?.inProgress ?? 1}</div>
                  <div className="text-xs text-slate-500">In Implementation</div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-800">{stats?.resolved ?? 0}</div>
                  <div className="text-xs text-slate-500">Resolved & Verified</div>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-800">{stats?.partnerInstitutions ?? 14}</div>
                  <div className="text-xs text-slate-500">Universities & Labs</div>
                </div>
              </div>
            </div>

            {/* Implementation Flow Architecture (from Slide 2 & 3) */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <h3 className="font-bold text-lg text-slate-800 mb-1 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-blue-600" />
                SocioSolve System (S3) End-to-End Implementation Flow
              </h3>
              <p className="text-xs text-slate-500 mb-6">
                Directly reflecting Slide 2 & 3 architecture: Citizen Reporting → AI Analysis → Solver Matching → Action Layer → Impact Verification
              </p>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {[
                  {
                    step: '1',
                    title: 'Citizen Input',
                    desc: 'Citizens submit ground issues with location, description & media',
                    badge: 'Input Layer',
                    color: 'blue'
                  },
                  {
                    step: '2',
                    title: 'AI Analysis',
                    desc: 'Automated NLP categorizes problem & computes urgency score (1-100)',
                    badge: 'Intelligence Layer',
                    color: 'indigo'
                  },
                  {
                    step: '3',
                    title: 'Smart Matching',
                    desc: 'Algorithm matches issue to specialized university departments & industries',
                    badge: 'Algorithm',
                    color: 'amber'
                  },
                  {
                    step: '4',
                    title: 'Solution Design',
                    desc: 'Academia & industry partners submit prototype proposals & commence work',
                    badge: 'Action Layer',
                    color: 'emerald'
                  },
                  {
                    step: '5',
                    title: 'Impact Tracking',
                    desc: 'Transparent verification of resolved issue with citizen ratings',
                    badge: 'Outcome Layer',
                    color: 'teal'
                  }
                ].map((item, idx) => (
                  <div key={idx} className="bg-slate-50 p-4 rounded-xl border border-slate-200 relative flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="w-6 h-6 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center">
                          {item.step}
                        </span>
                        <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600">
                          {item.badge}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-slate-800 mb-1">{item.title}</h4>
                      <p className="text-xs text-slate-600 leading-snug">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CITIZEN PROBLEM SUBMISSION */}
        {activeTab === 'report' && (
          <div className="max-w-3xl mx-auto">
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center">
                  <PlusCircle className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">Citizen Problem Reporting Portal</h2>
                  <p className="text-xs text-slate-500">
                    Report local societal problems. Backend AI automatically categorizes and matches solvers.
                  </p>
                </div>
              </div>

              {submitSuccess && (
                <div className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center gap-3 text-sm animate-fade-in">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <b>Problem successfully saved to Database!</b> Backend AI has analyzed the report and mapped it to the solver repository.
                  </div>
                </div>
              )}

              <form onSubmit={handleProblemSubmit} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Problem Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g., Contaminated Drinking Water Pipeline Rupture"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Category *
                    </label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
                    >
                      <option value="Water & Sanitation">Water & Sanitation</option>
                      <option value="Roads & Infrastructure">Roads & Infrastructure</option>
                      <option value="Environment & Pollution">Environment & Pollution</option>
                      <option value="Healthcare & Hygiene">Healthcare & Hygiene</option>
                      <option value="Disaster & Emergency Alert">Disaster & Emergency Alert</option>
                      <option value="Energy & Power Grid">Energy & Power Grid</option>
                      <option value="Community & Social Welfare">Community & Social Welfare</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Urgency Level
                    </label>
                    <select
                      value={formData.urgency}
                      onChange={(e) => setFormData({ ...formData, urgency: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm bg-white"
                    >
                      <option value="Low">Low - Community Improvement</option>
                      <option value="Medium">Medium - Regular Attention</option>
                      <option value="High">High - Safety Hazard</option>
                      <option value="Critical">Critical - Immediate Life/Health Risk</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Detailed Problem Description *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Provide specific details about the issue, affected community members, duration of problem..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  ></textarea>
                </div>

                {/* AI Realtime Preview Box */}
                {aiPreview && (
                  <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                        <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                        AI Real-Time Analysis Preview
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-600 text-white">
                        Urgency Score: {aiPreview.urgencyScore}/100
                      </span>
                    </div>
                    <div className="text-xs text-blue-800 space-y-1">
                      <div><b>Auto-detected Category:</b> {aiPreview.category}</div>
                      <div><b>AI Recommended Solver:</b> {aiPreview.matchedSolver}</div>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Location Name / Landmark *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.location_name}
                    onChange={(e) => setFormData({ ...formData, location_name: e.target.value })}
                    placeholder="e.g., Near Municipal School, Ward 12, Rohini"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      GIS Latitude
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={formData.latitude}
                      onChange={(e) => setFormData({ ...formData, latitude: parseFloat(e.target.value) })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      GIS Longitude
                    </label>
                    <input
                      type="number"
                      step="0.0001"
                      value={formData.longitude}
                      onChange={(e) => setFormData({ ...formData, longitude: parseFloat(e.target.value) })}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={formData.citizen_name}
                      onChange={(e) => setFormData({ ...formData, citizen_name: e.target.value })}
                      placeholder="e.g., Ayush Singh"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                      Contact / Email
                    </label>
                    <input
                      type="text"
                      value={formData.citizen_contact}
                      onChange={(e) => setFormData({ ...formData, citizen_contact: e.target.value })}
                      placeholder="e.g., ayush@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl transition shadow-md flex items-center justify-center gap-2 mt-4 text-sm"
                >
                  {submitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" /> Saving to Database & Analyzing...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" /> Submit Problem & Trigger AI Pipeline
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 3: GIS MAP & PROBLEM FEED */}
        {activeTab === 'gis' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-800">GIS Risk & Problem Map</h2>
                <p className="text-xs text-slate-500">
                  Interactive geospatial mapping of citizen reports, severity zones, and active alerts
                </p>
              </div>

              {/* Search & Filters */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search issues, ward..."
                    className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:ring-2 focus:ring-blue-500 outline-none w-48"
                  />
                </div>

                <select
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="All">All Categories</option>
                  <option value="Water & Sanitation">Water & Sanitation</option>
                  <option value="Roads & Infrastructure">Roads & Infrastructure</option>
                  <option value="Environment & Pollution">Environment & Pollution</option>
                  <option value="Healthcare & Hygiene">Healthcare & Hygiene</option>
                </select>

                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                >
                  <option value="All">All Statuses</option>
                  <option value="Reported">Reported</option>
                  <option value="Matched">Matched</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                </select>
              </div>
            </div>

            {/* GIS Interactive Map Component */}
            <div className="h-[440px]">
              <GisMap
                problems={filteredProblems}
                alerts={alerts}
                onSelectProblem={(prob) => setSelectedProblem(prob)}
              />
            </div>

            {/* Problem Feed Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {filteredProblems.map((prob) => {
                const isCritical = prob.urgency === 'Critical';
                const isHigh = prob.urgency === 'High';

                return (
                  <div
                    key={prob.id}
                    className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                          isCritical
                            ? 'bg-red-100 text-red-700 border border-red-200'
                            : isHigh
                            ? 'bg-amber-100 text-amber-700 border border-amber-200'
                            : 'bg-blue-100 text-blue-700 border border-blue-200'
                        }`}>
                          {prob.urgency} Urgency
                        </span>

                        <span className={`text-[11px] font-medium px-2 py-0.5 rounded ${
                          prob.status === 'Resolved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : prob.status === 'In Progress'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}>
                          {prob.status}
                        </span>
                      </div>

                      <h3 className="font-bold text-sm text-slate-800 line-clamp-1 mb-1">
                        {prob.title}
                      </h3>

                      <p className="text-xs text-slate-600 line-clamp-3 mb-3">
                        {prob.description}
                      </p>

                      <div className="text-xs text-slate-500 flex items-center gap-1.5 mb-2">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{prob.location_name}</span>
                      </div>

                      {/* AI Matched Solver Info */}
                      {prob.matched_solver_type && (
                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700 mb-3">
                          <span className="font-semibold text-blue-700 block">AI Recommended Solver:</span>
                          <span className="truncate block">{prob.matched_solver_type}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                      <button
                        onClick={(e) => handleUpvote(prob.id, e)}
                        className="flex items-center gap-1.5 text-slate-600 hover:text-blue-600 font-semibold px-2.5 py-1 rounded bg-slate-100 hover:bg-blue-50 transition"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>{prob.upvotes || 0} Upvotes</span>
                      </button>

                      <button
                        onClick={() => {
                          setProposalModal(prob);
                          setProposalData(prev => ({ ...prev, proposal_title: `Solution for: ${prob.title}` }));
                        }}
                        className="text-blue-600 hover:text-blue-800 font-semibold flex items-center gap-1"
                      >
                        Propose Solution &rarr;
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: SOLVER HUB (UNIVERSITIES & INDUSTRIES) */}
        {activeTab === 'solvers' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <GraduationCap className="w-6 h-6 text-indigo-600" />
                  Academia & Industry Action Layer
                </h2>
                <p className="text-xs text-slate-500">
                  Universities, research students, and industry partners pick up verified societal challenges and develop prototypes
                </p>
              </div>

              <div className="text-xs bg-indigo-50 border border-indigo-200 text-indigo-900 px-3.5 py-2 rounded-xl">
                <b>14 Institutions Connected</b> • Open for Student Capstone Projects & CSR Funding
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Needs Solver Column */}
              <div className="lg:col-span-2 space-y-4">
                <h3 className="font-bold text-sm text-slate-700 uppercase tracking-wide">
                  Open Challenges Awaiting Solutions ({problems.filter(p => p.status === 'Reported' || p.status === 'Matched').length})
                </h3>

                {problems.filter(p => p.status === 'Reported' || p.status === 'Matched').map((prob) => (
                  <div key={prob.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded uppercase">
                          {prob.category}
                        </span>
                        <h4 className="font-bold text-slate-800 mt-1">{prob.title}</h4>
                      </div>
                      <span className="text-xs font-bold bg-amber-100 text-amber-800 px-2 py-1 rounded">
                        Urgency: {prob.ai_urgency_score || 70}/100
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 mb-3">{prob.description}</p>

                    <div className="bg-indigo-50/70 p-3 rounded-lg border border-indigo-100 text-xs text-indigo-900 mb-3">
                      <b>AI Recommended Partner:</b> {prob.matched_solver_type || 'Civil / Environmental Engineering Labs'}
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <span className="text-xs text-slate-500">📍 {prob.location_name}</span>
                      <button
                        onClick={() => {
                          setProposalModal(prob);
                          setProposalData(prev => ({ ...prev, proposal_title: `Implementation Plan for ${prob.title}` }));
                        }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-lg transition shadow-sm"
                      >
                        Submit Technical Proposal
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* University & Industry Partners Showcase */}
              <div className="space-y-4">
                <h3 className="font-bold text-sm text-slate-700 uppercase tracking-wide">
                  Participating Solver Network
                </h3>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3">
                  {[
                    { name: 'State Technical University', role: 'Civil & Environmental Labs', icon: GraduationCap },
                    { name: 'National Institute of Tech (NIT)', role: 'IoT Sensors & Water Analysis', icon: GraduationCap },
                    { name: 'CleanTech Infra Corp', role: 'Recycling & Polymer Road Fillers', icon: Users },
                    { name: 'Smart Power Solutions', role: 'Solar Microgrids & Battery Backup', icon: Users },
                    { name: 'Disaster Relief Volunteers', role: 'Field Deployment & Verification', icon: HeartHandshake }
                  ].map((partner, i) => {
                    const Icon = partner.icon;
                    return (
                      <div key={i} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="text-xs">
                          <div className="font-bold text-slate-800">{partner.name}</div>
                          <div className="text-slate-500">{partner.role}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: EARLY WARNING & ALERTS (NDMA / IMD) */}
        {activeTab === 'alerts' && (
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  <ShieldAlert className="w-6 h-6 text-red-600" />
                  Early Warning & Emergency Hazard Pipeline
                </h2>
                <p className="text-xs text-slate-500">
                  Slide 4 & 6: Automated alert pipeline, NDMA SACHET protocol integration, and GIS geo-alerts
                </p>
              </div>

              <button
                onClick={handleSimulateHazard}
                className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md transition flex items-center gap-2"
              >
                <Flame className="w-4 h-4" /> Simulate Hazard Event (Slide 6)
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {alerts.map((alert) => (
                <div key={alert.id} className="bg-white p-5 rounded-xl border-l-4 border-l-red-500 border border-slate-200 shadow-sm">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold bg-red-100 text-red-800 px-2.5 py-0.5 rounded-full uppercase">
                      {alert.severity} Alert
                    </span>
                    <span className="text-xs text-slate-400">
                      {new Date(alert.created_at || Date.now()).toLocaleTimeString()}
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-800 text-sm mb-1">{alert.title}</h3>
                  <p className="text-xs text-slate-600 mb-3">{alert.description}</p>

                  <div className="text-xs text-slate-500 flex items-center justify-between pt-2 border-t border-slate-100">
                    <span>📍 {alert.region}</span>
                    <span className="text-emerald-600 font-semibold">● Broadcasting to GIS Map</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </main>

      {/* PROPOSAL MODAL */}
      {proposalModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="font-bold text-lg text-slate-800 mb-1">
              Submit Solution Proposal
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Responding to: <b>{proposalModal.title}</b>
            </p>

            <form onSubmit={handleProposalSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Organization / Institution Name *</label>
                <input
                  type="text"
                  required
                  value={proposalData.solver_name}
                  onChange={(e) => setProposalData({ ...proposalData, solver_name: e.target.value })}
                  placeholder="e.g., Delhi Tech University Civil Eng Wing"
                  className="w-full p-2.5 border rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Institution Type</label>
                <select
                  value={proposalData.solver_type}
                  onChange={(e) => setProposalData({ ...proposalData, solver_type: e.target.value })}
                  className="w-full p-2.5 border rounded-lg bg-white"
                >
                  <option value="University / Academia">University / Academia</option>
                  <option value="Industry / Corporate">Industry / Corporate</option>
                  <option value="NGO / Community">NGO / Community</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Technical Solution Title *</label>
                <input
                  type="text"
                  required
                  value={proposalData.proposal_title}
                  onChange={(e) => setProposalData({ ...proposalData, proposal_title: e.target.value })}
                  placeholder="e.g., High-grade Epoxy Cold-Polymer Asphalt Overlay"
                  className="w-full p-2.5 border rounded-lg"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Proposed Execution Plan *</label>
                <textarea
                  rows={3}
                  required
                  value={proposalData.proposal_details}
                  onChange={(e) => setProposalData({ ...proposalData, proposal_details: e.target.value })}
                  placeholder="Outline the technical strategy, required tools, testing methodology..."
                  className="w-full p-2.5 border rounded-lg"
                ></textarea>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Estimated Budget</label>
                  <input
                    type="text"
                    value={proposalData.estimated_cost}
                    onChange={(e) => setProposalData({ ...proposalData, estimated_cost: e.target.value })}
                    placeholder="e.g., ₹25,000 (Grant)"
                    className="w-full p-2.5 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Estimated Timeline</label>
                  <input
                    type="text"
                    value={proposalData.estimated_timeline}
                    onChange={(e) => setProposalData({ ...proposalData, estimated_timeline: e.target.value })}
                    placeholder="e.g., 2 Weeks"
                    className="w-full p-2.5 border rounded-lg"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setProposalModal(null)}
                  className="px-4 py-2 rounded-lg border text-slate-600 hover:bg-slate-50 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                >
                  Submit Proposal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 text-xs py-6 border-t border-slate-800 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-bold text-white">SocioSolve System (S3)</span> • Team ID: GI2026030
            <div className="text-[11px] text-slate-500">
              Developed by Ayush Singh & Hariom Jee Rai
            </div>
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span></span>
            <span>
              <a href="www.linkedin.com/in/ayush-singh-b414b1428" target="_blank" rel="noopener noreferrer" className="hover:text-blue-500 transition">
                LinkedIn
              </a>
            </span>
            <span>
              <a href="https://github.com/Ayushsingh-12" target="_blank" rel="noopener noreferrer" className="hover:text-blue-500 transition">
                GitHub
              </a>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    async function checkSession() {
      if (new URLSearchParams(window.location.hash.slice(1)).has('reset')) {
        setAuthReady(true);
        return;
      }

      try {
        const response = await fetch('/api/auth/me', { credentials: 'same-origin' });
        if (response.status === 401) {
          setUser(null);
          return;
        }
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.error || 'Unable to verify your sign-in.');
        }
        setUser(result.user);
      } catch (error) {
        setAuthError(error instanceof TypeError
          ? 'Could not connect to SocioSolve. Check that the backend server is running.'
          : error.message);
      } finally {
        setAuthReady(true);
      }
    }

    checkSession();
  }, []);

  async function handleLogout() {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'same-origin'
      });
      if (!response.ok) throw new Error('The server could not end your session. Please try again.');
      setUser(null);
    } catch (error) {
      window.alert(error.message);
    }
  }

  if (!authReady) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-950 text-sm text-slate-300">
        Checking your session…
      </main>
    );
  }

  if (!user) {
    return <LoginPage initialError={authError} onAuthenticated={setUser} />;
  }

  return <Dashboard onLogout={handleLogout} user={user} />;
}
