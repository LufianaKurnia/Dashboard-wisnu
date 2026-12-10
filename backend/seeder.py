import os
import re
import glob
import pandas as pd
from dotenv import load_dotenv
from sqlalchemy import create_engine, text

load_dotenv()

BULAN_MAP = {
    "Januari": 1, "Februari": 2, "Maret": 3, "April": 4,
    "Mei": 5, "Juni": 6, "Juli": 7, "Agustus": 8,
    "September": 9, "Oktober": 10, "November": 11, "Desember": 12
}

def ensure_pg_database():
    db_name = os.getenv("PG_DB")
    # Koneksi ke database default 'postgres' untuk cek & buat database baru
    admin_url = (
        f"postgresql+psycopg2://{os.getenv('PG_USER')}:{os.getenv('PG_PASSWORD')}"
        f"@{os.getenv('PG_HOST')}:{os.getenv('PG_PORT')}/postgres"
    )
    engine = create_engine(admin_url, isolation_level="AUTOCOMMIT")
    with engine.connect() as conn:
        exists = conn.execute(
            text("SELECT 1 FROM pg_database WHERE datname = :name"),
            {"name": db_name}
        ).scalar()
        if not exists:
            conn.execute(text(f'CREATE DATABASE "{db_name}"'))
            print(f"[PostgreSQL] Database '{db_name}' berhasil dibuat otomatis.")
        else:
            print(f"[PostgreSQL] Database '{db_name}' sudah ada.")
    engine.dispose()

def ensure_mysql_database():
    db_name = os.getenv("MYSQL_DB")
    # Koneksi ke server MySQL tanpa memilih database
    admin_url = (
        f"mysql+pymysql://{os.getenv('MYSQL_USER')}:{os.getenv('MYSQL_PASSWORD')}"
        f"@{os.getenv('MYSQL_HOST')}:{os.getenv('MYSQL_PORT')}/"
    )
    engine = create_engine(admin_url)
    with engine.connect() as conn:
        conn.execute(text(f"CREATE DATABASE IF NOT EXISTS `{db_name}`"))
        print(f"[MySQL] Database '{db_name}' siap digunakan.")
    engine.dispose()

def get_pg_engine():
    url = (
        f"postgresql+psycopg2://{os.getenv('PG_USER')}:{os.getenv('PG_PASSWORD')}"
        f"@{os.getenv('PG_HOST')}:{os.getenv('PG_PORT')}/{os.getenv('PG_DB')}"
    )
    return create_engine(url)

def get_mysql_engine():
    url = (
        f"mysql+pymysql://{os.getenv('MYSQL_USER')}:{os.getenv('MYSQL_PASSWORD')}"
        f"@{os.getenv('MYSQL_HOST')}:{os.getenv('MYSQL_PORT')}/{os.getenv('MYSQL_DB')}"
    )
    return create_engine(url)

def clean_bps_csv(filepath: str) -> pd.DataFrame:
    match = re.search(r"(20\d{2})", os.path.basename(filepath))
    if not match:
        raise ValueError(f"Tahun tidak ditemukan pada nama file: {filepath}")
    tahun = int(match.group(1))

    df = pd.read_csv(filepath, skiprows=3, encoding="utf-8-sig")
    df.rename(columns={df.columns[0]: "provinsi"}, inplace=True)

    df["provinsi"] = df["provinsi"].astype(str).str.strip().str.upper()
    df = df[~df["provinsi"].isin(["INDONESIA", "NAN", ""])]

    bulan_cols = [col for col in BULAN_MAP.keys() if col in df.columns]
    df = df[["provinsi"] + bulan_cols]

    df_long = df.melt(
        id_vars=["provinsi"],
        value_vars=bulan_cols,
        var_name="nama_bulan",
        value_name="jumlah_perjalanan"
    )

    df_long["tahun"] = tahun
    df_long["bulan"] = df_long["nama_bulan"].map(BULAN_MAP)
    df_long["jumlah_perjalanan"] = (
        pd.to_numeric(df_long["jumlah_perjalanan"], errors="coerce")
        .astype("Int64")
    )

    return df_long[["provinsi", "tahun", "bulan", "nama_bulan", "jumlah_perjalanan"]]

def load_all_files(pattern: str) -> pd.DataFrame:
    files = sorted(glob.glob(pattern))
    if not files:
        raise FileNotFoundError(f"Tidak ada file ditemukan untuk pola: {pattern}")

    frames = []
    for f in files:
        print(f"Memproses: {f}")
        frames.append(clean_bps_csv(f))

    return pd.concat(frames, ignore_index=True)

def seed_databases():
    print("=== 0. Cek & Buat Database Otomatis ===")
    ensure_pg_database()
    ensure_mysql_database()
    print()

    print("=== 1. ETL Data Provinsi Asal -> PostgreSQL ===")
    df_asal = load_all_files("data/Asal *.csv")
    pg_engine = get_pg_engine()
    df_asal.to_sql("perjalanan_asal", pg_engine, if_exists="replace", index=False)
    print(f"Sukses! {len(df_asal)} baris masuk ke PostgreSQL (tabel: perjalanan_asal).\n")

    print("=== 2. ETL Data Provinsi Tujuan -> MySQL ===")
    df_tujuan = load_all_files("data/Tujuan *.csv")
    mysql_engine = get_mysql_engine()
    df_tujuan.to_sql("perjalanan_tujuan", mysql_engine, if_exists="replace", index=False)
    print(f"Sukses! {len(df_tujuan)} baris masuk ke MySQL (tabel: perjalanan_tujuan).\n")

    with pg_engine.connect() as conn:
        pg_count = conn.execute(text("SELECT COUNT(*) FROM perjalanan_asal")).scalar()
    with mysql_engine.connect() as conn:
        mysql_count = conn.execute(text("SELECT COUNT(*) FROM perjalanan_tujuan")).scalar()

    print(f"Verifikasi -> PostgreSQL: {pg_count} baris | MySQL: {mysql_count} baris")

if __name__ == "__main__":
    seed_databases()