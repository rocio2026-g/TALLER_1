import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
@Component({ selector: 'app-pendiente', imports: [RouterLink], template: `<section class="empty-state"><h2>Módulo pendiente</h2><p>Esta opción todavía no tiene una pantalla implementada.</p><a routerLink="/app">Volver al inicio</a></section>` })
export class Pendiente {}
