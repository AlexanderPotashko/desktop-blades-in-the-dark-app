//! Where the database and backups live.
//! Windows: portable, in `<exe dir>\data\` (blades.db + backups\). The NSIS uninstaller only removes its own
//! files and an empty install dir, so this folder survives updates and uninstalls.
//! macOS: portable only on request, in a `data` folder that already sits next to `Blades.app`
//! (never inside the bundle: writing into a signed .app is not allowed).
//! Falls back to the OS app-data dir when the exe dir is not writable (e.g. Program Files) or, on macOS,
//! when there is no `data` folder beside the app.
use std::fs;
use std::path::{Path, PathBuf};

pub struct DataPaths {
    pub db: PathBuf,
    pub backups: PathBuf,
}

/// Picks the portable folder when it can be created and written, else the fallback; never fails.
pub fn choose(portable: Option<&Path>, fallback_db_dir: &Path, fallback_backups: &Path) -> DataPaths {
    if let Some(dir) = portable.filter(|d| writable(d)) {
        return DataPaths { db: dir.join("blades.db"), backups: dir.join("backups") };
    }
    DataPaths { db: fallback_db_dir.join("blades.db"), backups: fallback_backups.to_path_buf() }
}

/// macOS: `<folder>/data` when the exe runs inside `<folder>/X.app/Contents/MacOS/` and that `data` folder exists.
pub fn mac_portable(exe: &Path) -> Option<PathBuf> {
    let bundle = exe.parent()?.parent()?.parent()?;
    if bundle.extension()? != "app" {
        return None;
    }
    Some(bundle.parent()?.join("data")).filter(|d| d.is_dir())
}

fn writable(dir: &Path) -> bool {
    if fs::create_dir_all(dir).is_err() {
        return false;
    }
    let probe = dir.join(".write-test");
    let ok = fs::write(&probe, b"ok").is_ok();
    let _ = fs::remove_file(&probe);
    ok
}

/// First start with a new location: copy (never move) an existing database from the old place,
/// with its WAL files, so nothing written by an older version is left behind. Returns whether it copied.
pub fn adopt_old(old_db: &Path, new_db: &Path) -> std::io::Result<bool> {
    if old_db == new_db || new_db.exists() || !old_db.exists() {
        return Ok(false);
    }
    if let Some(dir) = new_db.parent() {
        fs::create_dir_all(dir)?;
    }
    for suffix in ["-wal", "-shm"] {
        let from = PathBuf::from(format!("{}{suffix}", old_db.display()));
        if from.exists() {
            fs::copy(&from, format!("{}{suffix}", new_db.display()))?;
        }
    }
    fs::copy(old_db, new_db)?; // last: the main file appearing means the copy is complete
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::TempDir;

    #[test]
    fn portable_when_writable_else_fallback() {
        let t = TempDir::new().unwrap();
        let (port, fb, fbb) = (t.path().join("exe/data"), t.path().join("appdata"), t.path().join("docs/backups"));
        let p = choose(Some(&port), &fb, &fbb);
        assert_eq!(p.db, port.join("blades.db"));
        assert_eq!(p.backups, port.join("backups"));
        assert!(port.is_dir() && !port.join(".write-test").exists());

        // a file where the folder should be: cannot be created -> fallback
        let blocked = t.path().join("blocked");
        fs::write(&blocked, b"x").unwrap();
        let p = choose(Some(&blocked.join("data")), &fb, &fbb);
        assert_eq!(p.db, fb.join("blades.db"));
        assert_eq!(p.backups, fbb);
        assert_eq!(choose(None, &fb, &fbb).db, fb.join("blades.db"));
    }

    #[test]
    fn mac_portable_only_beside_a_bundle_with_a_data_folder() {
        let t = TempDir::new().unwrap();
        let exe = t.path().join("Blades.app/Contents/MacOS/blades");
        assert_eq!(mac_portable(&exe), None, "no data folder yet");
        fs::create_dir_all(t.path().join("data")).unwrap();
        assert_eq!(mac_portable(&exe), Some(t.path().join("data")));
        assert_eq!(mac_portable(&t.path().join("target/debug/blades")), None, "not in a bundle");
    }

    #[test]
    fn adopts_the_old_database_once_by_copy() {
        let t = TempDir::new().unwrap();
        let old = t.path().join("old/blades.db");
        let new = t.path().join("new/data/blades.db");
        assert!(!adopt_old(&old, &new).unwrap()); // nothing to adopt
        fs::create_dir_all(old.parent().unwrap()).unwrap();
        fs::write(&old, b"db").unwrap();
        fs::write(format!("{}-wal", old.display()), b"wal").unwrap();
        assert!(adopt_old(&old, &new).unwrap());
        assert_eq!(fs::read(&new).unwrap(), b"db");
        assert_eq!(fs::read(format!("{}-wal", new.display())).unwrap(), b"wal");
        assert!(old.exists(), "the original stays");
        fs::write(&new, b"newer").unwrap();
        assert!(!adopt_old(&old, &new).unwrap(), "never overwrites an existing database");
        assert_eq!(fs::read(&new).unwrap(), b"newer");
    }
}
