import { Component, OnDestroy, OnInit } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { NgbDropdownModule } from '@ng-bootstrap/ng-bootstrap';
import { finalize } from 'rxjs';
import { ApiResponse } from '../../../../domain/models/apiResponse/api-response.model';
import { Role } from '../../../../domain/models/role.model';
import {
  ChangePasswordRequest,
  EditUsuario,
  UpdateUsuarioRequest,
} from '../../../../domain/models/usuario.model';
import { RoleService } from '../../../../domain/services/role/role.service';
import { UserService } from '../../../../domain/services/user/user.service';
import { AlertService, AlertType } from '../../../shared/alert/service/alert.service';
import { CardComponent } from '../../../shared/components/card/card.component';
import { SharedModule } from '../../../shared/shared.module';
import { EditUserService } from './service/edit-user.service';

@Component({
  selector: 'app-edit-user',
  imports: [CardComponent, SharedModule, NgbDropdownModule, RouterModule],
  templateUrl: './edit-user.component.html',
  styleUrl: './edit-user.component.scss',
})
export class EditUserComponent implements OnInit, OnDestroy {
  userApiresponse!: ApiResponse<EditUsuario>;
  paramEdit!: number;
  form: FormGroup;
  passwordForm: FormGroup;
  roles: Role[] = [];
  users!: EditUsuario;
  showPassword = false;
  savingBasicInfo = false;
  changingPassword = false;

  constructor(
    private svc: UserService,
    private fb: FormBuilder,
    private rolsvc: RoleService,
    private alertService: AlertService,
  ) {

    this.form = this.fb.group({
      nombre: ['', [Validators.required, Validators.maxLength(100)]],
      apellido: ['', [Validators.required, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(200)]],
      rol_id: ['', Validators.required],
    });

    this.passwordForm = this.fb.group(
      {
        oldPassword: [''],
        newPassword: ['', [Validators.required, Validators.minLength(8)]],
        confirmNewPassword: ['', Validators.required],
      },
      { validators: this.passwordMatchValidator },
    );
  }

  ngOnInit(): void {
    const id = sessionStorage.getItem('userToEdit');
    if (!id || !/^[1-9]\d*$/.test(id)) {
      sessionStorage.removeItem('userToEdit');
      this.triggerAlert(
        'No se encontró un usuario válido para editar.',
        'danger'
      );
      return;
    }

    this.paramEdit = Number(id);
    this.rolsvc.listarRoles().subscribe({
      next: (data) => {
        this.roles = data;
      },
      error: () => this.triggerAlert(
        'No fue posible cargar los tipos de usuario.',
        'danger'
      ),
    });

    // Cargar información del usuario
    this.cargarUsuario();

  }

  ngOnDestroy(): void {
    this.limpiarUsuarioEnEdicion();
  }

  cargarUsuario(): void {
    this.svc.getUsuarioById(this.paramEdit).subscribe({
      next: (response) => {
        this.userApiresponse = response;
        this.users = response.data;
        this.form.patchValue({
          nombre: this.users.nombre,
          apellido: this.users.apellido,
          email: this.users.email,
          rol_id: this.users.rolId,
        });
      },
      error: () => {
        this.triggerAlert(
          'No fue posible cargar los datos del usuario.',
          'danger'
        );
      }
    });
  }

  limpiarUsuarioEnEdicion(): void {
    sessionStorage.removeItem('userToEdit');
  }

  

  actualizarUser(): void {
    if (this.form.invalid || this.savingBasicInfo) {
      this.form.markAllAsTouched();
      return;
    }

    const request: UpdateUsuarioRequest = {
      nombre: this.form.value.nombre,
      apellido: this.form.value.apellido,
      email: this.form.value.email,
      rolId: Number(this.form.value.rol_id),
    };

    this.savingBasicInfo = true;
    this.svc.updateUsuario(this.paramEdit, request)
      .pipe(finalize(() => (this.savingBasicInfo = false)))
      .subscribe({
        next: () => {
          this.triggerAlert(
            'Datos del usuario actualizados exitosamente.',
            'success'
          );
          this.limpiarUsuarioEnEdicion();
        },
        error: (err) => {
          const mensaje = err?.error?.errors?.[0]
            ?? err?.error?.message
            ?? 'No fue posible actualizar los datos del usuario.';
          this.triggerAlert(mensaje, 'danger');
        }
      });
  }

  cambiarContrasena(): void {
    if (this.passwordForm.invalid || this.changingPassword) {
      this.passwordForm.markAllAsTouched();
      return;
    }

    const { oldPassword, newPassword } = this.passwordForm.value;
    const request: ChangePasswordRequest = { oldPassword, newPassword };

    this.changingPassword = true;
    this.svc.changePassword(this.paramEdit, request)
      .pipe(finalize(() => (this.changingPassword = false)))
      .subscribe({
        next: () => {
          this.triggerAlert('Contraseña cambiada exitosamente.', 'success');
          this.passwordForm.reset();
        },
        error: () => this.triggerAlert('No fue posible cambiar la contraseña. Verifica tu contraseña actual.', 'danger'),
      });
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.form.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  isPasswordFieldInvalid(fieldName: string): boolean {
    const field = this.passwordForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  passwordMatchValidator(control: AbstractControl): { [key: string]: boolean } | null {
    const password = control.get('newPassword');
    const confirmPassword = control.get('confirmNewPassword');

    if (!password || !confirmPassword || !confirmPassword.value) {
      return null;
    }

    return password.value === confirmPassword.value ? null : { passwordMismatch: true };
  }

  get passwordMismatch(): boolean {
    return this.passwordForm.hasError('passwordMismatch')
      && !!this.passwordForm.get('confirmNewPassword')?.touched;
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  triggerAlert(message: string, type: AlertType): void {
    this.alertService.showAlert(message, type);
  }
}
