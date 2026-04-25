import { invoke } from "@tauri-apps/api/core";
import type { Task } from "@/types";

export async function saveApiKey(key: string): Promise<void> {
  return invoke("save_api_key", { key });
}

export async function getApiKey(): Promise<string> {
  return invoke("get_api_key");
}

export async function testApiKey(): Promise<boolean> {
  return invoke("test_api_key");
}

export async function getOutputFolder(): Promise<string> {
  return invoke("get_output_folder");
}

export async function setOutputFolder(path: string): Promise<void> {
  return invoke("set_output_folder", { path });
}

export async function generateImage(
  prompt: string,
  size: string,
): Promise<Task> {
  return invoke("generate_image", { prompt, size });
}

export async function submitVideoTask(
  prompt: string,
  ratio?: string,
  duration?: number,
): Promise<Task> {
  return invoke("submit_video_task", { prompt, ratio, duration });
}

export async function pollVideoTask(taskId: string): Promise<Task> {
  return invoke("poll_video_task", { taskId });
}

export async function getTasks(
  page: number,
  limit: number,
): Promise<Task[]> {
  return invoke("get_tasks", { page, limit });
}

export async function getTask(id: string): Promise<Task | null> {
  return invoke("get_task", { id });
}

export async function openInFinder(path: string): Promise<void> {
  return invoke("open_in_finder", { path });
}

export async function downloadMedia(
  url: string,
  filename: string,
): Promise<string> {
  return invoke("download_media", { url, filename });
}

export async function deleteTask(id: string): Promise<void> {
  return invoke("delete_task", { id });
}
