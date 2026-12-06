// O lint do app: a configuração recomendada pelo Expo (React, React Native e os hooks). O alias @/
// vem do jsconfig.json (o mesmo que o Expo usa ao montar o app); sem apontar o arquivo, o resolvedor
// procuraria um tsconfig.json
const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    settings: {
      "import/resolver": {
        typescript: { project: "./jsconfig.json" },
      },
    },
  },
  { ignores: ["dist/*", ".expo/*"] },
]);
