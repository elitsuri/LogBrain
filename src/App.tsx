import React, { useState, useEffect } from 'react';
import { 
  auth, db, googleProvider, signInWithPopup, signOut, onAuthStateChanged, 
  collection, query, where, onSnapshot, orderBy, addDoc, serverTimestamp, User,
  Timestamp
} from './firebase';
import { LogUploader } from './components/LogUploader';
import { LogExplorer } from './components/LogExplorer';
import { InsightsPanel } from './components/InsightsPanel';
import { analyzeLogs, LogEntry as AnalysisLogEntry } from './services/logBrainService';
import { Brain, LogOut, Github, Terminal, Activity, Shield, Database, LayoutDashboard, Settings, Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<any[]>([]);
  const [clusters, setClusters] = useState<any[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'logs' | 'insights'>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;

    const logsQuery = query(
      collection(db, 'logs'),
      where('userId', '==', user.uid),
      orderBy('timestamp', 'desc')
    );

    const clustersQuery = query(
      collection(db, 'clusters'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubLogs = onSnapshot(logsQuery, (snap) => {
      setLogs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubClusters = onSnapshot(clustersQuery, (snap) => {
      setClusters(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubLogs();
      unsubClusters();
    };
  }, [user]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = () => signOut(auth);

  const loadDemoLogs = () => {
    const demoLogs = `
[INFO] 2026-03-28 08:40:01 - User login successful: zelitesuri@gmail.com
[DEBUG] 2026-03-28 08:40:05 - Initializing database connection pool...
[INFO] 2026-03-28 08:40:10 - Database connected successfully.
[ERROR] 2026-03-28 08:40:15 - Failed to fetch user profile: Timeout after 5000ms
[ERROR] 2026-03-28 08:40:16 - Failed to fetch user profile: Timeout after 5000ms
[WARN] 2026-03-28 08:40:20 - Slow query detected: SELECT * FROM users WHERE active = true (850ms)
[ERROR] 2026-03-28 08:40:25 - Failed to fetch user profile: Timeout after 5000ms
[INFO] 2026-03-28 08:40:30 - Retrying profile fetch...
[DEBUG] 2026-03-28 08:40:35 - Cache miss for key: user_profile_123
[ERROR] 2026-03-28 08:40:40 - Connection reset by peer: api.internal.service:443
[ERROR] 2026-03-28 08:40:41 - Connection reset by peer: api.internal.service:443
[INFO] 2026-03-28 08:40:45 - System health check: OK
    `.trim();
    processLogs(demoLogs);
  };

  const processLogs = async (rawText: string) => {
    if (!user) return;
    setIsAnalyzing(true);

    try {
      // Basic parsing: split by lines and try to extract level
      const lines = rawText.split('\n').filter(l => l.trim());
      const parsedLogs: AnalysisLogEntry[] = lines.map(line => {
        const levelMatch = line.match(/ERROR|WARN|INFO|DEBUG/i);
        const level = levelMatch ? levelMatch[0].toLowerCase() : 'info';
        return {
          message: line,
          level,
          timestamp: new Date()
        };
      });

      // Analyze with Gemini
      const insights = await analyzeLogs(parsedLogs.slice(0, 50)); // Limit for demo

      // Save to Firestore
      for (const insight of insights) {
        const clusterRef = await addDoc(collection(db, 'clusters'), {
          title: insight.title,
          description: insight.description,
          rootCause: insight.rootCause,
          severity: insight.severity,
          count: insight.logs.length,
          userId: user.uid,
          createdAt: serverTimestamp()
        });

        for (const log of insight.logs) {
          await addDoc(collection(db, 'logs'), {
            message: log.message,
            level: log.level,
            timestamp: serverTimestamp(),
            userId: user.uid,
            clusterId: clusterRef.id
          });
        }
      }
      
      setActiveTab('insights');
    } catch (error) {
      console.error("Analysis failed:", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Brain className="h-12 w-12 text-primary animate-pulse" />
          <div className="h-1 w-32 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary animate-[loading_1.5s_ease-in-out_infinite]" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-6 font-sans overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,#1a1a1a_0%,transparent_70%)] opacity-50" />
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 text-center space-y-8 max-w-2xl"
        >
          <div className="flex justify-center">
            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl">
              <Brain className="h-16 w-16 text-primary" />
            </div>
          </div>
          
          <div className="space-y-4">
            <h1 className="text-6xl md:text-8xl font-black tracking-tighter uppercase italic leading-[0.85]">
              Log<span className="text-primary">Brain</span>
            </h1>
            <p className="text-xl text-white/60 font-serif italic">
              "Turn raw logs into actionable intelligence."
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8">
            <button
              onClick={handleLogin}
              className="w-full sm:w-auto px-8 py-4 bg-primary text-black font-bold rounded-full hover:scale-105 transition-transform flex items-center justify-center gap-2"
            >
              Get Started with Google
            </button>
            <a 
              href="https://github.com" 
              target="_blank" 
              className="w-full sm:w-auto px-8 py-4 bg-white/5 border border-white/10 rounded-full hover:bg-white/10 transition-colors flex items-center justify-center gap-2"
            >
              <Github className="h-5 w-5" />
              Documentation
            </a>
          </div>
        </motion.div>

        <div className="absolute bottom-12 left-0 right-0 flex justify-center gap-12 opacity-30">
          <div className="flex items-center gap-2 text-xs font-mono tracking-widest uppercase">
            <Shield className="h-4 w-4" /> Secure
          </div>
          <div className="flex items-center gap-2 text-xs font-mono tracking-widest uppercase">
            <Activity className="h-4 w-4" /> Real-time
          </div>
          <div className="flex items-center gap-2 text-xs font-mono tracking-widest uppercase">
            <Database className="h-4 w-4" /> Persistent
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F5F4] text-[#141414] font-sans flex">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 border-r border-[#141414]/10 bg-white p-6 space-y-8">
        <div className="flex items-center gap-3">
          <Brain className="h-8 w-8 text-primary" />
          <span className="text-xl font-black tracking-tighter uppercase italic">LogBrain</span>
        </div>

        <nav className="flex-1 space-y-1">
          <NavItem 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')}
            icon={<LayoutDashboard className="h-4 w-4" />}
            label="Dashboard"
          />
          <NavItem 
            active={activeTab === 'logs'} 
            onClick={() => setActiveTab('logs')}
            icon={<Terminal className="h-4 w-4" />}
            label="Log Explorer"
          />
          <NavItem 
            active={activeTab === 'insights'} 
            onClick={() => setActiveTab('insights')}
            icon={<Brain className="h-4 w-4" />}
            label="AI Insights"
          />
          <NavItem 
            active={false} 
            onClick={() => {}}
            icon={<Settings className="h-4 w-4" />}
            label="Settings"
          />
        </nav>

        <div className="pt-6 border-t border-[#141414]/10">
          <div className="flex items-center gap-3 mb-4">
            <img src={user.photoURL || ''} className="h-8 w-8 rounded-full border border-[#141414]/10" />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate">{user.displayName}</p>
              <p className="text-[10px] text-muted-foreground truncate">{user.email}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-widest border border-[#141414]/10 rounded-lg hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all"
          >
            <LogOut className="h-3 w-3" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between p-4 bg-white border-b border-[#141414]/10">
          <div className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-primary" />
            <span className="text-lg font-black tracking-tighter uppercase italic">LogBrain</span>
          </div>
          <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
            {isMobileMenuOpen ? <X /> : <Menu />}
          </button>
        </header>

        <div className="flex-1 overflow-auto p-4 md:p-8 space-y-8">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="space-y-8"
              >
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div className="space-y-1">
                    <h1 className="text-4xl font-black tracking-tighter uppercase italic">Control Center</h1>
                    <p className="text-muted-foreground font-serif italic text-lg">Analyze and monitor your system logs.</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button 
                      onClick={loadDemoLogs}
                      disabled={isAnalyzing}
                      className="px-4 py-2 bg-white border border-border rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-muted transition-all disabled:opacity-50"
                    >
                      Load Demo Logs
                    </button>
                    <StatCard label="Total Logs" value={logs.length} />
                    <StatCard label="Patterns" value={clusters.length} />
                    <StatCard label="Error Rate" value={`${Math.round((logs.filter(l => l.level === 'error').length / (logs.length || 1)) * 100)}%`} />
                  </div>
                </div>

                <LogUploader onLogsUploaded={processLogs} isAnalyzing={isAnalyzing} />

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Recent Activity</h3>
                    <div className="h-[400px]">
                      <LogExplorer logs={logs.slice(0, 10)} />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Top Insights</h3>
                    <InsightsPanel clusters={clusters.slice(0, 3)} onSelect={() => setActiveTab('insights')} />
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'logs' && (
              <motion.div 
                key="logs"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="h-full"
              >
                <LogExplorer logs={logs} />
              </motion.div>
            )}

            {activeTab === 'insights' && (
              <motion.div 
                key="insights"
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
              >
                <InsightsPanel clusters={clusters} onSelect={() => {}} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/50 lg:hidden"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              className="w-64 h-full bg-white p-6 space-y-8"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Brain className="h-6 w-6 text-primary" />
                  <span className="text-lg font-black tracking-tighter uppercase italic">LogBrain</span>
                </div>
                <button onClick={() => setIsMobileMenuOpen(false)}><X className="h-5 w-5" /></button>
              </div>
              <nav className="space-y-2">
                <MobileNavItem active={activeTab === 'dashboard'} onClick={() => { setActiveTab('dashboard'); setIsMobileMenuOpen(false); }} label="Dashboard" />
                <MobileNavItem active={activeTab === 'logs'} onClick={() => { setActiveTab('logs'); setIsMobileMenuOpen(false); }} label="Logs" />
                <MobileNavItem active={activeTab === 'insights'} onClick={() => { setActiveTab('insights'); setIsMobileMenuOpen(false); }} label="Insights" />
              </nav>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NavItem({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all",
        active 
          ? "bg-primary text-black shadow-lg shadow-primary/20" 
          : "text-muted-foreground hover:bg-muted hover:text-[#141414]"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function MobileNavItem({ active, onClick, label }: { active: boolean, onClick: () => void, label: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full text-left px-4 py-3 rounded-lg font-bold",
        active ? "bg-primary text-black" : "text-muted-foreground"
      )}
    >
      {label}
    </button>
  );
}

function StatCard({ label, value }: { label: string, value: string | number }) {
  return (
    <div className="bg-white border border-[#141414]/10 p-4 rounded-xl min-w-[120px] shadow-sm">
      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">{label}</p>
      <p className="text-2xl font-black tracking-tighter italic">{value}</p>
    </div>
  );
}
