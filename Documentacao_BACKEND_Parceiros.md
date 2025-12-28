# Documentacao Backend Parceiros / Tupan-App

## Visao geral
API REST em Node/Express com Sequelize + MySQL. Sustenta painel de parceiros (lojas), painel admin e app cliente. Funcionalidades: auth, lojas, catalogo (categorias/produtos/complementos), pedidos, financeiro, promocoes, uploads e banners. Uploads via Multer (produtos, loja, clientes, banners, entregadores).

## Estrutura (raiz `backend-parceirosapp/`)
- `server.js`: inicia Express, middlewares, rotas, conexao DB, Socket.IO e job de horarios da loja.
- `.sequelizerc`: paths de models/migrations/seeders (Sequelize CLI).
- `src/config/`: `config.js` (Sequelize), `multer.js` (uploads padrao).
- `src/models/`: `index.js` + entidades `User`, `Store`, `ServiceProvider`, `Admin`, `Category`, `Product`, `AddonGroup`, `AddonItem`, `ProductAddonGroup`, `Order`, `OrderItem`, `OrderStatusEvent`, `Promotion`, `ClientUser`, `ClientAddress`, `Banner`, `StoreSettings`, `AppSettings`.
- `src/controllers/`: Auth, Admin, Category, Product, AddonGroup, AddonItem, Store, Order, Finance, Promotion, ClientAuthController, ClientAddressController, BannerController, StoreSettingsController, AppSettingsController.
- `src/admin/`: controllers para fluxo admin (aprovacao de cadastros e listagem de lojas aprovadas).
- `src/jobs/`: rotinas agendadas (ex.: `storeHoursJob.js` para abrir/fechar loja automaticamente).
- `src/routes/`: `index.js` (agrupa auth/me/store/admin), `categories`, `products`, `addons`, `orders`, `finance`, `promotions`, `clientAuth.routes`, `clientAddress.routes`, `public.routes`, `banners.routes`, `storeSettings.routes`, `appSettings.routes`, rotas admin.
- `src/migrations/`: pedidos, promocoes, stores (perfil), clients, banners, store_settings/app_settings, horarios (opening_hours) e demais incrementos.
- `uploads/`: assets servidos em `/uploads` (produtos, lojas, clientes, banners, entregadores).

## Relacoes principais
- User 1:1 Store / ServiceProvider
- Store 1:N Category / Product / AddonGroup / Order / Promotion
- Category 1:N Product
- AddonGroup 1:N AddonItem
- Product N:N AddonGroup via `product_addon_groups` (`product_id`, `addon_group_id`)
- Order 1:N OrderItem / OrderStatusEvent
- Order N:1 ClientUser (via `client_id`)
- ClientUser 1:N Order / ClientAddress
- ClientAddress N:1 ClientUser (via `client_id`)

## Endpoints (painel parceiro)
- Auth: `POST /auth/login`, `GET /me`
- Store: `GET /store/me`, `PATCH /store/status`, `PUT /store/profile` (texto + imagens multipart)
- Configuracoes da loja: `GET /store/settings`, `PUT /store/settings` (taxas, raio, horarios, auto open/close, mensagem de loja fechada)
- Categorias: `GET /categories/store/:store_id`, `POST /categories`, `PUT /categories/:id`, `DELETE /categories/:id`
- Produtos: `GET /products/store/:store_id`, `GET /products/:id`, `GET /products/category/:category_id`, `POST /products` (multipart), `PUT /products/:id` (multipart), `DELETE /products/:id`
- Complementos: `GET /addons/groups/:store_id`, `POST /addons/groups`, `PUT /addons/groups/:id`, `DELETE /addons/groups/:id`, `POST /addons/items`, `PUT /addons/items/:id`, `DELETE /addons/items/:id`
- Pedidos: `POST /orders`, `GET /orders` (filtros `status`/`period`), `GET /orders/:id` (detalhe com `client` incluindo `profile_image_url` e `address` estruturado), `PATCH /orders/:id/status` (body: `{ status: "novo" | "preparando" | "a-caminho" | "entregue" | "cancelado" }`)
- Financeiro: `GET /finance/summary` (hoje/7d/30d/pendentes), `GET /finance/transactions?limit=50`
- Promocoes: `GET /promotions/store/:store_id`, `POST /promotions`, `PUT /promotions/:id`, `PATCH /promotions/:id/status`, `DELETE /promotions/:id`
- Entregadores: `GET /delivery/`, `POST /delivery/` (multipart `photo`), `PUT /delivery/:id` (multipart `photo`), `DELETE /delivery/:id`, `GET /delivery/:id`, `GET /delivery/:id/history` (stub), `PUT /delivery/:id/status`

