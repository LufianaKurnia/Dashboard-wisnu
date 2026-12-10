import os
import certifi
from pathlib import Path
from typing import Optional
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, text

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

@app.get("/api")
@app.get("/api/")
def root():
    return {"status": "online", "message": "FastAPI Multi-DBMS Wisnus Aktif di Vercel"}

@app.get("/api/dashboard")
def get_dashboard_data(
    tahun: Optional[int] = Query(None),
    bulan: Optional[int] = Query(None),
    provinsi: Optional[str] = Query(None)
):
    try:
        conditions = []
        params = {}
        if tahun is not None:
            conditions.append("tahun = :tahun")
            params["tahun"] = tahun
        if bulan is not None:
            conditions.append("bulan = :bulan")
            params["bulan"] = bulan
        if provinsi:
            conditions.append("provinsi = :provinsi")
            params["provinsi"] = provinsi.strip().upper()

        where_clause = f" WHERE {' AND '.join(conditions)}" if conditions else ""

        with get_pg_engine().connect() as pg_conn:
            rows_asal = pg_conn.execute(
                text(f"SELECT provinsi, tahun, bulan, nama_bulan, jumlah_perjalanan FROM perjalanan_asal{where_clause}"),
                params
            ).mappings().all()

        with get_mysql_engine().connect() as my_conn:
            rows_tujuan = my_conn.execute(
                text(f"SELECT provinsi, tahun, bulan, nama_bulan, jumlah_perjalanan FROM perjalanan_tujuan{where_clause}"),
                params
            ).mappings().all()

        merged = {}
        for r in rows_asal:
            key = (r["provinsi"], r["tahun"], r["bulan"], r["nama_bulan"])
            merged[key] = {
                "provinsi": r["provinsi"],
                "tahun": r["tahun"],
                "bulan": r["bulan"],
                "nama_bulan": r["nama_bulan"],
                "jumlah_perjalanan_asal": int(r["jumlah_perjalanan"] or 0),
                "jumlah_perjalanan_tujuan": 0,
            }

        for r in rows_tujuan:
            key = (r["provinsi"], r["tahun"], r["bulan"], r["nama_bulan"])
            if key not in merged:
                merged[key] = {
                    "provinsi": r["provinsi"],
                    "tahun": r["tahun"],
                    "bulan": r["bulan"],
                    "nama_bulan": r["nama_bulan"],
                    "jumlah_perjalanan_asal": 0,
                    "jumlah_perjalanan_tujuan": 0,
                }
            merged[key]["jumlah_perjalanan_tujuan"] = int(r["jumlah_perjalanan"] or 0)

        data_list = sorted(merged.values(), key=lambda x: (x["tahun"], x["bulan"], x["provinsi"]))
        total_asal = 0
        total_tujuan = 0
        for item in data_list:
            item["net_flow"] = item["jumlah_perjalanan_tujuan"] - item["jumlah_perjalanan_asal"]
            total_asal += item["jumlah_perjalanan_asal"]
            total_tujuan += item["jumlah_perjalanan_tujuan"]

        return {
            "total_records": len(data_list),
            "summary": {
                "total_asal": total_asal,
                "total_tujuan": total_tujuan
            },
            "data": data_list
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))