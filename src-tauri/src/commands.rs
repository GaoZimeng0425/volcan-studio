use crate::store::{Task, TaskParams, TaskStore};
use crate::volcano::VolcanoClient;
use std::path::PathBuf;

async fn download_to_folder(
    url: &str,
    task_id: &str,
    task_type: &str,
    index: usize,
) -> Result<String, String> {
    let output_folder = TaskStore::get_output_folder()?;
    let client = reqwest::Client::new();
    let resp = client
        .get(url)
        .send()
        .await
        .map_err(|e| format!("下载失败: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("下载失败: HTTP {}", resp.status()));
    }

    let ext = match task_type {
        "image" => "png",
        "video" => "mp4",
        _ => "bin",
    };

    let filename = if index > 0 {
        format!("{}_{}.{}", task_id, index, ext)
    } else {
        format!("{}.{}", task_id, ext)
    };

    let dir = PathBuf::from(&output_folder);
    std::fs::create_dir_all(&dir).map_err(|e| format!("创建目录失败: {}", e))?;

    let path = dir.join(&filename);
    let bytes = resp
        .bytes()
        .await
        .map_err(|e| format!("下载失败: {}", e))?;
    std::fs::write(&path, &bytes).map_err(|e| format!("写入文件失败: {}", e))?;

    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn save_api_key(key: String) -> Result<(), String> {
    TaskStore::set_api_key(&key)
}

#[tauri::command]
pub async fn get_api_key() -> Result<String, String> {
    let key = TaskStore::get_api_key()?;
    if key.is_empty() {
        return Err("未设置 API Key".to_string());
    }
    Ok(key)
}

#[tauri::command]
pub async fn test_api_key() -> Result<bool, String> {
    let api_key = TaskStore::get_api_key()?;
    if api_key.is_empty() {
        return Err("未设置 API Key".to_string());
    }
    let client = VolcanoClient::new(api_key);
    client.generate_image("test", "2K").await?;
    Ok(true)
}

#[tauri::command]
pub async fn get_output_folder() -> Result<String, String> {
    TaskStore::get_output_folder()
}

#[tauri::command]
pub async fn set_output_folder(path: String) -> Result<(), String> {
    TaskStore::set_output_folder(&path)
}

#[tauri::command]
pub async fn generate_image(
    prompt: String,
    size: String,
) -> Result<Task, String> {
    let api_key = TaskStore::get_api_key()?;
    if api_key.is_empty() {
        return Err("未设置 API Key，请先在设置页面配置".to_string());
    }

    let client = VolcanoClient::new(api_key);
    let response = client.generate_image(&prompt, &size).await?;

    let result_urls: Vec<String> = response
        .data
        .iter()
        .filter_map(|d| d.url.clone())
        .collect();

    let id = uuid::Uuid::new_v4().to_string();

    let mut local_paths = Vec::new();
    for (i, url) in result_urls.iter().enumerate() {
        match download_to_folder(url, &id, "image", i).await {
            Ok(path) => local_paths.push(path),
            Err(e) => eprintln!("[download] image download failed: {}", e),
        }
    }

    let task = Task {
        id,
        task_type: "image".to_string(),
        prompt,
        model: "doubao-seedream-5-0-260128".to_string(),
        status: "succeeded".to_string(),
        result_urls,
        local_paths,
        error: None,
        created_at: chrono::Utc::now().to_rfc3339(),
        params: Some(TaskParams {
            size: Some(size),
            n: None,
        }),
    };

    TaskStore::save_task(task.clone())?;
    Ok(task)
}

#[tauri::command]
pub async fn submit_video_task(
    prompt: String,
    ratio: Option<String>,
    duration: Option<u32>,
) -> Result<Task, String> {
    let api_key = TaskStore::get_api_key()?;
    if api_key.is_empty() {
        return Err("未设置 API Key，请先在设置页面配置".to_string());
    }

    let client = VolcanoClient::new(api_key);
    let response = client
        .submit_video_task(&prompt, ratio.as_deref(), duration)
        .await?;

    let task = Task {
        id: response.id.clone(),
        task_type: "video".to_string(),
        prompt,
        model: "doubao-seedance-2-0-260128".to_string(),
        status: "submitted".to_string(),
        result_urls: vec![],
        local_paths: vec![],
        error: None,
        created_at: chrono::Utc::now().to_rfc3339(),
        params: Some(TaskParams {
            size: ratio,
            n: duration,
        }),
    };

    TaskStore::save_task(task.clone())?;
    Ok(task)
}

#[tauri::command]
pub async fn poll_video_task(task_id: String) -> Result<Task, String> {
    let api_key = TaskStore::get_api_key()?;
    if api_key.is_empty() {
        return Err("未设置 API Key".to_string());
    }

    let client = VolcanoClient::new(api_key);
    let result = client.poll_video_task(&task_id).await?;

    let mut task = TaskStore::get_by_id(&task_id)?.ok_or("任务不存在")?;

    task.status = result.status.clone();

    if result.status == "succeeded" {
        if let Some(content) = result.content {
            task.result_urls = vec![content.video_url.clone()];
        }
        let mut local_paths = Vec::new();
        for (i, url) in task.result_urls.iter().enumerate() {
            match download_to_folder(url, &task.id, "video", i).await {
                Ok(path) => local_paths.push(path),
                Err(e) => eprintln!("[download] video download failed: {}", e),
            }
        }
        task.local_paths = local_paths;
    } else if result.status == "failed" {
        task.error = result
            .error
            .map(|e| e.message.unwrap_or("未知错误".to_string()));
    }

    TaskStore::save_task(task.clone())?;
    Ok(task)
}

#[tauri::command]
pub async fn get_tasks(page: u32, limit: u32) -> Result<Vec<Task>, String> {
    TaskStore::get_all(page, limit)
}

#[tauri::command]
pub async fn get_task(id: String) -> Result<Option<Task>, String> {
    TaskStore::get_by_id(&id)
}

#[tauri::command]
pub async fn open_in_finder(path: String) -> Result<(), String> {
    opener::open(&path).map_err(|e| format!("打开失败: {}", e))
}

#[tauri::command]
pub async fn download_media(url: String, filename: String) -> Result<String, String> {
    let output_folder = TaskStore::get_output_folder()?;
    let client = reqwest::Client::new();
    let resp = client
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("下载失败: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("下载失败: HTTP {}", resp.status()));
    }

    let dir = PathBuf::from(&output_folder);
    std::fs::create_dir_all(&dir).map_err(|e| format!("创建目录失败: {}", e))?;

    let path = dir.join(&filename);
    let bytes = resp
        .bytes()
        .await
        .map_err(|e| format!("下载失败: {}", e))?;
    std::fs::write(&path, &bytes).map_err(|e| format!("写入文件失败: {}", e))?;

    Ok(path.to_string_lossy().to_string())
}

#[tauri::command]
pub async fn delete_task(id: String) -> Result<(), String> {
    TaskStore::delete_task(&id)
}