## Endpoints (app cliente autenticado)
- Auth Cliente: `POST /api/auth/client/register`, `POST /api/auth/client/login`, `PUT /api/auth/client/profile` (multipart)
- Enderecos Cliente: `GET /api/auth/client/addresses`, `POST /api/auth/client/addresses`, `PUT /api/auth/client/addresses/:id`, `DELETE /api/auth/client/addresses/:id`, `PATCH /api/auth/client/addresses/:id/default`

## Endpoints publicos (app cliente)
- Lojas: `GET /api/public/stores` (lista), `GET /api/public/stores/search?q=`, `GET /api/public/stores/:id` (inclui categorias, produtos, imagens normalizadas, `delivery_fee`, `min_order_value`, `service_fee`)
- Produtos: `GET /api/public/products`, `GET /api/public/products/:id`
- Pedidos do cliente: `POST /api/public/orders`, `GET /api/public/orders`, `GET /api/public/orders/:id` (hoje exigem token do cliente via `authMiddleware`)
- Banners: `GET /api/banners/promo` (lista ativa)

## Endpoints admin
- Auth admin: `POST /api/admin/login`, `GET /api/admin/me`
- Pendentes: `GET /api/admin/pendentes`, `PUT /api/admin/aprovar/:id`, `PUT /api/admin/reprovar/:id`, `GET /api/admin/detalhes/:id`
- Lojas aprovadas: `GET /api/admin/lojas`

## Loja - Perfil, Imagens e Endereco
- Migration `20251209134000-add-profile-cover-description-to-stores.js` adiciona `profile_image`, `cover_image`, `description` na tabela `stores`.
- Model `Store` inclui os campos acima.
- Upload perfil/capa:
  - Rota `PUT /store/profile` (auth + multer fields `profile_image`, `cover_image`).
  - Middlewares: `storeContext` gera slug seguro `<nome>-<id>`; `uploadStoreImages` salva em `/uploads/stores/<slug>/` com nomes `profile_image-<timestamp>.jpg` e `cover_image-<timestamp>.jpg`.
  - Controller `updateProfile` atualiza nome, description e endereco (rua, numero, bairro, cidade, estado, cep). Categoria nao e alterada. Se enviar arquivos, salva e retorna URLs.
  - Resposta inclui `profile_image_url`, `cover_image_url`.
- Consulta de perfil: `GET /store/me` retorna loja logada com description e URLs de perfil/capa.
- Endereco: atualizado via `PUT /store/profile` com `rua, numero, bairro, cidade, estado, cep`. Campo reference/location ainda nao persiste.

## Configuracoes da loja e agendamento automatico
- Tabela/model `store_settings` com: `delivery_enabled`, `pickup_enabled`, `delivery_fee`, `min_delivery_value`, `delivery_radius_enabled`, `delivery_radius_km`, `delivery_time_label`, `service_fee`, `opening_hours` (JSON por dia), `auto_open_close_enabled`, `closed_message`.
- Rotas protegidas: `GET /api/store/settings`, `PUT /api/store/settings` (normaliza decimais trocando virgula por ponto; zera `delivery_radius_km` quando raio desabilitado).
- Job `storeHoursJob` roda a cada 3s (iniciado em `server.js`): abre/fecha a loja automaticamente conforme `opening_hours` quando `auto_open_close_enabled=true`, loga no console e emite eventos Socket.IO (`store:status:updated` para abrir/fechar, `store:opening:soon` para alerta de abertura, `store:closing:soon` para alerta de fechamento).
- `closed_message` pode ser usada no frontend para exibir aviso quando a loja estiver offline por agendamento.

## Pedidos (tabelas)
- `orders`: `id`, `store_id`, `code`, `customer_name`, `customer_phone`, `delivery_method` (entrega|retirada), `payment_method`, `address_line`, `total_amount`, `status`, `sla_minutes`, `eta_at`, `placed_at`, timestamps. Indices `(store_id, status, placed_at desc)`, `(store_id, placed_at desc)`.
- `order_items`: `id`, `order_id` FK, `name`, `qty`, `unit_price`, `note`.
- `order_status_events`: `id`, `order_id` FK, `status`, `occurred_at`. Indice `(order_id, occurred_at)`.
- Financeiro usa as tabelas de pedidos; nao ha tabelas extras de repasse/saque neste estagio.

