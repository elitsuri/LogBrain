import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export interface LogEntry {
  message: string;
  level: string;
  timestamp: Date;
  metadata?: any;
}

export interface ClusterInsight {
  title: string;
  description: string;
  rootCause: string;
  severity: "low" | "medium" | "high" | "critical";
  logs: LogEntry[];
}

export async function analyzeLogs(logs: LogEntry[]): Promise<ClusterInsight[]> {
  const model = "gemini-3-flash-preview";
  const logText = logs.map(l => `[${l.level.toUpperCase()}] ${l.message}`).join("\n");

  const prompt = `Analyze the following logs and group them into logical clusters based on patterns, errors, or related events. 
For each cluster, provide a title, a detailed description of the pattern, a suggested root cause, and a severity level.

Logs:
${logText}`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            rootCause: { type: Type.STRING },
            severity: { type: Type.STRING, enum: ["low", "medium", "high", "critical"] },
            logIndices: { 
              type: Type.ARRAY, 
              items: { type: Type.INTEGER },
              description: "Indices of the logs that belong to this cluster (0-based)."
            }
          },
          required: ["title", "description", "rootCause", "severity", "logIndices"]
        }
      }
    }
  });

  const rawInsights = JSON.parse(response.text);
  
  return rawInsights.map((insight: any) => ({
    ...insight,
    logs: insight.logIndices.map((idx: number) => logs[idx]).filter(Boolean)
  }));
}
