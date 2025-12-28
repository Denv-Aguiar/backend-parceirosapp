## Visão Geral (backend-parceirosapp)
API em Node.js/Express com Sequelize/MySQL para autenticação, lojas, categorias, produtos e complementos. Suporta upload de imagens de produtos (Multer) e relacionamentos N:N entre produtos e grupos de complementos.

### Estrutura de Pastas (raiz do backend)
- `server.js` — bootstrap do Express, middlewares, rotas, conexão DB.
- `.sequelizerc` — aponta caminhos de models, migrations e seeders para o Sequelize CLI.
- `src/config/`
  - `config.js` — configuração do Sequelize (dev/prod/test).
  - `multer.js` — configuração de upload; salva em `uploads/products/`.
- `src/models/`
  - `index.js` — instancia Sequelize e define associações:
    - User ↔ Store/ServiceProvider (1:1)
    - Store ↔ Category (1:N)
    - Category ↔ Product (1:N)
    - Store ↔ Product (1:N)
    - Store ↔ AddonGroup (1:N)
    - AddonGroup ↔ AddonItem (1:N)
    - Product ↔ AddonGroup (N:N via `product_addon_groups` com campos `product_id`, `addon_group_id`)
  - `User.js`, `Store.js`, `ServiceProvider.js`, `Admin.js` — entidades de usuário/loja/prestador/admin.
  - `Category.js` — categorias de catálogo (order, active, store_id).
  - `Product.js` — produtos (type, active, name, description, price, image, stockControl, stockQty, featured, serve, weight, weightUnit, tags, drinks, category_id, store_id).
  - `AddonGroup.js` — grupos de complementos (min/max/required/active, store_id).
  - `AddonItem.js` — itens de complemento (name, price, active, group_id).
  - `ProductAddonGroup.js` — pivô N:N entre produtos e grupos; campos: `product_id`, `addon_group_id`.
- `src/controllers/`
  - `AuthController.js` — login, registro, /me (retorna user + store/provider).
  - `AdminController.js` — ações administrativas.
  - `CategoryController.js` — CRUD e listagem por loja; listagem inclui produtos ativos com atributos principais.
  - `ProductController.js` — CRUD completo:
    - `create`: valida store/categoria, aceita upload (campo `image`), salva campos de estoque/destaque/peso/tags/drinks, cria vínculos de complementos (pivô).
    - `getOne`: retorna produto com addonGroups + items.
    - `update`: atualiza campos (com fallback para valores atuais), troca imagem se enviada, regrava vínculos de complementos.
    - `listByStore`, `listByCategory`, `delete` (soft delete via `active=false`).
  - `AddonGroupController.js`, `AddonItemController.js` — CRUD de grupos e itens de complementos.
- `src/routes/` — declara rotas Express agrupadas (auth, categorias, produtos, addons).
- `src/migrations/` — migrações do Sequelize (ex.: `20251205185420-add-categoria-to-service-provider.js`).
- `uploads/products/` — destino dos uploads de produto (servir via `/uploads/...`).

### Fluxos Principais (API)
- Autenticação: retorna token JWT; endpoints protegidos exigem `Authorization: Bearer <token>`.
- Categorias: `GET /categories/store/:store_id` retorna categorias ativas com produtos ativos (atributos principais).
- Produtos:
  - `POST /products` — multipart com campo `image` (file) e demais campos (`store_id`, `category_id`, `name`, `description`, `price`, `type`, `featured`, `stockControl`, `stockQty`, `serve`, `weight`, `weightUnit`, `tags`, `drinks`, `addonGroups`).
  - `PUT /products/:id` — aceita multipart; se `addonGroups` presente, regrava vínculos na tabela pivô.
  - `GET /products/:id` — inclui addonGroups e items.
- Complementos: `POST /addons/groups`, `POST /addons/items`, `GET /addons/groups/:store_id` (grupos com itens).
- Pedidos: 
  - `GET /orders` — lista pedidos da loja (filtros: `status`, `period`)
  - `GET /orders/:id` — detalhe do pedido com itens e timeline
  - `PUT /orders/:id/status` — atualiza status do pedido (body: `{ status: "novo" | "preparando" | "a-caminho" | "entregue" | "cancelado" }`)