## Promocoes (tabela) e Entregadores
- `promotions`: campos principais `type`, `discount_type/value`, `combo_price`, `products` (JSON), `category_id`, periodo (start/end, dias/horarios), `active`. Indices por `store_id/type/active/periodo`.
- `deliveries`: `id`, `store_id`, `name`, `phone`, `document`, `avatar`, `mode` (Moto|Bike|A pe), `fee`, `status` (online|offline|in_route|inactive), `completed`, `rating`, timestamps. Upload em `/uploads/entregadores`.

### Entregadores (Service Providers + Loja)
- Endpoint `GET /delivery` retorna a soma de:
  - Entregadores da loja (`deliveries`), origin `"store"`.
  - Prestadores aprovados em `service_providers` (categoria `entregador`), origin `"provider"` (hoje sem filtro por cidade/estado para garantir exibicao).
- Resposta: `{ data: [...], meta: { total, online, in_route } }`.
- Campos mapeados para providers: `id: "sp-<id>"`, `name: nome_fantasia`, `status: "online"`, `mode: "Moto"`, `fee: null`, `rating: 0`, `completed: 0`, `origin: "provider"`.

## Controller de pedidos (resumo)
- `list`: usa `store_id` do usuario autenticado; filtros status/periodo; ordena `placed_at desc`.
- `detail`: pedido da loja logada com `items` e `events`; timeline ordenada.
  - Inclui `ClientUser` com `ClientAddress` (endereco padrao ou primeiro disponivel)
  - Retorna `client.profile_image_url` via `buildFileUrl`
  - Retorna `client.address` estruturado (street, number, complement, neighborhood, city, state, zipcode, reference)
  - Fallback manual: se include do Sequelize falhar mas houver `client_id`, busca cliente e endereco manualmente
  - Logs detalhados para debug de dados do cliente e endereco
- `updateStatus`: valida status, atualiza pedido e cria evento. Endpoint: `PATCH /orders/:id/status` (body: `{ status: string }`). Status validos: `"novo"`, `"preparando"`, `"a-caminho"`, `"entregue"`, `"cancelado"`. Retorna `{ ok: true, status }`.

## Controller de promocoes (resumo)
- `listByStore`: valida loja do usuario, retorna promocoes com `status_label`.
- `create`/`update`: valida tipo, desconto/combo conforme o tipo, normaliza JSON (`products`, `days_of_week`).
- `toggleStatus`: ativa/desativa (`active` boolean).
- `remove`: exclui promocao da loja.

## Como rodar migrations
1) `cd backend-parceirosapp`
2) `npm install` (se necessario) e `npm install --save-dev sequelize-cli`
3) `npx sequelize-cli db:migrate`
4) Conferir: `npx sequelize-cli db:migrate:status`

## Sistema de Farmacia (Novo - Dezembro 2024)

### Estrutura de Dados
- **Tabelas:**
  - `pharmacy_categories`: categorias especificas de produtos de farmacia (Dores de cabeca, Higiene, Bebes, Beleza, Vitaminas, Dermocos meticos, etc.)
    - Campos: `id`, `store_id` (FK para `stores`), `name`, `description`, `icon`, `display_order`, `is_active`, timestamps
  - `pharmacy_products`: produtos de farmacia com informacoes especificas (receita, dosagem, principio ativo, etc.)
    - Campos principais: `id`, `store_id`, `pharmacy_category_id`, `name`, `description`, `price`, `image`, `ean_code`, `active_ingredient`, `requires_prescription` (boolean), `controlled_medication` (boolean), `dosage`, `manufacturer`, `stock_quantity`, `is_available`, `is_active`, timestamps

### Controllers
- **PharmacyProductController** (`src/controllers/PharmacyProductController.js`):
  - `listByStore`: lista produtos de uma farmacia com categoria incluida
  - `getById`: busca produto especifico com categoria
  - `createProduct`: cria produto com upload de imagem (salva em `src/uploads/pharmacy/{nome-loja}/products/`)
  - `updateProduct`: atualiza produto com possibilidade de trocar imagem
  - `deleteProduct`: remove produto (soft delete via `is_active=false`)
  - `toggleAvailability`: alterna disponibilidade do produto
  - Validacoes: EAN code, estoque >= 0, categoria valida, preco >= 0

- **PharmacyCategoryController** (`src/controllers/PharmacyCategoryController.js`):
  - `listByStore`: lista categorias ativas de uma farmacia
  - `create`: cria categoria para a loja
  - `update`: atualiza categoria existente
  - `delete`: remove categoria (soft delete)
  - `toggleStatus`: ativa/desativa categoria
  - `reorder`: reordena categorias (via `display_order`)

