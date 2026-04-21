import cv2
import numpy as np
import json
from datetime import datetime

# Simulación de análisis biomecánico con YOLO-Pose
# En producción real se usaría: from ultralytics import YOLO

def analizar_nadador_demo():
    """
    Demo del análisis biomecánico de un nadador.
    Simula lo que haría YOLO-Pose con una cámara real.
    """
    
    print("=" * 60)
    print("   SWIM ANALYZER - Módulo de Análisis Biomecánico")
    print("   Powered by YOLO-Pose")
    print("=" * 60)
    print()

    # Datos simulados que YOLO extraería del video
    frames_analizados = [
        {"frame": 1,  "angulo_hombro": 145, "angulo_codo": 160, "angulo_cadera": 175, "fase": "entrada"},
        {"frame": 5,  "angulo_hombro": 130, "angulo_codo": 145, "angulo_cadera": 170, "fase": "tirón"},
        {"frame": 10, "angulo_hombro": 110, "angulo_codo": 120, "angulo_cadera": 165, "fase": "empuje"},
        {"frame": 15, "angulo_hombro": 90,  "angulo_codo": 95,  "angulo_cadera": 172, "fase": "recobro"},
        {"frame": 20, "angulo_hombro": 145, "angulo_codo": 160, "angulo_cadera": 175, "fase": "entrada"},
    ]

    metricas_calculadas = {
        "nadador": "Carlos Martínez",
        "fecha_analisis": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "estilo": "Libre",
        "distancia_analizada": "100m",
        "tiempo_total": 58.5,
        "brazadas_por_piscina": 18,
        "swolf": 76,
        "frecuencia_ciclo": 0.85,
        "angulo_entrada_mano_promedio": 42.5,
        "distancia_subacuatica": 5.2,
        "tiempo_reaccion_salida": 0.68,
        "alineacion_horizontal": "Buena",
        "eficiencia_patada": "Media-Alta",
    }

    alertas_biomecanicas = [
        "Ángulo de entrada de mano óptimo (40-45°) ✓",
        "Frecuencia de patada baja en el último 25% ⚠️",
        "Buena alineación horizontal del cuerpo ✓",
        "Tiempo de reacción en bloque: 0.68s (dentro del rango olímpico) ✓",
        "Fase subacuática de 5.2m — puede mejorar hasta 7m ⚠️",
    ]

    recomendaciones = [
        "Aumentar frecuencia de patada en los últimos 25m",
        "Extender la fase subacuática del viraje a 6-7 metros",
        "Mantener el ángulo de entrada de mano entre 40-45°",
        "Trabajar la resistencia de patada en series de 50m",
    ]

    # Mostrar resultados
    print("Analizando video del nadador...")
    print()
    
    for frame in frames_analizados:
        print(f"Frame {frame['frame']:3d} | Fase: {frame['fase']:10s} | "
              f"Hombro: {frame['angulo_hombro']}° | "
              f"Codo: {frame['angulo_codo']}° | "
              f"Cadera: {frame['angulo_cadera']}°")
    
    print()
    print("-" * 60)
    print("MÉTRICAS CALCULADAS:")
    print("-" * 60)
    for key, value in metricas_calculadas.items():
        print(f"  {key:35s}: {value}")
    
    print()
    print("-" * 60)
    print("ALERTAS BIOMECÁNICAS:")
    print("-" * 60)
    for alerta in alertas_biomecanicas:
        print(f"  {alerta}")
    
    print()
    print("-" * 60)
    print("RECOMENDACIONES DEL SISTEMA:")
    print("-" * 60)
    for i, rec in enumerate(recomendaciones, 1):
        print(f"  {i}. {rec}")

    print()
    print("-" * 60)
    print("Guardando resultados en JSON...")
    
    resultado = {
        "metricas": metricas_calculadas,
        "frames": frames_analizados,
        "alertas": alertas_biomecanicas,
        "recomendaciones": recomendaciones
    }
    
    with open("resultado_analisis.json", "w", encoding="utf-8") as f:
        json.dump(resultado, f, ensure_ascii=False, indent=2)
    
    print("Archivo guardado: resultado_analisis.json ✓")
    print()
    print("=" * 60)
    print("Análisis completado exitosamente!")
    print("=" * 60)
    
    return resultado

def comparar_con_elite():
    """
    Comparador biomecánico: usuario vs nadador élite
    """
    print()
    print("=" * 60)
    print("   COMPARADOR BIOMECÁNICO — Usuario vs Élite")
    print("=" * 60)
    print()
    print(f"{'Métrica':<30} {'Tu atleta':>15} {'Élite':>15} {'Diferencia':>12}")
    print("-" * 75)
    
    comparacion = [
        ("Ángulo entrada mano (°)",   42.5,  44.0,  "+1.5°"),
        ("Dist. subacuática (m)",      5.2,   7.0,  "-1.8m"),
        ("Frecuencia ciclo (Hz)",      0.85,  0.95, "-0.10"),
        ("SWOLF (100m)",              76,    68,    "+8"),
        ("Tiempo reacción (s)",        0.68,  0.62, "+0.06s"),
        ("Brazadas/piscina",          18,    16,    "+2"),
    ]
    
    for metrica, atleta, elite, diff in comparacion:
        print(f"{metrica:<30} {str(atleta):>15} {str(elite):>15} {diff:>12}")
    
    print()
    print("Conclusión: El atleta tiene potencial de mejora principalmente")
    print("en la fase subacuática y frecuencia de ciclo.")

if __name__ == "__main__":
    analizar_nadador_demo()
    comparar_con_elite()