import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { RolService } from '../../core/services/rol.service';
import { Authservice } from '../../core/auth/authservice';
@Component({ selector: 'app-menu-inicio', imports: [CommonModule, RouterLink], templateUrl: './menu-inicio.component.html', styleUrl: './menu-inicio.component.css' })
export class MenuInicioComponent { rolService = inject(RolService); auth = inject(Authservice); }
