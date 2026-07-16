import type { ContactoRumazaPromo } from "./types";

export const contactoRumazaPromo: Record<"es" | "en", ContactoRumazaPromo> = {
  es: {
    titulo: "Contacto",
    metaDescripcion:
      "¿Quieres un sitio con datos, automatización y claridad? RUMAZA Studio — diagnóstico en 48 h y soluciones sin humo.",
    etiquetaEntregable: "Entregable típico:",
    lemaLinea1: "A problemas,",
    lemaLinea2: "soluciones.",
    intro: [
      "Si quieres construir un sitio como este — con datos en vivo, calendarios, mapas, clasificaciones y una idea que merezca salir del Excel — visita **rumaza.io** y cuéntanos tu caso.",
      "Cogemos tus datos caóticos, tus procesos manuales y tus hojas de cálculo eternas y los convertimos en scrapers, automatizaciones y dashboards que trabajan solos, para pymes y proyectos digitales. Nos dices qué no funciona y te devolvemos una solución real, documentada y funcionando. Sin humo, sin reuniones eternas ni presentaciones en PowerPoint.",
    ],
    urls: {
      contacto: "https://rumaza.io/es/contacto",
      sitio: "https://rumaza.io/es",
    },
    ctaPrincipal: "Cuéntame tu problema",
    ctaSecundario: "Ver soluciones",
    diagnosticoTitulo: "Diagnóstico 48 h",
    diagnosticoItems: [
      {
        titulo: "Analizamos el problema",
        texto: "Objetivo, contexto y restricciones.",
      },
      {
        titulo: "Propuesta técnica clara",
        texto: "Enfoque, stack, riesgos y estimación.",
      },
      {
        titulo: "Entregables y siguientes pasos",
        texto: "Realistas. Sin humo.",
      },
    ],
    queHacemosTitulo: "Qué hacemos",
    queHacemosSub: "Soluciones concretas con entregables claros. Sin burocracia.",
    servicios: [
      {
        titulo: "Automatización de procesos",
        etiqueta: "Automatización",
        descripcion:
          "Tareas manuales → procesos automáticos. Menos tiempo perdido y menos errores.",
        entregable: "Automatización + logs + panel de control",
      },
      {
        titulo: "Scraping inteligente",
        etiqueta: "Data",
        descripcion:
          "Robots a medida, anti-bloqueos y monitorización. Información que no está en una API cómoda.",
        entregable: "Scraper + base de datos + monitorización",
      },
      {
        titulo: "Data & dashboards",
        etiqueta: "Análisis",
        descripcion:
          "Análisis técnico y diseño visual claro: decidir, no solo mirar pantallas bonitas.",
        entregable: "Dashboard + KPIs + alertas",
      },
      {
        titulo: "Sistemas internos",
        etiqueta: "Sistemas",
        descripcion:
          "Mini-ERP, mini-CRM, herramientas a medida. Adiós al Excel eterno y a procesos rotos.",
        entregable: "App interna + roles + trazabilidad",
      },
      {
        titulo: "Webs con cerebro",
        etiqueta: "Desarrollo",
        descripcion:
          "Django + React + datos + automatización. Webs que trabajan, no solo galerías de fotos.",
        entregable: "Web + API + automatizaciones",
      },
      {
        titulo: "Deporte / clubes",
        etiqueta: "Deporte",
        descripcion:
          "Web, gestión interna, datos y comunicación para clubes y academias. Hub del vertical deporte.",
        entregable: "Hub + soluciones deporte",
      },
    ],
    metodoTitulo: "Cómo funciona",
    metodoSub: "Método en pasos claros",
    metodoPasos: [
      { num: "01", titulo: "Me cuentas tu problema", entregable: "Contexto + objetivo + restricciones" },
      { num: "02", titulo: "Lo analizo en 48 h", entregable: "Diagnóstico (enfoque + riesgos)" },
      { num: "03", titulo: "Propuesta cerrada", entregable: "Entregables + timing" },
      { num: "04", titulo: "Desarrollamos", entregable: "Hitos + demo por iteración" },
      { num: "05", titulo: "Entrega documentada", entregable: "Código + documentación" },
      { num: "06", titulo: "Mantenimiento (opcional)", entregable: "Mejoras e incidencias" },
    ],
    ejemplosTitulo: "Ejemplos de soluciones",
    ejemplosSub: "Personalizado. Nos adaptamos a tu forma de trabajar.",
    ejemplos: [
      {
        titulo: "Datos & KPIs",
        etiqueta: "01",
        descripcion: "KPIs claros, pipeline de datos, dashboard y alertas. Menos adorno, más decisión.",
      },
      {
        titulo: "Ciencia de datos aplicada",
        etiqueta: "02",
        descripcion: "Modelos cuando aportan: baseline, métricas, entrega reproducible. Sin postureo.",
      },
      {
        titulo: "Automatización de flujos",
        etiqueta: "03",
        descripcion: "Integraciones, validaciones, logs y trazabilidad. Alertas y panel si aplica.",
      },
      {
        titulo: "Scraping a medida",
        etiqueta: "04",
        descripcion: "Dataset unificado, normalización, deduplicado y monitorización cuando toca.",
      },
      {
        titulo: "Web y SEO técnico",
        etiqueta: "05",
        descripcion: "Arquitectura clara, rendimiento, formularios e integraciones que suman.",
      },
      {
        titulo: "Marketing con datos",
        etiqueta: "06",
        descripcion: "Embudo, eventos, reporting y automatizaciones con Python.",
      },
    ],
    deporteTitulo: "Deporte: gestión y datos",
    deporteParrafos: [
      "Plataforma para operar un club con control: web pública, panel interno, datos y automatizaciones. Lo importante: que el equipo la use y que el sistema se mantenga.",
      "Gestión (jugadores, equipos, calendario, asistencia), patrocinadores, scraping de ligas/resultados si hace falta, dashboards y comunicación con control.",
    ],
    deporteCta: "Ver soluciones deporte",
    stackTitulo: "Stack habitual",
    stackItems: [
      { nombre: "Python", texto: "Automatización, datos y scraping." },
      { nombre: "Django", texto: "APIs y sistemas a medida." },
      { nombre: "React", texto: "Dashboards y producto usable." },
    ],
    cierreTitulo: "¿Tienes un problema que solucionar?",
    cierreSub: "Dime qué no está funcionando y te devolvemos una solución real.",
    notaPie:
      "Este sitio del Mundial 2026 es un proyecto independiente y de referencia; para encargos, producto y diagnóstico 48 h, el canal es RUMAZA Studio.",
  },
  en: {
    titulo: "Contact",
    metaDescripcion:
      "Want a data-driven site like this? RUMAZA Studio — 48h diagnosis and no-fluff delivery.",
    etiquetaEntregable: "Typical deliverable:",
    lemaLinea1: "Problems in,",
    lemaLinea2: "solutions out.",
    intro: [
      "If you want to build a site like this — live data, schedules, maps, standings and an idea that deserves more than a spreadsheet — visit **rumaza.io** and tell us what you need.",
      "We take messy data, manual workflows and endless Excel and turn them into scrapers, automation and dashboards that run for SMEs and digital products. You say what is broken; we return something real, documented and working. No fluff, no endless meetings, no empty PowerPoints.",
    ],
    urls: {
      contacto: "https://rumaza.io/es/contacto",
      sitio: "https://rumaza.io/en",
    },
    ctaPrincipal: "Tell us your problem",
    ctaSecundario: "See solutions",
    diagnosticoTitulo: "48h diagnosis",
    diagnosticoItems: [
      {
        titulo: "We analyse the problem",
        texto: "Goal, context and constraints.",
      },
      {
        titulo: "Clear technical proposal",
        texto: "Approach, stack, risks and estimate.",
      },
      {
        titulo: "Deliverables and next steps",
        texto: "Realistic. No fluff.",
      },
    ],
    queHacemosTitulo: "What we do",
    queHacemosSub: "Concrete solutions with clear deliverables. Minimal bureaucracy.",
    servicios: [
      {
        titulo: "Process automation",
        etiqueta: "Automation",
        descripcion: "Manual tasks → automated flows. Less time lost, fewer mistakes.",
        entregable: "Automation + logs + control panel",
      },
      {
        titulo: "Smart scraping",
        etiqueta: "Data",
        descripcion: "Custom robots, anti-blocking and monitoring when there is no easy API.",
        entregable: "Scraper + database + monitoring",
      },
      {
        titulo: "Data & dashboards",
        etiqueta: "Analytics",
        descripcion: "Technical analysis and clear visuals: decide, don’t only admire charts.",
        entregable: "Dashboard + KPIs + alerts",
      },
      {
        titulo: "Internal systems",
        etiqueta: "Systems",
        descripcion: "Mini-ERP/CRM and tailored tools. Replace eternal Excel and broken processes.",
        entregable: "Internal app + roles + traceability",
      },
      {
        titulo: "Webs with a brain",
        etiqueta: "Development",
        descripcion: "Django + React + data + automation. Sites that work, not just photo galleries.",
        entregable: "Web + API + automations",
      },
      {
        titulo: "Sports / clubs",
        etiqueta: "Sports",
        descripcion: "Web, internal ops, data and comms for clubs and academies. Sports vertical hub.",
        entregable: "Hub + sports solutions",
      },
    ],
    metodoTitulo: "How it works",
    metodoSub: "Clear steps",
    metodoPasos: [
      { num: "01", titulo: "You describe the problem", entregable: "Context + goal + constraints" },
      { num: "02", titulo: "We analyse within 48h", entregable: "Diagnosis (approach + risks)" },
      { num: "03", titulo: "Closed proposal", entregable: "Deliverables + timing" },
      { num: "04", titulo: "We build", entregable: "Milestones + demo each iteration" },
      { num: "05", titulo: "Documented handover", entregable: "Code + documentation" },
      { num: "06", titulo: "Maintenance (optional)", entregable: "Improvements & incidents" },
    ],
    ejemplosTitulo: "Solution examples",
    ejemplosSub: "Tailored. We adapt to how you work.",
    ejemplos: [
      {
        titulo: "Data & KPIs",
        etiqueta: "01",
        descripcion: "Clear KPIs, data pipeline, dashboard and alerts. Less decoration, more decisions.",
      },
      {
        titulo: "Applied data science",
        etiqueta: "02",
        descripcion: "Models when they help: baseline, metrics, reproducible delivery. No posturing.",
      },
      {
        titulo: "Flow automation",
        etiqueta: "03",
        descripcion: "Integrations, validation, logs and traceability. Alerts and panel when useful.",
      },
      {
        titulo: "Custom scraping",
        etiqueta: "04",
        descripcion: "Unified dataset, normalisation, deduplication and monitoring when needed.",
      },
      {
        titulo: "Web & technical SEO",
        etiqueta: "05",
        descripcion: "Clear architecture, performance, forms and integrations that add value.",
      },
      {
        titulo: "Data-driven marketing",
        etiqueta: "06",
        descripcion: "Funnel, events, reporting and Python automations.",
      },
    ],
    deporteTitulo: "Sports: operations & data",
    deporteParrafos: [
      "A platform to run a club with control: public site, internal panel, data and automations — built so the team actually uses it and it stays maintainable.",
      "Roster, teams, schedule, attendance, sponsors, external league/results scraping if needed, dashboards and comms with guardrails.",
    ],
    deporteCta: "See sports solutions",
    stackTitulo: "Typical stack",
    stackItems: [
      { nombre: "Python", texto: "Automation, data and scraping." },
      { nombre: "Django", texto: "APIs and tailored backends." },
      { nombre: "React", texto: "Dashboards and usable product UI." },
    ],
    cierreTitulo: "Need something fixed?",
    cierreSub: "Say what isn’t working and we’ll reply with a real approach.",
    notaPie:
      "This World Cup 2026 site is an independent reference project; for commissions, product work and the 48h diagnosis, the channel is RUMAZA Studio.",
  },
};
