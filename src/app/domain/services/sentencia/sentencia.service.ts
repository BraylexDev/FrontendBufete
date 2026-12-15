import { Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { CreateSentenciaRequest, SentenciaResponse, DocumentoGestionFiltro, DocumentoGestionPage, DocumentoGestionResponse } from '../../models/sentencia.model';
import { map, Observable } from 'rxjs';
import { HttpParams } from '@angular/common/http';
import { ApiResponse, DownloadUrlDTO } from '../../models/node2.model';

@Injectable({
  providedIn: 'root'
})
export class SentenciaService {

  private baseUrl = environment.apiUrl + '/sentencias';
  private baseUrl2 = environment.apiUrl + '/nodes';

  urlToView: string = '';

  constructor(private http: HttpClient) { }

  crearSentencia(proceso: CreateSentenciaRequest): Observable<SentenciaResponse> {
      return this.http.post<SentenciaResponse>(this.baseUrl, proceso );
    }

  listarDocsPorCliente(idCliente: string): Observable<SentenciaResponse[]> {
    return this.http.get<SentenciaResponse[]>(`${this.baseUrl}/cliente/${idCliente}`);
  }  

  listarDocumentos(tipo: string): Observable<SentenciaResponse[]> {
    return this.http.get<SentenciaResponse[]>(`${this.baseUrl}/tipo/${tipo}`);
  }

  listarDocumentosPorAbogado(tipo: string): Observable<ApiResponse<SentenciaResponse[]>> {
    return this.http.get<ApiResponse<SentenciaResponse[]>>(`${this.baseUrl}/abogado/${tipo}`);
  }
  getDownloadUrl(nodeId: string): Observable<DownloadUrlDTO> {
      return this.http.get<ApiResponse<DownloadUrlDTO>>(
        `${this.baseUrl2}/${nodeId}/downloadDoc`,
      ).pipe(
        map(response => {
          if (response.success && response.data) {
            return response.data;
          }
          throw new Error(response.errors || 'Error obteniendo URL de descarga');
        })
      );
    }
    getUrlFile(nodeId: string): string {
      this.getDownloadUrl(nodeId).subscribe({
        next: (downloadInfo) => {
          this.urlToView = downloadInfo.url;
        },
        error: (error) => {
          console.error('Error descargando archivo:', error);
        }
      });
      return this.urlToView;
    }
  
    downloadFile(nodeId: string): void {
      this.getDownloadUrl(nodeId).subscribe({
        next: (downloadInfo) => {
          const link = document.createElement('a');
          link.href = downloadInfo.url;
          link.download = downloadInfo.fileName;
          link.target = '_blank';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        },
        error: (error) => {
          console.error('Error descargando archivo:', error);
        }
      });
    }

    listarGestionDocumental(filtro: DocumentoGestionFiltro): Observable<ApiResponse<DocumentoGestionPage>> {
    let params = new HttpParams();
    Object.entries(filtro).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') params = params.set(key, String(value));
    });
    return this.http.get<ApiResponse<DocumentoGestionPage>>(`${this.baseUrl}/gestion`, { params });
  }

  obtenerDocumentoGestion(id: number): Observable<ApiResponse<DocumentoGestionResponse>> {
    return this.http.get<ApiResponse<DocumentoGestionResponse>>(`${this.baseUrl}/gestion/${id}`);
  }

  actualizarDocumentoGestion(id: number, request: { nombre: string; fecha: string; expedienteId?: number | null }): Observable<ApiResponse<DocumentoGestionResponse>> {
    return this.http.put<ApiResponse<DocumentoGestionResponse>>(`${this.baseUrl}/gestion/${id}`, request);
  }

  eliminarDocumentoGestion(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.baseUrl}/gestion/${id}`);
  }

  eliminarFile(id: number, tipoSentencia: string): any{
      return this.http.delete<any>(`${this.baseUrl}/${tipoSentencia}/${id}`);
    }
}
