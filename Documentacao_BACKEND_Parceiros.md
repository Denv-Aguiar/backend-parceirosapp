# Documentacao Backend Parceiros / Tupan-App

## Visao geral
API REST em Node/Express com Sequelize + MySQL. Sustenta painel de parceiros (lojas) e, no futuro, app cliente (Tupan-App). Funcionalidades: auth, lojas, catalogo (categorias/produtos/complementos), pedidos, uploads via Multer (`/uploads/products/...`).

## Estrutura (raiz `backend-parceirosapp/`)
- `server.js`: inicia Express, middlewares, rotas, conexao DB.
- `.sequelizerc`: paths de models/migrations/seeders (Sequelize CLI).
- `src/config/`: `config.js` (Sequelize), `multer.js` (uploads).
- `src/models/`: `index.js` + entidades `User`, `Store`, `ServiceProvider`, `Admin`, `Category`, `Product`, `AddonGroup`, `AddonItem`, `ProductAddonGroup`, `Order`, `OrderItem`, `OrderStatusEvent`.
- `src/controllers/`: Auth, Admin, Category, Product, AddonGroup, AddonItem, Store, Order.
- `src/routes/`: `index.js` (auth/me/store/admin), `categories`, `products`, `addons`, `orders`.
- `src/migrations/`: migracoes incluindo `20251207210000-create-orders.js`.
- `uploads/`: assets de produtos servidos em `/uploads`.

## Relacoes principais
- User 1:1 Store / ServiceProvider
- Store 1:N Category / Product / AddonGroup / Order
- Category 1:N Product
- AddonGroup 1:N AddonItem
- Product N:N AddonGroup via `product_addon_groups` (`product_id`, `addon_group_id`)
- Order 1:N OrderItem / OrderStatusEvent

## Endpoints (painel parceiro)
- Auth: `POST /auth/login`, `GET /me`
- Store: `GET /store/me`, `PATCH /store/status`
- Categorias: `GET /categories/store/:store_id`, `POST /categories`, `PUT /categories/:id`, `DELETE /categories/:id`
- Produtos: `GET /products/store/:store_id`, `GET /products/:id`, `GET /products/category/:category_id`, `POST /products` (multipart), `PUT /products/:id` (multipart), `DELETE /products/:id`
- Complementos: `GET /addons/groups/:store_id`, `POST /addons/groups`, `PUT /addons/groups/:id`, `DELETE /addons/groups/:id`, `POST /addons/items`, `PUT /addons/items/:id`, `DELETE /addons/items/:id`
- Pedidos: `GET /orders` (filtros `status=todos|novo|...`, `period=hoje|ontem|7d|todos`), `GET /orders/:id` (detalhe com itens/events), `PATCH /orders/:id/status`

## Pedidos (tabelas)
Migration `20251207210000-create-orders.js` cria:
- `orders`: `id` (int, PK), `store_id`, `code`, `customer_name`, `customer_phone`, `delivery_method` (entrega|retirada), `payment_method`, `address_line`, `total_amount`, `status` (novo|preparando|a-caminho|entregue|cancelado), `sla_minutes`, `eta_at`, `placed_at`, timestamps. Indices: `(store_id, status, placed_at desc)`, `(store_id, placed_at desc)`.
- `order_items`: `id`, `order_id` FK, `name`, `qty`, `unit_price`, `note`.
- `order_status_events`: `id`, `order_id` FK, `status`, `occurred_at`. Index `(order_id, occurred_at)`.

## Controller de pedidos (resumo)
- `list`: usa `store_id` do usuario autenticado; aplica filtros de status/periodo; ordena `placed_at desc`; retorna pedidos para a lista da tela.
- `detail`: traz pedido da loja logada com `items` e `events`; timeline ordenada por `occurred_at`.
- `updateStatus`: valida status, atualiza pedido e cria evento.

## Como rodar migrations
1) `cd backend-parceirosapp`
2) (se preciso) `npm install` e `npm install --save-dev sequelize-cli`
3) `npx sequelize-cli db:migrate`
4) Conferir: `npx sequelize-cli db:migrate:status`

## Observacoes
- Uploads: caminhos `/uploads/products/<arquivo>`; app cliente remove `/api` da URL base.
- Booleans aceitam string/boolean; arrays (tags/drinks/addonGroups) aceitam JSON/string ou array.
- Produto update regrava complementos via `setAddonGroups` depois de filtrar IDs `temp-`.
- Filtro de pedidos por periodo: hoje (>= 00:00), ontem (>= ontem e < hoje), 7d (>= hoje-7).
