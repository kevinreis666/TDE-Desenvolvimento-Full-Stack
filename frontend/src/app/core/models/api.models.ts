export type PerfilUsuario = 'ADMIN' | 'AUTOR';
export type FormatoCurso = 'PRESENCIAL' | 'EAD' | 'SEMI_PRESENCIAL';
export type TurnoDisciplina = 'MATUTINO' | 'VESPERTINO' | 'NOTURNO' | 'INTEGRAL';
export type TipoQuestao = 'ABERTA' | 'MULTIPLA_ESCOLHA';
export type NivelDificuldade = 'FACIL' | 'MEDIA' | 'DIFICIL';
export type TipoAvaliacao = 'AV1' | 'AV2' | 'FINAL' | 'SEGUNDA_CHAMADA' | 'SIMULADO';
export type TipoAtividade = 'USUARIO' | 'CURSO' | 'DISCIPLINA' | 'QUESTAO' | 'AVALIACAO' | 'TEMPLATE';

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface ApiError {
  status: number;
  error: string;
  message: string;
  fieldErrors?: Record<string, string>;
}

export interface UserSession {
  id: number;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  cursoIds: number[];
  disciplinaIds: number[];
}

export interface LoginResponse {
  token: string;
  tipoToken: string;
  expiraEmMs: number;
  usuario: UserSession;
}

export interface VinculoResumo {
  id: number;
  nome: string;
}

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  cursos: VinculoResumo[];
  disciplinas: VinculoResumo[];
  criadoEm: string;
}

export interface UsuarioResumo {
  total: number;
  administradores: number;
  autores: number;
}

export interface Curso {
  id: number;
  nome: string;
  descricao?: string;
  formato: FormatoCurso;
  ativo: boolean;
  totalDisciplinas: number;
  criadoEm: string;
}

export interface CursoResumo {
  total: number;
  ativos: number;
  inativos: number;
}

export interface Disciplina {
  id: number;
  nome: string;
  descricao?: string;
  cargaHoraria: number;
  turno: TurnoDisciplina;
  cursos: VinculoResumo[];
  cursoId: number;
  cursoNome: string;
  criadoEm: string;
}

export interface DisciplinaResumo {
  total: number;
  noturno: number;
  vespertino: number;
  outrosTurnos: number;
}

export interface Alternativa {
  id?: number;
  texto: string;
  correta: boolean;
  ordem?: number;
}

export interface Questao {
  id: number;
  enunciado: string;
  tipo: TipoQuestao;
  dificuldade: NivelDificuldade;
  respostaEsperada?: string;
  disciplinaId: number;
  disciplinaNome: string;
  cursoId: number;
  cursoNome: string;
  autorId: number;
  autorNome: string;
  alternativas: Alternativa[];
  utilizadaEmAvaliacao: boolean;
  criadoEm: string;
}

export interface QuestaoResumo {
  total: number;
  abertas: number;
  multiplaEscolha: number;
}

export interface TemplateAvaliacao {
  id: number;
  nome: string;
  descricao?: string;
  instituicao?: string;
  cabecalho?: string;
  rodape?: string;
  nomeArquivo?: string;
  tipoConteudo?: string;
  tamanhoArquivo?: number;
  possuiArquivo: boolean;
  ativo: boolean;
  criadoEm: string;
}

export interface AvaliacaoItem {
  id?: number;
  questaoId: number;
  enunciado?: string;
  tipo?: TipoQuestao;
  dificuldade?: NivelDificuldade;
  valor: number;
  ordem?: number;
}

export interface Avaliacao {
  id: number;
  titulo: string;
  semestre: string;
  docente: string;
  dataAplicacao: string;
  tipo: TipoAvaliacao;
  instrucoes?: string;
  cursoId: number;
  cursoNome: string;
  disciplinaId: number;
  disciplinaNome: string;
  autorId: number;
  autorNome: string;
  templateId?: number | null;
  templateNome?: string | null;
  pontuacaoTotal: number;
  totalQuestoes: number;
  itens: AvaliacaoItem[];
  criadoEm: string;
}

export interface DashboardData {
  totalUsuarios: number;
  totalCursos: number;
  totalDisciplinas: number;
  totalAvaliacoes: number;
  totalQuestoes: number;
  totalTemplates: number;
  cursosAtivos: number;
  visaoGeral: { mes: string; avaliacoes: number; questoes: number }[];
  ultimasAtividades: { id: number; tipo: TipoAtividade; titulo: string; descricao: string; criadoEm: string }[];
  avaliacoesRecentes: {
    id: number;
    titulo: string;
    cursoNome: string;
    disciplinaNome: string;
    tipo: TipoAvaliacao;
    dataAplicacao: string;
    pontuacaoTotal: number;
  }[];
}
