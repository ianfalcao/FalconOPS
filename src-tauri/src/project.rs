use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    fs::{self, File, OpenOptions},
    io::{Read, Write},
    path::{Component, Path, PathBuf},
    sync::Mutex,
};
use tempfile::NamedTempFile;
use uuid::Uuid;

pub type Result<T> = std::result::Result<T, String>;
pub const MAX_JSON: u64 = 16 * 1024 * 1024;
pub fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}
pub fn safe_name(name: &str) -> bool {
    !name.is_empty()
        && !name.starts_with('.')
        && !name.contains(['/', '\\', ':'])
        && Path::new(name).components().count() == 1
        && matches!(
            Path::new(name).components().next(),
            Some(Component::Normal(_))
        )
}
pub fn regular(path: &Path) -> bool {
    fs::symlink_metadata(path).is_ok_and(|m| m.is_file())
}
pub fn directory(path: &Path) -> bool {
    fs::symlink_metadata(path).is_ok_and(|m| m.is_dir())
}

pub fn limited(path: &Path, limit: u64) -> Result<Vec<u8>> {
    if !regular(path) {
        return Err("Arquivo ausente ou inválido.".into());
    }
    let file = File::open(path).map_err(err)?;
    if file.metadata().map_err(err)?.len() > limit {
        return Err("Arquivo acima do limite.".into());
    }
    let mut data = Vec::new();
    file.take(limit + 1).read_to_end(&mut data).map_err(err)?;
    if data.len() as u64 > limit {
        return Err("Arquivo acima do limite.".into());
    }
    Ok(data)
}

#[allow(dead_code)]
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Document {
    id: String,
    schema_version: u32,
    meta: Meta,
    scope: Scope,
    sections: Vec<Section>,
    findings: Vec<Value>,
    evidence: Vec<Value>,
    assets: Vec<Value>,
    activity: Vec<Value>,
    report: serde_json::Map<String, Value>,
    created_at: String,
    updated_at: String,
}
#[allow(dead_code)]
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Meta {
    name: String,
    client: String,
    #[serde(rename = "type")]
    kind: String,
    status: String,
    start_date: Option<String>,
    end_date: Option<String>,
    description: Option<String>,
    archived: Option<bool>,
    tags: Vec<String>,
}
#[allow(dead_code)]
#[derive(Deserialize)]
struct Scope {
    domains: Vec<String>,
    ips: Vec<String>,
    urls: Vec<String>,
    apps: Vec<String>,
    exclusions: Vec<String>,
    notes: String,
    credentials: Vec<Credential>,
}
#[allow(dead_code)]
#[derive(Deserialize)]
struct Credential {
    id: String,
    label: String,
    username: Option<String>,
    password: Option<String>,
}
#[allow(dead_code)]
#[derive(Deserialize)]
struct Section {
    id: String,
    title: String,
    kind: String,
    collapsed: bool,
    order: i64,
    items: Vec<Item>,
    blocks: Vec<Value>,
}
#[allow(dead_code)]
#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Item {
    id: String,
    title: String,
    status: String,
    priority: String,
    tags: Vec<String>,
    notes: String,
    commands: Vec<Command>,
    evidence_ids: Vec<String>,
    finding_ids: Vec<String>,
    order: i64,
    time_spent_sec: u64,
}
#[allow(dead_code)]
#[derive(Deserialize)]
struct Command {
    id: String,
    label: String,
    language: String,
    code: String,
    output: Option<String>,
}

