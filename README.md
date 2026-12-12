# HabTra

Aplicación web de seguimiento de hábitos con visualización tipo matriz de contribuciones (estilo GitHub / Codeforces), pensada inicialmente para la comunidad de programación competitiva y diseñada para escalar hacia equipos compartidos (*teams*), aplicación móvil y un ecosistema multi-app con cuenta unificada.

---

## Características principales (Planificadas y actuales)

- **Matriz visual dinámica:** Cuadrícula anual o de ventana móvil (*Last Rolling Year*) con inicio de semana configurable (`Sun`–`Sat`) y etiquetas de meses calculadas automáticamente.
- **Unidades flexibles:** Registro en minutos puros (con conversión visual a `Xh Ym`) y soporte futuro para unidades enteras/decimales (problemas resueltos, vasos de agua, etc.).
- **Escalas de color personalizables (`ColorScale`):** Paletas y cantidad de niveles configurables con umbrales adaptativos según el historial del usuario.
- **Registro rápido:** Botones personalizados por hábito (`+15m`, `+30m`, `+45m`, `+1h`, etc.) para sumar progreso al día actual con un clic.
- **Teams y visibilidad compartida:** Creación de grupos para visualizar el progreso de compañeros de equipo.
- **Identidad unificada (SSO):** Inicio de sesión con Google compartiendo cuenta entre **HabTra** y futuras aplicaciones del ecosistema.

---

## Stack Tecnológico

- **Frontend:** React + TypeScript + Vite (con React Compiler y Oxlint)
- **Backend / BaaS (Planificado):** Supabase (PostgreSQL + Auth OAuth + Row Level Security)
- **Despliegue Web (Planificado):** Vercel o Cloudflare Pages
- **Empaquetado Móvil (Futuro):** Capacitor (iOS / Android)


## Arquitectura General

Plan a futuro
```text
[ Frontend: React + TypeScript + Vite ]
                 │
                 │  HTTPS + Token JWT (Sesión del usuario)
                 ▼
[ Capa Auth & API: Supabase Auth + PostgREST ]
                 │
                 │  SQL + Row Level Security (RLS)
                 ▼
[ Base de Datos: PostgreSQL en la nube ]
```
