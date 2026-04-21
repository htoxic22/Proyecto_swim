from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, text
from pydantic import BaseModel
from typing import Optional
import os
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

app = FastAPI(title="Swim Analyzer API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DATABASE_URL = os.getenv("DATABASE_URL")
engine = create_engine(DATABASE_URL)

client = Groq(api_key=os.getenv("GROQ_API_KEY"))

# 👇 modelo configurable (EVITA ERRORES FUTUROS)
MODEL_NAME = os.getenv("MODEL_NAME", "llama-3.1-70b-versatile")

class NadadorCreate(BaseModel):
    nombre: str
    apellido: str
    fecha_nacimiento: Optional[str] = None
    peso_kg: Optional[float] = None
    altura_cm: Optional[float] = None
    categoria: Optional[str] = None

class SesionCreate(BaseModel):
    nadador_id: int
    estilo_id: int
    fecha: str
    duracion_minutos: Optional[int] = None
    distancia_metros: Optional[int] = None
    observaciones: Optional[str] = None

class MetricaCreate(BaseModel):
    sesion_id: int
    tiempo_segundos: float
    brazadas_por_piscina: int
    frecuencia_ciclo: Optional[float] = None
    angulo_entrada_mano: Optional[float] = None
    distancia_subacuatica: Optional[float] = None
    tiempo_reaccion: Optional[float] = None

class ConsultaCreate(BaseModel):
    nadador_id: int
    pregunta: str

@app.get("/")
def root():
    return {"mensaje": "Swim Analyzer API funcionando", "version": "1.0"}

@app.get("/nadadores")
def get_nadadores():
    with engine.connect() as conn:
        result = conn.execute(text("SELECT * FROM nadadores ORDER BY id"))
        return [dict(row._mapping) for row in result]

@app.post("/nadadores")
def crear_nadador(nadador: NadadorCreate):
    with engine.connect() as conn:
        result = conn.execute(text("""
            INSERT INTO nadadores (nombre, apellido, fecha_nacimiento, peso_kg, altura_cm, categoria)
            VALUES (:nombre, :apellido, :fecha_nacimiento, :peso_kg, :altura_cm, :categoria)
            RETURNING *
        """), nadador.dict())
        conn.commit()
        return dict(result.fetchone()._mapping)

@app.get("/nadadores/{nadador_id}")
def get_nadador(nadador_id: int):
    with engine.connect() as conn:
        result = conn.execute(text("SELECT * FROM nadadores WHERE id = :id"), {"id": nadador_id})
        row = result.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Nadador no encontrado")
        return dict(row._mapping)

@app.get("/sesiones")
def get_sesiones():
    with engine.connect() as conn:
        result = conn.execute(text("""
            SELECT s.*, n.nombre, n.apellido, e.nombre as estilo
            FROM sesiones_entrenamiento s
            JOIN nadadores n ON s.nadador_id = n.id
            JOIN estilos e ON s.estilo_id = e.id
            ORDER BY s.fecha DESC
        """))
        return [dict(row._mapping) for row in result]

@app.post("/sesiones")
def crear_sesion(sesion: SesionCreate):
    with engine.connect() as conn:
        result = conn.execute(text("""
            INSERT INTO sesiones_entrenamiento 
            (nadador_id, estilo_id, fecha, duracion_minutos, distancia_metros, observaciones)
            VALUES (:nadador_id, :estilo_id, :fecha, :duracion_minutos, :distancia_metros, :observaciones)
            RETURNING *
        """), sesion.dict())
        conn.commit()
        return dict(result.fetchone()._mapping)

@app.get("/metricas/{sesion_id}")
def get_metricas(sesion_id: int):
    with engine.connect() as conn:
        result = conn.execute(
            text("SELECT * FROM metricas_biomecanicas WHERE sesion_id = :id"),
            {"id": sesion_id}
        )
        return [dict(row._mapping) for row in result]

@app.post("/metricas")
def crear_metrica(metrica: MetricaCreate):
    swolf = int(metrica.tiempo_segundos) + metrica.brazadas_por_piscina
    data = metrica.dict()
    data["swolf"] = swolf

    with engine.connect() as conn:
        result = conn.execute(text("""
            INSERT INTO metricas_biomecanicas 
            (sesion_id, tiempo_segundos, brazadas_por_piscina, swolf,
             frecuencia_ciclo, angulo_entrada_mano, distancia_subacuatica, tiempo_reaccion)
            VALUES (:sesion_id, :tiempo_segundos, :brazadas_por_piscina, :swolf,
                    :frecuencia_ciclo, :angulo_entrada_mano, :distancia_subacuatica, :tiempo_reaccion)
            RETURNING *
        """), data)
        conn.commit()
        return dict(result.fetchone()._mapping)

@app.post("/consulta-entrenador")
def consulta_entrenador(consulta: ConsultaCreate):
    try:
        with engine.connect() as conn:
            nadador = conn.execute(
                text("SELECT * FROM nadadores WHERE id = :id"),
                {"id": consulta.nadador_id}
            ).fetchone()

            if not nadador:
                raise HTTPException(status_code=404, detail="Nadador no encontrado")

            metricas = conn.execute(text("""
                SELECT m.*, s.fecha, s.distancia_metros, e.nombre as estilo
                FROM metricas_biomecanicas m
                JOIN sesiones_entrenamiento s ON m.sesion_id = s.id
                JOIN estilos e ON s.estilo_id = e.id
                WHERE s.nadador_id = :id
                ORDER BY s.fecha DESC LIMIT 5
            """), {"id": consulta.nadador_id}).fetchall()

        nadador_dict = dict(nadador._mapping)

        metricas_txt = "\n".join([
            f"- Fecha: {dict(m._mapping)['fecha']}, Estilo: {dict(m._mapping)['estilo']}, "
            f"SWOLF: {dict(m._mapping)['swolf']}, Tiempo: {dict(m._mapping)['tiempo_segundos']}s, "
            f"Brazadas: {dict(m._mapping)['brazadas_por_piscina']}"
            for m in metricas
        ])

        contexto = f"""Eres un entrenador experto en natación.
Analiza los datos del atleta y responde con recomendaciones claras.

ATLETA: {nadador_dict['nombre']} {nadador_dict['apellido']}
Categoría: {nadador_dict['categoria']}

MÉTRICAS:
{metricas_txt}
"""

        mensaje = client.chat.completions.create(
            model=MODEL_NAME,  # ✅ corregido
            max_tokens=500,
            messages=[
                {"role": "user", "content": f"{contexto}\n\nPregunta: {consulta.pregunta}"}
            ]
        )

        respuesta = mensaje.choices[0].message.content

        return {"respuesta": respuesta}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/estilos")
def get_estilos():
    with engine.connect() as conn:
        result = conn.execute(text("SELECT * FROM estilos"))
        return [dict(row._mapping) for row in result]