# 🧪 Script de Teste - API de Farmácia

## Como usar

1. **Edite as credenciais** no arquivo `test-pharmacy-api.js` (linhas 26-27):
```javascript
body: JSON.stringify({
  email: "seu-email@farmacia.com", // Usuário de farmácia válido
  password: "sua-senha",
}),
```

2. **Execute o script**:
```bash
node test-pharmacy-api.js
```

## O que o script testa

- ✅ Login e obtenção de token
- ✅ Listagem de categorias
- ✅ Criação de categoria
- ✅ Listagem de produtos
- ✅ Criação de produto
- ✅ Exclusão de produto
- ✅ Exclusão de categoria

## Requisitos

- Backend rodando em `http://localhost:3334`
- Usuário de farmácia válido no banco de dados
- Migrations executadas (`npx sequelize-cli db:migrate`)

## Documentação completa

Consulte `Parceiros-App/Documentacao_App_parceiros.md` seção 11 para documentação completa do sistema de farmácia.
