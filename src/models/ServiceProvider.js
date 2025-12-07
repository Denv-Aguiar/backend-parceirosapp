module.exports = (sequelize, DataTypes) => {
  const ServiceProvider = sequelize.define(
    "ServiceProvider",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },

      categoria: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      nome_fantasia: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      estado: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      cidade: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      bairro: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      rua: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      numero: {
        type: DataTypes.STRING,
        allowNull: true,
      },

      descricao: {
        type: DataTypes.TEXT,
        allowNull: true,
      },

      status: {
        type: DataTypes.ENUM("pendente", "aprovado", "reprovado"),
        allowNull: false,
        defaultValue: "pendente",
      },
    },
    {
      tableName: "service_providers",
      timestamps: false,
    }
  );

  return ServiceProvider;
};
