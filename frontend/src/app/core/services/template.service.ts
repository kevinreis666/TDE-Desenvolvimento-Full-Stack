import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PageResponse, TemplateAvaliacao } from '../models/api.models';

export interface TemplatePayload {
  nome: string;
  descricao?: string;
  instituicao?: string;
  cabecalho?: string;
  rodape?: string;
  ativo: boolean;
}

@Injectable({ providedIn: 'root' })
export class TemplateService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/templates`;

  listar(filtros: { ativo?: string; q?: string; page?: number; size?: number } = {}): Observable<PageResponse<TemplateAvaliacao>> {
    let params = new HttpParams()
      .set('page', String(filtros.page ?? 0))
      .set('size', String(filtros.size ?? 10));
    if (filtros.ativo === 'true' || filtros.ativo === 'false') params = params.set('ativo', filtros.ativo);
    if (filtros.q?.trim()) params = params.set('q', filtros.q.trim());
    return this.http.get<PageResponse<TemplateAvaliacao>>(this.baseUrl, { params });
  }

  criar(payload: TemplatePayload): Observable<TemplateAvaliacao> {
    return this.http.post<TemplateAvaliacao>(this.baseUrl, payload);
  }

  atualizar(id: number, payload: TemplatePayload): Observable<TemplateAvaliacao> {
    return this.http.put<TemplateAvaliacao>(`${this.baseUrl}/${id}`, payload);
  }

  enviarArquivo(id: number, file: File): Observable<TemplateAvaliacao> {
    const formData = new FormData();
    formData.append('arquivo', file);
    return this.http.post<TemplateAvaliacao>(`${this.baseUrl}/${id}/arquivo`, formData);
  }

  baixarArquivo(id: number): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/${id}/arquivo`, { responseType: 'blob' });
  }

  removerArquivo(id: number): Observable<TemplateAvaliacao> {
    return this.http.delete<TemplateAvaliacao>(`${this.baseUrl}/${id}/arquivo`);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
