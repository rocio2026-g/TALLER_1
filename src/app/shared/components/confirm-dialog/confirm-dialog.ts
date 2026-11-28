import { Component, EventEmitter, Input, Output } from '@angular/core';


@Component({
  selector: 'app-confirm-dialog',
  template: `
    <div class="overlay-dialogo overlay-confirmar" (click)="cancelar.emit()" (keydown.escape)="cancelar.emit()">
      <div class="dialogo dialogo-confirmar" role="alertdialog" aria-modal="true" aria-labelledby="pregunta-confirmacion" (click)="$event.stopPropagation()">
        <p id="pregunta-confirmacion" class="dialogo-pregunta">{{ mensaje }}</p>
        <div class="dialogo-botones">
          <button type="button" class="btn-primario" [disabled]="ocupado" (click)="aceptar.emit()">{{ ocupado ? 'Procesando...' : 'Aceptar' }}</button>
          <button type="button" class="btn-secundario" [disabled]="ocupado" (click)="cancelar.emit()">Cancelar</button>
        </div>
      </div>
    </div>`
})
export class ConfirmDialog {
  @Input() mensaje = '';
  @Input() ocupado = false;
  @Output() aceptar = new EventEmitter<void>();
  @Output() cancelar = new EventEmitter<void>();
}
