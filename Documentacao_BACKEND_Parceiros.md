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
- Job `storeHoursJob` roda a cada 3s (iniciado em `server.js`): abre/fecha a loja automaticamente conforme `opening_hours` quando `auto_open_close_enabled=true`, loga no console e emite eventos Socket.IO (`store:opening:soon`, `store:status:updated`).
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

## Atualizacoes recentes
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
