use crate::{
    archive, config_path,
    project::{self, err, Active, Opened, Result, Sessions},
    vault,
};
use serde_json::Value;
use std::{
    fs,
    io::{Seek, SeekFrom},
    path::PathBuf,
};
use tauri::{AppHandle, State};
use tauri_plugin_dialog::DialogExt;
fn root(app: &AppHandle) -> Result<PathBuf> {
    vault::root(&config_path(app)?)
}
fn with_active<T>(
    state: &Sessions,
    key: &str,
    write: bool,
    action: impl FnOnce(&Active) -> Result<T>,
) -> Result<T> {
    let guard = state.0.lock().map_err(err)?;
    let active = guard
        .as_ref()
        .filter(|a| a.key == key)
        .ok_or("O projeto foi fechado.")?;
    if write && active.lock.is_none() {
        return Err("Projeto aberto somente para leitura.".into());
    }
    active.verify_location()?;
    action(active)
}
#[tauri::command]
pub async fn projects_list(app: AppHandle) -> Result<Vec<Value>> {
    project::list(&root(&app)?)
}
#[tauri::command]
pub async fn project_create(app: AppHandle, document: Value) -> Result<String> {
    let root = root(&app)?;
    let stage = tempfile::tempdir_in(&root).map_err(err)?;
    project::publish(&root, stage, &document)
}
#[tauri::command]
pub async fn project_open(
    app: AppHandle,
    state: State<'_, Sessions>,
    key: String,
) -> Result<Opened> {
    let mut guard = state.0.lock().map_err(err)?;
    if guard.is_some() {
        return Err("Feche o documento atual antes de abrir outro.".into());
    }
    let (active, view) = project::open(&root(&app)?, &key)?;
    *guard = Some(active);
    Ok(view)
}
#[tauri::command]
pub async fn project_close(state: State<'_, Sessions>, key: String) -> Result<()> {
    let mut guard = state.0.lock().map_err(err)?;
    if guard.as_ref().is_some_and(|a| a.key == key) {
        guard.take();
    }
    Ok(())
}
#[tauri::command]
pub async fn project_save(state: State<'_, Sessions>, key: String, document: Value) -> Result<()> {
    with_active(&state, &key, true, |a| project::put(&a.dir, &document))
}
#[tauri::command]
pub async fn backup_list(state: State<'_, Sessions>, key: String) -> Result<Vec<String>> {
    with_active(&state, &key, false, |a| project::backup_names(&a.dir))
}
#[tauri::command]
pub async fn backup_restore(
    state: State<'_, Sessions>,
    key: String,
    name: String,
) -> Result<Value> {
    with_active(&state, &key, true, |a| {
        if !project::backup_names(&a.dir)?.contains(&name) {
            return Err("Backup indisponível.".into());
        }
        let doc = project::read_doc(&a.dir.join("backups").join(name))?;
        project::put(&a.dir, &doc)?;
        Ok(doc)
    })
}
#[tauri::command]
pub async fn project_delete(state: State<'_, Sessions>, key: String, name: String) -> Result<()> {
    let mut guard = state.0.lock().map_err(err)?;
    let a = guard
        .as_ref()
        .filter(|a| a.key == key && a.lock.is_some())
        .ok_or("Projeto indisponível para exclusão.")?;
    a.verify_location()?;
    let doc = project::read_doc(&a.dir.join("project.json"))?;
    if doc["meta"]["name"] != name || doc["id"] != a.id {
        return Err("O nome não corresponde ao projeto.".into());
    }
    let trash = project::subdir(a.dir.parent().ok_or("Vault inválido.")?, ".falconops-trash")?;
    fs::rename(&a.dir, trash.join(uuid::Uuid::new_v4().to_string())).map_err(err)?;
    guard.take();
    Ok(())
}
#[tauri::command]
pub async fn project_duplicate(state: State<'_, Sessions>, key: String) -> Result<String> {
    with_active(&state, &key, false, |a| {
        let mut tmp = tempfile::tempfile().map_err(err)?;
        archive::export(&a.dir, &mut tmp)?;
        tmp.seek(SeekFrom::Start(0)).map_err(err)?;
        archive::import(a.dir.parent().ok_or("Vault inválido.")?, tmp, true)
    })
}
#[tauri::command]
pub async fn project_export(
    app: AppHandle,
    state: State<'_, Sessions>,
    key: String,
) -> Result<bool> {
    let file = app
        .dialog()
        .file()
        .add_filter("Projeto FalconOps", &["falconops"])
        .set_file_name("projeto.falconops")
        .blocking_save_file();
    let Some(file) = file else { return Ok(false) };
    let path = file.into_path().map_err(err)?;
    with_active(&state, &key, false, |a| archive::export_to(&a.dir, &path))?;
    Ok(true)
}
#[tauri::command]
pub async fn project_import(app: AppHandle) -> Result<Option<String>> {
    let root = root(&app)?;
    let file = app
        .dialog()
        .file()
        .add_filter("Projeto FalconOps", &["falconops"])
        .blocking_pick_file();
    let Some(file) = file else { return Ok(None) };
    let file = fs::File::open(file.into_path().map_err(err)?).map_err(err)?;
    archive::import(&root, file, false).map(Some)
}

