import os
import re
import glob
import certifi
from pathlib import Path
import pandas as pd
from dotenv import load_dotenv
from sqlalchemy import create_engine, text

env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

BULAN_MAP = {
    "Januari": 1, "Februari": 2, "Maret": 3, "April": 4,
    "Mei": 5, "Juni": 6, "Juli": 7, "Agustus": 8,
    "September": 9, "Oktober": 10, "November": 11, "Desember": 12
}

def get_pg_engine():
    url = os.getenv("PG_URL")
    if not url:
        raise ValueError(f"PG_URL tidak ditemukan. Cek file: {env_path}")
    return create_engine(url)

def get_mysql_engine():
    url = os.getenv("MYSQL_URL")
    if not url:
        raise ValueError(f"MYSQL_URL tidak ditemukan. Cek file: {env_path}")
    return create_engine(
        url,
        connect_args={"ssl": {"ca": certifi.where()}}
    )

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
    print("=== 1. ETL Data Provinsi Asal -> Supabase (PostgreSQL) ===")
    df_asal = load_all_files("data/Asal *.csv")
    pg_engine = get_pg_engine()
    df_asal.to_sql("perjalanan_asal", pg_engine, if_exists="replace", index=False)
    print(f"Sukses! {len(df_asal)} baris masuk ke PostgreSQL (tabel: perjalanan_asal).\n")

    print("=== 2. ETL Data Provinsi Tujuan -> TiDB Cloud (MySQL) ===")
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
