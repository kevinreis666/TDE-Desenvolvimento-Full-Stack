import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Curso, CursoResumo, FormatoCurso, PageResponse } from '../models/api.models';

export interface CursoPayload {
  nome: string;
  descricao?: string;
  formato: FormatoCurso;
  ativo: boolean;
}

@Injectable({ providedIn: 'root' })
export class CursoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/cursos`;

  listar(filtros: { q?: string; ativo?: string; formato?: string; page?: number; size?: number } = {}): Observable<PageResponse<Curso>> {
    let params = new HttpParams()
      .set('page', String(filtros.page ?? 0))
      .set('size', String(filtros.size ?? 10));
    if (filtros.q?.trim()) params = params.set('q', filtros.q.trim());
    if (filtros.ativo === 'true' || filtros.ativo === 'false') params = params.set('ativo', filtros.ativo);
    if (filtros.formato) params = params.set('formato', filtros.formato);
    return this.http.get<PageResponse<Curso>>(this.baseUrl, { params });
  }

  resumo(): Observable<CursoResumo> {
    return this.http.get<CursoResumo>(`${this.baseUrl}/resumo`);
  }

  criar(payload: CursoPayload): Observable<Curso> {
    return this.http.post<Curso>(this.baseUrl, payload);
  }

  atualizar(id: number, payload: CursoPayload): Observable<Curso> {
    return this.http.put<Curso>(`${this.baseUrl}/${id}`, payload);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
