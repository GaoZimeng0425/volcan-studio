import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { useSubmitVideoTask } from "@/lib/hooks";
import type { Task } from "@/types";
import { VideoTaskCard } from "@/components/video-task-card";

const RATIOS = [
  { label: "16:9", value: "16:9" },
  { label: "9:16", value: "9:16" },
  { label: "1:1", value: "1:1" },
] as const;

const DURATIONS = [
  { label: "5秒", value: 5 },
  { label: "10秒", value: 10 },
] as const;

export function VideoGenerationPage() {
  const [prompt, setPrompt] = useState("");
  const [ratio, setRatio] = useState("16:9");
  const [duration, setDuration] = useState(5);
  const [activeTasks, setActiveTasks] = useState<Task[]>([]);

  const submitMutation = useSubmitVideoTask();

  const handleSubmit = async () => {
    if (!prompt.trim()) return;
    try {
      const task = await submitMutation.mutateAsync({
        prompt: prompt.trim(),
        ratio,
        duration,
      });
      setActiveTasks((prev) => [task, ...prev]);
      setPrompt("");
    } catch {
      // Error shown via mutation state
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">文生视频</h2>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <Textarea
            placeholder="描述你想要生成的视频..."
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
          />
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-sm">比例:</span>
              {RATIOS.map((r) => (
                <Button
                  key={r.value}
                  variant={ratio === r.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setRatio(r.value)}
                >
                  {r.label}
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-sm">时长:</span>
              {DURATIONS.map((d) => (
                <Button
                  key={d.value}
                  variant={duration === d.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setDuration(d.value)}
                >
                  {d.label}
                </Button>
              ))}
            </div>
            <Button
              onClick={handleSubmit}
              disabled={!prompt.trim() || submitMutation.isPending}
              className="ml-auto"
            >
              {submitMutation.isPending ? "提交中..." : "生成视频"}
            </Button>
          </div>
          <span className="text-muted-foreground text-sm">
            模型: doubao-seedance-2-0-260128
          </span>
          {submitMutation.error && (
            <p className="text-sm text-red-600">
              错误: {String(submitMutation.error)}
            </p>
          )}
        </CardContent>
      </Card>

      {activeTasks.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold">任务列表</h3>
          {activeTasks.map((task) => (
            <VideoTaskCard key={task.id} task={task} />
          ))}
        </div>
      )}
    </div>
  );
}
