# AvaliaTech — Guia de Execução

Sistema web completo de Gestão de Avaliações Acadêmicas dividido em duas aplicações independentes e integradas via API REST + JWT:

- **`backend/`** — API REST em **Java 25 + Spring Boot 4.1.2 + Spring Security + Spring Data JPA + JWT + OpenPDF** (`http://localhost:8080`)
- **`frontend/`** — SPA em **Angular 22 + TypeScript + Reactive Forms + HttpClient** (`http://localhost:4200`)

---

## Pré-requisitos

- **Java JDK 25** e **Maven 3.9+**
- **Node.js 22+** e **npm**
- *(Opcional)* **PostgreSQL 16+** ou **MySQL 8+** ou **Docker** (para trocar o banco padrão em arquivo)

---

## Início com 1 Clique no Windows (`.bat`)

Na raiz do projeto, dê um duplo clique em **`iniciar-avaliatech.bat`** (ou execute `.\iniciar-avaliatech.bat` no terminal). O script verifica Maven/Node, instala `node_modules` automaticamente caso ainda não exista, inicia o backend (`:8080`) e o frontend (`:4200`) em janelas separadas e abre `http://localhost:4200` no navegador assim que estiver pronto.

---

## 1. Executar o Backend (`http://localhost:8080`)

Por padrão, o backend persiste os dados em disco no banco relacional em arquivo (`backend/data/avaliatech.mv.db` em modo de compatibilidade PostgreSQL), sem exigir configuração manual.

```powershell
cd backend
mvn spring-boot:run
```

### Usando PostgreSQL ou MySQL (opcional)

Com Docker (`docker-compose.yml` na raiz):

```powershell
docker compose up -d
cd backend
$env:DB_USERNAME="avaliatech"; $env:DB_PASSWORD="avaliatech123"
mvn spring-boot:run -Dspring-boot.run.profiles=postgres
```

Ou apontando para seu PostgreSQL/MySQL local:

```powershell
$env:DB_URL="jdbc:postgresql://localhost:5432/avaliatech"
$env:DB_USERNAME="postgres"
$env:DB_PASSWORD="sua_senha"
mvn spring-boot:run -Dspring-boot.run.profiles=postgres
```

*(Para MySQL, utilize `-Dspring-boot.run.profiles=mysql`.)*

---

## 2. Executar o Frontend (`http://localhost:4200`)

Em outro terminal:

```powershell
cd frontend
npm install
npm start
```

Acesse no navegador: **http://localhost:4200**

---

## 3. Acesso inicial (Banco limpo)

O sistema inicia sem dados fictícios (0 cursos, 0 disciplinas, 0 questões, 0 avaliações e 0 templates). Apenas a conta inicial de administrador é criada caso o banco esteja vazio (configurável via `ADMIN_NOME`, `ADMIN_EMAIL` e `ADMIN_SENHA`):

| Perfil | E-mail | Senha |
|---|---|---|
| **ADMIN** | `admin@avaliatech.edu.br` | `admin123` |

---

## 4. Testes automatizados do Backend

```powershell
cd backend
mvn test
```

## 5. Build de produção do Frontend

```powershell
cd frontend
npm run build
```
