import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse, PerfilUsuario, Usuario, UsuarioResumo } from '../models/api.models';

export interface UsuarioCreatePayload {
  nome: string;
  email: string;
  senha: string;
  perfil: PerfilUsuario;
  cursoIds: number[];
  disciplinaIds: number[];
}

export interface UsuarioUpdatePayload {
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  novaSenha?: string | null;
  cursoIds: number[];
  disciplinaIds: number[];
}

export interface PerfilUpdatePayload {
  nome: string;
  email: string;
  senhaAtual?: string | null;
  novaSenha?: string | null;
}

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/usuarios`;

  listar(filtros: { perfil?: string; q?: string; page?: number; size?: number } = {}): Observable<PageResponse<Usuario>> {
    let params = new HttpParams()
      .set('page', String(filtros.page ?? 0))
      .set('size', String(filtros.size ?? 10));
    if (filtros.perfil) params = params.set('perfil', filtros.perfil);
    if (filtros.q?.trim()) params = params.set('q', filtros.q.trim());
    return this.http.get<PageResponse<Usuario>>(this.baseUrl, { params });
  }

  resumo(): Observable<UsuarioResumo> {
    return this.http.get<UsuarioResumo>(`${this.baseUrl}/resumo`);
  }

  criar(payload: UsuarioCreatePayload): Observable<Usuario> {
    return this.http.post<Usuario>(this.baseUrl, payload);
  }

  atualizar(id: number, payload: UsuarioUpdatePayload): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.baseUrl}/${id}`, payload);
  }

  redefinirSenha(id: number, novaSenha: string): Observable<void> {
    return this.http.patch<void>(`${this.baseUrl}/${id}/redefinir-senha`, { novaSenha });
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  meuPerfil(): Observable<Usuario> {
    return this.http.get<Usuario>(`${this.baseUrl}/perfil`);
  }

  atualizarPerfil(payload: PerfilUpdatePayload): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.baseUrl}/perfil`, payload);
  }
}
