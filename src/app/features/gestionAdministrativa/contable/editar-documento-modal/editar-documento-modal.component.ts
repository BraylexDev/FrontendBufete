import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { NgSelectModule } from '@ng-select/ng-select';
import { ExpedienteService } from '../../../../domain/services/expediente/expediente.service';
import { ExpedienteDTO } from '../../../../domain/models/expediente';
import { DocumentoGestionResponse } from '../../../../domain/models/sentencia.model';

@Component({
  selector: 'app-editar-documento-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, NgSelectModule],
  template: `
  <div class="modal-header">
    <h5 class="modal-title">Editar documento</h5>
    <button type="button" class="btn-close" aria-label="Cerrar" (click)="activeModal.dismiss()"></button>
  </div>
  <form [formGroup]="form" (ngSubmit)="guardar()">
    <div class="modal-body">
      <div class="mb-3">
        <label class="form-label" for="nombreDocumento">Nombre del documento</label>
        <input id="nombreDocumento" class="form-control" formControlName="nombre" maxlength="255">
        @if (form.controls.nombre.touched && form.controls.nombre.invalid) { <small class="text-danger">El nombre es obligatorio.</small> }
      </div>
      <div class="mb-3">
        <label class="form-label" for="fechaDocumento">Fecha</label>
        <input id="fechaDocumento" type="date" class="form-control" formControlName="fecha">
      </div>
      @if (esContrato) {
        <div class="mb-3">
          <label class="form-label">Expediente asociado</label>
          <ng-select [items]="expedientes" bindLabel="nombre" bindValue="id" formControlName="expedienteId" placeholder="Seleccione el expediente"></ng-select>
          @if (form.controls.expedienteId.touched && form.controls.expedienteId.invalid) { <small class="text-danger">El expediente es obligatorio.</small> }
        </div>
      }
      <div class="alert alert-light small mb-0">La versión actual del servicio documental no expone una operación de reemplazo de archivo. La edición modifica los metadatos y conserva el archivo original.</div>
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-outline-secondary" (click)="activeModal.dismiss()">Cancelar</button>
      <button type="submit" class="btn btn-primary" [disabled]="guardando">{{ guardando ? 'Guardando...' : 'Guardar cambios' }}</button>
    </div>
  </form>`
})
export class EditarDocumentoModalComponent implements OnInit {
  @Input({ required: true }) documento!: DocumentoGestionResponse;
  readonly activeModal = inject(NgbActiveModal);
  private readonly fb = inject(FormBuilder);
  private readonly expedienteService = inject(ExpedienteService);
  expedientes: ExpedienteDTO[] = [];
  guardando = false;
  esContrato = false;
  form = this.fb.group({ nombre: ['', [Validators.required, Validators.maxLength(255)]], fecha: ['', Validators.required], expedienteId: [null as number | null] });

  ngOnInit(): void {
    this.esContrato = this.documento.tipoDocumento?.trim().toLowerCase() === 'contrato de prestación de servicios';
    this.form.patchValue({ nombre: this.documento.nombre, fecha: this.documento.fecha, expedienteId: this.documento.expedienteId });
    if (this.esContrato) {
      this.form.controls.expedienteId.addValidators(Validators.required);
      if (this.documento.procesoId) {
        this.expedienteService.getExpedientesByProceso(this.documento.procesoId).subscribe({
          next: response => this.expedientes = response.data ?? [],
          error: () => this.expedientes = []
        });
      }
    } else {
      this.form.controls.expedienteId.clearValidators();
      this.form.controls.expedienteId.setValue(null);
    }
    this.form.controls.expedienteId.updateValueAndValidity();
  }

  guardar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.guardando = true;
    this.activeModal.close({
      nombre: this.form.controls.nombre.value!.trim(),
      fecha: this.form.controls.fecha.value!,
      expedienteId: this.esContrato ? this.form.controls.expedienteId.value : null
    });
  }
}