### Observações Importantes
- Tabela pivô: garanta que `product_addon_groups` tenha colunas `product_id` e `addon_group_id` (o código espera esse nome).
- Imagens: salvas em `uploads/products` e referenciadas como `/uploads/products/<arquivo>`; o app Expo prefixa com a URL base (sem `/api`).
- Campos booleanos/string: `featured`, `stockControl` aceitam `"true"/"false"` ou boolean; `addonGroups`, `tags`, `drinks` podem ser string JSON ou array.

---

## Sistema de Agendamentos (Barbearia/Salão)

### Visão Geral
Sistema completo para gerenciamento de serviços e agendamentos voltado para estabelecimentos como barbearias e salões de beleza.

### Estrutura de Tabelas

#### **service_categories**
Categorias de serviços (Corte, Barba, Manicure, etc)
- `id`, `store_id`, `name`, `description`, `icon`, `is_active`

#### **services**
Serviços oferecidos pela loja
- `id`, `store_id`, `category_id`, `name`, `description`, `price`, `duration_minutes`, `image`, `is_active`

#### **availability_schedules**
Horários de funcionamento por dia da semana
- `id`, `store_id`, `day_of_week` (0=Domingo, 6=Sábado), `start_time`, `end_time`, `is_active`

#### **blocked_dates**
Datas específicas bloqueadas (feriados, férias)
- `id`, `store_id`, `date`, `reason`

#### **appointments**
Agendamentos de clientes
- `id`, `store_id`, `client_id`, `service_id`
- `appointment_date`, `appointment_time`
- `client_name`, `client_phone`, `client_address` (cópia dos dados do cliente)
- `status`: `pendente`, `confirmado`, `em-andamento`, `concluido`, `cancelado`, `nao-compareceu`
- `notes`, `cancellation_reason`

### Controllers

#### **ServiceController** (`src/controllers/ServiceController.js`)
Gerenciamento de categorias e serviços (rotas protegidas)

**Categorias:**
- `POST /api/services/categories` — criar categoria
- `GET /api/services/categories` — listar categorias da loja
- `PUT /api/services/categories/:id` — atualizar categoria
- `DELETE /api/services/categories/:id` — deletar categoria

**Serviços:**
- `POST /api/services` — criar serviço (multipart com `image`)
- `GET /api/services` — listar serviços da loja
- `GET /api/services/:id` — detalhes do serviço
- `PUT /api/services/:id` — atualizar serviço (multipart)
- `DELETE /api/services/:id` — deletar serviço

**Upload de Imagens:**
```javascript
POST /api/services
Content-Type: multipart/form-data

FormData:
  - name: "Corte Masculino"
  - description: "Corte tradicional"
  - price: "30.00"
  - duration_minutes: "30"
  - category_id: 1
  - image: File
```
Arquivos salvos em: `uploads/services/{storeSlug}/`

#### **AppointmentController** (`src/controllers/AppointmentController.js`)
Gerenciamento de agendamentos (rotas protegidas)

**Endpoints:**
- `GET /api/services/appointments` — listar agendamentos da loja
  - Filtros: `status`, `date`, `period` (today/week/month)
  - Retorna com dados de `service` e `client`
- `GET /api/services/appointments/:id` — detalhes do agendamento
- `PUT /api/services/appointments/:id/status` — atualizar status
  - Body: `{ status: "confirmado", cancellation_reason: "..." }`
- `GET /api/services/clients` — listar clientes que já agendaram
  - Retorna com total de agendamentos e último agendamento

**Disponibilidade:**
- `GET /api/services/availability` — listar horários de funcionamento
- `POST /api/services/availability` — definir horários
  - Body: `{ schedules: [{ day_of_week: 1, start_time: "09:00", end_time: "18:00" }] }`

**Datas Bloqueadas:**
- `GET /api/services/blocked-dates` — listar datas bloqueadas
- `POST /api/services/blocked-dates` — adicionar data bloqueada
  - Body: `{ date: "2025-12-25", reason: "Natal" }`
