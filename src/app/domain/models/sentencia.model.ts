export interface CreateSentenciaRequest {
    nombre: string;
    tipoSentencia: string;
    fechaSentencia: string;
    procesoId?: number | null;
    clienteId?: number | null;
    abogadoId: number;
}

export interface SentenciaResponse {
    id: number;
    nombre: string;
    tipoSentencia: string;
    tipoDocumento: string;
    fechaSentencia: string;
    procesoNunc: string | null;
    clienteNumeroDocumento: string | null;
    abogadoNombre: string;
    fileBlobId: string;
    createdById: number;
    procesoId?: number | null;
    expedienteId?: number | null;
}

export interface DocumentoGestionResponse {
  id: number;
  nombre: string;
  fecha: string;
  tipoDocumento: string;
  tipoSentencia: string;
  expedienteNombre: string | null;
  clienteIdentificacion: string | null;
  abogadoNombre: string | null;
  abogadoId: number | null;
  createdById: number | null;
  createdByNombre: string | null;
  fileBlobId: string | null;
  procesoId: number | null;
  expedienteId: number | null;
}

export interface DocumentoGestionPage {
  content: DocumentoGestionResponse[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export interface DocumentoGestionFiltro {
  tipoDocumento?: string;
  nombre?: string;
  desde?: string;
  hasta?: string;
  abogadoId?: number | null;
  page?: number;
  size?: number;
  sort?: 'fechaSentencia' | 'nombre';
  direction?: 'ASC' | 'DESC';
}