pub fn validate(value: &Value) -> Result<()> {
    if value["schemaVersion"]
        .as_u64()
        .is_some_and(|version| version != 1)
    {
        return Err("Versão do documento incompatível.".into());
    }
    if value.get("schemaVersion").and_then(Value::as_u64) != Some(1) {
        return Err("Versão do documento inválida.".into());
    }
    let doc: Document =
        serde_json::from_value(value.clone()).map_err(|_| "Estrutura de project.json inválida.")?;
    if doc.id.is_empty()
        || doc.meta.name.trim().is_empty()
        || !["web", "infra", "api", "mobile", "ad", "cloud", "other"]
            .contains(&doc.meta.kind.as_str())
        || !["planned", "in_progress", "paused", "completed", "retest"]
            .contains(&doc.meta.status.as_str())
    {
        return Err("Metadados inválidos.".into());
    }
    let mut ids = std::collections::HashSet::new();
    for s in &doc.sections {
        if !ids.insert(&s.id) {
            return Err("ID de seção repetido.".into());
        }
        for i in &s.items {
            if !ids.insert(&i.id)
                || !["todo", "doing", "done", "blocked", "na"].contains(&i.status.as_str())
                || !["low", "medium", "high", "critical"].contains(&i.priority.as_str())
            {
                return Err("Item de checklist inválido.".into());
            }
        }
    }
    Ok(())
}
pub fn read_doc(path: &Path) -> Result<Value> {
    let value: Value =
        serde_json::from_slice(&limited(path, MAX_JSON)?).map_err(|_| "JSON inválido.")?;
    validate(&value)?;
    Ok(value)
}
pub fn atomic(path: &Path, data: &[u8]) -> Result<()> {
    let parent = path.parent().ok_or("Destino inválido.")?;
    let mut tmp = NamedTempFile::new_in(parent).map_err(err)?;
    tmp.write_all(data)
        .and_then(|_| tmp.as_file().sync_all())
        .map_err(err)?;
    tmp.persist(path).map_err(err)?;
    #[cfg(unix)]
    File::open(parent).and_then(|f| f.sync_all()).map_err(err)?;
    Ok(())
}
pub fn encoded(value: &Value) -> Result<Vec<u8>> {
    validate(value)?;
    let bytes = serde_json::to_vec_pretty(value).map_err(err)?;
    if bytes.len() as u64 > MAX_JSON {
        return Err("Documento excede 16 MB.".into());
    }
    Ok(bytes)
}
pub fn subdir(parent: &Path, name: &str) -> Result<PathBuf> {
    let path = parent.join(name);
    if !directory(&path) {
        fs::create_dir(&path).map_err(err)?
    }
    Ok(path)
}
pub fn folders(root: &Path) -> Result<Vec<PathBuf>> {
    let mut dirs = vec![];
    for entry in fs::read_dir(root).map_err(err)? {
        let path = entry.map_err(err)?.path();
        if directory(&path)
            && path
                .file_name()
                .and_then(|x| x.to_str())
                .is_some_and(safe_name)
            && regular(&path.join("project.json"))
        {
            dirs.push(path)
        }
    }
    Ok(dirs)
}
pub fn backup_names(dir: &Path) -> Result<Vec<String>> {
    let path = dir.join("backups");
    if !path.exists() {
        return Ok(Vec::new());
    }
    if !directory(&path) {
        return Err("Pasta de backups inválida.".into());
    }
    let mut names = vec![];
    for e in fs::read_dir(path).map_err(err)? {
        let e = e.map_err(err)?;
        let n = e.file_name().to_string_lossy().into_owned();
        if n.starts_with("project-") && n.ends_with(".json") && regular(&e.path()) {
            names.push(n)
        }
    }
    names.sort_by(|a, b| b.cmp(a));
    Ok(names)
}
pub fn put(dir: &Path, value: &Value) -> Result<()> {
    let data = encoded(value)?;
    let target = dir.join("project.json");
    let old = read_doc(&target)?;
    if old["id"] != value["id"] {
        return Err("O identificador do projeto mudou.".into());
    }
    if old == *value {
        return Ok(());
    }
    let backups = subdir(dir, "backups")?;
    let name = format!(
        "project-{}-{}.json",
        chrono::Utc::now().format("%Y%m%dT%H%M%S%.9fZ"),
        Uuid::new_v4()
    );
    atomic(&backups.join(name), &encoded(&old)?)?;
    atomic(&target, &data)?;
    for n in backup_names(dir)?.into_iter().skip(20) {
        fs::remove_file(backups.join(n)).map_err(err)?
    }
    Ok(())
}
fn folder_name(title: &str) -> String {
    let cleaned: String = title
        .trim()
        .chars()
        .map(|c| {
            if c.is_control() || r#"<>:"/\|?*"#.contains(c) {
                '-'
            } else {
                c
            }
        })
        .collect();
    let mut name = String::new();
    // Leave room in a filesystem component for a numerical collision suffix.
    for c in cleaned.trim_matches(['.', ' ']).chars() {
        if name.len() + c.len_utf8() > 230 {
            break;
        }
        name.push(c);
    }
    let name = name.trim_end_matches(['.', ' ']);
    if name.is_empty() {
        return "Projeto".into();
    }
    let stem = name.split('.').next().unwrap_or("").to_ascii_uppercase();
    let reserved = matches!(stem.as_str(), "CON" | "PRN" | "AUX" | "NUL")
        || ["COM", "LPT"].iter().any(|prefix| {
            stem.strip_prefix(prefix).is_some_and(|n| {
                matches!(
                    n,
                    "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "¹" | "²" | "³"
                )
            })
        });
    if reserved {
        format!("_{name}")
    } else {
        name.into()
    }
}

fn publish_folder(from: &Path, to: &Path) -> std::io::Result<()> {
    #[cfg(any(target_os = "linux", target_os = "macos"))]
    {
        use rustix::fs::{renameat_with, RenameFlags, CWD};
        renameat_with(CWD, from, CWD, to, RenameFlags::NOREPLACE).map_err(Into::into)
    }
    #[cfg(not(any(target_os = "linux", target_os = "macos")))]
    {
        if to.try_exists()? {
            return Err(std::io::ErrorKind::AlreadyExists.into());
        }
        fs::rename(from, to)
    }
}

