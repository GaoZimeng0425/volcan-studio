import type { Task } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { usePollVideoTask } from "@/lib/hooks";
import { MediaWithMenu } from "@/components/media-context-menu";
import { VideoPlayer } from "@/components/video-player";

interface VideoTaskCardProps {
  task: Task;
}

export function VideoTaskCard({ task: initialTask }: VideoTaskCardProps) {
  const isActive =
    initialTask.status !== "succeeded" && initialTask.status !== "failed";

  const { data: task } = usePollVideoTask(isActive ? initialTask.id : null);

  const current = task ?? initialTask;
  const isProcessing =
    current.status === "submitted" || current.status === "processing";

  return (
    <Card>
      <CardContent className="space-y-3 pt-6">
        <div className="flex items-center justify-between">
          <p className="text-muted-foreground line-clamp-2 mr-4 flex-1 text-sm">
            {current.prompt}
          </p>
          <span
            className={`shrink-0 rounded-full px-2 py-1 text-xs ${
              current.status === "succeeded"
                ? "bg-green-100 text-green-800"
                : current.status === "failed"
                  ? "bg-red-100 text-red-800"
                  : "bg-yellow-100 text-yellow-800"
            }`}
          >
            {current.status}
          </span>
        </div>

        {isProcessing && (
          <Progress value={null} className="animate-pulse" />
        )}

        {current.error && (
          <p className="text-sm text-red-600">{current.error}</p>
        )}

        {current.result_urls.length > 0 && (
          <div className="space-y-2">
            {current.result_urls.map((url, i) => (
              <MediaWithMenu key={i} url={url} mediaType="video">
                <VideoPlayer src={url} className="w-full rounded-md" />
              </MediaWithMenu>
            ))}
            <div className="flex gap-2">
              {current.result_urls.map((url, i) => (
                <Button
                  key={i}
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(url, "_blank")}
                >
                  下载视频
                </Button>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
