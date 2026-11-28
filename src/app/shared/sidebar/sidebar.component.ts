import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { RolService } from '../../core/services/rol.service';
@Component({ selector: 'app-sidebar', imports: [CommonModule, RouterModule], templateUrl: './sidebar.component.html', styleUrl: './sidebar.component.css' })
export class SidebarComponent { rolService = inject(RolService); }
