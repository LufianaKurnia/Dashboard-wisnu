import os
import certifi
from pathlib import Path
from typing import Optional
import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine

env_path = Path(__file__).resolve().parent.parent / ".env"
load_dotenv(dotenv_path=env_path)

app = FastAPI(title="API Wisata Nusantara (Multi-DBMS)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_pg_engine():
    return create_engine(os.getenv("PG_URL"), pool_pre_ping=True)

def get_mysql_engine():
    return create_engine(
        os.getenv("MYSQL_URL"),
        pool_pre_ping=True,
        connect_args={"ssl": {"ca": certifi.where()}}
    )

@app.get("/")
def root():
    return {"status": "online", "message": "FastAPI Multi-DBMS Wisnus Aktif"}

@app.get("/api/dashboard")
def get_dashboard_data(
    tahun: Optional[int] = Query(None),
    bulan: Optional[int] = Query(None),
    provinsi: Optional[str] = Query(None)
):
    try:
        df_asal = pd.read_sql("SELECT * FROM perjalanan_asal", get_pg_engine())
        df_tujuan = pd.read_sql("SELECT * FROM perjalanan_tujuan", get_mysql_engine())

        if tahun is not None:
            df_asal = df_asal[df_asal["tahun"] == tahun]
            df_tujuan = df_tujuan[df_tujuan["tahun"] == tahun]
        if bulan is not None:
            df_asal = df_asal[df_asal["bulan"] == bulan]
            df_tujuan = df_tujuan[df_tujuan["bulan"] == bulan]
        if provinsi:
            p = provinsi.strip().upper()
            df_asal = df_asal[df_asal["provinsi"] == p]
            df_tujuan = df_tujuan[df_tujuan["provinsi"] == p]

        df_merged = pd.merge(
            df_asal, df_tujuan,
            on=["provinsi", "tahun", "bulan", "nama_bulan"],
            how="outer",
            suffixes=("_asal", "_tujuan")
        )
        df_merged["jumlah_perjalanan_asal"] = df_merged["jumlah_perjalanan_asal"].fillna(0).astype(int)
        df_merged["jumlah_perjalanan_tujuan"] = df_merged["jumlah_perjalanan_tujuan"].fillna(0).astype(int)
        df_merged["net_flow"] = df_merged["jumlah_perjalanan_tujuan"] - df_merged["jumlah_perjalanan_asal"]

        return {
            "total_records": len(df_merged),
            "summary": {
                "total_asal": int(df_merged["jumlah_perjalanan_asal"].sum()),
                "total_tujuan": int(df_merged["jumlah_perjalanan_tujuan"].sum())
            },
            "data": df_merged.sort_values(["tahun", "bulan", "provinsi"]).to_dict(orient="records")
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
