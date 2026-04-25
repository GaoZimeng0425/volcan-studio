export interface Task {
  id: string;
  type: "image" | "video";
  prompt: string;
  model: string;
  status: "pending" | "submitted" | "processing" | "succeeded" | "failed";
  result_urls: string[];
  local_paths: string[];
  error?: string;
  created_at: string;
  params?: {
    size?: string;
    n?: number;
  };
}