pub fn publish(root: &Path, staging: tempfile::TempDir, value: &Value) -> Result<String> {
    for name in ["backups", "evidence", "report"] {
        subdir(staging.path(), name)?;
    }
    atomic(&staging.path().join("project.json"), &encoded(value)?)?;
    let base = folder_name(
        value["meta"]["name"]
            .as_str()
            .ok_or("Nome do projeto inválido.")?,
    );
    let mut number = 1u64;
    loop {
        let key = if number == 1 {
            base.clone()
        } else {
            format!("{base} ({number})")
        };
        let destination = root.join(&key);
        match publish_folder(staging.path(), &destination) {
            Ok(()) => return Ok(key),
            Err(e)
                if e.kind() == std::io::ErrorKind::AlreadyExists
                    || fs::symlink_metadata(&destination).is_ok() =>
            {
                number += 1
            }
            Err(e) => return Err(err(e)),
        }
    }
}
pub struct Active {
    pub key: String,
    pub dir: PathBuf,
    pub lock: Option<File>,
    pub id: String,
}
impl Active {
    pub fn verify_location(&self) -> Result<()> {
        if self.dir.canonicalize().map_err(err)? != self.dir {
            return Err("A pasta do projeto mudou.".into());
        }
        #[cfg(unix)]
        if let Some(lock) = &self.lock {
            use std::os::unix::fs::MetadataExt;
            let file = lock.metadata().map_err(err)?;
            let current = fs::symlink_metadata(self.dir.join(".lock")).map_err(err)?;
            if (file.dev(), file.ino()) != (current.dev(), current.ino()) {
                return Err("A pasta do projeto foi substituída.".into());
            }
        }
        Ok(())
    }
}
#[derive(Default)]
pub struct Sessions(pub Mutex<Option<Active>>);
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Opened {
    pub key: String,
    pub project: Value,
    pub read_only: bool,
    pub recovered: bool,
}
pub fn lock_file(path: &Path) -> Result<File> {
    let mut opts = OpenOptions::new();
    opts.read(true).write(true).create(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        opts.custom_flags(libc::O_NOFOLLOW);
    }
    opts.open(path).map_err(err)
}
pub fn open(root: &Path, key: &str) -> Result<(Active, Opened)> {
    if !safe_name(key) {
        return Err("Pasta inválida.".into());
    }
    let dir = root.join(key);
    if !directory(&dir) || !regular(&dir.join("project.json")) {
        return Err("Projeto indisponível.".into());
    }
    let lock_path = dir.join(".lock");
    let lock = lock_file(&lock_path)?;
    let lock = match lock.try_lock() {
        Ok(()) => Some(lock),
        Err(std::fs::TryLockError::WouldBlock) => None,
        Err(e) => return Err(err(e)),
    };
    let path = dir.join("project.json");
    let mut recovered = false;
    let value = match read_doc(&path) {
        Ok(v) => v,
        Err(reason) => {
            if reason == "Versão do documento incompatível." || lock.is_none() {
                return Err(reason);
            }
            let backup = backup_names(&dir)?
                .into_iter()
                .find_map(|n| read_doc(&dir.join("backups").join(n)).ok())
                .ok_or(reason)?;
            atomic(&path, &encoded(&backup)?)?;
            recovered = true;
            backup
        }
    };
    let active = Active {
        key: key.into(),
        dir,
        lock,
        id: value["id"].as_str().unwrap().into(),
    };
    let info = Opened {
        key: key.into(),
        read_only: active.lock.is_none(),
        project: value,
        recovered,
    };
    Ok((active, info))
}
pub fn list(root: &Path) -> Result<Vec<Value>> {
    let mut items = vec![];
    for dir in folders(root)? {
        let key = dir.file_name().unwrap().to_string_lossy();
        let row = match read_doc(&dir.join("project.json")) {
            Ok(v) => {
                let sections = v["sections"].as_array().unwrap();
                let statuses = sections
                    .iter()
                    .flat_map(|s| s["items"].as_array().unwrap())
                    .map(|i| i["status"].as_str().unwrap());
                let mut applicable = 0u64;
                let mut half_points = 0;
                for status in statuses.filter(|&s| s != "na") {
                    applicable += 1;
                    half_points += match status {
                        "done" => 2,
                        "doing" => 1,
                        _ => 0,
                    };
                }
                let progress = (100 * half_points + applicable)
                    .checked_div(2 * applicable)
                    .unwrap_or(0);
                json!({"key":key,"id":v["id"],"progress":progress,"name":v["meta"]["name"],"client":v["meta"]["client"],"status":v["meta"]["status"],"updatedAt":v["updatedAt"],"archived":v["meta"]["archived"].as_bool().unwrap_or(false)})
            }
            Err(reason) => {
                json!({"key":key,"name":key,"client":"","status":"planned","updatedAt":"","archived":false,"problem":reason})
            }
        };
        items.push(row)
    }
    items.sort_by(|a, b| b["updatedAt"].as_str().cmp(&a["updatedAt"].as_str()));
    Ok(items)
}
