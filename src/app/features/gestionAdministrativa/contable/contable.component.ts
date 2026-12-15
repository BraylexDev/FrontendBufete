import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { SharedModule } from '../../shared/shared.module';
import { SentenciaService } from '../../../domain/services/sentencia/sentencia.service';
import { DocumentoGestionFiltro, DocumentoGestionResponse } from '../../../domain/models/sentencia.model';
import { SentenciaModalComponent } from '../../sentencias/componentes/sentencia-modal/sentencia-modal.component';
import { EditarDocumentoModalComponent } from './editar-documento-modal/editar-documento-modal.component';
import { AuthService } from '../../../domain/services/auth/auth.service';
import { UserService } from '../../../domain/services/user/user.service';
import { Router } from '@angular/router';
import { VerDocumentoService } from '../../shared/components/ver-documento/ver-documento-service/ver-documento.service';
import { Usuario } from '../../../domain/models/usuario.model';

@Component({
  selector: 'app-contable',
  standalone: true,
  imports: [SharedModule, CommonModule, FormsModule, NgbPaginationModule],
  providers: [DatePipe],
  templateUrl: './contable.component.html',
  styleUrl: './contable.component.scss'
})
export class ContableComponent implements OnInit {
  documentos: DocumentoGestionResponse[] = [];
  abogados: Usuario[] = [];
  cargando = false;
  error: string | null = null;
  mensaje: string | null = null;
  filtroBusqueda = '';
  tipoDocumento = '';
  desde = '';
  hasta = '';
  abogadoId: number | null = null;
  page = 1;
  pageSize = 10;
  totalItems = 0;
  esAdministrador = false;
  readonly tiposDocumento = [
    'Contrato de Prestación de Servicios',
    'Impuestos adicionales de funcionamiento comercial',
    'Pago de IVA',
    'Pago de seguridad social y complementarios'
  ];

  constructor(private readonly sentenciaService: SentenciaService, private readonly modalService: NgbModal,
    private readonly authService: AuthService, private readonly userService: UserService,
    private readonly verDocumentoService: VerDocumentoService, private readonly router: Router) {}

  ngOnInit(): void {
    const rol = this.authService.currentUser()?.role ?? '';
    this.esAdministrador = ['ADMIN', 'ADMINISTRADOR', 'admin'].includes(rol);
    if (this.esAdministrador) {
      this.userService.getAbogados().subscribe({ next: r => this.abogados = r.data ?? [], error: () => this.abogados = [] });
    }
    this.cargarDocumentos();
  }

  cargarDocumentos(): void {
    this.cargando = true; this.error = null;
    const filtro: DocumentoGestionFiltro = {
      tipoDocumento: this.tipoDocumento || undefined, nombre: this.filtroBusqueda.trim() || undefined,
      desde: this.desde || undefined, hasta: this.hasta || undefined, abogadoId: this.esAdministrador ? this.abogadoId : undefined,
      page: this.page - 1, size: this.pageSize, sort: 'fechaSentencia', direction: 'DESC'
    };
    this.sentenciaService.listarGestionDocumental(filtro).subscribe({
      next: response => {
        const pagina = response.data; this.documentos = pagina?.content ?? [];
        this.totalItems = pagina?.totalElements ?? 0; this.cargando = false;
      },
      error: err => { this.error = err?.error?.message || 'No fue posible consultar los documentos.'; this.cargando = false; }
    });
  }

  aplicarFiltros(): void { this.page = 1; this.cargarDocumentos(); }
  limpiarFiltros(): void { this.filtroBusqueda = ''; this.tipoDocumento = ''; this.desde = ''; this.hasta = ''; this.abogadoId = null; this.page = 1; this.cargarDocumentos(); }
  cambiarPagina(page: number): void { this.page = page; this.cargarDocumentos(); }

  abrirRegistro(): void {
    const ref = this.modalService.open(SentenciaModalComponent, { size: 'lg', centered: true });
    ref.componentInstance.modalTitle = 'Registrar documento';
    ref.componentInstance.tipoSentencia = 'CONTABLE';
    ref.result.then(() => this.cargarDocumentos()).catch(() => undefined);
  }

  editar(documento: DocumentoGestionResponse): void {
    const ref = this.modalService.open(EditarDocumentoModalComponent, { size: 'lg', centered: true });
    ref.componentInstance.documento = documento;
    ref.result.then((request: { nombre: string; fecha: string; expedienteId: number | null }) => {
      this.sentenciaService.actualizarDocumentoGestion(documento.id, request).subscribe({
        next: () => { this.mensaje = 'Documento actualizado correctamente.'; this.cargarDocumentos(); },
        error: err => this.error = err?.error?.message || 'No fue posible actualizar el documento.'
      });
    }).catch(() => undefined);
  }

  confirmarEliminacion(documento: DocumentoGestionResponse): void {
    const confirmado = window.confirm(`¿Está seguro de que desea eliminar el documento ${documento.nombre}? Esta acción no se puede deshacer.`);
    if (!confirmado) return;
    this.sentenciaService.eliminarDocumentoGestion(documento.id).subscribe({
      next: () => { this.mensaje = 'Documento eliminado correctamente.'; this.cargarDocumentos(); },
      error: err => this.error = err?.error?.message || 'No fue posible eliminar el documento.'
    });
  }

  consultar(documento: DocumentoGestionResponse): void {
    if (!documento.fileBlobId) return;
    this.sentenciaService.getDownloadUrl(documento.fileBlobId).subscribe({
      next: info => { this.verDocumentoService.urlDocumentToConsult = info.url; this.router.navigate(['/admin/ver']); },
      error: err => this.error = err?.error?.message || 'No fue posible consultar el archivo.'
    });
  }

  descargar(documento: DocumentoGestionResponse): void {
    if (documento.fileBlobId) this.sentenciaService.downloadFile(documento.fileBlobId);
  }
  esContrato(documento: DocumentoGestionResponse): boolean {
    return documento.tipoDocumento?.trim().toLowerCase() === 'contrato de prestación de servicios';
  }
  trackById(_: number, item: DocumentoGestionResponse): number { return item.id; }
}
