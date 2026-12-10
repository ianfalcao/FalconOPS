use serde::{Deserialize, Serialize};
use std::fs::{self, File};
use std::io::{self, Write};
use std::path::{Path, PathBuf};
use tempfile::NamedTempFile;

#[derive(Serialize, Deserialize)]
struct Config {
    vault: PathBuf,
}

#[derive(Serialize)]
pub struct Vault {
    path: PathBuf,
    accessible: bool,
}

fn check_access(path: &Path) -> io::Result<()> {
    fs::read_dir(path)?;
    NamedTempFile::new_in(path)?.close()
}

pub fn read(config_path: &Path) -> Result<Option<Vault>, String> {
    let file = match File::open(config_path) {
        Ok(file) => file,
        Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(None),
        Err(_) => return Err("Falha ao ler o arquivo de configuração.".into()),
    };
    let config: Config = serde_json::from_reader(file)
        .map_err(|_| "Configuração inválida. Escolha a pasta novamente.")?;
    Ok(Some(Vault {
        accessible: check_access(&config.vault).is_ok(),
        path: config.vault,
    }))
}

pub fn root(config_path: &Path) -> Result<PathBuf, String> {
    let config = read(config_path)?
        .filter(|v| v.accessible)
        .ok_or("Selecione um vault acessível.")?;
    Ok(config.path)
}

pub fn select(config_path: &Path, path: &Path) -> Result<Vault, String> {
    let vault = path
        .canonicalize()
        .map_err(|_| "A pasta selecionada está indisponível.")?;
    check_access(&vault).map_err(|_| "A pasta precisa permitir leitura e gravação.")?;
    let directory = config_path
        .parent()
        .ok_or("Caminho de configuração inválido.")?;
    fs::create_dir_all(directory).map_err(|_| "Falha ao criar a pasta de configuração.")?;
    let save_error = "Falha ao salvar a configuração no disco.";
    let mut temp = NamedTempFile::new_in(directory).map_err(|_| save_error)?;
    let config = Config { vault };
    serde_json::to_writer_pretty(&mut temp, &config).map_err(|_| save_error)?;
    temp.flush()
        .and_then(|_| temp.as_file().sync_all())
        .map_err(|_| save_error)?;
    temp.persist(config_path).map_err(|_| save_error)?;
    #[cfg(unix)]
    File::open(directory)
        .and_then(|dir| dir.sync_all())
        .map_err(|_| save_error)?;
    Ok(Vault {
        path: config.vault,
        accessible: true,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn persists_valid_selection_and_detects_removed_directory() {
        let root = tempfile::tempdir().unwrap();
        let config = root.path().join("config/config.json");
        let vault = root.path().join("Área de trabalho");
        assert!(read(&config).unwrap().is_none());
        fs::create_dir(&vault).unwrap();
        select(&config, &vault).unwrap();
        assert!(select(&config, &root.path().join("missing")).is_err());
        let restored = read(&config).unwrap().unwrap();
        assert_eq!(restored.path, vault.canonicalize().unwrap());
        assert!(restored.accessible);
        fs::remove_dir(&vault).unwrap();
        assert!(!read(&config).unwrap().unwrap().accessible);
    }

    #[test]
    fn corrupt_config_can_be_replaced_with_new_selection() {
        let root = tempfile::tempdir().unwrap();
        let config = root.path().join("config.json");
        fs::write(&config, "{").unwrap();
        assert!(read(&config).is_err());
        select(&config, root.path()).unwrap();
        assert!(read(&config).unwrap().unwrap().accessible);
    }
}
