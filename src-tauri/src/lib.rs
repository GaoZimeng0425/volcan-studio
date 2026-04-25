mod commands;
mod store;
mod volcano;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            commands::save_api_key,
            commands::get_api_key,
            commands::test_api_key,
            commands::get_output_folder,
            commands::set_output_folder,
            commands::generate_image,
            commands::submit_video_task,
            commands::poll_video_task,
            commands::get_tasks,
            commands::get_task,
            commands::open_in_finder,
            commands::download_media,
            commands::delete_task,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