- **PublicPharmacyController** (`src/controllers/PublicPharmacyController.js`):
  - `listFeaturedProducts`: produtos em destaque para home do app (limit, filtros de disponibilidade/estoque)
  - `listPublicProducts`: lista produtos com filtros (store_id, category_id, paginacao)
  - `listPublicCategories`: categorias publicas (filtro por store_id)
  - `getProductDetails`: detalhes completos de um produto

### Rotas
- **Protegidas (Parceiros-App):**
  - `GET /api/pharmacy/categories` - lista categorias da loja
  - `POST /api/pharmacy/categories` - cria categoria
  - `PUT /api/pharmacy/categories/:id` - atualiza categoria
  - `DELETE /api/pharmacy/categories/:id` - remove categoria
  - `PATCH /api/pharmacy/categories/:id/status` - ativa/desativa
  - `PATCH /api/pharmacy/categories/reorder` - reordena
  - `GET /api/pharmacy/products` - lista produtos da loja
  - `GET /api/pharmacy/products/:id` - detalhes do produto
  - `POST /api/pharmacy/products` - cria produto (multipart com `image`)
  - `PUT /api/pharmacy/products/:id` - atualiza produto (multipart)
  - `DELETE /api/pharmacy/products/:id` - remove produto
  - `PATCH /api/pharmacy/products/:id/availability` - alterna disponibilidade

- **Publicas (Tupan-App):**
  - `GET /api/public/pharmacy/products/featured?limit=10` - produtos em destaque
  - `GET /api/public/pharmacy/products?store_id=X&category_id=Y&limit=50&page=1` - produtos com filtros
  - `GET /api/public/pharmacy/categories?store_id=X` - categorias publicas
  - `GET /api/public/pharmacy/products/:id` - detalhes do produto

### Upload de Imagens
- **Configuracao:** `src/config/multerPharmacy.js`
  - Pasta temporaria: `src/uploads/temp-pharmacy/`
  - Destino final: `src/uploads/pharmacy/{nome-loja-sanitizado}/products/`
  - Limite: 5MB
  - Formatos: JPG, PNG, WEBP
- **Processo:**
  1. Upload vai para pasta temporaria
  2. Controller move para pasta da loja (criando estrutura se necessario)
  3. Nome sanitizado: remove acentos, lowercase, hifens
  4. Retorna URL completa: `http://API_URL/uploads/pharmacy/{loja}/products/{arquivo}`

### Consolidacao de Uploads (25/12/2024)
- **Problema resolvido:** Existiam duas pastas de uploads (`backend-parceirosapp/uploads/` e `backend-parceirosapp/src/uploads/`)
- **Solucao:** Consolidado TUDO em `backend-parceirosapp/src/uploads/`
- **Estrutura final:**
  ```
  src/uploads/
  ├── banner-promo/       # Banners da home
  ├── products/           # Produtos de restaurante
  ├── pharmacy/           # Produtos de farmacia
  │   └── {nome-loja}/
  │       └── products/
  ├── stores/             # Imagens de lojas (profile/cover)
  │   └── {slug-loja}/
  ├── temp-pharmacy/      # Upload temporario farmacia
  ├── addons/
  ├── clients/
  └── entregadores/
  ```
- **Alteracoes:**
  - `server.js`: agora serve `path.join(__dirname, "src", "uploads")`
  - `multerPharmacy.js`: salva em `src/uploads/temp-pharmacy/`
  - `PharmacyProductController.js`: move para `src/uploads/pharmacy/`

### Exemplos de Resposta API

**GET /api/public/pharmacy/products/featured:**
```json
{
  "products": [{
    "id": 1,
    "name": "Dipirona Sodica 300mg",
    "price": 20,
    "image": "http://API_URL/uploads/pharmacy/poupe-ja/products/1766599652191-436152623.jpg",
    "requires_prescription": false,
    "controlled_medication": false,
    "stock_quantity": 50,
    "category": {
      "id": 1,
      "name": "Dores de cabeca"
    },
    "store": {
      "id": 2,
      "nome_fantasia": "Poupe Ja"
    }
  }]
}
```