#[tauri::command]
pub async fn evidence_import(
    state: State<'_, Sessions>,
    request: tauri::ipc::Request<'_>,
) -> Result<crate::evidence::Attachment> {
    let header = |name: &str| -> Result<String> {
        let value = request
            .headers()
            .get(name)
            .and_then(|v| v.to_str().ok())
            .ok_or("Dados da importação ausentes.")?;
        percent_encoding::percent_decode_str(value)
            .decode_utf8()
            .map(|s| s.into_owned())
            .map_err(err)
    };
    let key = header("x-project")?;
    let name = header("x-filename")?;
    let limit = header("x-limit-mib")?.parse().map_err(err)?;
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err("Envie o arquivo em formato binário.".into());
    };
    with_active(&state, &key, true, |active| {
        crate::evidence::store(&active.dir, bytes, &name, limit)
    })
}

#[tauri::command]
pub async fn evidence_read(
    state: State<'_, Sessions>,
    key: String,
    path: String,
) -> Result<tauri::ipc::Response> {
    with_active(&state, &key, false, |active| {
        crate::evidence::read(&active.dir, &path)
    })
    .map(tauri::ipc::Response::new)
}
#[tauri::command]
pub async fn evidence_clipboard(
    state: State<'_, Sessions>,
    key: String,
    limit: u32,
) -> Result<crate::evidence::Attachment> {
    with_active(&state, &key, true, |active| {
        crate::evidence::from_clipboard(&active.dir, limit)
    })
}
#[tauri::command]
pub async fn evidence_open(state: State<'_, Sessions>, key: String, path: String) -> Result<()> {
    with_active(&state, &key, false, |active| {
        crate::evidence::open_original(&active.dir, &path)
    })
}

#[tauri::command]
pub async fn report_save(
    state: State<'_, Sessions>,
    request: tauri::ipc::Request<'_>,
) -> Result<()> {
    let key = request
        .headers()
        .get("x-project")
        .and_then(|v| v.to_str().ok())
        .ok_or("Projeto ausente.")?;
    let key = percent_encoding::percent_decode_str(key)
        .decode_utf8()
        .map_err(err)?;
    let tauri::ipc::InvokeBody::Raw(bytes) = request.body() else {
        return Err("Relatório inválido.".into());
    };
    let filename = match request
        .headers()
        .get("x-format")
        .and_then(|v| v.to_str().ok())
    {
        Some("pdf") if bytes.starts_with(b"%PDF-") => "report.pdf",
        Some("md") if bytes.starts_with(b"---\n") && std::str::from_utf8(bytes).is_ok() => {
            "report.md"
        }
        _ => return Err("Formato de relatório inválido.".into()),
    };
    with_active(&state, &key, true, |active| {
        let folder = project::subdir(&active.dir, "report")?;
        project::atomic(&folder.join(filename), bytes)
    })
}
