export type LegalDocument = {
  titulo: string;
  fechaActualizacion: string;
  bloques: { titulo: string; parrafos: string[] }[];
};