**GET /api/public/pharmacy/products/:id:**
```json
{
  "id": 1,
  "name": "Dipirona Sodica 300mg",
  "description": "Dipirona Sodica 300mg para combater a dor de cabeca...",
  "price": 20,
  "image": "http://API_URL/uploads/pharmacy/poupe-ja/products/...",
  "ean_code": "127539518462",
  "active_ingredient": "Dipirona Sodica",
  "requires_prescription": false,
  "controlled_medication": false,
  "dosage": "Tomar um comprimido enquanto houver dor...",
  "manufacturer": "Prolab",
  "stock_quantity": 50,
  "store": { "id": 2, "nome_fantasia": "Poupe Ja", "categoria": "Farmacia" },
  "category": { "id": 1, "name": "Dores de cabeca", "icon": "pill" }
}
```

## Atualizacoes recentes
- **Sistema de Farmacia (25/12/2024):** endpoints publicos e protegidos, categorias, produtos com informacoes farmaceuticas (receita, dosagem, principio ativo), upload de imagens, consolidacao de uploads em `src/uploads/`
- `/api/store/settings`: configuracoes de entrega, retirada, taxas, raio, tempo estimado, service_fee, horarios (`opening_hours`), auto open/close, mensagem de loja fechada.
- `/api/app/settings`: `service_fee` global para checkout do app cliente.
- Rotas publicas `/api/public/stores`/`/search`/`:id` retornam `delivery_fee`, `min_order_value` e `service_fee`; produtos e addons retornam imagens normalizadas.
- `/api/public/orders` (create/list/detail) estao protegidas por token do cliente; validam itens, pagamento, `delivery_fee` e `service_fee`. Futuro: decidir se devem permanecer autenticadas.
- Banners promo: `POST /api/banners/promo` (upload via token) e `GET /api/banners/promo` (lista ativa com URL completa).
- Agendamento automatico: migration `20250120000000-add-hours-visibility-to-store-settings.js` adiciona `opening_hours`, `auto_open_close_enabled`, `closed_message`; job em `server.js` executa a cada 3s e emite eventos Socket.IO ao abrir/fechar loja.
- Admin: rotas de login, pendentes (`GET /pendentes`, `PUT /aprovar|/reprovar/:id`, `GET /detalhes/:id`) e lojas aprovadas (`GET /lojas`).

## Observacoes gerais
- Uploads: produtos em `/uploads/products/<arquivo>`; loja em `/uploads/stores/<slug-da-loja>-<id>/...`; clientes em `/uploads/clients`; banners em `/uploads/banner-promo`; entregadores em `/uploads/entregadores`. URL publica montada com `APP_URL` (padrao `http://localhost:3333`).
- Booleans aceitam string/boolean; arrays (tags/drinks/addonGroups) e campos JSON aceitam string JSON ou array.
- Produto update regrava complementos via `setAddonGroups` depois de filtrar IDs `temp-`.
- Filtro de pedidos por periodo: hoje (>= 00:00), ontem (>= ontem e < hoje), 7d (>= hoje-7).

## Imagens de Produtos e Complementos no Carrinho
- Produtos: campo `image_url` ou `image` na tabela `products` retorna URL da imagem. URLs podem ser relativas (`/uploads/products/...`) ou absolutas.
- Complementos (AddonItems): campo `image_url` ou `image` na tabela `addon_items` retorna URL da imagem. URLs podem ser relativas (`/uploads/addons/...`) ou absolutas.
- Normalizacao no frontend: o app cliente normaliza URLs usando base da API (`APP_URL` ou `EXPO_PUBLIC_API_URL`); mantém URLs absolutas, corrige relativas e faz fallback seguro.
- Endpoints publicos: `GET /api/public/products/:id` e `GET /api/public/stores/:id` retornam produtos/complementos com `image_url` normalizado.
- Uso no carrinho: o frontend exibe imagens reais dos produtos e complementos no carrinho de compras (React Native `Image`).

## Autenticacao e Perfil do Cliente (App Tupan)
- Tabela `client_users`: `id`, `name`, `email`, `phone`, `cpf`, `password_hash`, `profile_image`, timestamps. Migration `20251215000000-add-profile-image-to-client-users.js` adiciona `profile_image` (STRING, nullable).
- Endpoints: `POST /api/auth/client/register`, `POST /api/auth/client/login`, `PUT /api/auth/client/profile` (name, phone, `profile_image` via multipart).
  - Middleware `uploadClientImage` salva em `/uploads/clients/` com nome unico; retorna URL relativa normalizada pelo frontend.
- Model `ClientUser`: inclui `profile_image` e relacionamento com `ClientAddress`.

