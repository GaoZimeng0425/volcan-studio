import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useQueryClient } from "@tanstack/react-query";
import { useTasks } from "@/lib/hooks";
import { MediaWithMenu } from "@/components/media-context-menu";
import { VideoPlayer } from "@/components/video-player";
import * as api from "@/lib/api";
import type { Task } from "@/types";

function usePollRunningTasks(tasks: Task[] | undefined) {
  const queryClient = useQueryClient();
  const timers = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map());

  useEffect(() => {
    if (!tasks) return;

    const runningIds = tasks
      .filter((t) => t.type === "video" && (t.status === "submitted" || t.status === "processing"))
      .map((t) => t.id);

    for (const id of runningIds) {
      if (timers.current.has(id)) continue;
      const timer = setInterval(async () => {
        try {
          const result = await api.pollVideoTask(id);
          if (result.status === "succeeded" || result.status === "failed") {
            clearInterval(timers.current.get(id));
            timers.current.delete(id);
            queryClient.invalidateQueries({ queryKey: ["tasks"] });
          }
        } catch {
          // ignore poll errors, will retry next interval
        }
      }, 3000);
      timers.current.set(id, timer);
    }

    return () => {
      for (const timer of timers.current.values()) {
        clearInterval(timer);
      }
      timers.current.clear();
    };
  }, [tasks, queryClient]);
}

export function HistoryPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const limit = 20;
  const { data: tasks, isLoading } = useTasks(page, limit);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewType, setPreviewType] = useState<"image" | "video">("image");
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  const openPreview = (url: string, type: "image" | "video") => {
    setPreviewUrl(url);
    setPreviewType(type);
  };

  usePollRunningTasks(tasks);

  const hasMore = tasks ? tasks.length === limit : false;

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await api.deleteTask(deleteTarget.id);
    setDeleteTarget(null);
    queryClient.invalidateQueries({ queryKey: ["tasks"] });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">历史记录</h2>

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : !tasks || tasks.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">暂无历史记录</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <Card key={task.id}>
              <CardContent className="flex items-start gap-4 pt-6">
                {task.result_urls.length > 0 && (
                  <MediaWithMenu url={task.result_urls[0]} mediaType={task.type}>
                    <div
                      className="flex shrink-0 cursor-pointer overflow-hidden rounded-md border"
                      onClick={() => openPreview(task.result_urls[0], task.type)}
                    >
                      {task.type === "image" ? (
                        <img
                          src={task.result_urls[0]}
                          alt={task.prompt}
                          className="h-20 w-20 object-cover"
                        />
                      ) : (
                        <video
                          src={task.result_urls[0]}
                          className="h-20 w-20 object-cover"
                          muted
                        />
                      )}
                    </div>
                  </MediaWithMenu>
                )}
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-sm">{task.prompt}</p>
                  <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
                    <span>
                      {task.type === "image" ? "文生图" : "文生视频"}
                    </span>
                    <span>·</span>
                    <span>
                      {new Date(task.created_at).toLocaleString("zh-CN")}
                    </span>
                    {task.local_paths.length > 0 && (
                      <>
                        <span>·</span>
                        <Button
                          variant="link"
                          size="sm"
                          className="h-auto p-0 text-xs"
                          onClick={() =>
                            api.openInFinder(task.local_paths[0])
                          }
                        >
                          在 Finder 中打开
                        </Button>
                      </>
                    )}
                  </div>
                  {task.error && (
                    <p className="text-xs text-red-600">{task.error}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-1 text-xs ${
                      task.status === "succeeded"
                        ? "bg-green-100 text-green-800"
                        : task.status === "failed"
                          ? "bg-red-100 text-red-800"
                          : "bg-yellow-100 text-yellow-800"
                    }`}
                  >
                    {task.status}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => setDeleteTarget(task)}
                  >
                    删除
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {(page > 0 || hasMore) && (
            <div className="flex justify-center gap-2 pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}
              >
                上一页
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!hasMore}
                onClick={() => setPage((p) => p + 1)}
              >
                下一页
              </Button>
            </div>
          )}
        </div>
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除</AlertDialogTitle>
            <AlertDialogDescription>
              确定要删除这条记录吗？此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={!!previewUrl}
        onOpenChange={(open) => !open && setPreviewUrl(null)}
      >
        <DialogContent className="max-h-[85vh] max-w-4xl overflow-y-auto sm:max-w-4xl">
          <DialogTitle>预览</DialogTitle>
          {previewUrl && previewType === "image" && (
            <MediaWithMenu url={previewUrl} mediaType="image">
              <img src={previewUrl} alt="preview" className="w-full rounded-md" />
            </MediaWithMenu>
          )}
          {previewUrl && previewType === "video" && (
            <MediaWithMenu url={previewUrl} mediaType="video">
              <VideoPlayer src={previewUrl} className="w-full rounded-md" />
            </MediaWithMenu>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
