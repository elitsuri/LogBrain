import React from 'react';
import { Brain, AlertCircle, TrendingUp, Zap, ChevronRight, ShieldAlert } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

interface Cluster {
  id: string;
  title: string;
  description: string;
  rootCause: string;
  severity: "low" | "medium" | "high" | "critical";
  count: number;
}

interface InsightsPanelProps {
  clusters: Cluster[];
  onSelect: (cluster: Cluster) => void;
}

export function InsightsPanel({ clusters, onSelect }: InsightsPanelProps) {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return "text-red-600 bg-red-50 border-red-100";
      case 'high': return "text-orange-600 bg-orange-50 border-orange-100";
      case 'medium': return "text-yellow-600 bg-yellow-50 border-yellow-100";
      default: return "text-blue-600 bg-blue-50 border-blue-100";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold tracking-tight flex items-center gap-2">
          <Brain className="h-6 w-6 text-primary" />
          AI Insights
        </h2>
        <div className="flex gap-2">
          <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-muted-foreground bg-muted px-2 py-1 rounded border border-border">
            <TrendingUp className="h-3 w-3" />
            {clusters.length} Patterns Detected
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {clusters.map((cluster, idx) => (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.1 }}
            key={cluster.id}
            onClick={() => onSelect(cluster)}
            className="group relative bg-background border border-border rounded-xl p-5 hover:border-primary/50 hover:shadow-md transition-all cursor-pointer overflow-hidden"
          >
            <div className={cn(
              "absolute top-0 right-0 w-1.5 h-full",
              cluster.severity === 'critical' ? "bg-red-500" : 
              cluster.severity === 'high' ? "bg-orange-500" :
              cluster.severity === 'medium' ? "bg-yellow-500" : "bg-blue-500"
            )} />
            
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-3 flex-1">
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border",
                    getSeverityColor(cluster.severity)
                  )}>
                    {cluster.severity}
                  </span>
                  <span className="text-xs font-mono text-muted-foreground">
                    {cluster.count} occurrences
                  </span>
                </div>
                
                <h3 className="text-lg font-bold group-hover:text-primary transition-colors">
                  {cluster.title}
                </h3>
                
                <p className="text-sm text-muted-foreground line-clamp-2 italic font-serif">
                  {cluster.description}
                </p>

                <div className="pt-2 flex items-center gap-2 text-xs font-medium text-primary">
                  <Zap className="h-3 w-3" />
                  Root Cause: {cluster.rootCause}
                </div>
              </div>
              
              <div className="p-2 rounded-full bg-muted group-hover:bg-primary/10 transition-colors">
                <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary" />
              </div>
            </div>
          </motion.div>
        ))}

        {clusters.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 bg-muted/20 rounded-xl border border-dashed border-border">
            <ShieldAlert className="h-12 w-12 text-muted-foreground/30" />
            <div className="space-y-1">
              <p className="font-medium text-muted-foreground">No insights yet</p>
              <p className="text-xs text-muted-foreground/60">Upload logs to see AI-powered analysis</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