## Enderecos do Cliente (App Tupan)
- Tabela `client_addresses`: `id`, `client_id` (FK para `client_users`), `label` (Casa/Trabalho/Outro), `street`, `number`, `complement`, `neighborhood`, `city`, `state` (UF), `zipcode`, `reference`, `is_default` (boolean), timestamps. Indices: `(client_id)`, `(client_id, is_default)`.
- Controller `ClientAddressController`:
  - `list`: lista enderecos do cliente autenticado, ordenados por padrao e data.
  - `create`: cria endereco; se `is_default=true`, desmarca outros como padrao.
  - `update`: atualiza endereco existente; se marcar como padrao, desmarca outros.
  - `delete`: remove endereco do cliente.
  - `setDefault`: define endereco como padrao (desmarca outros automaticamente).
- Rotas (`/api/auth/client/addresses`): `GET /`, `POST /`, `PUT /:id`, `DELETE /:id`, `PATCH /:id/default` (todas com `authMiddleware`).

## Pedido do cliente pelo app (rotas `public` autenticadas)
- `GET /api/public/orders/:id`: requer token JWT do cliente; inclui `items`, `events`, `store` (dados basicos) e busca imagens dos produtos para preencher `image_url` nos itens.
- Estrutura de resposta (exemplo simplificado):
```json
{
  "id": 1,
  "code": "123456",
  "status": "novo",
  "total_amount": 50.0,
  "delivery_fee": 5.0,
  "service_fee": 4.0,
  "items": [
    {
      "name": "Hamburguer",
      "qty": 2,
      "price": 20.0,
      "image_url": "http://.../uploads/products/...",
      "product_id": 123
    }
  ],
  "store": {
    "id": 1,
    "nome_fantasia": "Loja Exemplo",
    "profile_image_url": "http://.../uploads/stores/...",
    "rating": 4.5
  },
  "timeline": [...]
}
```

## Sistema de Farmacia - Endpoints Publicos (Dezembro 2024)

### Visao Geral
- Endpoints publicos para produtos de farmacia no app cliente
- Produtos com informacoes farmaceuticas especificas (principio ativo, dosagem, fabricante, EAN)
- Suporte a categorias de farmacia e produtos em destaque

### Modelo PharmacyProduct
- **Arquivo**: `src/models/PharmacyProduct.js`
- **Tabela**: `pharmacy_products`
- **Campos**:
  - `id`: INT PRIMARY KEY AUTO_INCREMENT
  - `store_id`: INT NOT NULL (FK para stores)
  - `pharmacy_category_id`: INT NOT NULL (FK para pharmacy_categories)
  - `name`: STRING NOT NULL
  - `description`: TEXT NULLABLE
  - `price`: DECIMAL(10,2) NOT NULL
  - `image`: STRING NULLABLE
  - `ean_code`: STRING NULLABLE (codigo de barras)
  - `active_ingredient`: STRING NULLABLE (principio ativo)
  - `requires_prescription`: BOOLEAN DEFAULT false
  - `controlled_medication`: BOOLEAN DEFAULT false
  - `dosage`: STRING NULLABLE
  - `manufacturer`: STRING NULLABLE
  - `stock_quantity`: INTEGER DEFAULT 0
  - `is_available`: BOOLEAN DEFAULT true
  - `is_active`: BOOLEAN DEFAULT true
  - `created_at`, `updated_at`: TIMESTAMPS

### Modelo PharmacyCategory
- **Arquivo**: `src/models/PharmacyCategory.js`
- **Tabela**: `pharmacy_categories`
- **Campos principais**:
  - `id`, `store_id`, `name`, `icon`, `is_active`

### Associacoes
- `PharmacyProduct.belongsTo(Store, { foreignKey: "store_id", as: "store" })`
- `PharmacyProduct.belongsTo(PharmacyCategory, { foreignKey: "pharmacy_category_id", as: "category" })`

### Rotas Publicas de Farmacia
- **Arquivo**: `src/routes/public.pharmacy.routes.js`
- **Registrado em**: `src/routes/index.js:35` como `router.use("/public/pharmacy", publicPharmacyRoutes)`
- **Controller**: `src/controllers/PublicPharmacyController.js`

### Endpoints Disponiveis

#### 1) Listar Produtos de Farmacia
```
GET /api/public/pharmacy/products
```
**Query params**:
- `store_id`: Filtrar por loja
- `category_id`: Filtrar por categoria
- `limit`: Limite de produtos (padrao: 20)
- `page`: Pagina (padrao: 1)

