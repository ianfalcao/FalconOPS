use crate::project::*;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    collections::{BTreeMap, HashSet},
    fs::File,
    io::{Read, Write},
    path::Path,
};
use tempfile::NamedTempFile;
use zip::{write::SimpleFileOptions, ZipArchive, ZipWriter};

const MAX_TOTAL: u64 = 1024 * 1024 * 1024;
const MAX_FILE: u64 = 128 * 1024 * 1024;
const MAX_ENTRIES: usize = 4096;
#[derive(Serialize, Deserialize)]
struct Manifest {
    version: u32,
    created_at: String,
    hashes: BTreeMap<String, String>,
}
fn accepted(name: &str) -> bool {
    if matches!(name, "project.json" | "manifest.json") {
        return true;
    }
    let Some((folder, file)) = name.split_once('/') else {
        return false;
    };
    matches!(folder, "evidence" | "report") && safe_name(file)
}
fn hash(data: &[u8]) -> String {
    Sha256::digest(data)
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect()
}
fn evidence_matches(doc: &Value, hashes: &BTreeMap<String, String>) -> Result<()> {
    for e in doc["evidence"].as_array().ok_or("Evidências inválidas.")? {
        let file = e["file"].as_str().ok_or("Arquivo de evidência inválido.")?;
        if !file.starts_with("evidence/")
            || hashes.get(file).map(String::as_str)
                != Some(e["sha256"].as_str().ok_or("Hash de evidência ausente.")?)
        {
            return Err("Evidência ausente ou alterada.".into());
        }
        if let Some(thumb) = e["thumb"].as_str().filter(|s| !s.is_empty()) {
            if !thumb.starts_with("evidence/") || !hashes.contains_key(thumb) {
                return Err("Miniatura ausente.".into());
            }
        }
    }
    Ok(())
}

pub fn export(dir: &Path, out: &mut File) -> Result<()> {
    let doc = read_doc(&dir.join("project.json"))?;
    let mut zip = ZipWriter::new(out);
    let mut manifest = Manifest {
        version: 1,
        created_at: chrono::Utc::now().to_rfc3339(),
        hashes: BTreeMap::new(),
    };
    let mut names = vec!["project.json".to_string()];
    for folder in ["evidence", "report"] {
        let path = dir.join(folder);
        if !path.exists() {
            continue;
        }
        if !directory(&path) {
            return Err("Diretório de anexos inválido.".into());
        }
        for entry in std::fs::read_dir(path).map_err(err)? {
            let entry = entry.map_err(err)?;
            let name = format!(
                "{}/{}",
                folder,
                entry
                    .file_name()
                    .to_str()
                    .ok_or("Nome de arquivo inválido.")?
            );
            if !accepted(&name) || !regular(&entry.path()) {
                return Err("Anexo inválido.".into());
            }
            // Backups and undo history can still reference removed evidence.
            // Only attachments referenced by this document belong in its export.
            if folder == "evidence"
                && !doc["evidence"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .any(|e| e["file"] == name || e["thumb"] == name)
            {
                continue;
            }
            names.push(name);
            if names.len() >= MAX_ENTRIES {
                return Err("Excesso de arquivos no pacote.".into());
            }
        }
    }
    let mut total = 0;
    for name in names {
        let data = if name == "project.json" {
            encoded(&doc)?
        } else {
            limited(&dir.join(&name), MAX_FILE)?
        };
        total += data.len() as u64;
        if total > MAX_TOTAL {
            return Err("Projeto excede o limite de exportação.".into());
        }
        manifest.hashes.insert(name.clone(), hash(&data));
        zip.start_file(name, SimpleFileOptions::default())
            .map_err(err)?;
        zip.write_all(&data).map_err(err)?;
    }
    evidence_matches(&doc, &manifest.hashes)?;
    zip.start_file("manifest.json", SimpleFileOptions::default())
        .map_err(err)?;
    serde_json::to_writer(&mut zip, &manifest).map_err(err)?;
    zip.finish().map_err(err)?.sync_all().map_err(err)
}

pub fn import(root: &Path, input: File, copy: bool) -> Result<String> {
    let mut zip = ZipArchive::new(input).map_err(|_| "Pacote .falconops inválido.")?;
    if zip.len() > MAX_ENTRIES {
        return Err("Excesso de entradas no pacote.".into());
    }
    let stage = tempfile::tempdir_in(root).map_err(err)?;
    for name in ["report", "evidence"] {
        subdir(stage.path(), name)?;
    }
    let mut hashes = BTreeMap::new();
    let mut seen = HashSet::new();
    let mut total = 0;
    for index in 0..zip.len() {
        let entry = zip.by_index(index).map_err(err)?;
        let name = entry.name().to_string();
        let mode = entry.unix_mode().unwrap_or(0) & 0o170000;
        if !seen.insert(name.clone()) || !matches!(mode, 0 | 0o100000 | 0o040000) {
            return Err("Entrada duplicada ou especial no pacote.".into());
        }
        if entry.is_dir() && matches!(name.as_str(), "report/" | "evidence/") {
            continue;
        }
        if !accepted(&name) || mode == 0o040000 {
            return Err("Caminho inválido no pacote.".into());
        }
        let limit = if matches!(name.as_str(), "manifest.json" | "project.json") {
            MAX_JSON
        } else {
            MAX_FILE
        };
        let remaining = limit.min(MAX_TOTAL - total);
        if entry.size() > remaining {
            return Err("Pacote excede o limite de importação.".into());
        }
        let mut bytes = vec![];
        entry
            .take(remaining + 1)
            .read_to_end(&mut bytes)
            .map_err(err)?;
        if bytes.len() as u64 > remaining {
            return Err("Entrada acima do limite.".into());
        }
        total += bytes.len() as u64;
        if name != "manifest.json" {
            hashes.insert(name.clone(), hash(&bytes));
        }
        atomic(&stage.path().join(name), &bytes)?;
    }
    let manifest: Manifest =
        serde_json::from_slice(&limited(&stage.path().join("manifest.json"), MAX_JSON)?)
            .map_err(|_| "Manifesto inválido.")?;
    if manifest.version != 1 || manifest.hashes != hashes {
        return Err("Integridade do pacote inválida.".into());
    }
    let mut doc = read_doc(&stage.path().join("project.json"))?;
    evidence_matches(&doc, &hashes)?;
    let publication = lock_file(&root.join(".falconops-import.lock"))?;
    publication.lock().map_err(err)?;
    if copy
        || folders(root)?
            .iter()
            .any(|d| read_doc(&d.join("project.json")).is_ok_and(|v| v["id"] == doc["id"]))
    {
        doc["id"] = json!(format!("fpt_{}", uuid::Uuid::new_v4()));
        doc["meta"]["name"] = json!(format!("{} (cópia)", doc["meta"]["name"].as_str().unwrap()));
        doc["createdAt"] = json!(chrono::Utc::now().to_rfc3339());
        doc["updatedAt"] = doc["createdAt"].clone();
    }
    std::fs::remove_file(stage.path().join("manifest.json")).map_err(err)?;
    publish(root, stage, &doc)
}
pub fn export_to(dir: &Path, path: &Path) -> Result<()> {
    if path.extension().and_then(|e| e.to_str()) != Some("falconops") {
        return Err("Use a extensão .falconops.".into());
    }
    let mut tmp = NamedTempFile::new_in(path.parent().ok_or("Destino inválido.")?).map_err(err)?;
    export(dir, tmp.as_file_mut())?;
    tmp.persist(path).map_err(err)?;
    Ok(())
}
