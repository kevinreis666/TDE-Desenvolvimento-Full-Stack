import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Disciplina, DisciplinaResumo, PageResponse, TurnoDisciplina } from '../models/api.models';

export interface DisciplinaPayload {
  nome: string;
  descricao?: string;
  cargaHoraria: number;
  turno: TurnoDisciplina;
  cursoIds: number[];
}

@Injectable({ providedIn: 'root' })
export class DisciplinaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/disciplinas`;

  listar(filtros: { cursoId?: number | string | null; turno?: string; q?: string; page?: number; size?: number } = {}): Observable<PageResponse<Disciplina>> {
    let params = new HttpParams()
      .set('page', String(filtros.page ?? 0))
      .set('size', String(filtros.size ?? 10));
    if (filtros.cursoId) params = params.set('cursoId', String(filtros.cursoId));
    if (filtros.turno) params = params.set('turno', filtros.turno);
    if (filtros.q?.trim()) params = params.set('q', filtros.q.trim());
    return this.http.get<PageResponse<Disciplina>>(this.baseUrl, { params });
  }

  resumo(): Observable<DisciplinaResumo> {
    return this.http.get<DisciplinaResumo>(`${this.baseUrl}/resumo`);
  }

  criar(payload: DisciplinaPayload): Observable<Disciplina> {
    return this.http.post<Disciplina>(this.baseUrl, payload);
  }

  atualizar(id: number, payload: DisciplinaPayload): Observable<Disciplina> {
    return this.http.put<Disciplina>(`${this.baseUrl}/${id}`, payload);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
