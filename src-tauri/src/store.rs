use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Task {
    pub id: String,
    #[serde(rename = "type")]
    pub task_type: String,
    pub prompt: String,
    pub model: String,
    pub status: String,
    pub result_urls: Vec<String>,
    #[serde(default)]
    pub local_paths: Vec<String>,
    pub error: Option<String>,
    pub created_at: String,
    pub params: Option<TaskParams>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct TaskParams {
    pub size: Option<String>,
    pub n: Option<u32>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct TaskStore {
    tasks: Vec<Task>,
    api_key: String,
    #[serde(default)]
    output_folder: Option<String>,
}

impl TaskStore {
    fn file_path() -> Result<PathBuf, String> {
        let data_dir = dirs::data_dir().ok_or("无法获取数据目录")?;
        let app_dir = data_dir.join("volcano-studio");
        fs::create_dir_all(&app_dir).map_err(|e| format!("创建目录失败: {}", e))?;
        Ok(app_dir.join("data.json"))
    }

    fn load() -> Result<Self, String> {
        let path = Self::file_path()?;
        if !path.exists() {
            return Ok(Self {
                tasks: vec![],
                api_key: String::new(),
                output_folder: None,
            });
        }
        let content = fs::read_to_string(&path).map_err(|e| format!("读取文件失败: {}", e))?;
        serde_json::from_str(&content).map_err(|e| format!("解析 JSON 失败: {}", e))
    }

    fn save(&self) -> Result<(), String> {
        let path = Self::file_path()?;
        let content =
            serde_json::to_string_pretty(self).map_err(|e| format!("序列化失败: {}", e))?;
        fs::write(&path, content).map_err(|e| format!("写入文件失败: {}", e))
    }

    pub fn get_api_key() -> Result<String, String> {
        let store = Self::load()?;
        Ok(store.api_key)
    }

    pub fn set_api_key(key: &str) -> Result<(), String> {
        let mut store = Self::load()?;
        store.api_key = key.to_string();
        store.save()
    }

    pub fn get_output_folder() -> Result<String, String> {
        let store = Self::load()?;
        if let Some(ref path) = store.output_folder {
            return Ok(path.clone());
        }
        Ok(dirs::download_dir()
            .map(|p| p.to_string_lossy().to_string())
            .unwrap_or_else(|| "~/Downloads".to_string()))
    }

    pub fn set_output_folder(path: &str) -> Result<(), String> {
        let mut store = Self::load()?;
        if path.is_empty() {
            store.output_folder = None;
        } else {
            let p = PathBuf::from(path);
            fs::create_dir_all(&p).map_err(|e| format!("创建目录失败: {}", e))?;
            store.output_folder = Some(path.to_string());
        }
        store.save()
    }

    pub fn get_all(page: u32, limit: u32) -> Result<Vec<Task>, String> {
        let store = Self::load()?;
        let skip = (page * limit) as usize;
        Ok(store
            .tasks
            .into_iter()
            .rev()
            .skip(skip)
            .take(limit as usize)
            .collect())
    }

    pub fn get_by_id(id: &str) -> Result<Option<Task>, String> {
        let store = Self::load()?;
        Ok(store.tasks.into_iter().find(|t| t.id == id))
    }

    pub fn save_task(task: Task) -> Result<(), String> {
        let mut store = Self::load()?;
        if let Some(existing) = store.tasks.iter_mut().find(|t| t.id == task.id) {
            *existing = task;
        } else {
            store.tasks.push(task);
        }
        store.save()
    }

    pub fn delete_task(id: &str) -> Result<(), String> {
        let mut store = Self::load()?;
        store.tasks.retain(|t| t.id != id);
        store.save()
    }
}
