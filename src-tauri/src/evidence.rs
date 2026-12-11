use crate::project::{atomic, directory, err, limited, safe_name, subdir, Result};
use image::{ImageFormat, ImageReader};
use serde::Serialize;
use sha2::{Digest, Sha256};
use std::{io::Cursor, path::Path};

pub const MAX_MIB: u32 = 128;
#[derive(Serialize)]
pub struct Attachment {
    file: String,
    thumb: String,
    mime: String,
    size: usize,
    sha256: String,
    width: Option<u32>,
    height: Option<u32>,
}
fn format(bytes: &[u8], name: &str) -> Result<(&'static str, &'static str, Option<ImageFormat>)> {
    let ext = Path::new(name)
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_lowercase();
    let result = match infer::get(bytes).map(|kind| kind.mime_type()) {
        Some("image/png") => ("png", "image/png", Some(ImageFormat::Png)),
        Some("image/jpeg") => ("jpg", "image/jpeg", Some(ImageFormat::Jpeg)),
        Some("image/webp") => ("webp", "image/webp", Some(ImageFormat::WebP)),
        Some("image/gif") => ("gif", "image/gif", Some(ImageFormat::Gif)),
        Some("application/pdf") => ("pdf", "application/pdf", None),
        None if ["txt", "log", "md", "json", "csv", "xml"].contains(&ext.as_str())
            && !bytes.contains(&0)
            && std::str::from_utf8(bytes).is_ok() =>
        {
            ("txt", "text/plain", None)
        }
        _ => return Err("Formato inválido. Use PNG, JPEG, WebP, GIF, PDF ou texto UTF-8.".into()),
    };
    if !ext.is_empty()
        && result.0 != "txt"
        && ext != result.0
        && !(ext == "jpeg" && result.0 == "jpg")
    {
        return Err("Extensão incompatível com o conteúdo.".into());
    }
    Ok(result)
}
pub fn store(dir: &Path, bytes: &[u8], name: &str, limit: u32) -> Result<Attachment> {
    if !(1..=MAX_MIB).contains(&limit)
        || bytes.is_empty()
        || bytes.len() as u64 > u64::from(limit) * 1024 * 1024
    {
        return Err("Evidência vazia ou acima do limite por arquivo.".into());
    }
    let (ext, mime, format) = format(bytes, name)?;
    let hash: String = Sha256::digest(bytes)
        .iter()
        .map(|b| format!("{b:02x}"))
        .collect();
    let folder = subdir(dir, "evidence")?;
    let filename = format!("{hash}.{ext}");
    let (thumb, width, height) = if let Some(kind) = format {
        let reader = || ImageReader::with_format(Cursor::new(bytes), kind);
        let (w, h) = reader().into_dimensions().map_err(|_| "Imagem inválida.")?;
        if w == 0 || h == 0 || u64::from(w) * u64::from(h) > 32_000_000 {
            return Err("Imagem acima de 32 megapixels ou inválida.".into());
        }
        let image = reader()
            .decode()
            .map_err(|_| "Falha ao decodificar a imagem.")?;
        let mut output = Cursor::new(Vec::new());
        image
            .thumbnail(480, 480)
            .write_to(&mut output, ImageFormat::WebP)
            .map_err(err)?;
        let thumb = format!("{hash}_thumb.webp");
        atomic(&folder.join(&thumb), output.get_ref())?;
        (format!("evidence/{thumb}"), Some(w), Some(h))
    } else {
        (String::new(), None, None)
    };
    atomic(&folder.join(&filename), bytes)?;
    Ok(Attachment {
        file: format!("evidence/{filename}"),
        thumb,
        mime: mime.into(),
        size: bytes.len(),
        sha256: hash,
        width,
        height,
    })
}
pub fn read(dir: &Path, path: &str) -> Result<Vec<u8>> {
    let name = path
        .strip_prefix("evidence/")
        .filter(|s| safe_name(s))
        .ok_or("Caminho de evidência inválido.")?;
    let folder = dir.join("evidence");
    if !directory(&folder) {
        return Err("Diretório de evidências indisponível.".into());
    }
    limited(&folder.join(name), u64::from(MAX_MIB) * 1024 * 1024)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn preserves_original_and_makes_bounded_webp() {
        let root = tempfile::tempdir().unwrap();
        let mut sample = Cursor::new(Vec::new());
        image::DynamicImage::new_rgb8(800, 300)
            .write_to(&mut sample, ImageFormat::Png)
            .unwrap();
        let a = store(root.path(), sample.get_ref(), "captura.png", 25).unwrap();
        assert_eq!(read(root.path(), &a.file).unwrap(), *sample.get_ref());
        let thumb = read(root.path(), &a.thumb).unwrap();
        assert_eq!(image::guess_format(&thumb).unwrap(), ImageFormat::WebP);
        let img = image::load_from_memory(&thumb).unwrap();
        assert_eq!((img.width(), img.height()), (480, 180));
        assert_eq!(a.width, Some(800));
        assert_eq!(a.sha256.len(), 64);
        assert!(store(root.path(), sample.get_ref(), "captura.jpg", 25).is_err());
        assert!(read(root.path(), "evidence/../project.json").is_err());
    }
    #[test]
    fn rejects_oversize_or_unrecognized_bytes() {
        let root = tempfile::tempdir().unwrap();
        assert!(store(root.path(), &vec![0; 1024 * 1024 + 1], "a.bin", 1).is_err());
        assert!(store(root.path(), b"texto", "a.png", 25).is_err());
        let a = store(root.path(), b"Uma observacao", "teste.log", 25).unwrap();
        assert_eq!(a.mime, "text/plain");
        assert!(a.thumb.is_empty());
    }
}

pub fn from_clipboard(dir: &Path, limit: u32) -> Result<Attachment> {
    let mut clipboard =
        arboard::Clipboard::new().map_err(|_| "Área de transferência indisponível.")?;
    let bitmap = clipboard
        .get_image()
        .map_err(|_| "A área de transferência não contém uma imagem.")?;
    let w = u32::try_from(bitmap.width).map_err(err)?;
    let h = u32::try_from(bitmap.height).map_err(err)?;
    if w == 0 || h == 0 || u64::from(w) * u64::from(h) > 32_000_000 {
        return Err("Imagem acima de 32 megapixels ou inválida.".into());
    }
    let image = image::RgbaImage::from_raw(w, h, bitmap.bytes.into_owned())
        .ok_or("Imagem de clipboard inválida.")?;
    let mut png = Cursor::new(Vec::new());
    image.write_to(&mut png, ImageFormat::Png).map_err(err)?;
    store(dir, png.get_ref(), "print.png", limit)
}

pub fn open_original(dir: &Path, path: &str) -> Result<()> {
    let bytes = read(dir, path)?;
    format(&bytes, path)?;
    let target = dir.join(path);
    #[cfg(target_os = "linux")]
    let program = "xdg-open";
    #[cfg(target_os = "macos")]
    let program = "open";
    #[cfg(target_os = "windows")]
    let program = "explorer";
    let mut child = std::process::Command::new(program)
        .arg(target)
        .spawn()
        .map_err(err)?;
    std::thread::spawn(move || {
        let _ = child.wait();
    });
    Ok(())
}
