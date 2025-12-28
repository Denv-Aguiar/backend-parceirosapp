module.exports = (sequelize, DataTypes) => {
  const ClientAddress = sequelize.define(
    "ClientAddress",
    {
      label: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      street: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      number: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      complement: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      neighborhood: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      city: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      state: {
        type: DataTypes.STRING(2),
        allowNull: false,
      },
      zipcode: {
        type: DataTypes.STRING(8),
        allowNull: false,
      },
      reference: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      is_default: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
    },
    {
      tableName: "client_addresses",
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    }
  );

  ClientAddress.associate = (models) => {
    ClientAddress.belongsTo(models.ClientUser, {
      foreignKey: "client_id",
      as: "client",
    });
  };

  return ClientAddress;
};