**Response**:
```json
{
  "products": [
    {
      "id": 1,
      "name": "Dipirona Sodica 300mg",
      "price": 20.00,
      "image": "http://localhost:3334/uploads/pharmacy/...",
      "requires_prescription": false,
      "controlled_medication": false,
      "stock_quantity": 50,
      "category": { "id": 1, "name": "Dores de cabeca", "icon": "pill" },
      "store": { "id": 2, "nome_fantasia": "Farmacia Tupan", "categoria": "Farmacia" }
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "pages": 3
  }
}
```

#### 2) Produtos em Destaque (Home)
```
GET /api/public/pharmacy/products/featured
```
**Query params**:
- `limit`: Numero de produtos (padrao: 10)

**Filtros aplicados**:
- `is_available: true`
- `is_active: true`
- `stock_quantity > 0`
- Ordenado por `created_at DESC` (mais recentes)

**Response**:
```json
{
  "products": [
    { /* produto completo */ }
  ]
}
```

#### 3) Detalhes do Produto
```
GET /api/public/pharmacy/products/:id
```
**Response**:
```json
{
  "product": {
    "id": 1,
    "store_id": 2,
    "pharmacy_category_id": 1,
    "name": "Dipirona Sodica 300mg",
    "description": "Dipirona Sodica 300mg para combater a dor de cabeca...",
    "price": 20.00,
    "image": "http://localhost:3334/uploads/pharmacy/...",
    "ean_code": "127539518462",
    "active_ingredient": "Dipirona Sodica",
    "requires_prescription": false,
    "controlled_medication": false,
    "dosage": "Tomar um comprimido enquanto; Cefaleia, febre alta...",
    "manufacturer": "Prolab",
    "stock_quantity": 50,
    "is_available": true,
    "is_active": true,
    "createdAt": "2025-12-24 15:07:32",
    "updatedAt": "2025-12-24 15:07:32",
    "category": {
      "id": 1,
      "name": "Dores de cabeca",
      "icon": "pill"
    },
    "store": {
      "id": 2,
      "nome_fantasia": "Farmacia Tupan",
      "categoria": "Farmacia"
    }
  }
}
```

**IMPORTANTE**: Response retorna wrapper `{ product: {...} }`, nao o objeto direto

#### 4) Listar Categorias de Farmacia
```
GET /api/public/pharmacy/categories
```
**Query params**:
- `store_id`: Filtrar por loja

**Response**:
```json
{
  "categories": [
    {
      "id": 1,
      "name": "Dores de cabeca",
      "icon": "pill",
      "is_active": true,
      "store": { "id": 2, "nome_fantasia": "Farmacia Tupan" }
    }
  ]
}
```

### Funcao Helper buildImageUrl
**Local**: `src/controllers/PublicPharmacyController.js:5-10`

```javascript
function buildImageUrl(imagePath) {
  if (!imagePath) return null;
  if (imagePath.startsWith("http")) return imagePath;
  const baseUrl = process.env.APP_URL || "http://localhost:3334";
  return `${baseUrl}${imagePath.startsWith("/") ? "" : "/"}${imagePath}`;
}
```

Converte paths relativos em URLs absolutas usando `APP_URL` do `.env`

### Correcoes Implementadas (Dezembro 2024)

#### Problema: Campo `endereco` nao existe
- **Erro**: `Unknown column 'store.endereco' in 'field list'`
- **Localizacao**: `src/controllers/PublicPharmacyController.js:185`
- **Solucao**: Removido `endereco` dos attributes do include
- **Attributes corretos**: `["id", "nome_fantasia", "categoria"]`
- **Commit**: Linha 185 alterada para remover campo inexistente

### Integracao com Sistema de Pedidos

#### Fluxo de Pedido de Farmacia
1. Cliente adiciona produto de farmacia ao carrinho (tipo: "PHARMACY")
2. Cart Context armazena item com campo `requires_prescription`
3. Cliente finaliza checkout normalmente
4. `POST /api/public/orders` cria pedido (mesmo endpoint de food/retail)
5. Pedido aparece no painel da farmacia (Parceiros-App)
6. Farmacia processa pedido normalmente

#### Diferenca no CartContext (Frontend)
- **FOOD**: tem `addons` e `notes`
- **PHARMACY**: tem `requires_prescription`, SEM addons/notes
- **RETAIL**: simples, sem campos extras

Todos usam o mesmo endpoint `/api/public/orders` para criar pedidos

### Observacoes Tecnicas
- Filtros `is_available: true` e `is_active: true` aplicados em TODAS as queries publicas
- Imagens sempre convertidas para URLs absolutas antes de retornar
- Paginacao implementada em listagem geral
- Products featured ordenados por mais recentes
- Includes sempre trazem dados minimos da loja e categoria (performance)