- `DELETE /api/services/blocked-dates/:id` — remover data bloqueada

#### **PublicServiceController** (`src/controllers/PublicServiceController.js`)
API pública para clientes (não requer autenticação de parceiro)

**Endpoints:**
- `GET /api/public/services/services?store_id=X` — listar serviços da loja
  - Retorna categorias com serviços ativos
- `GET /api/public/services/calendar?store_id=X&month=12&year=2025` — calendário disponível
  - Retorna `working_days` e `blocked_dates`
- `GET /api/public/services/available-slots?store_id=X&service_id=Y&date=2025-12-26` — horários disponíveis
  - Gera slots de 30 minutos
  - Remove horários já agendados
  - Valida dia de funcionamento e datas bloqueadas
- `POST /api/public/services/appointments` — criar agendamento (requer auth de cliente)
  - Headers: `Authorization: Bearer <client_token>`
  - Body: `{ store_id, service_id, appointment_date, appointment_time, notes }`
  - Auto-preenche dados do cliente (nome, telefone, endereço)

### Fluxo de Agendamento Completo

1. **Cliente visualiza serviços**
   ```javascript
   GET /api/public/services/services?store_id=1
   Response: {
     categories: [{
       id: 1,
       name: "Corte",
       services: [{ id: 1, name: "Corte Masculino", price: 30, duration_minutes: 30 }]
     }]
   }
   ```

2. **Cliente escolhe data**
   ```javascript
   GET /api/public/services/calendar?store_id=1&month=12&year=2025
   Response: {
     working_days: [1, 2, 3, 4, 5, 6], // Seg-Sáb
     blocked_dates: ["2025-12-25", "2025-12-31"]
   }
   ```

3. **Cliente escolhe horário**
   ```javascript
   GET /api/public/services/available-slots?store_id=1&service_id=1&date=2025-12-26
   Response: {
     available_slots: ["09:00:00", "09:30:00", "10:00:00", ...]
   }
   ```

4. **Cliente confirma agendamento**
   ```javascript
   POST /api/public/services/appointments
   Headers: { Authorization: "Bearer <client_token>" }
   Body: {
     store_id: 1,
     service_id: 1,
     appointment_date: "2025-12-26",
     appointment_time: "10:00:00",
     notes: "Preferência: degradê"
   }
   Response: { appointment: { id: 123, status: "pendente", ... } }
   ```

5. **Parceiro gerencia no painel**
   ```javascript
   GET /api/services/appointments
   Response: { appointments: [...] }

   PUT /api/services/appointments/123/status
   Body: { status: "confirmado" }
   ```

### Validações de Agendamento

O sistema valida automaticamente:
- ✅ Data não pode ser no passado
- ✅ Data não pode estar em `blocked_dates`
- ✅ Dia da semana deve ter horário configurado em `availability_schedules`
- ✅ Horário deve estar dentro do range de funcionamento
- ✅ Horário não pode estar ocupado por outro agendamento
- ✅ Cliente deve estar autenticado

### Geração de Slots

Algoritmo de geração de horários disponíveis:
```javascript
// Exemplo: Funcionamento 09:00 - 18:00, slots de 30min
// Agendamentos existentes: ["10:00:00", "14:00:00"]
// Resultado: ["09:00:00", "09:30:00", "10:30:00", "11:00:00", ..., "17:30:00"]

while (currentTime < endTime) {
  if (!bookedTimes.includes(currentTime)) {
    slots.push(currentTime);
  }
  currentTime += 30 minutes;
}
```

### Status de Agendamento

**Ciclo de vida:**
1. `pendente` - Criado pelo cliente, aguardando confirmação
2. `confirmado` - Confirmado pelo parceiro
3. `em-andamento` - Cliente chegou e está sendo atendido
4. `concluido` - Serviço finalizado
5. `cancelado` - Cancelado (por cliente ou parceiro)
6. `nao-compareceu` - Cliente não compareceu

### Middlewares Importantes

**authMiddleware** - Autenticação de parceiros
```javascript
// Extrai userId e storeId do token JWT
req.userId = decoded.id;
req.storeId = decoded.storeId;  // IMPORTANTE: adicionado para filtrar dados por loja
```

