export type TarjetaServicio = {
  titulo: string;
  etiqueta: string;
  descripcion: string;
  entregable: string;
};

export type PasoMetodo = {
  num: string;
  titulo: string;
  entregable: string;
};

export type BloqueEjemplo = {
  titulo: string;
  etiqueta: string;
  descripcion: string;
};

export type ContactoRumazaPromo = {
  titulo: string;
  metaDescripcion: string;
  etiquetaEntregable: string;
  lemaLinea1: string;
  lemaLinea2: string;
  intro: string[];
  urls: {
    contacto: string;
    sitio: string;
  };
  ctaPrincipal: string;
  ctaSecundario: string;
  diagnosticoTitulo: string;
  diagnosticoItems: { titulo: string; texto: string }[];
  queHacemosTitulo: string;
  queHacemosSub: string;
  servicios: TarjetaServicio[];
  metodoTitulo: string;
  metodoSub: string;
  metodoPasos: PasoMetodo[];
  ejemplosTitulo: string;
  ejemplosSub: string;
  ejemplos: BloqueEjemplo[];
  deporteTitulo: string;
  deporteParrafos: string[];
  deporteCta: string;
  stackTitulo: string;
  stackItems: { nombre: string; texto: string }[];
  cierreTitulo: string;
  cierreSub: string;
  notaPie: string;
};
