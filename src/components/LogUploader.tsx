import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileText, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';

interface LogUploaderProps {
  onLogsUploaded: (logs: string) => void;
  isAnalyzing: boolean;
}

export function LogUploader({ onLogsUploaded, isAnalyzing }: LogUploaderProps) {
  const onDrop = useCallback((acceptedFiles: File[]) => {
    acceptedFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const text = reader.result as string;
        onLogsUploaded(text);
      };
      reader.readAsText(file);
    });
  }, [onLogsUploaded]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'text/plain': ['.log', '.txt', '.json'] },
    disabled: isAnalyzing,
    multiple: true
  } as any);

  return (
    <div
      {...getRootProps()}
      className={cn(
        "relative group cursor-pointer border-2 border-dashed rounded-xl p-12 transition-all duration-300",
        isDragActive ? "border-primary bg-primary/5 scale-[1.01]" : "border-muted-foreground/20 hover:border-primary/50 hover:bg-muted/50",
        isAnalyzing && "opacity-50 cursor-not-allowed pointer-events-none"
      )}
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center justify-center space-y-4 text-center">
        <div className={cn(
          "p-4 rounded-full bg-muted transition-colors duration-300",
          isDragActive ? "bg-primary/20 text-primary" : "group-hover:bg-primary/10 group-hover:text-primary"
        )}>
          {isAnalyzing ? (
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
          ) : (
            <Upload className="h-8 w-8" />
          )}
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-semibold tracking-tight">
            {isAnalyzing ? "Analyzing Logs..." : "Upload Log Files"}
          </h3>
          <p className="text-sm text-muted-foreground max-w-xs mx-auto">
            Drag and drop your .log or .txt files here, or click to browse.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full border border-border">
          <FileText className="h-3 w-3" />
          <span>Supports plain text, JSON, and standard log formats</span>
        </div>
      </div>
      
      {isAnalyzing && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/20 backdrop-blur-[1px] rounded-xl">
          <div className="flex items-center gap-3 bg-background border border-border px-6 py-3 rounded-full shadow-lg animate-pulse">
            <AlertCircle className="h-5 w-5 text-primary" />
            <span className="font-medium">LogBrain is thinking...</span>
          </div>
        </div>
      )}
    </div>
  );
}
