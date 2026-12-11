use super::{archive, project::*};
use serde_json::{json, Value};
use std::{
    fs,
    io::{Seek, SeekFrom, Write},
};
use tempfile::tempdir;
use zip::{write::SimpleFileOptions, ZipWriter};

fn sample() -> Value {
    json!({"schemaVersion":1,"id":"fpt_example","createdAt":"2026-12-10","updatedAt":"2026-12-10",
 "meta":{"name":"Revisão","client":"Cliente","type":"web","status":"planned","tags":[]},
 "scope":{"domains":[],"ips":[],"urls":[],"apps":[],"exclusions":[],"credentials":[],"notes":""},
 "sections":[],"assets":[],"findings":[],"activity":[],"evidence":[],"report":{}})
}

#[test]
fn roundtrip_across_vaults_preserves_evidence_and_handles_id_collisions() {
    let source = tempdir().unwrap();
    let target = tempdir().unwrap();
    let stage = tempfile::tempdir_in(source.path()).unwrap();
    let mut doc = sample();
    doc["evidence"] = json!([{"file":"evidence/prova.txt","sha256":"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"}]);
    fs::create_dir(stage.path().join("evidence")).unwrap();
    fs::write(stage.path().join("evidence/prova.txt"), b"abc").unwrap();
    let key = publish(source.path(), stage, &doc).unwrap();
    assert_eq!(key, "Revisão");
    let mut package = tempfile::tempfile().unwrap();
    archive::export(&source.path().join(key), &mut package).unwrap();
    for collision in [false, true] {
        package.seek(SeekFrom::Start(0)).unwrap();
        let key = archive::import(target.path(), package.try_clone().unwrap(), false).unwrap();
        assert_eq!(
            key,
            if collision {
                "Revisão (cópia)"
            } else {
                "Revisão"
            }
        );
        let dir = target.path().join(key);
        let imported = read_doc(&dir.join("project.json")).unwrap();
        if collision {
            assert_ne!(doc["id"], imported["id"]);
            assert_eq!(imported["meta"]["name"], "Revisão (cópia)")
        } else {
            assert_eq!(doc, imported)
        }
        assert_eq!(fs::read(dir.join("evidence/prova.txt")).unwrap(), b"abc");
        assert!(backup_names(&dir).unwrap().is_empty());
    }
}

#[test]
fn failed_imports_never_publish_partial_projects() {
    let root = tempdir().unwrap();
    for name in ["../project.json", "project.json"] {
        let mut bytes = tempfile::tempfile().unwrap();
        let mut zip = ZipWriter::new(&mut bytes);
        zip.start_file(name, SimpleFileOptions::default()).unwrap();
        zip.write_all(&encoded(&sample()).unwrap()).unwrap();
        zip.start_file("manifest.json", SimpleFileOptions::default())
            .unwrap();
        zip.write_all(br#"{"version":1,"created_at":"","hashes":{"project.json":"invalid"}}"#)
            .unwrap();
        zip.finish().unwrap();
        bytes.seek(SeekFrom::Start(0)).unwrap();
        assert!(archive::import(root.path(), bytes, false).is_err());
        assert_eq!(fs::read_dir(root.path()).unwrap().count(), 0);
    }
}

#[test]
fn locking_backups_recovery_and_future_version_protection() {
    let root = tempdir().unwrap();
    let mut doc = sample();
    let key = publish(
        root.path(),
        tempfile::tempdir_in(root.path()).unwrap(),
        &doc,
    )
    .unwrap();
    let dir = root.path().join(&key);
    let (session, opened) = open(root.path(), &key).unwrap();
    assert!(!opened.read_only);
    let (_, second) = open(root.path(), &key).unwrap();
    assert!(second.read_only);
    for i in 1..24 {
        doc["meta"]["name"] = json!(format!("Revisão {i}"));
        put(&dir, &doc).unwrap()
    }
    let backups = backup_names(&dir).unwrap();
    assert_eq!(backups.len(), 20);
    let previous = read_doc(&dir.join("backups").join(&backups[0])).unwrap();
    assert_eq!(previous["meta"]["name"], "Revisão 22");
    put(&dir, &previous).unwrap();
    assert_eq!(read_doc(&dir.join("project.json")).unwrap(), previous);
    drop(session);
    fs::write(dir.join("project.json"), b"{").unwrap();
    let (_, restored) = open(root.path(), &key).unwrap();
    assert!(restored.recovered);
    assert_eq!(restored.project, doc);
    doc["schemaVersion"] = json!(2);
    fs::write(dir.join("project.json"), serde_json::to_vec(&doc).unwrap()).unwrap();
    assert!(open(root.path(), &key).is_err());
    assert_eq!(
        serde_json::from_slice::<Value>(&fs::read(dir.join("project.json")).unwrap()).unwrap(),
        doc
    )
}

#[test]
fn project_folders_use_safe_titles_and_preserve_occupied_names() {
    let vault = tempdir().unwrap();
    let root = vault.path();
    fs::create_dir(root.join("Auditoria São Paulo")).unwrap();
    fs::write(root.join("Auditoria São Paulo (2)"), b"existente").unwrap();
    for (title, expected) in [
        ("Auditoria São Paulo", "Auditoria São Paulo (3)"),
        ("../Site: API", "-Site- API"),
        ("...", "Projeto"),
    ] {
        let mut doc = sample();
        doc["meta"]["name"] = json!(title);
        let key = publish(root, tempfile::tempdir_in(root).unwrap(), &doc).unwrap();
        assert_eq!(key, expected);
        assert_eq!(open(root, &key).unwrap().1.project, doc);
    }
    assert_eq!(
        fs::read_dir(root.join("Auditoria São Paulo"))
            .unwrap()
            .count(),
        0
    );
    assert_eq!(
        fs::read(root.join("Auditoria São Paulo (2)")).unwrap(),
        b"existente"
    );
}