**clientAuthMiddleware** - Autenticação de clientes
```javascript
// Extrai clientId do token
req.clientId = decoded.id;
```

**storeContext** - Carrega dados da loja
```javascript
// Gera slug para uploads
req.storeSlug = `${slugify(store.nome_fantasia)}-${store.id}`;
```

**uploadServiceImages** - Upload de imagens de serviços
```javascript
// Salva em uploads/services/{storeSlug}/
multer.diskStorage({
  destination: `uploads/services/${req.storeSlug}/`,
  filename: `${fieldname}-${timestamp}-${random}${ext}`
})
```

### Autenticação JWT Atualizada

**Token agora inclui storeId:**
```javascript
// AuthController.js - Login
const tokenPayload = {
  id: user.id,
  email: user.email,
  storeId: fullUser.store.id  // Adicionado para filtrar dados
};

const token = jwt.sign(tokenPayload, JWT_SECRET, { expiresIn: '7d' });
```

**IMPORTANTE:** Após atualização do código, usuários devem fazer logout/login para obter novo token com `storeId`.

### Categorias Suportadas

O sistema de agendamentos funciona para as seguintes categorias:
- `barbearia`
- `salão de beleza` (normalizado para `salao de beleza`)

Outras categorias (restaurante, farmácia, etc) usam o sistema de produtos/pedidos.

### Erros Comuns

**❌ WHERE parameter "store_id" has invalid "undefined" value**
- **Causa:** Token JWT antigo sem `storeId`
- **Solução:** Fazer logout/login para gerar novo token

**❌ Unknown column 'client.profile_image_url'**
- **Causa:** Model ClientUser define `profile_image`, não `profile_image_url`
- **Solução:** Usar `profile_image` nos includes

**❌ Network Error no upload de serviço**
- **Causa:** Content-Type incorreto
- **Solução:** Forçar `Content-Type: multipart/form-data` no header

### Rotas Organizadas

```
/api
├── /auth                          # Autenticação parceiros
├── /auth/client                   # Autenticação clientes
├── /store                         # Gestão da loja
│   ├── /me                        # Dados da loja
│   ├── /profile                   # Atualizar perfil (imagens)
│   └── /status                    # Abrir/fechar
├── /services                      # Gestão de serviços (protegido)
│   ├── /categories                # CRUD categorias
│   ├── /                          # CRUD serviços
│   ├── /appointments              # Gerenciar agendamentos
│   ├── /clients                   # Listar clientes
│   ├── /availability              # Horários de funcionamento
│   └── /blocked-dates             # Datas bloqueadas
└── /public/services               # API pública (clientes)
    ├── /services                  # Listar serviços
    ├── /calendar                  # Calendário disponível
    ├── /available-slots           # Horários livres
    └── /appointments              # Criar agendamento
```

### Models Relacionados

```javascript
// src/models/index.js

// Service/Appointment relations
Store.hasMany(ServiceCategory, { foreignKey: 'store_id', as: 'serviceCategories' });
ServiceCategory.belongsTo(Store, { foreignKey: 'store_id', as: 'store' });

Store.hasMany(Service, { foreignKey: 'store_id', as: 'services' });
Service.belongsTo(Store, { foreignKey: 'store_id', as: 'store' });

ServiceCategory.hasMany(Service, { foreignKey: 'category_id', as: 'services' });
Service.belongsTo(ServiceCategory, { foreignKey: 'category_id', as: 'category' });

Store.hasMany(Appointment, { foreignKey: 'store_id', as: 'appointments' });
Appointment.belongsTo(Store, { foreignKey: 'store_id', as: 'store' });

ClientUser.hasMany(Appointment, { foreignKey: 'client_id', as: 'appointments' });
Appointment.belongsTo(ClientUser, { foreignKey: 'client_id', as: 'client' });

Service.hasMany(Appointment, { foreignKey: 'service_id', as: 'appointments' });
Appointment.belongsTo(Service, { foreignKey: 'service_id', as: 'service' });
```
