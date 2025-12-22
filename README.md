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
