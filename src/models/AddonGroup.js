// =============================================
// AddonGroup.js — MODEL CORRIGIDO
// =============================================

module.exports = (sequelize, DataTypes) => {
  const AddonGroup = sequelize.define(
    "AddonGroup",
    {
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      min: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
      max: {
        type: DataTypes.INTEGER,
        defaultValue: 1,
      },
      required: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      tableName: "addon_groups",
      timestamps: true,
    }
  );

  // =============================================
  // RELACIONAMENTOS
  // =============================================
  AddonGroup.associate = (models) => {
    // Grupo pertence a uma loja específica
    AddonGroup.belongsTo(models.Store, {
      foreignKey: "store_id",
      as: "store",
    });

    // Grupo possui vários itens
    AddonGroup.hasMany(models.AddonItem, {
      foreignKey: "group_id",
      as: "items",
      onDelete: "CASCADE",
    });

    // Grupo pertence a vários produtos
    AddonGroup.belongsToMany(models.Product, {
      through: models.ProductAddonGroup,
      foreignKey: "group_id",
      otherKey: "product_id",
      as: "products",
    });
  };

  return AddonGroup;
};
