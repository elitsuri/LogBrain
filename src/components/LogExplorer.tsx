import React, { useState } from 'react';
import { Search, Filter, ChevronDown, ChevronUp, AlertCircle, Info, AlertTriangle, Bug } from 'lucide-react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

interface Log {
  id: string;
  message: string;
  level: string;
  timestamp: any;
}

interface LogExplorerProps {
  logs: Log[];
}

export function LogExplorer({ logs }: LogExplorerProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filteredLogs = logs.filter(log => {
    const matchesSearch = log.message.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter ? log.level === filter : true;
    return matchesSearch && matchesFilter;
  });

  const getLevelIcon = (level: string) => {
    switch (level.toLowerCase()) {
      case 'error': return <AlertCircle className="h-4 w-4 text-destructive" />;
      case 'warn': return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'debug': return <Bug className="h-4 w-4 text-blue-500" />;
      default: return <Info className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getLevelColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'error': return "bg-destructive/10 text-destructive border-destructive/20";
      case 'warn': return "bg-yellow-500/10 text-yellow-600 border-yellow-500/20";
      case 'debug': return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      default: return "bg-muted text-muted-foreground border-border";
    }
  };

  return (
    <div className="flex flex-col h-full bg-background border border-border rounded-xl overflow-hidden shadow-sm">
      <div className="p-4 border-b border-border bg-muted/30 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold tracking-tight flex items-center gap-2">
            <Search className="h-5 w-5 text-muted-foreground" />
            Log Explorer
          </h2>
          <span className="text-xs font-mono text-muted-foreground bg-muted px-2 py-1 rounded border border-border">
            {filteredLogs.length} entries
          </span>
        </div>
        
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search logs..."
              className="w-full pl-9 pr-4 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-1">
            {['error', 'warn', 'info', 'debug'].map((lvl) => (
              <button
                key={lvl}
                onClick={() => setFilter(filter === lvl ? null : lvl)}
                className={cn(
                  "px-3 py-2 rounded-lg text-xs font-medium border transition-all capitalize",
                  filter === lvl 
                    ? getLevelColor(lvl)
                    : "bg-background border-border text-muted-foreground hover:bg-muted"
                )}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 bg-muted/50 backdrop-blur-sm z-10 border-b border-border">
            <tr className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
              <th className="px-4 py-3 w-12">Level</th>
              <th className="px-4 py-3 w-40">Timestamp</th>
              <th className="px-4 py-3">Message</th>
              <th className="px-4 py-3 w-12"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredLogs.map((log) => (
              <React.Fragment key={log.id}>
                <tr 
                  className={cn(
                    "group hover:bg-muted/50 transition-colors cursor-pointer text-sm font-mono",
                    expandedId === log.id && "bg-muted/30"
                  )}
                  onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
                >
                  <td className="px-4 py-3">
                    <div className="flex justify-center">
                      {getLevelIcon(log.level)}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                    {log.timestamp?.toDate ? format(log.timestamp.toDate(), 'HH:mm:ss.SSS') : 'N/A'}
                  </td>
                  <td className="px-4 py-3 truncate max-w-[400px]">
                    {log.message}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {expandedId === log.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </td>
                </tr>
                {expandedId === log.id && (
                  <tr className="bg-muted/20">
                    <td colSpan={4} className="px-8 py-4">
                      <div className="bg-background border border-border rounded-lg p-4 space-y-2 shadow-inner">
                        <div className="flex items-center justify-between text-[10px] uppercase font-bold text-muted-foreground border-b border-border pb-2">
                          <span>Full Log Entry</span>
                          <span>ID: {log.id}</span>
                        </div>
                        <pre className="text-xs whitespace-pre-wrap break-all leading-relaxed font-mono">
                          {log.message}
                        </pre>
                        <div className="pt-4 flex gap-4 text-[10px] text-muted-foreground italic">
                          <span>Level: {log.level.toUpperCase()}</span>
                          <span>Time: {log.timestamp?.toDate ? format(log.timestamp.toDate(), 'yyyy-MM-dd HH:mm:ss.SSS') : 'N/A'}</span>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
            {filteredLogs.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-12 text-center text-muted-foreground italic">
                  No logs found matching your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
