import { ChangeDetectorRef, Component, computed, HostListener, inject, OnInit, signal } from '@angular/core';
import { CardComponent } from "../../../shared/components/card/card.component";
import { UserService } from '../../../../domain/services/user/user.service';
import { User } from '../../../../domain/models/user.model';
import { NgFor, NgIf } from '@angular/common';
import { Role } from '../../../../domain/models/role.model';
import { RoleService } from '../../../../domain/services/role/role.service';
import { Router, RouterModule } from '@angular/router';
import { EditUserService } from '../edit-user/service/edit-user.service';
import { AlertService, AlertType } from '../../../shared/alert/service/alert.service';
import { SharedModule } from '../../../shared/shared.module';
import { FormBuilder, FormGroup } from '@angular/forms';
import { debounceTime, distinctUntilChanged, Subject, takeUntil } from 'rxjs';
import { GestionRelacionUsuarioRequest, Usuario, UsuarioDependenciaDTO } from '../../../../domain/models/usuario.model';
import { ApiResponse } from '../../../../domain/models/apiResponse/api-response.model';
import { ProcesoStateService } from '../../../../domain/services/proceso/proceso-state.service';

declare var bootstrap: any;

@Component({
  selector: 'app-list-user',
  imports: [CardComponent, NgFor, NgIf, RouterModule, SharedModule],
  templateUrl: './list-user.component.html',
  styleUrl: './list-user.component.scss'
})
export class ListUserComponent implements OnInit {
  loading = signal(true);
  errorCarga = signal(false);

  private router = inject(Router);

  userAeliminar!: number;
  procesandoId: number | null = null;
  rolActual!: Role;
  userApiresponse!:  ApiResponse<Usuario[]>;

  users: Usuario[] = [];
  roles: Role[] = [];

  rolMap = new Map<number, string>();

  gestionModalAbierto = false;
  cargandoDependencias = false;
  usuarioGestionado: Usuario | null = null;
  tipoGestion: 'desactivar' | 'eliminar' | null = null;
  dependencias: UsuarioDependenciaDTO[] = [];
  reasignar = false;
  usuarioDestinoId: number | null = null;

  activeMenu: number | null = null;
  menuPosition = { top: 0, left: 0 };

  constructor(
    private svc: UserService, 
    private rolsvc: RoleService, 
    private editService: EditUserService, 
    private alertService: AlertService, 
    private changeDetectorRef: ChangeDetectorRef,
    private procesoStateService: ProcesoStateService) {
  }
  
  ngOnInit(): void {
    this.cargarUsers();
    this.cargarRoles();
  }

  toggleMenu(id: number, event: MouseEvent): void {
    event.stopPropagation();

    if (this.activeMenu === id) {
      this.closeMenu();
      return;
    }

    const button = event.currentTarget as HTMLElement;
    const rect = button.getBoundingClientRect();

    const menuHeight = 130;
    const menuWidth = 175;

    const showAbove = window.innerHeight - rect.bottom < menuHeight;

    this.menuPosition = {
      top: showAbove
        ? rect.top - menuHeight
        : rect.bottom,

      left: Math.max(
        5,
        Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 5)
      )
    };