---

## Sistema de Agendamentos (Barbearia/Salao) - Dezembro 2024

### Visao Geral
Sistema completo para gerenciamento de servicos e agendamentos voltado para estabelecimentos como barbearias e saloes de beleza.

### Tabelas
- **service_categories**: categorias de servicos (Corte, Barba, Manicure, etc)
  - Campos: `id`, `store_id`, `name`, `description`, `icon`, `is_active`
- **services**: servicos oferecidos pela loja
  - Campos: `id`, `store_id`, `category_id`, `name`, `description`, `price`, `duration_minutes`, `image`, `is_active`
- **availability_schedules**: horarios de funcionamento por dia da semana
  - Campos: `id`, `store_id`, `day_of_week` (0=Domingo, 6=Sabado), `start_time`, `end_time`, `is_active`
- **blocked_dates**: datas especificas bloqueadas (feriados, ferias)
  - Campos: `id`, `store_id`, `date`, `reason`
- **appointments**: agendamentos de clientes
  - Campos: `id`, `store_id`, `client_id`, `service_id`, `appointment_date`, `appointment_time`, `client_name`, `client_phone`, `client_address`, `status`, `notes`, `cancellation_reason`
  - Status: `pendente`, `confirmado`, `em-andamento`, `concluido`, `cancelado`, `nao-compareceu`

### Controllers

#### ServiceController (rotas protegidas - painel parceiro)
- **Categorias**: `GET /api/services/categories`, `POST /api/services/categories`, `PUT /api/services/categories/:id`, `DELETE /api/services/categories/:id`
- **Servicos**: `GET /api/services`, `POST /api/services` (multipart), `PUT /api/services/:id` (multipart), `DELETE /api/services/:id`
- Upload de imagens: salva em `/uploads/services/{storeSlug}/`

#### AppointmentController (rotas protegidas - painel parceiro)
- **Agendamentos**: `GET /api/services/appointments?status=X&period=today`, `GET /api/services/appointments/:id`, `PUT /api/services/appointments/:id/status`
- **Clientes**: `GET /api/services/clients` (com total de agendamentos e ultimo agendamento)
- **Disponibilidade**: `GET /api/services/availability`, `POST /api/services/availability`
- **Datas Bloqueadas**: `GET /api/services/blocked-dates`, `POST /api/services/blocked-dates`, `DELETE /api/services/blocked-dates/:id`

#### PublicServiceController (rotas publicas - app cliente)
- `GET /api/public/services/services?store_id=X` - listar servicos da loja
- `GET /api/public/services/calendar?store_id=X&month=12&year=2025` - calendario disponivel
- `GET /api/public/services/available-slots?store_id=X&service_id=Y&date=2025-12-26` - horarios disponiveis (gera slots de 30min)
- `POST /api/public/services/appointments` - criar agendamento (requer token cliente)

### Fluxo de Agendamento
1. Cliente escolhe servico no app
2. Seleciona data (valida se nao esta bloqueada)
3. Seleciona horario (slots de 30min gerados automaticamente)
4. Confirma agendamento (auto-preenche dados do cliente logado)
5. Parceiro gerencia status no painel (pendente → confirmado → em-andamento → concluido)

### Validacoes Automaticas
- Data nao pode ser no passado
- Data nao pode estar em `blocked_dates`
- Dia da semana deve ter horario configurado em `availability_schedules`
- Horario deve estar dentro do range de funcionamento
- Horario nao pode estar ocupado por outro agendamento
- Cliente deve estar autenticado

### Autenticacao JWT Atualizada
**Token agora inclui storeId:**
```javascript
const tokenPayload = {
  id: user.id,
  email: user.email,
  storeId: fullUser.store.id
};
```
**IMPORTANTE**: Usuarios devem fazer logout/login para obter novo token com `storeId`.

### Categorias Suportadas
- `barbearia`
- `salao de beleza` (normalizado para `salao de beleza`)

Outras categorias (restaurante, farmacia, etc) usam o sistema de produtos/pedidos.

### Erros Comuns
- **WHERE parameter "store_id" has invalid "undefined" value**: Token JWT antigo sem `storeId` - fazer logout/login
- **Unknown column 'client.profile_image_url'**: Model ClientUser define `profile_image`, nao `profile_image_url`
- **Network Error no upload de servico**: Content-Type incorreto - forcar `Content-Type: multipart/form-data`
