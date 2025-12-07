module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    "User",
    {
      nome: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      telefone: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      cpf: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      senha_hash: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      tipo_usuario: {
        type: DataTypes.ENUM("comercio", "servico"),
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM("pendente", "aprovado", "reprovado"),
        allowNull: false,
        defaultValue: "pendente",
      },
    },
    {
      tableName: "users",
      timestamps: false,
    }
  );

  return User;
};
