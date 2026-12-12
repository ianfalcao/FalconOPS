#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod archive;
mod commands;
mod evidence;
mod project;
mod vault;
use commands::*;

use std::path::PathBuf;
use tauri::{AppHandle, Manager};
use tauri_plugin_dialog::DialogExt;

fn config_path(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .config_dir()
        .map(|base| base.join("falconops").join("config.json"))
        .map_err(|_| "Não foi possível localizar a pasta de configuração.".into())
}

#[tauri::command]
async fn vault_info(app: AppHandle) -> Result<Option<vault::Vault>, String> {
    vault::read(&config_path(&app)?)
}

#[tauri::command]
async fn vault_pick(app: AppHandle) -> Result<Option<vault::Vault>, String> {
    let config = config_path(&app)?;
    let mut dialog = app
        .dialog()
        .file()
        .set_title("Escolha ou crie a pasta do vault")
        .set_can_create_directories(true);
    if let Ok(home) = app.path().home_dir() {
        dialog = dialog.set_directory(home);
    }
    let selection = dialog.blocking_pick_folder();
    match selection {
        None => Ok(None),
        Some(file) => {
            let path = file.into_path().map_err(|_| "Selecione uma pasta local.")?;
            vault::select(&config, &path).map(Some)
        }
    }
}

fn main() {
    tauri::Builder::default()
        .manage(project::Sessions::default())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            vault_pick,
            vault_info,
            projects_list,
            project_open,
            project_close,
            project_save,
            project_create,
            project_delete,
            project_duplicate,
            project_import,
            project_export,
            report_save,
            backup_list,
            evidence_import,
            evidence_clipboard,
            evidence_open,
            evidence_read,
            backup_restore
        ])
        .run(tauri::generate_context!())
        .expect("Falha ao iniciar o FalconOps");
}

#[cfg(test)]
mod project_tests;
