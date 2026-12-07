import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Alternativa, NivelDificuldade, PageResponse, Questao, QuestaoResumo, TipoQuestao } from '../models/api.models';

export interface QuestaoPayload {
  enunciado: string;
  tipo: TipoQuestao;
  dificuldade: NivelDificuldade;
  respostaEsperada?: string | null;
  disciplinaId: number;
  alternativas: Pick<Alternativa, 'texto' | 'correta'>[];
}

@Injectable({ providedIn: 'root' })
export class QuestaoService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/questoes`;

  listar(filtros: {
    disciplinaId?: number | string | null;
    tipo?: string;
    dificuldade?: string;
    q?: string;
    somenteMinhas?: boolean;
    page?: number;
    size?: number;
    sortBy?: string;
    sortDir?: 'asc' | 'desc';
  } = {}): Observable<PageResponse<Questao>> {
    let params = new HttpParams()
      .set('page', String(filtros.page ?? 0))
      .set('size', String(filtros.size ?? 10));
    if (filtros.disciplinaId) params = params.set('disciplinaId', String(filtros.disciplinaId));
    if (filtros.tipo) params = params.set('tipo', filtros.tipo);
    if (filtros.dificuldade) params = params.set('dificuldade', filtros.dificuldade);
    if (filtros.q?.trim()) params = params.set('q', filtros.q.trim());
    if (filtros.somenteMinhas) params = params.set('somenteMinhas', 'true');
    if (filtros.sortBy) params = params.set('sortBy', filtros.sortBy);
    if (filtros.sortDir) params = params.set('sortDir', filtros.sortDir);
    return this.http.get<PageResponse<Questao>>(this.baseUrl, { params });
  }

  resumo(): Observable<QuestaoResumo> {
    return this.http.get<QuestaoResumo>(`${this.baseUrl}/resumo`);
  }

  criar(payload: QuestaoPayload): Observable<Questao> {
    return this.http.post<Questao>(this.baseUrl, payload);
  }

  atualizar(id: number, payload: QuestaoPayload): Observable<Questao> {
    return this.http.put<Questao>(`${this.baseUrl}/${id}`, payload);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
