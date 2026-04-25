import { useMutation, useQuery } from "@tanstack/react-query";
import * as api from "@/lib/api";

export function useGenerateImage() {
  return useMutation({
    mutationFn: ({
      prompt,
      size,
    }: {
      prompt: string;
      size: string;
    }) => api.generateImage(prompt, size),
  });
}

export function useSubmitVideoTask() {
  return useMutation({
    mutationFn: ({
      prompt,
      ratio,
      duration,
    }: {
      prompt: string;
      ratio?: string;
      duration?: number;
    }) => api.submitVideoTask(prompt, ratio, duration),
  });
}

export function usePollVideoTask(taskId: string | null) {
  return useQuery({
    queryKey: ["videoTask", taskId],
    queryFn: () => api.pollVideoTask(taskId!),
    enabled: !!taskId,
    refetchInterval: (query) => {
      const data = query.state.data;
      if (
        data &&
        (data.status === "succeeded" || data.status === "failed")
      ) {
        return false;
      }
      return 3000;
    },
  });
}

export function useTasks(page: number, limit = 20) {
  return useQuery({
    queryKey: ["tasks", page, limit],
    queryFn: () => api.getTasks(page, limit),
  });
}

export function useDownloadMedia() {
  return useMutation({
    mutationFn: async ({
      url,
      mediaType,
    }: {
      url: string;
      mediaType: "image" | "video";
    }) => {
      const ext = mediaType === "image" ? "png" : "mp4";
      const timestamp = Date.now();
      const filename = `${mediaType}_${timestamp}.${ext}`;
      return api.downloadMedia(url, filename);
    },
    onSuccess: (localPath) => {
      api.openInFinder(localPath);
    },
  });
}
