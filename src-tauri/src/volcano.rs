use serde::{Deserialize, Serialize};

const ARK_BASE_URL: &str = "https://ark.cn-beijing.volces.com/api/v3";

#[derive(Debug, Serialize)]
pub struct ImageGenerationRequest {
    pub model: String,
    pub prompt: String,
    pub size: String,
    pub watermark: bool,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ImageGenerationResponse {
    pub data: Vec<ImageData>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ImageData {
    pub url: Option<String>,
    pub b64_json: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct VideoTaskRequest {
    pub model: String,
    pub content: Vec<ContentItem>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ratio: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub duration: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub watermark: Option<bool>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct ContentItem {
    #[serde(rename = "type")]
    pub content_type: String,
    pub text: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct VideoTaskResponse {
    pub id: String,
    pub status: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct VideoTaskResult {
    pub id: String,
    pub status: String,
    pub content: Option<VideoContent>,
    pub error: Option<VideoError>,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct VideoContent {
    pub video_url: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct VideoError {
    pub code: Option<String>,
    pub message: Option<String>,
}

pub struct VolcanoClient {
    client: reqwest::Client,
    api_key: String,
}

impl VolcanoClient {
    pub fn new(api_key: String) -> Self {
        Self {
            client: reqwest::Client::new(),
            api_key,
        }
    }

    pub async fn generate_image(
        &self,
        prompt: &str,
        size: &str,
    ) -> Result<ImageGenerationResponse, String> {
        let url = format!("{}/images/generations", ARK_BASE_URL);
        let body = ImageGenerationRequest {
            model: "doubao-seedream-5-0-260128".to_string(),
            prompt: prompt.to_string(),
            size: size.to_string(),
            watermark: false,
        };

        let resp = self
            .client
            .post(&url)
            .header("Authorization", format!("Bearer {}", self.api_key))
            .header("Content-Type", "application/json")
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("请求失败: {}", e))?;

        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(format!("API 错误 {}: {}", status, text));
        }

        resp.json::<ImageGenerationResponse>()
            .await
            .map_err(|e| format!("解析响应失败: {}", e))
    }

    pub async fn submit_video_task(
        &self,
        prompt: &str,
        ratio: Option<&str>,
        duration: Option<u32>,
    ) -> Result<VideoTaskResponse, String> {
        let url = format!("{}/contents/generations/tasks", ARK_BASE_URL);
        let body = VideoTaskRequest {
            model: "doubao-seedance-2-0-260128".to_string(),
            content: vec![ContentItem {
                content_type: "text".to_string(),
                text: prompt.to_string(),
            }],
            ratio: ratio.map(|s| s.to_string()),
            duration,
            watermark: Some(false),
        };

        let resp = self
            .client
            .post(&url)
            .header("Authorization", format!("Bearer {}", self.api_key))
            .header("Content-Type", "application/json")
            .json(&body)
            .send()
            .await
            .map_err(|e| format!("请求失败: {}", e))?;

        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(format!("API 错误 {}: {}", status, text));
        }

        resp.json::<VideoTaskResponse>()
            .await
            .map_err(|e| format!("解析响应失败: {}", e))
    }

    pub async fn poll_video_task(
        &self,
        task_id: &str,
    ) -> Result<VideoTaskResult, String> {
        let url = format!(
            "{}/contents/generations/tasks/{}",
            ARK_BASE_URL, task_id
        );

        let resp = self
            .client
            .get(&url)
            .header("Authorization", format!("Bearer {}", self.api_key))
            .send()
            .await
            .map_err(|e| format!("请求失败: {}", e))?;

        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(format!("API 错误 {}: {}", status, text));
        }

        let text = resp.text().await.map_err(|e| format!("读取响应失败: {}", e))?;
        eprintln!("[poll_video_task] raw response: {}", text);
        serde_json::from_str::<VideoTaskResult>(&text)
            .map_err(|e| format!("解析响应失败: {} | 原始响应: {}", e, text))
    }
}
