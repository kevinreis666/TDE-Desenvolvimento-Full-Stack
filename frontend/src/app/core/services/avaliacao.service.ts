import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Avaliacao, PageResponse, TipoAvaliacao } from '../models/api.models';

export interface AvaliacaoPayload {
  titulo: string;
  semestre: string;
  docente: string;
  dataAplicacao: string;
  tipo: TipoAvaliacao;
  instrucoes?: string | null;
  cursoId: number;
  disciplinaId: number;
  templateId?: number | null;
  itens: { questaoId: number; valor: number }[];
}

@Injectable({ providedIn: 'root' })
export class AvaliacaoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/avaliacoes`;

  listar(filtros: {
    cursoId?: number | string | null;
    disciplinaId?: number | string | null;
    tipo?: string;
    q?: string;
    page?: number;
    size?: number;
    sortBy?: string;
    sortDir?: 'asc' | 'desc';
  } = {}): Observable<PageResponse<Avaliacao>> {
    let params = new HttpParams()
      .set('page', String(filtros.page ?? 0))
      .set('size', String(filtros.size ?? 10));
    if (filtros.cursoId) params = params.set('cursoId', String(filtros.cursoId));
    if (filtros.disciplinaId) params = params.set('disciplinaId', String(filtros.disciplinaId));
    if (filtros.tipo) params = params.set('tipo', filtros.tipo);
    if (filtros.q?.trim()) params = params.set('q', filtros.q.trim());
    if (filtros.sortBy) params = params.set('sortBy', filtros.sortBy);
    if (filtros.sortDir) params = params.set('sortDir', filtros.sortDir);
    return this.http.get<PageResponse<Avaliacao>>(this.baseUrl, { params });
  }

  buscarPorId(id: number): Observable<Avaliacao> {
    return this.http.get<Avaliacao>(`${this.baseUrl}/${id}`);
  }

  criar(payload: AvaliacaoPayload): Observable<Avaliacao> {
    return this.http.post<Avaliacao>(this.baseUrl, payload);
  }

  atualizar(id: number, payload: AvaliacaoPayload): Observable<Avaliacao> {
    return this.http.put<Avaliacao>(`${this.baseUrl}/${id}`, payload);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  baixarPdf(id: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${id}/pdf`, { responseType: 'blob' });
  }
}
