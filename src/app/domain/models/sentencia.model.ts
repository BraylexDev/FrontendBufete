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