    this.activeMenu = id;
  }

  closeMenu(): void {
    this.activeMenu = null;
  }

  @HostListener('document:click')
  onDocumentClick(): void {
    this.closeMenu();
  }

  /**
   * Métodos de ejemplo para acciones sobre usuarios
   */
  viewUsuario(id: number): void {
    // Implementar navegación o modal
  }

  editUsuario(id: number): void {
    // Implementar navegación o modal
  }

  /* deleteUsuario(id: number): void {
    console.log('Eliminar usuario:', id);
    if (confirm('¿Está seguro de que desea eliminar este usuario?')) {
      this.usuarioService.deleteUsuario(id)
        .pipe(takeUntil(this.destroy$))
        .subscribe({
          next: (response) => {
            if (response.success) {
              alert('Usuario eliminado exitosamente');
              this.loadUsuarios();
            }
          },
          error: (err) => {
            alert('Error al eliminar el usuario');
            console.error('Error eliminando usuario:', err);
          }
        });
    } 
  }*/

  /* ---------------FIN NUEVA IMPLEMENTACION ----------------------*/


  cargarUsers() {

    this.loading.set(true);
    this.errorCarga.set(false);

    this.svc.getUsers()
      .subscribe(
        {
          next: (data) => {
            this.userApiresponse = data;
            this.users = data.data ?? [];
            this.loading.set(false);
          },
          error: (err) => {
            console.error('Error fetching items', err);
            this.users = [];
            this.errorCarga.set(true);
            this.loading.set(false);
          }
        }
      );
  }
 
  cargarRoles() {
    this.rolsvc.listarRoles().subscribe({
      next: data => {
        this.roles = data;
        this.rolMap = new Map(data.map(r => [r.id, r.nombre]));
        this.changeDetectorRef.detectChanges();
      }
    });
  }

  nombreRol(id: number) {
    this.rolsvc.obtenerRol(id).subscribe({
      next: data => {
        this.rolActual = data;
      }
    });
  }

  obtenerRol(rolId: number): string {
    return this.rolMap.get(rolId) ?? 'Desconocido';
  }

  nav(id: number): void {
    if (!id || id <= 0) {
      this.triggerAlert('El ID del usuario no es válido.', 'danger');
      return;
    }
    sessionStorage.setItem('userToEdit', id.toString());
    this.router.navigate(['/admin/editarUsuario']);
  }

  asignarUserToEdit(par: number | undefined = 0) {
    this.editService.userToEdit = par;
  }

  cambiarEstado(usuario: Usuario): void {
    if (this.procesandoId !== null) return;
    if (usuario.activo) {
      this.abrirGestion(usuario, 'desactivar');
      return;
    }

    if (!window.confirm(`¿Desea reactivar a ${usuario.nombre} ${usuario.apellido ?? ''} y los registros que continúan relacionados con esta cuenta?`)) return;
    this.procesandoId = usuario.id;
    this.svc.activarUsuario(usuario.id).subscribe({
      next: () => {
        this.triggerAlert('Usuario y registros relacionados reactivados exitosamente.', 'success');
        this.cargarUsers();
        this.procesandoId = null;
        this.procesoStateService.limpiarEstado();
      },
      error: err => {
        this.triggerAlert(this.mensajeError(err, 'No fue posible reactivar el usuario.'), 'danger');
        this.procesandoId = null;
      }
    });
  }

  eliminarFisicamente(usuario: Usuario): void {
    if (this.procesandoId !== null || usuario.activo) return;
    this.abrirGestion(usuario, 'eliminar');
  }

  abrirGestion(usuario: Usuario, tipo: 'desactivar' | 'eliminar'): void {
    if (this.procesandoId !== null) return;
    this.usuarioGestionado = usuario;
    this.tipoGestion = tipo;
    this.dependencias = [];
    this.reasignar = false;
    this.usuarioDestinoId = null;
    this.gestionModalAbierto = true;
    this.cargandoDependencias = true;
    this.svc.getDependenciasUsuario(usuario.id).subscribe({
      next: response => {
        this.dependencias = response.data ?? [];
        this.cargandoDependencias = false;
      },
      error: err => {
        this.cargandoDependencias = false;
        this.gestionModalAbierto = false;
        this.triggerAlert(this.mensajeError(err, 'No fue posible consultar las dependencias del usuario.'), 'danger');
      }
    });
  }

  cancelarGestion(): void {
    if (this.procesandoId !== null) return;
    this.gestionModalAbierto = false;
    this.usuarioGestionado = null;
    this.tipoGestion = null;
    this.dependencias = [];
  }

  confirmarGestion(): void {
    const usuario = this.usuarioGestionado;
    const tipo = this.tipoGestion;
    if (!usuario || !tipo || this.procesandoId !== null) return;

    if (this.reasignar && !this.usuarioDestinoId) {
      this.triggerAlert('Seleccione el usuario al que se reasignarán las relaciones.', 'warning');
      return;
    }

    const nombre = `${usuario.nombre} ${usuario.apellido ?? ''}`;
    /* const mensaje = tipo === 'eliminar'
      ? `¿Desea proceder con la eliminación? Se eliminará a ${nombre}. Esta operación no se puede deshacer.`
      : `¿Desea proceder con la desactivación de ${nombre}?`;
    if (!window.confirm(mensaje)) return; */

    const request: GestionRelacionUsuarioRequest = {
      reasignar: this.reasignar,
      usuarioDestinoId: this.reasignar ? this.usuarioDestinoId : null
    };
    this.procesandoId = usuario.id;
    const operacion = tipo === 'eliminar'
      ? this.svc.deleteUsuario(usuario.id, request)
      : this.svc.desactivarUsuario(usuario.id, request);

    operacion.subscribe({
      next: () => {
        this.triggerAlert(tipo === 'eliminar'
          ? 'Usuario y datos relacionados eliminados.'
          : 'Usuario desactivado y relaciones gestionadas exitosamente.', 'success');
        this.gestionModalAbierto = false;
        this.usuarioGestionado = null;
        this.tipoGestion = null;
        this.cargarUsers();
        this.procesandoId = null;
        this.procesoStateService.limpiarEstado();
      },
      error: err => {
        this.triggerAlert(this.mensajeError(err, `No fue posible ${tipo} el usuario.`), 'danger');
        this.procesandoId = null;
      }
    });
  }

  confirmarEliminacion() {
    const modal = new bootstrap.Modal(document.getElementById('deleteModal'));
    modal.show();
  }


  get usuariosDestino(): Usuario[] {
    const requiereAbogado = this.dependencias.some(d => d.campo === 'abogado_responsable_id' || d.campo === 'abogado_id');
    return this.users.filter(u => u.activo && u.id !== this.usuarioGestionado?.id
      && (!requiereAbogado || this.rolMap.size === 0 || this.obtenerRol(u.rolId).toUpperCase() === 'ABOGADO'));
  }

  get tieneDependenciasIndirectas(): boolean {
    return this.dependencias.some(dependencia => dependencia.indirecta);
  }

  get totalDependencias(): number {
    return this.dependencias.reduce((total, dependencia) => total + dependencia.cantidad, 0);
  }

  get hayReasignables(): boolean {
    return this.dependencias.some(dependencia => dependencia.reasignable);
  }

  private mensajeError(err: any, fallback: string): string {
    return err?.error?.errors?.[0] ?? err?.error?.message ?? err?.error?.mensaje ?? fallback;
  }
 
  triggerAlert(message: string, type: AlertType) {
    this.alertService.showAlert(message, type);
  }

}
